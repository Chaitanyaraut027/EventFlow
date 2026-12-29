FROM node:22-alpine

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@latest --activate

COPY package.json ./
RUN pnpm install --prod

COPY prisma ./prisma
RUN pnpm prisma:generate

COPY src ./src

EXPOSE 3002

CMD ["pnpm", "start"]
