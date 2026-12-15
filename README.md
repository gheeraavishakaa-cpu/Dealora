# Dealora

Pakistani brand deal discovery showcase with an autonomous GitHub Actions AI pipeline.

## Automated AI Deal Pipeline

The workflow in `.github/workflows/deal-pipeline.yml` runs every 6 hours (and can also be triggered manually via **Actions -> Dealora AI Deal Pipeline -> Run workflow**):

1. **Autonomous Research**: `scripts/deal_pipeline.py` discovers active sales and discounts across Pakistani brands (Limelight, Beechtree, Stylo, Servis, edenrobe, Generation, Bata, Sapphire, Nishat Linen, Bonanza Satrangi, Outfitters, etc.) plus live PK retail sale news, and uses Gemini AI to curate diverse offers.
2. **Two-Layer Verification**:
   - **Deterministic Gate**: Validates official HTTPS brand domain allowlist, in-stock status, exact PKR price math (`10%–90%` discount), live HTTP `200` product verification, and image URL verification.
   - **AI Verification Gate**: Gemini inspects each deal and its live storefront evidence and rejects inconsistent or questionable offers before publishing.
3. **Auto-Publish & Deploy**: When new or updated verified offers are found, the pipeline updates `data/deals.json`, `data/verification-report.json`, and `index.html`, commits them to `main`, and automatically deploys the updated site to GitHub Pages.

## Repository Setup

1. Go to **Settings -> Secrets and variables -> Actions** and add a repository secret named `GEMINI_API_KEY`.
2. Go to **Settings -> Pages** and set **Source** to **GitHub Actions**.

## Local Tests

```bash
python -m unittest discover -s tests -v
```
