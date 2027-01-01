# Cara a Cara

Ferramenta para jogar "Cara a Cara" presencialmente, com 2 a 4 pessoas, cada uma no seu celular.
Todo mundo vê a pessoa sorteada dos outros, menos a própria. As perguntas são feitas em voz alta;
o site cuida do sorteio, da vez, do tabuleiro de descartes e das notas.

## Rodar

```bash
npm install
npm run dev    # http://localhost:3000
npm test
```

Sem Redis configurado, as salas ficam na memória do processo. Serve só para desenvolvimento.

## Publicar na Vercel

1. Importe o repositório na Vercel.
2. Em **Storage**, crie um banco Upstash Redis e conecte ao projeto. Isso preenche
   `KV_REST_API_URL` e `KV_REST_API_TOKEN`.
3. Publique de novo.

## Como funciona

- `lib/engine.ts`: regras (sala, sorteio, vez, revelação). `viewFor` monta o que cada jogador
  recebe e nunca inclui a própria pessoa antes da revelação.
- `lib/store.ts`: salas no Redis, com validade de 6 horas. A gravação confere a versão, então
  duas jogadas simultâneas não se sobrescrevem.
- `lib/client.ts`: consultas ao servidor. O ritmo muda conforme a vez: 15 s para quem está
  jogando, 3 s para quem espera, 2 s na sala de espera e nada com a tela apagada.
- `lib/themes.ts`: temas. Para criar um com fotos, basta uma lista de nomes.
- `lib/photos.ts`: cada celular busca na Wikipédia em português a foto livre de cada artigo e
  guarda os endereços por um dia. Não passa pelo servidor porque a Wikipédia limita acessos por
  IP. Sem foto, a carta mostra as iniciais.
- Descartes e notas ficam só no `localStorage` de cada celular.
