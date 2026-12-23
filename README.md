# Meetiva

AI-powered meeting intelligence platform that automatically converts conversations into summaries, action items, and tracked tasks — so teams spend less time remembering and more time executing.

Meetiva listens to meetings, understands context, identifies decisions, assigns ownership, and integrates directly into your workflow.

**Turn meetings into momentum.**

---

## Features

### Meeting Transcription
- Upload audio/video files and receive accurate transcripts
- Supports recordings from Zoom, Google Meet, Microsoft Teams, and manual uploads

### AI-Generated Summaries
- Executive summary for quick review
- Key discussion points and decisions tracked
- Open questions and unresolved topics
- **Three modes**: Brief (5–7 sentences), Standard (4–6 sentences), Detailed (bullet points, 40—50 lines)

### Action Item Extraction
- Detects tasks from natural language
- Assigns owners and deadlines
- Categorizes and prioritizes tasks
- Excel export

### Meeting Minutes (MoM)
- Structured document with sections: Executive Summary, Meeting Details, Agenda, Attendees, Key Discussion Points, Decisions, Tasks, Next Steps, Conclusion
- PDF export

### Analytics Dashboard
- Task completion rates
- Overdue tracking
- Team workload distribution
- Meeting productivity trends

### Google Calendar Integration
- Create calendar events directly from action items
- Push meeting-related tasks to Google Calendar
- Schedule reminders for deadlines

---

## Tech Stack

### Frontend
- **React 19** + TypeScript
- **Tailwind CSS v4** — CSS-first config via `@import "tailwindcss"`
- **Vite** — build tool with `@tailwindcss/vite` plugin
- **Redux Toolkit** — global state (auth, UI)
- **TanStack Query** — server state & caching
- **React Router v6** — routing
- **React Hook Form + Zod** — form validation
- **Axios** — HTTP client
- **Lucide React** — icons
- **shadcn/ui** — Radix-based component primitives
- **sonner** — toast notifications
- **tw-animate-css** — Tailwind animation utilities

### Backend
- **Node.js** + TypeScript + Express 5
- **MongoDB** + Mongoose ODM
- **Redis** — caching & rate limiting (optional, in-memory fallback)
- **JWT** — stateless auth (httpOnly refresh cookie + in-memory access token)

### AI Pipeline
- **Groq Whisper** — speech-to-text transcription
- **Groq LLM** (openai/gpt-oss-120b default) — summarization, action-item extraction, minutes generation, intelligence

---

## Architecture

```
frontend/          React 19 + Vite SPA
backend/           Express API server
  src/
    lib/           shared utilities (env, jwt, errors, calendar client)
    middleware/    auth, validation, error handling
    routes/       API route handlers
    services/     business logic (whisperTranscriber, groqAnalyzer, calendar)
    models/       Mongoose schemas (User, Meeting, ActionItem, Team)
```

---

## How It Works

1. **Upload meeting content** — audio/video file (<=25 MB) or paste a transcript
2. **AI processing** — Groq Whisper transcribes, Groq LLM analyzes for summary, action items, minutes, sentiment
3. **Results delivered** — structured summary, action items dashboard, editable tasks, minutes document
4. **Automation & sync** — create calendar events, notify teams
5. **Ongoing tracking** — reminders, overdue alerts, weekly productivity reports

---

## Getting Started

### Prerequisites
- Node.js 20+
- MongoDB Atlas account (or local instance)
- Groq API key — free at https://console.groq.com/keys

### Quick Start

```bash
# Backend
cd backend
npm install

# Set up env
cp .env.example .env
# Fill in MONGODB_URI, JWT_SECRET, GROQ_API_KEY

# Seed demo data (optional)
npm run db:seed

# Start backend
npm run dev
```

```bash
# Start frontend (terminal 2)
cd frontend
npm install
npm run dev
```

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:8000
- **Admin Panel**: http://localhost:5174 (run `cd admin && npm run dev`)

### Backend Environment Variables

```env
MONGODB_URI=mongodb+srv://<user>:<pass>@cluster.xxxxx.mongodb.net/meetiva
JWT_SECRET=your-super-secret-key-min-32-chars
GROQ_API_KEY=gsk_your-groq-api-key
CORS_ORIGIN=http://localhost:5173
```

Optional:
- `REDIS_URL` — for distributed rate limiting
- `FIREBASE_STORAGE_BUCKET` + `GOOGLE_APPLICATION_CREDENTIALS` — for file persistence
- `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET` — for Calendar integration
- `SMTP_HOST/PORT/USER/PASSWORD` — for email notifications
- `ADMIN_EMAIL` — email that can self-upgrade to Team tier

### Frontend Environment Variables

```env
VITE_API_BASE_URL=/api/v1
```

---

## Google Calendar Integration

1. Create OAuth credentials in Google Cloud Console
2. Add redirect URI: `http://localhost:8000/auth/google/callback`
3. Add scopes: `calendar.events`, `userinfo.profile`
4. Set backend env vars:

```env
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_REDIRECT_URI=http://localhost:8000/auth/google/callback
GOOGLE_LOGIN_REDIRECT_URI=http://localhost:8000/auth/google/login/callback
GOOGLE_TOKEN_ENCRYPTION_KEY=your-32-byte-base64-or-hex-key
FRONTEND_APP_URL=http://localhost:5173
```

---

## API Endpoints

- `POST /api/v1/meetings/upload` — upload audio/video/text
- `POST /api/v1/meetings/:id/process` — analyze (mode: tasks | minutes | both)
- `GET /api/v1/meetings/:id` — meeting details
- `GET /api/v1/meetings/:id/summary` — AI summary
- `GET /api/v1/meetings/:id/transcript` — full transcript
- `GET /api/v1/meetings/:id/action-items` — extracted tasks
- `GET /api/v1/meetings/:id/action-items/export` — Excel export
- `GET /api/v1/meetings/:id/minutes/export` — PDF export
- `GET /api/v1/analytics/dashboard` — stats & trends
- `GET /api/v1/auth/me` — current user
- `POST /api/v1/auth/refresh` — refresh access token
- `POST /api/v1/auth/google/login` — Google OAuth

---

## Subscription & Billing

**Current model:** Free tier (5 meetings/month). Team and Enterprise upgrades are **not self-serve** — there is no payment gateway integrated.

- **FREE**: 5 meetings/month, AI summaries, minutes extraction, PDF export
- **TEAM**: 15 meetings/month, team collaboration, calendar sync, analytics — upgradeable only if your account email matches the `ADMIN_EMAIL` environment variable on the server
- **ENTERPRISE**: Custom features (SSO/SAML, dedicated support, policy controls) — "Contact sales" flow

To enable Team/Enterprise for a user, set `ADMIN_EMAIL` in the backend `.env` to that user's email, then they can click "Upgrade to Team" in the app.

---

## Roadmap

- Slack / Microsoft Teams integration
- Multi-language transcription
- Speaker diarization
- Native meeting bot (auto-join calls)
- Smart agenda builder
- Voice command interface

---

## Contributing

We welcome contributions.

1. Fork the repo
2. Create a feature branch
3. Commit with clear messages
4. Open a pull request

---

## License

MIT License — see the `LICENSE` file.
