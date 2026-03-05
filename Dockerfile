# vite Frontend Dockerfile
FROM node:20-alpine AS base

# install dependencies
FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci

# build the application
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# build for production
RUN npm run build

# production image - serve with a lightweight server
FROM nginx:alpine AS runner

# copy custom nginx config
COPY nginx.conf /etc/nginx/conf.d/default.conf

# copy built assets from builder
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 3000

CMD ["nginx", "-g", "daemon off;"]
