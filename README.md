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

- `lib/engine.ts`: regras (sala, sorteio, vez, palpite, placar). `viewFor` monta o que cada jogador
  recebe e nunca inclui a própria pessoa antes da revelação.
- `lib/store.ts`: salas no Redis. A sala é apagada 10 minutos depois que o último jogador sai, 1 hora
  depois que todos fecham o site ou após 2 horas sem nenhuma jogada, mesmo com a tela aberta. A gravação confere a versão, então
  duas jogadas simultâneas não se sobrescrevem.
- Placar: o 1º a acertar ganha um ponto por jogador da rodada, o 2º um a menos, e assim por diante.
  Errar passa a vez; desistir não pontua. Os pontos seguem o nome: quem sai e entra de novo com o
  mesmo nome volta com pontos, cor e carta.
- `lib/client.ts`: consultas ao servidor. O ritmo muda conforme a vez: 15 s para quem está
  jogando, 3 s para quem espera, 2 s na sala de espera e nada com a tela apagada.
- `lib/conhecidos.ts`: as pessoas, separadas por área. O sorteio do tabuleiro mistura as áreas e
  evita vizinhos da mesma.
- `lib/fichas.ts`: sexo, profissão, nacionalidade, ano da morte e pelo que cada pessoa é conhecida.
  `npm run fichas` confere com a Wikipédia quem está vivo.
- `public/fotos`, `lib/creditos.json` e `lib/com-foto.json`: fotos livres da Wikipédia e seus créditos
  (página `/creditos`). Depois de mexer nas pessoas, escreva a ficha e rode `npm run fotos`; quem ainda
  não tem foto fica fora do sorteio. `scripts/ajustes.json` guarda o recorte do rosto e, se preciso,
  outro arquivo de foto.
- Descartes e notas ficam só no `localStorage` de cada celular.
