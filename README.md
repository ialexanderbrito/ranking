<div align="center">

<img src="./public/favicon.svg" alt="O Jogo do Ranking" width="96" />

# O Jogo do Ranking

**O party game online em tempo real onde um jogador ordena 5 temas em segredo — e os outros precisam adivinhar o que passa na cabeça dele.**

Do que **mais ama (1º)** ao que **mais odeia (5º)**: teste a sintonia da galera, descubra gostos inesperados e dispute quem conhece melhor a mesa!

<br />

[![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite_8-646CFF?style=for-the-badge&logo=vite&logoColor=FFD62E)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_v4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com/)
[![PWA](https://img.shields.io/badge/PWA-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white)](https://web.dev/progressive-web-apps/)

</div>

<br />

---

## ✨ Por que O Jogo do Ranking?

**O Jogo do Ranking** transforma qualquer encontro presencial ou chamada de vídeo em um desafio divertido de sintonia e debates acalorados. Sem cadastros demorados: crie uma sala, compartilhe o código, o link direto (`/r/CODIGO`) ou o QR Code e comece a jogar em segundos.

### 🚀 Destaques da Experiência

- **⚡ Entrada Sem Burocracia**: Crie ou entre em salas online sem limite fixo de jogadores via código curto, link direto, QR Code e proteção opcional por senha (com autenticação anônima).
- **🃏 185 Cartas em 3 Baralhos**: Combine temas clássicos, situações de trabalho & calls e polêmicas que sempre dividem a mesa diretamente no lobby.
- **🤝 Dois Modos de Jogo**: Jogue no modo **Cooperativo** (palpite em consenso para medir a sintonia do grupo) ou **Competitivo** (cada um disputa o pódio individual).
- **🏆 Revelação Cheia de Suspense**: Descubra as posições uma a uma (ou todas de uma vez), com efeitos sonoros, confetes e selos de sintonia ao final da partida.
- **⏱️ Partida Sob Medida**: Escolha o número de rodadas (`1 por pessoa`, `4`, `6`, `8`, `10` ou personalizado) e combine os baralhos como quiser.
- **🤖 Modo Demo Local com Bots**: Jogue ou teste imediatamente sem precisar configurar o Firebase.
- **🎉 Visual Vibrante & PWA**: Interface animada com Motion, pódio colorido de 1º a 5º e suporte a instalação como aplicativo (PWA).

---

## 🎯 Principais Recursos

<table>
  <tr>
    <td width="50%">
      <h3>🃏 Mecânica &amp; Baralhos</h3>
      <ul>
        <li><strong>Ranking Secreto</strong>: A cada rodada, o <em>Ranker</em> da vez recebe 5 cartas e ordena em segredo do 1º (mais ama) ao 5º (mais odeia).</li>
        <li><strong>Cooperativo ou Competitivo</strong>: Decida se a mesa joga unida por um placar de sintonia ou se cada jogador compete individualmente.</li>
        <li><strong>Revelação Progressiva</strong>: Revele posição por posição para manter o suspense ou libere todas de uma vez.</li>
        <li><strong>3 Baralhos Combináveis</strong>: Misture <em>Clássico</em>, <em>Trabalho &amp; Calls</em> e <em>Polêmicos</em> na mesma partida.</li>
      </ul>
    </td>
    <td width="50%">
      <h3>🤝 Multiplayer &amp; Experiência</h3>
      <ul>
        <li><strong>Tempo Real com Realtime Database</strong>: Estado da sala, jogadores e palpites sincronizados instantaneamente.</li>
        <li><strong>Segurança Dedicada</strong>: Regras de acesso do Realtime Database (<code>database.rules.json</code>), regras do Cloud Firestore (<code>firestore.rules</code>) e suporte opcional a Firebase App Check (reCAPTCHA Enterprise/v3).</li>
        <li><strong>Modo Demo Instantâneo</strong>: Simule partidas completas com bots direto no navegador, sem precisar de backend.</li>
        <li><strong>Instalável (PWA)</strong>: Experiência fluida em dispositivos móveis e desktop com suporte a instalação.</li>
      </ul>
    </td>
  </tr>
</table>

---

## 🃏 Baralhos Disponíveis

O jogo conta com **185 cartas** divididas em 3 baralhos combináveis no lobby:

| Baralho              | Cartas | Descrição                                                    |
| :------------------- | :----: | :----------------------------------------------------------- |
| **Clássico**         |   90   | Comidas, rolês, manias e situações do dia a dia.             |
| **Trabalho & Calls** |   50   | Reuniões, home office, cafezinho, happy hour e vida de time. |
| **Polêmicos**        |   45   | Opiniões fortes que sempre dividem a mesa!                   |

---

## 🎮 Como Jogar

1. **Crie ou entre em uma sala**: o anfitrião gera um código de sala e compartilha o link (`/r/CODIGO`) ou QR Code com os amigos (opcionalmente protegido por senha).
2. **Configure o lobby**: escolha os baralhos, o modo de pontuação (**Cooperativo** ou **Competitivo**) e a quantidade de rodadas.
3. **Ordene em segredo**: na sua vez como _Ranker_, você recebe 5 cartas de tema e as posiciona do **1º (Mais ama)** ao **5º (Mais odeia)**.
4. **Dê o palpite**: os outros jogadores tentam acertar a ordem exata — discutindo juntos um palpite único (**Cooperativo**) ou enviando palpites individuais (**Competitivo**).
5. **Revelação e sintonia**: cada acerto exato soma pontos na rodada. Ao final das rodadas, o placar e o selo de sintonia da mesa são revelados!

---

## 🚀 Como Executar

### Pré-requisitos

- [Node.js](https://nodejs.org/) (`^22.22.1` ou `>=24.10.0` — consulte `.nvmrc`)
- Gerenciador de pacotes `yarn`

### Instalação

1. **Clone o repositório:**

   ```bash
   git clone https://github.com/ialexanderbrito/ranking.git
   cd ranking
   ```

2. **Use a versão recomendada do Node.js e instale as dependências:**

   ```bash
   nvm use
   yarn install
   ```

3. **Inicie o ambiente de desenvolvimento:**

   ```bash
   yarn dev
   ```

Acesse [http://localhost:5173](http://localhost:5173) no seu navegador.

> ℹ️ _Por padrão, o projeto funciona em **Modo Demo Local com bots** sem nenhuma configuração. Para habilitar o **Multiplayer Online**, ative **Authentication (Login anônimo)** e **Realtime Database** no [Firebase Console](https://console.firebase.google.com/), copie `.env.example` para `.env.local` e preencha suas credenciais. O endpoint `VITE_FIREBASE_DATABASE_URL` já aponta para a instância deste projeto e pode ser alterado se necessário. O App Check via reCAPTCHA Enterprise/v3 é opcional._
>
> ```bash
> cp .env.example .env.local
> ```

### 📜 Scripts Disponíveis

| Comando           | Descrição                                                                |
| :---------------- | :----------------------------------------------------------------------- |
| `yarn dev`        | Inicia o servidor de desenvolvimento com Vite.                           |
| `yarn build`      | Verifica os tipos com TypeScript e gera o build de produção em `dist/`.  |
| `yarn preview`    | Pré-visualiza localmente o build de produção.                            |
| `yarn type-check` | Executa a checagem de tipos TypeScript (`tsc --noEmit`).                 |
| `yarn lint`       | Executa a análise estática de código com ESLint 10 (`--max-warnings=0`). |
| `yarn format`     | Formata os arquivos suportados com Prettier 3.                           |
| `yarn validate`   | Executa `type-check`, `lint` e `format:check` em sequência.              |
| `yarn commit`     | Cria um commit guiado seguindo Conventional Commits.                     |

### ☁️ Deploy no Firebase

Com o [Firebase CLI](https://firebase.google.com/docs/cli) instalado e autenticado:

```bash
yarn build
firebase deploy
```

Isso publica o build da pasta `dist/` no **Firebase Hosting** (com headers de segurança e rewrite SPA configurados em `firebase.json`) e aplica as regras de segurança definidas em `firestore.rules` e `database.rules.json`. Salas existentes armazenadas no Firestore precisam ser recriadas após a migração para o Realtime Database. O projeto também inclui `vercel.json` pronto para deploy na **Vercel**.

---

## 🛠️ Tecnologias Utilizadas

- **Interface & Componentes**: [React 19](https://react.dev/), [TypeScript 6](https://www.typescriptlang.org/), [Tailwind CSS v4](https://tailwindcss.com/)
- **Animações, Ícones & Extras**: [Motion](https://motion.dev/), [Hugeicons](https://hugeicons.com/), [canvas-confetti](https://github.com/catdad/canvas-confetti), [qrcode.react](https://github.com/zpao/qrcode.react)
- **Tempo Real & Hospedagem**: [Firebase](https://firebase.google.com/) (Authentication anônima, Realtime Database, Cloud Firestore, App Check e Firebase Hosting)
- **Build, PWA & Qualidade**: [Vite 8](https://vite.dev/), [vite-plugin-pwa](https://vite-pwa-org.netlify.app/), [ESLint 10](https://eslint.org/) e [Prettier 3](https://prettier.io/)

---

<br />

<div align="center">
  <sub>Criado com dedicação para descobrir quem realmente conhece a galera em tempo real. 🏆</sub>
</div>
