FROM debian:bookworm-slim

RUN apt-get update && apt-get install -y curl ca-certificates && rm -rf /var/lib/apt/lists/*

# Download latest Obscura Linux x86_64 release (includes obscura + obscura-worker)
RUN curl -LO https://github.com/h4ckf0r0day/obscura/releases/latest/download/obscura-x86_64-linux.tar.gz \
    && tar xzf obscura-x86_64-linux.tar.gz -C /usr/local/bin/ \
    && rm obscura-x86_64-linux.tar.gz \
    && chmod +x /usr/local/bin/obscura /usr/local/bin/obscura-worker

# Render uses $PORT (default 10000). Obscura enforces OBSCURA_MCP_TOKEN automatically on 0.0.0.0
CMD sh -c "obscura --stealth mcp --http --host 0.0.0.0 --port ${PORT:-10000}"