# Deployment notes

**Current public demo:** https://switchyard-kanban.socialkestrel64.chatgpt.site (Cloudflare-backed ChatGPT Sites). The steps below are an alternative for deploying your own Worker and D1 database.

This project is configured for Cloudflare Workers static assets with a D1 database. The frontend and API stay on the same origin and board changes survive Worker restarts. This workflow does not require connecting GitHub. Cloudflare provides [Workers Free](https://developers.cloudflare.com/workers/platform/pricing/) and [D1 Free](https://developers.cloudflare.com/d1/platform/pricing/) usage quotas. Use the free tiers and verify the account screen is not requesting a payment method before proceeding.

## Local Cloudflare verification (no account)

From the project folder run:

    npx wrangler@4.175.0 d1 migrations apply switchyard --local
    npx wrangler@4.175.0 dev --port 8787

Visit http://127.0.0.1:8787. The placeholder D1 ID in the provided config is for this local workflow only. Do not publish with the placeholder. The standalone Node server described in the main README does not require Wrangler.

## Publish to a free Worker after review

1. Sign in to your Cloudflare account with Workers Free enabled:

       npx wrangler@4.175.0 login

2. Create a database and copy the returned database ID:

       npx wrangler@4.175.0 d1 create switchyard

3. Replace only the placeholder database ID in wrangler.jsonc. If the CLI asks to configure a workers.dev subdomain, select your intended one. Do not store authentication tokens in the repo.
4. Apply the schema and deploy:

       npx wrangler@4.175.0 d1 migrations apply switchyard --remote
       npx wrangler@4.175.0 deploy

5. Open the returned HTTPS URL in an incognito browser. Create and move a card, refresh to verify persistence, then join as a Viewer from a different browser. Confirm the link works without signing in to Cloudflare.
6. Inspect provider quotas for the deployment and keep it on the free plan. The public instance has no external API keys or services. For extended public use, add abuse controls and a workspace removal/retention policy.

## What to commit
Commit the application, docs, and tests. Do not commit .data, .wrangler, environment files or any session data. A Cloudflare D1 binding ID is a configuration identifier, not an authentication secret. Do not publish a populated local workspace database.
