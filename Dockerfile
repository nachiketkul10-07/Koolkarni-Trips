FROM node:22-slim

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY frontend/package.json frontend/package-lock.json ./frontend/
RUN cd frontend && npm ci --include=dev

COPY . .
RUN cd frontend && npm run build && rm -rf node_modules

ENV NODE_ENV=production
EXPOSE 5000

CMD ["npm", "start"]
