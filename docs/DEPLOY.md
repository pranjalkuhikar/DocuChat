# Deploying DocuChat (free tier, ~15 minutes)

Two services, both free:

```
Vercel  ──►  client/   (Next.js UI)          https://docuchat-xxxx.vercel.app
Render  ──►  server/   (Express + RAG API)   https://docuchat-api.onrender.com
                        ├── Cohere    (embeddings)
                        ├── Pinecone  (vectors)
                        └── Gemini    (answers)
```

Do them in this order — the client needs the API URL.

---

## 0. Get the three API keys first

| Key | Where | Free tier |
|:--|:--|:--|
| `GEMINI_API_KEY` | [aistudio.google.com/apikey](https://aistudio.google.com/apikey) | yes |
| `COHERE_API_KEY` | [dashboard.cohere.com/api-keys](https://dashboard.cohere.com/api-keys) | yes (trial) |
| `PINECONE_API_KEY` + `PINECONE_INDEX` | [app.pinecone.io](https://app.pinecone.io) → create index, **1024 dimensions**, cosine | yes (1 starter index) |

> The index **must** be 1024 dimensions — that's what `embed-english-v3.0` produces.
> A 1536-dim index will fail on upsert.

---

## 1. Render — the API

1. Render dashboard → **New → Web Service** → connect this repo.
2. Render reads `render.yaml` automatically. If it doesn't, set manually:
   - **Root Directory**: `server`
   - **Build Command**: `npm ci --legacy-peer-deps`
   - **Start Command**: `node server.js`
   - **Health Check Path**: `/api/health`
3. Add the environment variables from step 0, plus:
   - `ALLOWED_ORIGINS` → your Vercel URL (add it after step 2; comma-separate for more)
   - `DEMO_ADMIN_TOKEN` → any long random string (protects `DELETE /api/clear`)
4. Deploy, then check:

```bash
curl https://<your-api>.onrender.com/api/health
# {"status":"ok","uptime":12.3}
```

Free tier sleeps after 15 min idle, so the first request takes ~30 s. That's expected —
and it's why the README says so.

---

## 2. Vercel — the client

1. Vercel dashboard → **Add New → Project** → import this repo.
2. **Root Directory**: `client` (framework auto-detects as Next.js).
3. Environment variable:
   - `NEXT_PUBLIC_API_URL` = `https://<your-api>.onrender.com` (no trailing slash)
4. Deploy. Copy the resulting URL.

---

## 3. Close the loop

Back in Render → your service → Environment:

```
ALLOWED_ORIGINS = https://<your-vercel-app>.vercel.app
```

Redeploy. Now the API only answers your frontend.

> **Why this matters:** `server/src/app.js` used to call `cors()` with no arguments,
> and the API exposes `DELETE /api/clear`, which empties the **shared** Pinecone
> index. Publicly deployed with open CORS and no auth, one request from any browser
> wipes the demo. Both are now gated:
> - `ALLOWED_ORIGINS` restricts CORS (unset = old open behaviour, for local dev)
> - `DEMO_ADMIN_TOKEN` requires an `x-demo-token` header on `/api/clear`

---

## 4. Seed it, then screenshot it

Upload one 20–40 page PDF (a public report, a textbook chapter — something a visitor
recognises), ask two questions, and record the screen while you do it:

- 30–45 s, 1280×800, no audio needed
- `gifski --fps 12 --width 900 -o demo.gif recording.mp4` (keep it under 5 MB)
- Save as `docs/demo.gif`, embed at the top of the README

Then add the live URL to the repo's **About** box (the ⚙️ next to Description) and as
the first line of the README.

---

## Cost and limits

| | Free allowance | What hits it |
|:--|:--|:--|
| Vercel | 100 GB bandwidth | fine |
| Render | 750 h/month, sleeps when idle | first request slow (~30 s) |
| Pinecone | 1 index, 2 GB | wipe with `/api/clear` between demos |
| Cohere trial | 1000 calls/month | each upload embeds many chunks |
| Gemini | free tier rate limits | each chat message is one call |

**Keep the demo small**: one seeded PDF, and re-seed rather than leaving a huge corpus
in the index. If Cohere's trial quota runs out, uploads fail with a 429 — that's the
quota, not your code.
