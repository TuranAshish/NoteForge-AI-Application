# NoteForge AI — Vercel Edition

A React + Vite study-notes generator built for Node.js 24 and npm 11.

## What changed

- No Express server
- No `/api` folder
- No Ollama installation
- No `.env` file
- No developer API key
- Ready for static deployment on Vercel

The app uses OpenAI models through Puter.js. On first use, the visitor signs in to Puter. Puter's user-pays model means AI usage belongs to the signed-in visitor rather than the website developer.

## Local setup

```bash
npm install
npm run dev
```

Open the local URL shown in Terminal, normally `http://localhost:5173`.

## Build test

```bash
npm run build
```

## Vercel

Import the GitHub repository into Vercel. Vercel should detect Vite automatically.

- Build command: `npm run build`
- Output directory: `dist`
- Node.js version: `24.x`
- Environment variables: none
