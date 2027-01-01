# Cara a Cara

Ferramenta para jogar "Cara a Cara" presencialmente, com 2 a 4 pessoas, cada uma no seu celular.
Todo mundo vê a pessoa sorteada dos outros, menos a própria. As perguntas são feitas em voz alta;
o site cuida do sorteio, da vez, do tabuleiro de descartes e das notas.

## Rodar

```bash
npm install
npm run dev    # http://localhost:3000
npm run check      # lint, tipos e testes de regra, API e armazenamento
npm run build && npm run test:e2e   # partidas e layout num navegador de verdade
```

Sem Redis configurado, as salas ficam na memória do processo. Serve só para desenvolvimento.

## Publicar na Vercel

1. Importe o repositório na Vercel.
2. Em **Storage**, crie um banco Upstash Redis e conecte ao projeto. Isso preenche
   `KV_REST_API_URL` e `KV_REST_API_TOKEN`.
3. Publique de novo.

## Como funciona

A sala é um documento só no Redis. Cada jogada lê, altera e grava conferindo a versão, então duas
jogadas ao mesmo tempo não se sobrescrevem. Os celulares consultam o servidor em ritmo variável.

| Pasta | O que tem | Pode depender de |
| --- | --- | --- |
| `lib/people` | pessoas, temas, fichas e créditos das fotos | nada |
| `lib/game` | regras: sala, rodada, tabuleiro, jogadas e o que cada um enxerga | `people` |
| `lib/server` | armazenamento, salas e respostas HTTP | `game` |
| `lib/client` | chamadas à API, memória do aparelho e hooks | `game/types` e `game/rules` |
| `components` | telas: `room` (sala), `game` (partida), `face` (rostos), `ui` (peças comuns) | `client`, `game`, `people` |
| `app/styles` | `tokens.css` guarda cores, tamanhos e pontos de quebra; o resto é por tela | tokens |

- **Segredo da carta**: `lib/game/view.ts` monta o que cada jogador recebe e nunca inclui a própria
  pessoa antes da revelação.
- **Código da sala**: começa escondido em toda tela, e o endereço vira `/sala`, para não vazar em
  transmissões. O olho mostra código e QR Code. O link enviado continua sendo `/s/CODIGO`.
- **Fim da sala**: 10 minutos depois que o último jogador sai, 1 hora depois que todos fecham o site
  ou após 2 horas sem nenhuma jogada, mesmo com a tela aberta.
- **Placar**: o 1º a acertar ganha um ponto por jogador da rodada, o 2º um a menos, e assim por diante.
  Errar passa a vez; desistir não pontua. Os pontos seguem o nome: quem sai e entra de novo com o
  mesmo nome volta com pontos, cor e carta.
- **Perguntar**: em branco, só passa a vez (todos na mesma sala). Com uma pergunta escolhida, a mesa tem
  30 segundos para marcar sim ou não (`lib/game/ask.ts`) e a resposta da maioria vai para as notas. Não há
  relógio no servidor: a pergunta vencida fecha na próxima consulta de qualquer celular. As opções estão
  em `lib/game/questions.ts`.
- **Consultas** (`lib/client/polling.ts`): 1,5 s com pergunta aberta, 15 s para quem está na vez, 3 s para quem espera, 2 s na sala
  de espera, nada com a tela apagada, e cada vez mais espaçadas se o servidor cair.
- **Descartes e notas** ficam só no aparelho.
- Mudou o formato da sala? Complete as antigas em `upgrade` (`lib/server/rooms.ts`), para a publicação
  não derrubar jogos abertos.

## Mexer nas pessoas

1. Inclua o nome em `lib/people/conhecidos.ts`, na área certa: o tabuleiro mistura as áreas.
2. Escreva a ficha em `lib/people/fichas.ts`. `npm run fichas` confere com a Wikipédia quem está vivo.
3. Rode `npm run fotos`. As fotos livres vão para `public/fotos` e os créditos para a página `/creditos`.
   Quem está sem foto fica fora do sorteio. `scripts/ajustes.json` guarda o recorte do rosto e, se
   preciso, outro arquivo de foto.
