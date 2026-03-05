# next.js API Dockerfile
FROM node:20-alpine AS base

# install dependencies only when needed
FROM base AS deps
WORKDIR /app

# install dependencies based on the preferred package manager
COPY package.json package-lock.json* ./
RUN npm ci

# rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# build the application
RUN npm run build

# production image, copy all the files and run next
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production

# create a non-root user
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# copy the built application
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# copy public folder if it exists (optional for API-only server)
RUN mkdir -p ./public

USER nextjs

EXPOSE 3001

ENV PORT=3001
ENV HOSTNAME="0.0.0.0"

CMD ["node", "server.js"]
