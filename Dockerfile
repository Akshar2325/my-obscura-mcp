FROM debian:bookworm-slim

RUN apt-get update && apt-get install -y curl ca-certificates caddy && rm -rf /var/lib/apt/lists/*

# Changing OBSCURA_VERSION automatically busts Docker's layer cache on Render
ARG OBSCURA_VERSION=v0.2.8
RUN curl -LO https://github.com/h4ckf0r0day/obscura/releases/download/${OBSCURA_VERSION}/obscura-x86_64-linux.tar.gz \
    && tar xzf obscura-x86_64-linux.tar.gz -C /usr/local/bin/ \
    && rm obscura-x86_64-linux.tar.gz \
    && chmod +x /usr/local/bin/obscura /usr/local/bin/obscura-worker

COPY Caddyfile /etc/caddy/Caddyfile

# Caddy binds to Render's $PORT; Obscura binds on 0.0.0.0:8000 so it enforces OBSCURA_MCP_TOKEN
CMD sh -c "caddy start --config /etc/caddy/Caddyfile && obscura --stealth mcp --http --host 0.0.0.0 --port 8000"