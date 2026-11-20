# WebGenAI: AI Website Builder

Describe a website in plain English and WebGenAI builds a complete, responsive, single-file site.
You can refine it by chatting with the AI, edit the code directly, and publish it to a public link anyone can open.

## Features

- **Google sign-in.** Firebase Auth on the client. The ID token is verified on the server with `firebase-admin`, and the session is an httpOnly JWT cookie that survives refreshes.
- **AI generation.** A prompt becomes a full multi-section HTML/CSS/JS site via OpenRouter (DeepSeek by default, configurable). Typical time is 30–90 seconds.
- **Editor.**
  - Live sandboxed preview.
  - Chat with the AI to request changes. Recent conversation history is used as context.
  - Monaco code editor with save and discard.
  - Full-screen preview.
- **One-click deploy.** Publishes the site at `/site/:slug`, a public page anyone can open without logging in.
- **Dashboard.** Lists your sites with previews. Deploy, copy the share link, open, or delete each one.
- **Abuse protection.**
  - Per-user daily generation and edit caps.
  - `express-rate-limit` on AI and auth endpoints.
  - Prompt length cap and request body size limit.
- **Safe previews.** AI-generated HTML runs in `<iframe sandbox="allow-scripts allow-forms">`, isolated from the app's origin.

## Tech stack

| Layer | Tech |
| --- | --- |
| Client | React 19, Vite, Tailwind CSS v4, Redux Toolkit, React Router 7, Motion, Monaco Editor, Firebase Auth |
| Server | Node.js, Express 5, Mongoose, JSON Web Tokens, firebase-admin, express-rate-limit |
| AI | OpenRouter Chat Completions (default `deepseek/deepseek-chat-v3-0324`) |
| Data | MongoDB Atlas |
| Hosting | Vercel (client), Render (API) |

## Project structure

```
client/                 React app (Vercel root)
  src/config.js         API URL + iframe sandbox settings
  src/lib/api.js        axios instance + error helper
  src/components/       ProtectedRoute, loaders
  src/Pages/            Home, Generate, Editor, Dashboard, LiveSite, NotFound
  vercel.json           SPA rewrite
server/                 Express API (Render root)
  index.js              app setup, CORS, health, error handler
  config/               db, OpenRouter client, firebase-admin
  controllers/          auth, user, website
  middleware/           isAuth, rate limits
  utils/                extractJson (robust AI output parsing), quota
```

## Local setup

**Prerequisites:**
- Node.js 20 or newer.
- A MongoDB database: Atlas with your IP allowed, or a local `mongod`.
- An OpenRouter API key.
- A Firebase project with Google sign-in enabled.

```bash
git clone https://github.com/<you>/GenWebAI.git
cd GenWebAI

# API
cd server
cp .env.example .env      # fill in MONGODB_URL, JWT_SECRET, OPENROUTER_API_KEY, FIREBASE_PROJECT_ID
npm install
npm run dev               # http://localhost:8000  (check /api/health)

# Client (new terminal)
cd client
cp .env.example .env      # fill in VITE_FIREBASE_* values; VITE_SERVER_URL=http://localhost:8000
npm install
npm run dev               # http://localhost:5173
```

Other scripts: `npm run build` and `npm run lint` in `client/`.

## API

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | none | Health check |
| POST | `/api/auth/google` | none | Exchange a Firebase ID token for a session cookie |
| POST | `/api/auth/logout` | none | Clear the session cookie |
| GET | `/api/user/me` | cookie | Current user and remaining daily usage |
| POST | `/api/website/generate` | cookie | Generate a site from `{ prompt }` |
| POST | `/api/website/update/:id` | cookie | AI edit with `{ prompt }` |
| PUT | `/api/website/save/:id` | cookie | Save manually edited `{ code }` |
| GET | `/api/website/get-all` | cookie | List my sites |
| GET | `/api/website/get-by-id/:id` | cookie | One site with its conversation |
| POST | `/api/website/deploy/:id` | cookie | Publish and get the public URL |
| DELETE | `/api/website/delete/:id` | cookie | Delete a site |
| GET | `/api/website/get-by-slug/:slug` | none | Public deployed site (title and HTML only) |

## Deployment

See **[DEPLOY.md](DEPLOY.md)** for step-by-step MongoDB Atlas, Render, Vercel and Firebase setup.
