FROM node:25-alpine

WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
CMD ["npx", "ts-node", "esp32.ts"]
#CMD ["npm", "run", "dev:esp32"]