# O Jogo do Ranking

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Firebase](https://img.shields.io/badge/Firebase-Firestore_%26_Auth-FFCA28?logo=firebase&logoColor=black)](https://firebase.google.com/)
[![PWA](https://img.shields.io/badge/PWA-Ready-5A0FC8?logo=pwa&logoColor=white)](https://vite-pwa-org.netlify.app/)

Party game online em tempo real onde um jogador ordena **5 temas em segredo**, do que **mais ama (1º)** ao que **mais odeia (5º)**, e os outros tentam adivinhar a ordem dele.

## Como jogar

1. **Crie ou entre em uma sala** — compartilhe o código, o link direto (`/r/CODIGO`) ou o QR Code com até **10 jogadores** (com suporte opcional a senha).
2. **Configure a partida no lobby** — escolha os baralhos, o modo de pontuação e a quantidade de rodadas.
3. **Ordene em segredo** — a cada rodada, o jogador da vez (_Ranker_) recebe 5 cartas de tema e organiza do **1º (Mais ama)** ao **5º (Mais odeia)**.
4. **Dê o palpite** — os demais jogadores tentam adivinhar a ordem secreta, seja em consenso (**Cooperativo**) ou individualmente (**Competitivo**).
5. **Revelação e placar** — as posições são reveladas uma a uma (ou todas de uma vez), somando pontos por acerto exato e exibindo o nível de sintonia do grupo ao final da partida.

## Funcionalidades

- **Multiplayer em tempo real** com Cloud Firestore e Autenticação Anônima do Firebase (sem necessidade de cadastro).
- **Modo Demo Local automático** — se o Firebase não estiver configurado, o app inicia localmente com suporte a **bots** para jogar ou testar imediatamente.
- **2 modos de pontuação**:
  - **Cooperativo**: a mesa discute e monta um único palpite coletivo para medir a sintonia do grupo.
  - **Competitivo**: cada jogador envia seu próprio palpite e disputa o pódio individual.
- **3 baralhos temáticos (185 cartas no total)**:
  - **Clássico** — comidas, rolês, manias e situações do dia a dia.
  - **Trabalho & Calls** — reuniões, home office, cafezinho, happy hour e vida de time.
  - **Polêmicos** — opiniões fortes que sempre dividem a mesa.
- **Convite rápido**: código curto da sala, link direto (`/r/<CODIGO>`), QR Code integrado e proteção opcional por senha.
- **Experiência interativa**: animações fluidas com Motion, efeitos sonoros, confetes nas revelações e suporte a **PWA** instalável.
- **Segurança pronta para produção**: regras granulares no Firestore (`firestore.rules`), suporte opcional a Firebase App Check (reCAPTCHA Enterprise ou v3) e headers de segurança (`CSP`, `X-Frame-Options`, `Permissions-Policy`) no `firebase.json`.

## Stack

- **Frontend:** React 19, TypeScript 6 (`strict: true`), Vite 8
- **Estilização & UI:** Tailwind CSS v4 (`@tailwindcss/vite`), Motion (`motion/react`), Hugeicons, `canvas-confetti`, `qrcode.react`
- **PWA:** `vite-plugin-pwa` (Workbox com `autoUpdate`)
- **Backend / Realtime:** Firebase (Cloud Firestore, Anonymous Auth, App Check)
- **Qualidade & Automação:** ESLint 10 (Flat Config), Prettier 3, Husky v9, lint-staged, Commitlint, Commitizen e Semantic Release

## Como rodar localmente

### Pré-requisitos

- **Node.js** `>=24.10.0` (ou `^22.22.1` — consulte `.nvmrc`)
- **Yarn**

### Instalação

```bash
# Clone o repositório
git clone https://github.com/ialexanderbrito/ranking.git
cd ranking

# Use a versão recomendada do Node.js
nvm use

# Instale as dependências
yarn install

# Inicie o servidor de desenvolvimento
yarn dev
```

Acesse [http://localhost:5173](http://localhost:5173).

> **Modo Demo Local:** sem configurar as variáveis do Firebase, o jogo funciona normalmente em modo local com bots.

## Configuração do Firebase (Multiplayer Online)

Para habilitar salas multiplayer em tempo real:

1. Crie um projeto no [Firebase Console](https://console.firebase.google.com/).
2. Ative **Authentication** com o provedor **Anônimo** (_Anonymous_).
3. Crie um banco **Cloud Firestore**.
4. Copie o arquivo de exemplo e preencha suas credenciais:

```bash
cp .env.example .env.local
```

### Variáveis de ambiente

| Variável                             | Obrigatória | Descrição                                                                           |
| ------------------------------------ | ----------- | ----------------------------------------------------------------------------------- |
| `VITE_FIREBASE_API_KEY`              | Sim         | API Key do app web Firebase                                                         |
| `VITE_FIREBASE_AUTH_DOMAIN`          | Sim         | Auth Domain do projeto Firebase                                                     |
| `VITE_FIREBASE_PROJECT_ID`           | Sim         | Project ID do Firebase                                                              |
| `VITE_FIREBASE_STORAGE_BUCKET`       | Sim         | Storage Bucket do Firebase                                                          |
| `VITE_FIREBASE_MESSAGING_SENDER_ID`  | Sim         | Messaging Sender ID do Firebase                                                     |
| `VITE_FIREBASE_APP_ID`               | Sim         | App ID do app web Firebase                                                          |
| `VITE_FIREBASE_RECAPTCHA_SITE_KEY`   | Opcional    | Site Key do reCAPTCHA Enterprise (ou v3) para Firebase App Check                    |
| `VITE_FIREBASE_APPCHECK_PROVIDER`    | Opcional    | Defina como `v3` apenas se usar reCAPTCHA v3 clássico (padrão: Enterprise)          |
| `VITE_FIREBASE_APPCHECK_DEBUG_TOKEN` | Opcional    | Em dev local, defina `true` ou informe o debug token registrado no Firebase Console |

5. Publique as regras de segurança do Firestore incluídas no repositório:

```bash
firebase deploy --only firestore:rules
```

## Scripts disponíveis

| Comando             | Descrição                                                  |
| ------------------- | ---------------------------------------------------------- |
| `yarn dev`          | Inicia o servidor de desenvolvimento Vite                  |
| `yarn build`        | Executa `type-check` e gera o build de produção em `dist/` |
| `yarn preview`      | Pré-visualiza localmente o build de produção               |
| `yarn type-check`   | Executa a checagem de tipos TypeScript (`tsc --noEmit`)    |
| `yarn lint`         | Executa o ESLint 10 em todo o projeto (`--max-warnings=0`) |
| `yarn lint:fix`     | Executa o ESLint com correção automática                   |
| `yarn format`       | Formata todos os arquivos suportados com Prettier 3        |
| `yarn format:check` | Verifica a formatação sem alterar arquivos                 |
| `yarn validate`     | Executa `type-check`, `lint` e `format:check` em sequência |
| `yarn commit`       | Cria um commit guiado seguindo Conventional Commits        |

## Estrutura do projeto

```text
.
├── public/                     # Ícones SVG e assets estáticos do PWA
├── src/
│   ├── components/
│   │   ├── GameTable.tsx           # Mesa principal (ranking, palpites, revelação e fim)
│   │   ├── HomeScreen.tsx          # Tela inicial (criar ou entrar em sala)
│   │   ├── InviteScreen.tsx        # Tela de convite direto (/r/:code)
│   │   ├── LobbyScreen.tsx         # Lobby da sala, QR Code, bots e configurações
│   │   ├── LoadingScreen.tsx       # Overlay de carregamento
│   │   ├── NotFoundScreen.tsx      # Página 404
│   │   ├── PartyBackground.tsx     # Fundo temático animado
│   │   ├── RankingLogo.tsx         # Logotipo do jogo
│   │   ├── RankingOrderBuilder.tsx # Montador da ordem de 1º a 5º
│   │   └── ThemeCardView.tsx       # Carta visual de tema
│   ├── data/
│   │   └── decks.ts                # Baralhos temáticos e metadados do pódio
│   ├── hooks/
│   │   └── useGameRoom.ts          # Estado da sala, sincronização Firestore e modo demo
│   ├── lib/
│   │   ├── firebase.ts             # Inicialização Firebase, Auth Anônimo e App Check
│   │   ├── gameEngine.ts           # Sorteio de cartas, pontuação, bots e selos de sintonia
│   │   └── soundEffects.ts         # Efeitos sonoros do jogo
│   ├── types/
│   │   └── game.ts                 # Tipagens de sala, rodadas, jogadores e cartas
│   ├── App.tsx                     # Roteamento e composição das telas
│   ├── index.css                   # Tokens e estilos globais (Tailwind CSS v4)
│   └── main.tsx                    # Entrypoint da aplicação
├── firebase.json               # Configuração de Firestore e Firebase Hosting (CSP + SPA)
├── firestore.rules             # Regras de segurança do Cloud Firestore
├── vercel.json                 # Rewrite SPA para deploy na Vercel
└── vite.config.ts              # Configuração Vite 8 + Tailwind CSS v4 + PWA
```

## Deploy

O projeto já inclui configuração pronta para **Firebase Hosting** e **Vercel**:

- **Firebase Hosting:**
  ```bash
  yarn build
  firebase deploy
  ```
- **Vercel:** conecte o repositório, configure as variáveis `VITE_FIREBASE_*` no painel do projeto e o `vercel.json` cuidará automaticamente dos rewrites de SPA (`/r/:code`).

## Contribuição

1. Faça um fork e crie uma branch a partir da `main`.
2. Antes de abrir o PR, garanta que todas as verificações passem:
   ```bash
   yarn validate
   ```
3. Utilize [Conventional Commits](https://www.conventionalcommits.org/) (você pode rodar `yarn commit` para usar o assistente interativo).
