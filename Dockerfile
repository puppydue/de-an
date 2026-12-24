# Chạy bản thật trên máy chủ bất kỳ: docker compose up -d --build
FROM node:24-slim AS dung
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN DATA_MODE=demo npx next build && npm prune --omit=dev

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production DATA_MODE=that THU_MUC_DU_LIEU=/du-lieu NEXT_MANUAL_SIG_HANDLE=true
COPY --from=dung --chown=node:node /app/package.json /app/next.config.ts /app/tsconfig.json ./
COPY --from=dung --chown=node:node /app/node_modules ./node_modules
COPY --from=dung --chown=node:node /app/.next ./.next
COPY --from=dung --chown=node:node /app/public ./public
COPY --from=dung --chown=node:node /app/supabase ./supabase
# Cần cho các lệnh sao-luu, khoi-phuc, cap-mat-khau
COPY --from=dung --chown=node:node /app/src ./src
COPY --from=dung --chown=node:node /app/scripts ./scripts
RUN mkdir /du-lieu && chown node:node /du-lieu
USER node
VOLUME /du-lieu
EXPOSE 3000
HEALTHCHECK --start-period=30s CMD node -e "fetch('http://localhost:3000/api/suc-khoe').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "node_modules/next/dist/bin/next", "start"]
