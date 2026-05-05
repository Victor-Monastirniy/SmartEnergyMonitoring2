FROM node:25-alpine

WORKDIR /app

# Копіюємо залежності та встановлюємо їх
COPY package*.json ./
RUN npm install

# Копіюємо решту файлів
COPY . .

# Запускаємо сервер розробки
CMD ["npm", "run", "dev", "--", "--host"]