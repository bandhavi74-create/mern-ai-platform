# MERN AI Platform

A full-stack AI-powered web application built with the MERN stack (MongoDB, Express, React, Node.js). It provides an intelligent chat assistant with Retrieval-Augmented Generation (RAG), AI image generation, file management, data analysis, and a complete admin panel — all secured with JWT authentication, Google OAuth, and role-based access control.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [How It Works](#how-it-works)
  - [Authentication Flow](#authentication-flow)
  - [Chat & RAG Flow](#chat--rag-flow)
  - [Image Generation Flow](#image-generation-flow)
  - [File Upload & Processing Flow](#file-upload--processing-flow)
  - [Data Analysis Flow](#data-analysis-flow)
  - [Admin Panel](#admin-panel)
- [API Reference](#api-reference)
- [Database Schemas](#database-schemas)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Running Tests](#running-tests)
- [Security](#security)

---

## Features

| Feature | Description |
|---|---|
| **JWT Authentication** | Email/password login with httpOnly cookie JWT + refresh tokens |
| **Google OAuth** | One-click Google Sign-In via Passport.js |
| **Email OTP Verification** | 6-digit OTP sent on registration; required before first login |
| **Password Reset** | Secure token-based reset flow via email |
| **AI Chat (GPT)** | Conversational AI using OpenAI GPT with persistent thread history |
| **RAG (Retrieval-Augmented Generation)** | Chat answers are grounded in uploaded documents via vector search |
| **Image Generation** | Generate images from text prompts using `gpt-image-1` with quality tiers |
| **Image Gallery** | Shared gallery showing all users' generated images with lazy thumbnail loading |
| **File Processing** | Upload PDF, DOCX, TXT, XLSX, CSV — text is extracted, chunked, and vectorised |
| **Data Analysis** | Ask natural-language questions about Excel/CSV data |
| **Admin Dashboard** | Manage users, roles, view analytics, image stats, and upload documents |
| **Role-Based Access** | `user` and `admin` roles — admin-only routes are enforced server-side |
| **Rate Limiting** | Global API rate limit + per-user image generation limit (rolling 1-hour window) |

---

## Tech Stack

### Backend
| Layer | Technology |
|---|---|
| Runtime | Node.js v18+ |
| Framework | Express.js 4 |
| Database | MongoDB Atlas via Mongoose 8 |
| Authentication | JWT (jsonwebtoken), Passport.js (local + Google OAuth 2.0) |
| AI / LLM | OpenAI SDK v6 — GPT chat, `gpt-image-1` image generation |
| Vector Search | MongoDB Atlas Vector Search (for RAG) |
| File Parsing | pdf-parse, mammoth (DOCX), xlsx, fs (TXT) |
| Email | Nodemailer + SMTP (Mailtrap for dev) |
| Security | Helmet, CORS, express-rate-limit, bcryptjs |
| Validation | express-validator |
| File Uploads | Multer (disk storage) |

### Frontend
| Layer | Technology |
|---|---|
| Framework | React 18 + Vite 5 |
| Routing | React Router DOM v6 |
| Styling | Tailwind CSS v3 |
| HTTP Client | Axios (with interceptors for token refresh) |
| Forms | React Hook Form + Yup validation |
| Markdown | react-markdown + remark-gfm + react-syntax-highlighter |
| Toasts | react-hot-toast |
| File Drop | react-dropzone |

### Testing
| Scope | Tool |
|---|---|
| Backend | Jest + Supertest |
| Frontend | Vitest + Testing Library |

---

## Project Structure

```
mern-ai-platform/
├── client/                         # React frontend
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── src/
│       ├── App.jsx                 # Route definitions
│       ├── main.jsx                # Entry point
│       ├── index.css               # Global Tailwind CSS
│       ├── components/
│       │   ├── Admin/              # AdminDashboard, Analytics, RoleManager, UserManagement, ImageStats
│       │   ├── Auth/               # LoginForm, RegisterForm, OTPVerify, ForgotPassword, ResetPassword, GoogleSignIn, ProtectedRoute
│       │   ├── Chat/               # ChatLayout, ChatWindow, ChatInput, MessageBubble, ThreadSidebar, FileAttachment
│       │   ├── Image/              # ImageGallery, ImageCard, ImagePromptInput, GeneratedImage, PromptSuggestions, PromptHistory
│       │   └── common/             # Navbar, LoadingSpinner, Unauthorized
│       ├── context/
│       │   └── AuthContext.jsx     # Global auth state (reducer pattern)
│       ├── hooks/
│       │   ├── useAuth.js          # Access AuthContext
│       │   └── useRole.js          # Role-based conditionals
│       ├── pages/                  # Page-level components (one per route)
│       ├── services/               # Axios API calls (authService, chatService, imageService, fileService, adminService, userService)
│       └── utils/
│           ├── axiosInstance.js    # Axios with auto token-refresh interceptor
│           └── constants.js        # ROUTES, ROLES, AUTH_ACTIONS
│
└── server/                         # Express backend
    ├── server.js                   # App bootstrap, middleware stack, route mounting
    ├── config/
    │   ├── database.js             # Mongoose connection
    │   ├── env.js                  # Centralised env var validation & export
    │   └── passport.js             # Passport local + Google strategies
    ├── controllers/                # Route handlers (authController, chatController, imageController, fileController, adminController, analysisController, userController)
    ├── middleware/
    │   ├── auth.js                 # `protect` — JWT verification, attaches req.user
    │   ├── roleCheck.js            # `requireRole(...roles)` — RBAC
    │   ├── rateLimiter.js          # Global + per-route rate limits
    │   └── validation.js           # express-validator rule sets
    ├── models/                     # Mongoose schemas (User, ChatThread, Message, GeneratedImage, UploadedFile, DocumentChunk)
    ├── routes/                     # Express routers (authRoutes, chatRoutes, imageRoutes, fileRoutes, adminRoutes, analysisRoutes, userRoutes)
    ├── services/                   # Business logic layer
    │   ├── authService.js          # OTP generation, token creation, password hashing
    │   ├── chatService.js          # Thread management, AI prompt building, history trimming
    │   ├── imageService.js         # gpt-image-1 generation, rate limiting, cost tracking
    │   ├── ragService.js           # MongoDB Atlas vector search, context assembly
    │   ├── embeddingService.js     # OpenAI text-embedding-ada-002 calls
    │   ├── fileProcessingService.js# Text extraction from PDF/DOCX/TXT/XLSX/CSV
    │   ├── emailService.js         # Nodemailer transporter, OTP/reset email templates
    │   └── oauthService.js         # Google OAuth user upsert logic
    ├── scripts/
    │   ├── seedAdmin.js            # Create initial admin account
    │   ├── dropUsernameIndex.js    # Migration utility
    │   └── testRag.js              # Manual RAG pipeline test
    └── uploads/                    # Temporary file storage (gitignored except .gitkeep)
```

---

## How It Works

### Authentication Flow

```
[User] → Register (email + password)
          ↓
        Server hashes password (bcryptjs, 12 rounds)
        Generates 6-digit OTP → stores hashed OTP + expiry in DB
        Sends OTP via email (Nodemailer)
          ↓
[User] → Submit OTP on /verify-email
          ↓
        Server verifies OTP, marks isEmailVerified = true
          ↓
[User] → Login (email + password)
          ↓
        Server validates credentials
        Issues accessToken (JWT, 24h) → httpOnly cookie
        Issues refreshToken (JWT, 7d)  → httpOnly cookie + stored in DB
          ↓
[Client] → All protected API calls send cookies automatically
          ↓
        `protect` middleware verifies accessToken on every request
        Attaches req.user = full User document
          ↓
        If accessToken expires → Axios interceptor calls POST /api/auth/refresh
        Server verifies refreshToken from DB → issues new accessToken cookie
```

**Google OAuth** follows the same pattern but skips OTP — the `oauthService.js` finds or creates a user by `googleId`, marks email as verified, and issues the same JWT cookies.

**Password Reset:**
```
POST /forgot-password → generates cryptographic reset token (SHA-256 hash stored in DB)
                        sends plain token in email link
POST /reset-password  → verifies plain token matches stored hash + not expired
                        updates password, invalidates token
```

---

### Chat & RAG Flow

```
[User types message] → ChatWindow.jsx
        ↓
  1. Check if message is an image request (regex detection)
     YES → Image Generation Flow (see below)
     NO  → Continue chat flow
        ↓
  2. Create thread if none exists (POST /api/chat/threads)
        ↓
  3. POST /api/chat/threads/:id/messages  { content, useRAG }
        ↓
  Server: chatController → chatService.sendMessage()
        ↓
  4. If useRAG = true:
       embeddingService.embed(userMessage)          → OpenAI text-embedding-ada-002
       ragService.search(queryEmbedding, topK=5)    → MongoDB Atlas $vectorSearch
       Returns top-5 document chunks with score ≥ 0.75
       Assembles context string (max 12,000 chars)
        ↓
  5. Fetch last 10 messages from thread → build conversation history
        ↓
  6. Build system prompt:
       "You are a helpful AI assistant..."
       + [RAG context block if documents found]
       + [Instruction to direct image requests to the image panel]
        ↓
  7. OpenAI ChatCompletion API call (GPT model)
        ↓
  8. Save user message + assistant message to DB (Message collection)
     Update thread.lastMessageAt + messageCount
        ↓
  9. Return { message, sources[] } to client
        ↓
  MessageBubble.jsx renders:
    - Markdown with code highlighting (react-markdown + remark-gfm)
    - Source citations (file name + page number) if RAG was used
    - Image display if message.metadata.type === 'image'
```

**Thread Persistence:** All threads and messages are stored in MongoDB. On returning to `/chat`, the `ThreadSidebar` loads the user's thread list and clicking a thread replays the full message history.

---

### Image Generation Flow

**From the Image Gallery page (`/gallery`):**
```
[User fills ImagePromptInput] → prompt + size + quality
        ↓
POST /api/images/generate
        ↓
Server: imageController → imageService
  1. checkRateLimit(userId) — counts images in last hour from DB
     Throws 429 if over limit (10/hr user, 25/hr admin)
        ↓
  2. generateWithRetry(prompt, size, quality)
     OpenAI: openai.images.generate({
       model: 'gpt-image-1',
       prompt,
       n: 1,
       size,          // '1024x1024' | '1536x1024' | '1024x1536' | 'auto'
       quality,       // 'low' ($0.011) | 'medium' ($0.042) | 'high' ($0.167)
     })
     3× exponential backoff on 429/5xx errors (1s, 2s, 4s)
        ↓
  3. response.data[0].b64_json → prefix with "data:image/png;base64,"
     Calculate fileSize, generationTime, cost
        ↓
  4. GeneratedImage.create({ userId, prompt, imageData, status:'completed', ... })
        ↓
  5. Return image document (includes base64) → gallery refreshes
```

**From Chat (natural language):**
```
User types: "generate a mountain landscape painting"
        ↓
ChatWindow: GENERATE_VERB_RE + IMAGE_NOUN_RE both match anywhere in message
  extractImagePrompt() strips polite preamble → "mountain landscape painting"
        ↓
Same generation flow above, but:
  - threadId is passed to GeneratedImage
  - After generation, saves user message + image message to Thread
    (POST /threads/:id/messages/image)
  - Image appears inline in chat via MessageBubble
```

**Gallery loading:**
```
GET /api/images/all → returns all completed images WITHOUT imageData (lightweight list)
        ↓
ImageGallery renders ImageCard grid
        ↓
Each ImageCard useEffect → GET /api/images/:id → fetches base64 individually
  Shows spinner while loading → renders <img src="data:image/png;base64,...">
```

---

### File Upload & Processing Flow

```
[Admin uploads file] → FileManagerPage → react-dropzone
        ↓
POST /api/files/upload  (multipart/form-data)
        ↓
Multer saves file to server/uploads/
fileController validates: type (pdf/docx/txt/xlsx/csv), size (≤ 10MB)
        ↓
UploadedFile document created { status: 'processing' }
        ↓
fileProcessingService.extract(filePath, fileType):
  PDF  → pdf-parse → { text, pageCount }
  DOCX → mammoth   → { text }
  TXT  → fs.readFileSync
  XLSX/CSV → xlsx library → sheets concatenated as text
        ↓
Text is split into overlapping chunks (~500 tokens each)
        ↓
For each chunk:
  embeddingService.embed(chunkText)
  → OpenAI text-embedding-ada-002 → 1536-dimensional vector
        ↓
DocumentChunk.create({ fileId, chunkIndex, content, embedding, metadata })
        ↓
UploadedFile updated { status: 'processed', isVectorized: true, chunkCount }
        ↓
File is now searchable via Atlas Vector Search in all future RAG queries
```

---

### Data Analysis Flow

```
[Admin] → Analysis page → selects uploaded Excel/CSV + types NL question
        ↓
POST /api/analysis/data  { fileId, query }
        ↓
analysisController:
  1. Loads file from DB, reads raw XLSX data
  2. Converts sheet rows to JSON representation
  3. Sends to GPT with system prompt:
     "You are a data analyst. Given this tabular data: [JSON]
      Answer the following question: [query]"
        ↓
  4. Returns GPT's natural-language answer to client
```

---

### Admin Panel

Accessible at `/admin/*` — requires `role: 'admin'` (enforced both client-side via `ProtectedRoute` and server-side via `requireRole('admin')` middleware).

| Section | What it does |
|---|---|
| **User Management** | View all users, toggle active/inactive, change role (user ↔ admin), delete accounts |
| **Analytics** | Platform-wide stats: total users, messages, images generated, total cost |
| **Image Stats** | Per-user image generation breakdown, total spend, average generation time |
| **File Manager** | Upload documents for RAG; view processing status; delete files |
| **Role Manager** | Promote/demote users between roles |

**Seeding the first admin:**
```bash
cd server
node scripts/seedAdmin.js
```
Uses `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`.

---

## API Reference

### Authentication — `/api/auth`

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/register` | — | Register new user |
| POST | `/verify-email` | — | Verify OTP |
| POST | `/resend-otp` | — | Resend OTP email |
| POST | `/login` | — | Login → sets JWT cookies |
| POST | `/refresh` | — | Refresh access token |
| POST | `/forgot-password` | — | Request password reset email |
| POST | `/reset-password` | — | Reset password with token |
| GET | `/google` | — | Redirect to Google OAuth |
| GET | `/google/callback` | — | Google OAuth callback |
| POST | `/logout` | ✓ | Clear JWT cookies |
| GET | `/me` | ✓ | Get current user profile |

### Users — `/api/users`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/profile` | ✓ | Get own profile |
| PUT | `/profile` | ✓ | Update name / profilePicture |
| PUT | `/password` | ✓ | Change password |

### Chat — `/api/chat`

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/threads` | ✓ | Create new thread |
| GET | `/threads` | ✓ | List own threads (paginated) |
| PATCH | `/threads/:id` | ✓ | Rename thread |
| DELETE | `/threads/:id` | ✓ | Delete thread + messages |
| POST | `/threads/:id/messages` | ✓ | Send message → AI reply |
| POST | `/threads/:id/messages/image` | ✓ | Save generated image to thread |
| GET | `/threads/:id/messages` | ✓ | Get thread messages (paginated) |

### Images — `/api/images`

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/generate` | ✓ | Generate image with gpt-image-1 |
| GET | `/` | ✓ | List own images (no base64) |
| GET | `/all` | ✓ | List all users' completed images (gallery) |
| GET | `/history` | ✓ | Own generation stats |
| GET | `/:id` | ✓ | Get single image with base64 |
| GET | `/:id/download` | ✓ | Download as PNG file |
| DELETE | `/:id` | ✓ | Delete own image |
| PUT | `/:id/public` | ✓ | Toggle public visibility |
| POST | `/:id/variations` | ✓ | Create variation |

### Files — `/api/files`

| Method | Path | Auth | Role | Description |
|---|---|---|---|---|
| POST | `/upload` | ✓ | admin | Upload + process document |
| GET | `/` | ✓ | admin | List all files |
| GET | `/:id/status` | ✓ | admin | Check processing status |
| DELETE | `/:id` | ✓ | admin | Delete file + chunks |

### Admin — `/api/admin`

| Method | Path | Auth | Role | Description |
|---|---|---|---|---|
| GET | `/users` | ✓ | admin | List all users |
| PUT | `/users/:id/role` | ✓ | admin | Update user role |
| PUT | `/users/:id/active` | ✓ | admin | Toggle user active |
| DELETE | `/users/:id` | ✓ | admin | Delete user |
| GET | `/analytics` | ✓ | admin | Platform analytics |
| GET | `/images/stats` | ✓ | admin | Image generation stats |

### Analysis — `/api/analysis`

| Method | Path | Auth | Role | Description |
|---|---|---|---|---|
| POST | `/data` | ✓ | admin | NL query over Excel/CSV |

---

## Database Schemas

### User
```
firstName, lastName        String   required
email                      String   unique, required
password                   String   min 8 chars (not returned in queries)
authProvider               String   'local' | 'google'
googleId                   String   sparse (Google OAuth users)
profilePicture             String
role                       String   'user' | 'admin'  (default: 'user')
isActive                   Boolean  default: true
isEmailVerified            Boolean  default: false
refreshToken               String   (not returned in queries)
verificationOTP            String   hashed 6-digit OTP
verificationOTPExpires     Date
resetPasswordToken         String   SHA-256 hash
resetPasswordExpires       Date
lastLogin                  Date
createdAt, updatedAt       Date     (auto)
```

### ChatThread
```
userId                     ObjectId → User
title                      String   max 100, default 'New Chat'
lastMessageAt              Date
messageCount               Number
isActive                   Boolean
createdAt, updatedAt       Date

Index: { userId: 1, lastMessageAt: -1 }
```

### Message
```
threadId                   ObjectId → ChatThread
userId                     ObjectId → User
role                       String   'user' | 'assistant'
content                    String
hasFile                    Boolean
fileId                     ObjectId → UploadedFile
sources[]                  { filename, pageNum, score, chunkIndex }
metadata.tokens            Number
metadata.model             String
metadata.processingTime    Number
metadata.type              String   'image' (for image messages)
metadata.imageId           ObjectId → GeneratedImage
metadata.imageData         String   base64 data URI
metadata.imagePrompt       String
metadata.imageSize         String
metadata.imageQuality      String
createdAt, updatedAt       Date

Index: { threadId: 1, createdAt: 1 }
```

### GeneratedImage
```
userId                     ObjectId → User
threadId                   ObjectId → ChatThread (nullable)
messageId                  ObjectId → Message (nullable)
prompt                     String   max 4000
revisedPrompt              String
imageData                  String   'data:image/png;base64,...'
status                     String   'generating' | 'completed' | 'failed'
size                       String   '1024x1024' | '1536x1024' | '1024x1536' | 'auto'
quality                    String   'low' | 'medium' | 'high'
model                      String   default 'gpt-image-1'
fileSize                   Number   bytes
mimeType                   String
generationTime             Number   ms
cost                       Number   USD
downloads, views           Number
isPublic                   Boolean
createdAt, updatedAt       Date
```

### UploadedFile
```
userId                     ObjectId → User
originalName               String
filename                   String   random hex + extension
fileType                   String   'pdf' | 'docx' | 'txt' | 'xlsx' | 'csv'
mimeType                   String
fileSize                   Number   bytes (max 10MB)
processingStatus           String   'pending' | 'processing' | 'processed' | 'failed'
isVectorized               Boolean
chunkCount                 Number
metadata.pageCount         Number
metadata.wordCount         Number
metadata.charCount         Number
createdAt, updatedAt       Date
```

### DocumentChunk
```
fileId                     ObjectId → UploadedFile
chunkIndex                 Number
content                    String   text content of this chunk
embedding                  [Number] 1536-dimensional vector (OpenAI ada-002)
metadata.pageNum           Number
metadata.startChar         Number
createdAt                  Date

Index: { fileId: 1, chunkIndex: 1 }
Atlas Vector Search Index: 'vector_index' on embedding field (cosine similarity)
```

---

## Getting Started

### Prerequisites
- Node.js v18 or higher
- npm v9 or higher
- MongoDB Atlas account (free tier works; enable Vector Search for RAG)
- OpenAI API key

### 1. Clone the repository

```bash
git clone https://github.com/bandhavi74-create/mern-ai-platform.git
cd mern-ai-platform
```

### 2. Install dependencies

```bash
cd server && npm install
cd ../client && npm install
```

### 3. Configure environment variables

```bash
cp server/.env.example server/.env
# Edit server/.env — see Environment Variables section below
```

### 4. Set up MongoDB Atlas Vector Search

In your Atlas cluster, create a Search Index on the `documentchunks` collection named `vector_index`:

```json
{
  "fields": [
    {
      "type": "vector",
      "path": "embedding",
      "numDimensions": 1536,
      "similarity": "cosine"
    }
  ]
}
```

### 5. Seed the admin account

```bash
cd server
node scripts/seedAdmin.js
```

### 6. Start development servers

```bash
# Terminal 1 — Backend (port 5000)
cd server && npm run dev

# Terminal 2 — Frontend (port 5173)
cd client && npm run dev
```

Open **http://localhost:5173** in your browser.  
Admin login: `admin@mern-ai-platform.com` / `Admin@123456` (or whatever you set in `.env`)

---

## Environment Variables

Create `server/.env` using this template:

```env
# Server
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173

# MongoDB Atlas
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/<dbname>

# JWT — use long random strings (min 32 chars)
JWT_SECRET=<random-32-char-string>
JWT_REFRESH_SECRET=<different-random-32-char-string>
JWT_EXPIRES_IN=24h
JWT_REFRESH_EXPIRES_IN=7d

# Google OAuth (optional — leave blank to disable)
GOOGLE_CLIENT_ID=<from-google-console>
GOOGLE_CLIENT_SECRET=<from-google-console>
GOOGLE_CALLBACK_URL=http://localhost:5000/api/auth/google/callback

# Email — Mailtrap recommended for development (https://mailtrap.io)
EMAIL_HOST=sandbox.smtp.mailtrap.io
EMAIL_PORT=2525
EMAIL_USER=<mailtrap-user>
EMAIL_PASS=<mailtrap-password>
EMAIL_FROM=noreply@mern-ai-platform.com

# OpenAI
OPENAI_API_KEY=sk-...

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100
IMAGE_RATE_LIMIT_USER=10
IMAGE_RATE_LIMIT_ADMIN=25

# Admin Seed (used by scripts/seedAdmin.js)
ADMIN_EMAIL=admin@mern-ai-platform.com
ADMIN_PASSWORD=Admin@123456
ADMIN_FIRST_NAME=Super
ADMIN_LAST_NAME=Admin
```

> ⚠️ **Never commit `.env` to version control.** It is already in `.gitignore`.

---

## Running Tests

```bash
# Backend (Jest + Supertest)
cd server && npm test

# Frontend (Vitest + Testing Library)
cd client && npm test
```

Backend tests cover: auth controller, auth service (OTP, tokens), and middleware.  
Frontend tests cover: `AuthContext`, `LoginForm`, and `ProtectedRoute`.

---

## Security

| Measure | Implementation |
|---|---|
| **Passwords** | bcryptjs with 12 salt rounds |
| **JWT storage** | httpOnly + Secure + SameSite=Strict cookies — not accessible to JavaScript |
| **CORS** | Restricted to `FRONTEND_URL` only |
| **Security headers** | Helmet (X-Frame-Options, CSP, HSTS, etc.) |
| **Rate limiting** | express-rate-limit on all routes + per-user image generation limits |
| **Input validation** | express-validator on all POST request bodies |
| **Role enforcement** | `requireRole()` middleware on every admin/sensitive route — checked server-side |
| **File validation** | MIME type + extension whitelist, 10 MB size cap |
| **Secrets** | All credentials in `.env`, excluded from git |

---

## Image Generation Pricing Reference

Using `gpt-image-1` model:

| Quality | Price per image | Best for |
|---|---|---|
| `low` | $0.011 | Quick previews, testing |
| `medium` | $0.042 | Standard quality |
| `high` | $0.167 | High-detail final images |

Available sizes: `1024x1024` (square), `1536x1024` (landscape), `1024x1536` (portrait), `auto`

---

## License

MIT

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
