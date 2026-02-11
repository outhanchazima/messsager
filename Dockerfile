# Use official Bun image
FROM oven/bun:1 AS base
WORKDIR /app

# Install dependencies
FROM base AS deps
COPY package.json bun.lockb* ./
RUN bun install

# Build the frontend
FROM deps AS build
COPY . .
RUN bun run build

# Production runtime
FROM base AS runtime
WORKDIR /app

# Copy dependencies
COPY --from=deps /app/node_modules ./node_modules

# Copy source and built assets
COPY --from=build /app/src ./src
COPY --from=build /app/dist ./dist
COPY package.json ./

# Create directory for persistent WhatsApp auth
RUN mkdir -p /app/auth_info_baileys

# Expose port
ENV PORT=3000
EXPOSE 3000

# Start the application
CMD ["bun", "run", "start"]
