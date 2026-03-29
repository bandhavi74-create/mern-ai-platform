# MERN AI Platform

A production-grade, full-stack AI platform built with the MERN stack across three milestones.

## Milestones

| Week | Milestone | Key Deliverable |
|------|-----------|-----------------|
| Week 1 | Authentication & Authorization | JWT, RBAC, Google OAuth, Admin Dashboard |
| Week 2 | Intelligent Chat + RAG | File Upload, Embeddings, Vector Search, GPT-4o |
| Week 3 | Image Generation | DALL-E 3, Gallery, Prompt History, Cost Tracking |

## Project Structure

```
mern-ai-platform/
├── client/          # Vite + React 18 + Tailwind CSS frontend
└── server/          # Node.js + Express + MongoDB backend
```

## Prerequisites

- Node.js 18+
- MongoDB Atlas account (with Vector Search enabled for Week 2)
- Google Cloud project with OAuth 2.0 credentials (Week 1)
- OpenAI API key (Week 2 & 3)
- Mailtrap account (email dev testing)

## Setup

### 1. Clone and install

```bash
# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### 2. Configure environment variables

```bash
# Copy and fill in server env
cp server/.env.example server/.env

# Copy and fill in client env
cp client/.env.example client/.env
```

See `server/.env.example` for all required variables with descriptions.

### 3. Seed admin user

```bash
cd server
npm run seed
```

### 4. Run development servers

```bash
# Terminal 1 — Backend (port 5000)
cd server
npm run dev

# Terminal 2 — Frontend (port 5173)
cd client
npm run dev
```

## API Summary

Full API reference is in `MERN_AI_Platform_Project.md`.

Base URL: `http://localhost:5000/api`

- `/auth/*` — Authentication (register, login, OTP, OAuth, refresh, logout)
- `/users/*` — User profile management (protected)
- `/admin/*` — Admin user management and analytics (admin only)
- `/chat/*` — Chat threads and messages (Week 2)
- `/files/*` — File upload and processing (Week 2, admin upload)
- `/analysis/*` — Excel/CSV data analysis (Week 2)
- `/images/*` — DALL-E 3 image generation and gallery (Week 3)

## Security

- bcrypt password hashing (12+ rounds)
- JWT via httpOnly cookies (access: 24h, refresh: 7d)
- Helmet.js security headers
- CORS restricted to frontend origin
- Rate limiting on auth endpoints (10 req / 15 min)
- Input validation via express-validator

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server with nodemon |
| `npm run start` | Start production server |
| `npm run seed` | Create first admin user |
| `npm run test` | Run test suite |
