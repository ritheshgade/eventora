# Eventora — Enterprise Event Discovery & Booking Platform

Eventora is a full-stack MERN event discovery and reservation platform that brings together curated platform events and **real-time IRL events** (via SerpApi Google Events), protected by **2FA Email OTP verification** and **Brevo transactional email notifications**.

## Key Features

- **Unified Event Catalog**: Browse platform-hosted events alongside live IRL events synced from Google Events via SerpApi (`GET /api/events/irl`), complete with city search, category filters, and source tabs.
- **2FA OTP-Verified Booking**: Users verify bookings via 6-digit time-limited email OTPs before reserving seats.
- **Brevo Transactional Emails**: Automated HTML email notifications for account verification, booking OTPs, booking request receipts, admin confirmations, cancellations, and user-requested event reminders (`POST /api/events/:id/notify`).
- **Role-Based Dashboards**:
  - **Attendee Dashboard** (`/dashboard`): View KPIs, filter bookings by status, and cancel reservations.
  - **Admin Console** (`/admin`): Publish/delete events, monitor revenue & paid attendees, and approve or reject pending booking requests.

## Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS v4, React Router v7, Axios, React Icons
- **Backend**: Node.js, Express 5, MongoDB & Mongoose 9, JWT, bcryptjs
- **Integrations**: SerpApi (`google_events`), Brevo Transactional Email API v3 (with SMTP fallback)

## Project Structure

```text
EVENTORA/
├── client/                 # React + Vite frontend
│   ├── src/components/     # Sticky enterprise Navbar
│   ├── src/context/        # AuthContext (JWT session state)
│   ├── src/pages/          # Home, EventDetail, Login, Register, User & Admin Dashboards
│   └── .env.example
├── server/                 # Express + Mongoose backend
│   ├── controllers/        # Auth, Event (+ SerpApi sync), Booking (+ OTP/Brevo)
│   ├── middleware/         # JWT & Admin role guards
│   ├── models/             # User, Event, Booking, OTP schemas
│   ├── routes/             # /api/auth, /api/events, /api/bookings
│   ├── utils/              # serpapi.js, email.js (Brevo v3)
│   └── .env.example
├── .gitignore
└── package.json
```

## Local Setup

### 1. Install Dependencies

```bash
npm run install:all
```

### 2. Configure Environment Variables

Create `server/.env` from `server/.env.example`:

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/eventora?retryWrites=true&w=majority
JWT_SECRET=your_random_secure_jwt_secret
CLIENT_URL=http://localhost:5173

# SerpApi (Live IRL Events)
SERPAPI_KEY=your_serpapi_api_key

# Brevo Transactional Email API
BREVO_API_KEY=your_brevo_v3_api_key
BREVO_SENDER_EMAIL=your_verified_brevo_sender_email
BREVO_SENDER_NAME=Eventora
```

Create `client/.env` from `client/.env.example`:

```env
VITE_API_URL=http://localhost:5000/api
```

### 3. (Optional) Seed Sample Data

```bash
node server/seed.js
```

### 4. Run Locally

```bash
# Terminal 1 — Backend
npm run dev:server

# Terminal 2 — Frontend
npm run dev:client
```

## Deployment Notes

- **Backend (Render / Railway / Fly.io)**: Deploy `server/` with `npm start`, setting `NODE_ENV=production`, `CLIENT_URL=<your-frontend-url>`, `MONGO_URI`, `JWT_SECRET`, `SERPAPI_KEY`, `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, and `BREVO_SENDER_NAME`.
- **Frontend (Vercel / Netlify)**: Deploy `client/` with build command `npm run build`, output directory `dist`, and `VITE_API_URL=<your-backend-url>/api`.
