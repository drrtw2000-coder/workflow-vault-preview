# Workflow Vault — Public Preview

This repository hosts the static public preview page for **Workflow Vault: 12 n8n workflow templates + 4 Make recipes for ops automation**.

Canonical live URL: https://drrtw2000-coder.github.io/workflow-vault-preview/

## Files

- `index.html` — full catalogue of the 12 n8n templates and 4 Make recipes, three short JSON excerpts, pack contents, license status and honest limits. Carries canonical/Open Graph/Twitter metadata and one inert `application/ld+json` Product + Offer block.
- `style.css` — all styling. System fonts only; no scripts, images, web fonts or external requests.
- `n8n-prove-receipts.json` — live Docker `n8nio/n8n` 3.7.4 import/list receipt: 12/12 templates imported and listed; attestation `f66247bc762ebecd16596830035d3b0c643a00821df46e3a1a499e4447f6b2bf`.
- `robots.txt` — allows crawlers and points to the canonical sitemap.
- `sitemap.xml` — lists only the canonical live preview URL.
- `llms.txt` — plain-text summary of price, contents, instant Polar File Download delivery, free import receipt, support, refund status and honest limits. No checkout links or private offers.
- `verify.mjs` — offline self-check (`node verify.mjs`): metadata, JSON-LD, files, links and public-safety scans (no local paths, private offers, non-example emails, or invisible characters).
- `.nojekyll` — serve files as-is on GitHub Pages.

## Status

- **Live Polar checkout link.** Price is **$25 USD one-time** via `https://buy.polar.sh/polar_cl_afw6ItouIQ6AsVPd6JznJ77lMExwsmYxOFGum1QXEJ6` (visible buy link/button on the page, opens in a new tab). **Instant delivery:** after checkout, the 79,761-byte ZIP is available as a Polar File Download benefit on the order confirmation / customer portal; if anything goes wrong, reply to the Polar receipt or open an issue at `https://github.com/drrtw2000-coder/nonpagebench-store/issues` with your order ID and we will help resolve it. Checkout runs on Polar; this preview page itself takes no payment and does not host the paid ZIP, and its sample JSON/ZIP contents are preview-only.
- **License:** Workflow Vault Commercial License v1.0 applies to the purchased pack (internal use and client projects allowed; no resale or redistribution). This preview page does not grant a license.
- **Honest limits:** all n8n templates are structurally validated JSON, **not executed against a live n8n instance — test after import**. Make recipes are written instructions, **not importable `.blueprint` files**. No credentials, API keys or real webhook IDs are included.
- **Paid pack boundary:** the paid ZIP is not included in this repository and is not downloadable from this preview page.
- No reviews, buyer counts or income claims are shown. Not affiliated with or endorsed by n8n or Make.

- **Live import proof:** `n8n-prove-receipts.json` records real Docker `n8nio/n8n` 3.7.4 import/list: 12/12 templates imported and listed; attestation `f66247bc762ebecd16596830035d3b0c643a00821df46e3a1a499e4447f6b2bf`. Importability only — nodes were not executed end-to-end against third-party services and no credentials are included.
