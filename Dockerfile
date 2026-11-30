FROM node:20-bookworm-slim

ENV NODE_ENV=production
ENV PORT=8080

WORKDIR /app

# ffmpeg enables media and sticker features when the optional package is unavailable.
RUN apt-get update \
  && apt-get install -y --no-install-recommends ffmpeg ca-certificates \
  && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm install --omit=dev --legacy-peer-deps --no-audit --no-fund

COPY . .

RUN mkdir -p /app/data /app/sessions

EXPOSE 8080

CMD ["npm", "start"]
