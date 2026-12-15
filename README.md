# Dealora

Pakistani brand deal discovery showcase with an autonomous GitHub Actions AI pipeline and a Gemini 3 AI shopping assistant.

## Automated AI Deal Pipeline

The workflow in `.github/workflows/deal-pipeline.yml` runs every 6 hours (and can also be triggered manually via **Actions -> Dealora AI Deal Pipeline -> Run workflow**):

1. **Autonomous Research**: `scripts/deal_pipeline.py` discovers active sales and discounts across Pakistani brands (Limelight, Beechtree, Stylo, Servis, edenrobe, Generation, Bata, Sapphire, Nishat Linen, Bonanza Satrangi, Outfitters, etc.) plus live PK retail sale news, and uses Gemini AI to curate diverse offers.
2. **Two-Layer Verification**:
   - **Deterministic Gate**: Validates official HTTPS brand domain allowlist, in-stock status, exact PKR price math (`10%–90%` discount), live HTTP `200` product verification, and image URL verification.
   - **AI Verification Gate**: Gemini inspects each deal and its live storefront evidence and rejects inconsistent or questionable offers before publishing.
3. **Auto-Publish & Deploy**: When new or updated verified offers are found, the pipeline updates `data/deals.json`, `data/verification-report.json`, and `index.html`, commits them to `main`, and automatically deploys the updated site to GitHub Pages.

## Gemini 3 AI Chatbot & Cloudflare Worker Proxy

- Frontend widget lives in `index.html`, `style.css`, and `script.js` and calls **only** the Cloudflare Worker proxy (`CHAT_PROXY_URL` in `script.js`).
- Your Gemini API key stays strictly local in `private/` (gitignored) and as a Cloudflare Worker secret (`GEMINI_API_KEY`) — never in public code.
- Deploy the proxy from `cloudflare-worker/`:
  1. `cd cloudflare-worker && npm install`
  2. `npx wrangler login`
  3. `npx wrangler secret put GEMINI_API_KEY` (paste your key from `private/gemini-api-key.txt`)
  4. `npx wrangler deploy`
  5. Copy the printed `https://dealora-gemini-proxy.<your-subdomain>.workers.dev` URL into `CHAT_PROXY_URL` in `script.js`, commit, and push to `main`.

## Repository Setup (GitHub Pages & Actions)

1. Go to **Settings -> Secrets and variables -> Actions** and add a repository secret named `GEMINI_API_KEY`.
2. Go to **Settings -> Pages** and set **Source** to **GitHub Actions**.

## Local Tests

```bash
python -m unittest discover -s tests -v
```
