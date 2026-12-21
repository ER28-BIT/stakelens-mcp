FROM node:24-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --omit=dev --no-fund --no-audit
COPY cli.mjs stakelens.mjs combined.mjs decision.mjs public.mjs directory.json ./
USER node
ENTRYPOINT ["node","cli.mjs"]
