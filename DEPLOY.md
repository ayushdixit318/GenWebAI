# Deploying WebGenAI

Production layout:

| Part     | Host              | Example URL                          |
| -------- | ----------------- | ------------------------------------ |
| Client   | Vercel            | `https://webgenai.vercel.app`        |
| API      | Render            | `https://webgenai-api.onrender.com`  |
| Database | MongoDB Atlas     | `mongodb+srv://…`                    |
| Auth     | Firebase (Google) | `<project-id>.firebaseapp.com`       |

Deploy in this order: **Atlas → Firebase service account → Render → Vercel → back to Render (FRONTEND_URL) → Firebase authorized domains.**

---

## 1. MongoDB Atlas

1. Sign in at <https://cloud.mongodb.com>, then create a project and a free **M0** cluster.
2. **Database Access → Add New Database User**: choose password auth and the role *Read and write to any database*. Save the username and password.
3. **Network Access → Add IP Address → Allow Access from Anywhere** (`0.0.0.0/0`), then **Confirm**.
   Render's free tier has no fixed outbound IP, so this is required. Access is still protected by the user and password.
   For local development, also click **Add Current IP Address**.
4. **Database → Connect → Drivers** and copy the connection string. Replace `<password>` and add a database name before the `?`:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/webgenai?retryWrites=true&w=majority`
   URL-encode special characters in the password (`@` → `%40`, etc.).

## 2. Firebase Admin service account (server-side token verification)

The API verifies the Google sign-in **ID token** with `firebase-admin`, so a user can't claim someone else's email.

1. Firebase Console → your project → ⚙️ **Project settings → Service accounts**.
2. Click **Generate new private key → Generate key**. A JSON file downloads. **Never commit it** (it is gitignored).
3. From the JSON, copy these values into Render env vars:
   - `project_id` → `FIREBASE_PROJECT_ID`
   - `client_email` → `FIREBASE_CLIENT_EMAIL`
   - `private_key` → `FIREBASE_PRIVATE_KEY`: paste the whole value including `-----BEGIN PRIVATE KEY-----`. Either form works: literal `\n` sequences or real newlines.
4. Delete the downloaded JSON once the values are stored.

> Verifying ID tokens only needs `FIREBASE_PROJECT_ID`, so local development works with that alone. Set all three in production anyway.

## 3. Render (API)

1. <https://dashboard.render.com> → **New → Web Service** → connect the GitHub repo.
2. Settings:
   - **Root Directory:** `server`
   - **Runtime:** Node
   - **Build Command:** `npm ci`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health` (under *Advanced*)
   - **Instance type:** Free is fine for a showcase. It sleeps after 15 minutes idle, so the first request can take about 50 seconds.
3. **Environment** variables (see `server/.env.example`):

   | Key | Value |
   | --- | --- |
   | `NODE_ENV` | `production` |
   | `MONGODB_URL` | Atlas string from step 1 |
   | `JWT_SECRET` | output of `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
   | `OPENROUTER_API_KEY` | from <https://openrouter.ai/keys> |
   | `OPENROUTER_MODEL` | optional, default `deepseek/deepseek-chat-v3-0324` |
   | `FRONTEND_URL` | your Vercel URL, e.g. `https://webgenai.vercel.app` (placeholder until step 4) |
   | `FIREBASE_PROJECT_ID` / `FIREBASE_CLIENT_EMAIL` / `FIREBASE_PRIVATE_KEY` | from step 2 |
   | `DAILY_GENERATION_LIMIT` | optional, default `10` |

   Don't set `PORT`; Render provides it.
4. Deploy, then open `https://<service>.onrender.com/api/health`. It should return `{"status":"ok",…}`.

## 4. Vercel (client)

1. <https://vercel.com/new> → import the repo.
2. **Root Directory:** `client`. Framework preset **Vite** (build `npm run build`, output `dist`) is detected automatically.
3. **Environment Variables** (see `client/.env.example`):
   - `VITE_SERVER_URL` = `https://<service>.onrender.com` (no trailing slash)
   - `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_MEASUREMENT_ID`: copy these from Firebase Console → Project settings → General → Your apps → Web app.
4. Deploy. `client/vercel.json` rewrites every path to `index.html`, so a refresh on `/editor/:id` or `/site/:slug` doesn't 404.

> Vite bakes env vars in at **build time**. After changing one in Vercel, use **Deployments → ⋯ → Redeploy**.

## 5. Connect the two

1. Render → Environment: set `FRONTEND_URL` to the exact Vercel origin, e.g. `https://webgenai.vercel.app`.
   To allow several origins (custom domain, local dev), use a comma-separated list. The **first** entry is used to build public `/site/:slug` links.
2. Render redeploys automatically after you save.

## 6. Firebase authorized domains

Firebase Console → **Authentication → Settings → Authorized domains → Add domain**, then add:

- `webgenai.vercel.app` (your Vercel domain, without `https://`)
- any custom domain you attach later
- `localhost` (usually present by default)

Without this, Google sign-in fails with `auth/unauthorized-domain`.

Also check **Authentication → Sign-in method → Google** is **Enabled**.

## 7. Smoke test

1. Open the Vercel URL → **Get Started** → sign in with Google.
2. Refresh. You should still be signed in, because the session cookie survived.
3. Generate a site (30–90 s) → you land on `/editor/:id`. Ask the AI for a change, then edit and save code.
4. Click **Deploy** → copy the link → open it in an incognito window. It loads without logging in.
5. Dashboard lists the site → delete works → Logout works.

---

## Cookies across domains (Safari / strict privacy browsers)

With the client on `*.vercel.app` and the API on `*.onrender.com`, the session cookie is a **third-party cookie**
(`SameSite=None; Secure`, set automatically when `NODE_ENV=production`). Chrome, Edge and Firefox accept it.
**Safari and browsers that block third-party cookies won't keep the session**: sign-in appears to succeed, but you are logged out on refresh.

Optional fix: proxy the API through Vercel so the cookie becomes first-party.

1. In `client/vercel.json`, add an `/api` rewrite **before** the SPA rewrite:
   ```json
   {
     "rewrites": [
       { "source": "/api/(.*)", "destination": "https://<service>.onrender.com/api/$1" },
       { "source": "/(.*)", "destination": "/index.html" }
     ]
   }
   ```
2. Vercel: set `VITE_SERVER_URL` to an **empty value**, so the client calls `/api/...` on its own origin. Redeploy.
3. Render: set `TRUST_PROXY=2`, so rate limits see the real client IP behind both proxies.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Render log: `Missing required environment variables` | Add the listed vars on Render. |
| Render log: `Failed to connect to MongoDB` | Atlas Network Access must include `0.0.0.0/0`; check user/password/URL encoding. |
| Browser: CORS error | `FRONTEND_URL` must exactly match the Vercel origin (scheme, no trailing slash). |
| Logged out after refresh | `NODE_ENV=production` on Render, or use the Vercel proxy above (Safari). |
| `Google sign-in could not be verified` | `FIREBASE_PROJECT_ID` on Render must match `VITE_FIREBASE_PROJECT_ID`. |
| `auth/unauthorized-domain` | Add the domain in Firebase → Authentication → Authorized domains. |
| Generation fails: "AI service is misconfigured/out of credits" | Check the OpenRouter key and balance. |
