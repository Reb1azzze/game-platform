# 🃏 Game Platform — Durak Online

Мультиплеерная игровая платформа с реализацией карточной игры "Дурак".

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-61DAFB?logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Socket.io](https://img.shields.io/badge/Socket.io-010101?logo=socket.io&logoColor=white)

## 🎮 Особенности

- 🃏 Игра "Дурак" (классический и переводной режимы)
- 👥 Мультиплеер 2-6 игроков в реальном времени
- 📱 Адаптивный дизайн (desktop + mobile)
- 🌐 Работа по локальной сети
- 🏆 Рейтинговая система и уровни
- 📜 История партий и статистика
- ⏱️ Таймер хода с автопроигрышем

## 🛠 Технологический стек

**Backend:**
- Node.js + Express
- Socket.io (real-time)
- TypeScript
- PostgreSQL + Prisma ORM
- Jest (тесты)

**Frontend:**
- React + Vite
- TypeScript
- Tailwind CSS
- Axios + Socket.io-client

## 🚀 Запуск

### Требования
- Node.js 18+
- PostgreSQL 16+

### Backend
\```bash
cd server
cp .env.example .env  # заполни настройки БД
npm install
npx prisma migrate deploy
npm run dev
\```

### Frontend
\```bash
cd client
npm install
npm run dev -- --host
\```

Открой http://localhost:5173, для игры с телефона используй сетевой адрес из консоли Vite.

## 📄 Лицензия

MIT
