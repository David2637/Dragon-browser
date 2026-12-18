# Dragon Themes API on Cloudflare

This service replaces the prototype Express/JSON-file marketplace backend with Cloudflare Workers, D1 and R2.

## What it does

- Keeps approved theme metadata in D1 and theme-pack JSON files in private R2 storage.
- Accepts the same `GET /api/packs`, `GET /api/packs/:id` and `POST /api/packs` routes used by the Dragon Themes website.
- Holds every new upload as **pending** until an administrator approves it.
- Limits uploads to 8 MB per pack, 2 MB per media item and 3 uploads per IP per hour.
- Restricts browser requests to the published Dragon Browser website and local development origins.
- Does not expose the R2 bucket publicly.

## One-time Cloudflare setup

1. Create or sign in to a Cloudflare account.
2. In Cloudflare, create an API token with **Workers Scripts: Edit**, **D1: Edit**, and **R2 Storage: Edit** permissions for the account. Do not share the token in chat.
3. In the GitHub repository, open **Settings → Secrets and variables → Actions** and add:
   - `CLOUDFLARE_API_TOKEN`
   - `CLOUDFLARE_ACCOUNT_ID`
4. The deployment workflow uses Wrangler's resource provisioning from `wrangler.jsonc` to create the D1 database and R2 bucket on first deployment. If Cloudflare asks you to enable R2, enable it in the dashboard first.
5. Open **Settings → Secrets and variables → Actions** again and add a third secret named `DRAGON_THEMES_ADMIN_TOKEN` with a long, randomly generated value. This is the moderation password; keep it private.
6. In Cloudflare, open **Workers & Pages → dragon-themes-api → Settings → Variables and Secrets** and add `ADMIN_TOKEN` as a secret with the exact same value. This secret is not needed by the public website.

After the GitHub Actions deployment succeeds, the API address will be:

`https://dragon-themes-api.<your-cloudflare-subdomain>.workers.dev`

Open `/health` to check it. Enter that full base address in the Marketplace server URL field on the Dragon Themes website.

## Moderation

New submissions do not appear in the public library until approved. Use the API from a trusted administrator device:

- List pending uploads: `GET /api/admin/pending`
- Approve: `POST /api/admin/packs/ID/approve`
- Reject: `POST /api/admin/packs/ID/reject`

Send the header `Authorization: Bearer YOUR_ADMIN_TOKEN` with each request. Never put this token in the public website, browser app, source code, or a public GitHub file. A small admin screen can be added later; for now these routes are intended for a trusted administrator tool.

## Important notes

- GitHub Actions needs the two Cloudflare GitHub secrets before the deployment workflow can succeed.
- The Worker needs its `ADMIN_TOKEN` secret set in Cloudflare before moderation routes can be used.
- The existing Express server remains in the repository for local development and is not used by this Cloudflare deployment.
- Review uploads before approval. The API validates file types and sizes, but moderation is still necessary.
