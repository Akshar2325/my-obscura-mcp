# Obscura MCP Server (Render & Hugging Face)

Self-hosted [Obscura](https://github.com/h4ckf0r0day/obscura) headless browser MCP server with built-in stealth mode, Bearer token authentication, a public `/health` endpoint for keep-alive pings, and automated bi-weekly updates.

**Documentation:** https://obscura-agent-browser.aksharbhesaniya.com

## Repository Files

- **`Dockerfile`** — Installs Caddy and the pinned Obscura Linux binary (`ARG OBSCURA_VERSION`).
- **`Caddyfile`** — Serves `/health` publicly (`200 OK`) and proxies `/mcp` to Obscura.
- **`.github/workflows/update-obscura.yml`** — Runs on the 1st and 16th of every month at 4:30 AM IST to check for new Obscura releases and trigger a rebuild.

## Setup

1. **Generate a secret token (minimum 32 characters):**
   ```bash
   openssl rand -hex 32
   ```
2. **Deploy on Render (Docker Web Service):**
   - Connect this repository with Runtime set to **Docker** and Instance Type set to **Free**.
   - Add environment variable: `OBSCURA_MCP_TOKEN=<your-32+-char-token>`.
3. **Keep Awake (Optional):**
   - Add a `GET` cron job on [cron-job.org](https://cron-job.org) pinging `https://<your-domain>/health` every **14 minutes**.

## Client Connection

- **URL:** `https://<your-domain>/mcp`
- **Header:** `Authorization: Bearer <your-32+-char-token>`
