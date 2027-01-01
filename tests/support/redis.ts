import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { createServer, type Server } from 'node:http';
import { connect, type AddressInfo } from 'node:net';

export const hasRedis = spawnSync('redis-server', ['--version']).status === 0;

const encode = (args: unknown[]) =>
  `*${args.length}\r\n` + args.map((a) => `$${Buffer.byteLength(String(a))}\r\n${a}\r\n`).join('');

type Reply = { result?: unknown; error?: string };

/** Um comando por conexão: simples e suficiente para teste. */
function send(port: number, command: unknown[]): Promise<Reply> {
  return new Promise((resolve, reject) => {
    const socket = connect(port, '127.0.0.1');
    let data: Buffer = Buffer.alloc(0);
    const done = (reply: Reply) => { socket.end(); resolve(reply); };
    socket.on('error', reject);
    socket.on('data', (chunk) => {
      data = Buffer.concat([data, Buffer.from(chunk)]);
      const end = data.indexOf('\r\n');
      if (end < 0) return;
      const kind = String.fromCharCode(data[0]);
      const head = data.subarray(1, end).toString();
      if (kind === '-') return done({ error: head });
      if (kind === ':') return done({ result: Number(head) });
      if (kind !== '$') return done({ result: head });
      if (head === '-1') return done({ result: null });
      const from = end + 2;
      const to = from + Number(head);
      if (data.length >= to + 2) done({ result: data.subarray(from, to).toString() });
    });
    socket.write(encode(command));
  });
}

/** Redis de verdade atrás da mesma API REST do Upstash, para testar o que roda em produção. */
export async function startRedis() {
  const port = 20_000 + Math.floor(Math.random() * 20_000);
  const redis: ChildProcess = spawn('redis-server', ['--port', String(port), '--save', '', '--bind', '127.0.0.1'], { stdio: 'ignore' });
  for (let i = 0; ; i++) {
    const up = await send(port, ['PING']).then(() => true, () => false);
    if (up) break;
    if (i > 100) throw new Error('redis-server não subiu.');
    await new Promise((r) => setTimeout(r, 30));
  }
  const server: Server = createServer((request, response) => {
    let body = '';
    request.on('data', (chunk) => (body += chunk)).on('end', async () => {
      const base64 = request.headers['upstash-encoding'] === 'base64';
      const run = async (command: unknown[]) => {
        const reply = await send(port, command);
        if (base64 && typeof reply.result === 'string' && reply.result !== 'OK') {
          reply.result = Buffer.from(reply.result).toString('base64');
        }
        return reply;
      };
      const input = JSON.parse(body);
      const output = request.url!.startsWith('/pipeline') ? await Promise.all(input.map(run)) : await run(input);
      response.setHeader('content-type', 'application/json').end(JSON.stringify(output));
    });
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    command: async (...args: unknown[]) => (await send(port, args)).result,
    stop: () => { server.close(); redis.kill(); },
  };
}
