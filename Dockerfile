
FROM node:20-alpine AS deps

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci


FROM node:20-alpine AS builder

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules

COPY package.json package-lock.json ./
COPY apps/web ./apps/web

ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID

ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_GOOGLE_CLIENT_ID=$NEXT_PUBLIC_GOOGLE_CLIENT_ID

WORKDIR /app/apps/web

RUN npm run build


FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 nextjs

# Next.js standalone output
COPY --from=builder --chown=nextjs:nodejs \
    /app/apps/web/.next/standalone \
    /app/apps/web/.next/standalone

# Static assets MUST be inside the standalone application
COPY --from=builder --chown=nextjs:nodejs \
    /app/apps/web/.next/static \
    /app/apps/web/.next/standalone/apps/web/.next/static

# Public directory
COPY --from=builder --chown=nextjs:nodejs \
    /app/apps/web/public \
    /app/apps/web/.next/standalone/apps/web/public

USER nextjs

WORKDIR /app/apps/web/.next/standalone/apps/web

EXPOSE 3000

CMD ["node", "server.js"]
