# TurfSync Frontend ⚽🏏

TurfSync is a premium, high-performance turf and sports arena booking web application built with **Next.js** and **React 19**. It features a state-of-the-art visual style, dark mode aesthetics, glassmorphism designs, micro-animations, and full-featured dashboards for players and administrators.

---

## 🚀 Key Features

* **Complete Administrative Console**: A central command dashboard managing:
  * **Overview Analytics**: Dynamic revenue charts (Daily, Weekly, Monthly) via Recharts and real-time statistics.
  * **Users Directory**: Search, pagination, promotion/demotion of admin privileges, and user verification toggles.
  * **Bookings Ledger**: Real-time status filtering and manual completion transitions.
  * **Turf telemetry**: Dropped facility analytics, reviews analysis, and slot popularity ranking.
  * **Payments & Stripe Ledger**: KPI grids tracking settled revenue, refunds, failed checkouts, and transaction event trails.
  * **System Audit Logs**: Searchable telemetry audit logging capturing administrative action logs and payloads.
* **Client-Side Booking & Checkout**: Stripe-integrated checkout wizard displaying real-time booking statuses.
* **Multilingual Localization**: Complete English and Bangla locale switching backed by `react-i18next`.
* **State & Query Management**: Multi-tier architecture utilizing Redux Toolkit (auth, bookings) and TanStack React Query (server state synchronization).
* **Rich Motion System**: Micro-interactions, custom client cursors, and GSAP/Framer Motion entrance animations.
* **Responsive Layouts**: Designed for high-fidelity rendering across all desktop, tablet, and mobile screens.

---

## 🛠️ Tech Stack

| Domain | Technologies |
|---|---|
| **Framework & Engine** | Next.js 16 (App Router), React 19, TypeScript |
| **Styling & Motion** | Tailwind CSS 4, Framer Motion, GSAP (GreenSock) |
| **State Management** | Redux Toolkit, Redux Persist |
| **Server Synchronization** | TanStack React Query v5 |
| **Forms & Validation** | React Hook Form, Zod |
| **Localization** | i18next, react-i18next |
| **Payment Gateway** | Stripe Client Element SDK |
| **Tooling & Quality** | ESLint 9, Prettier, Husky, lint-staged |
| **Deployment & Containers** | Docker, Docker Compose |

---

## 📁 Workspace Architecture

```text
.
├── app/                  # Next.js App routes (admin, checkout, dashboard, profile, auth)
├── components/           # Custom reusable widgets and primitive UI elements
├── hooks/                # Custom React hooks (useAuth, useSpotlight, useOutsideClick)
├── lib/                  # Shared utilities (cookies, i18n localization instances)
├── locales/              # Translation json resource files (en, bn)
├── providers/            # Root layout providers (Redux, React Query, Themes)
├── services/             # API client services (admin, booking, payment, turf, auth)
├── store/                # Redux store configuration and persistent slices
├── types/                # Static TypeScript type definitions
├── Dockerfile            # Container build instructions
├── docker-compose.dev.yml# Development stack container configuration
├── docker-compose.prod.yml# Production stack container configuration
└── next.config.ts        # Next.js compiler settings
```

---

## ⚡ Getting Started

### Prerequisites

* Node.js 20+ / pnpm
* Docker & Docker Compose (optional)

### Local Development

1. **Clone the repository:**
   ```bash
   git clone https://github.com/awoladhossain/Turf-frontend.git
   cd Turf-frontend
   ```

2. **Install dependencies:**
   ```bash
   pnpm install
   ```

3. **Configure Environment Variables:**
   Create a `.env.local` in the project root:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:5000/api
   ```

4. **Run the development server:**
   ```bash
   pnpm dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🐳 Docker Deployment

The application includes built-in configurations for containerized setups.

### Development Mode

Run inside a development container with live-reload enabled:
```bash
docker-compose -f docker-compose.dev.yml up --build
```

### Production Mode

Build and run optimized production container:
```bash
docker-compose -f docker-compose.prod.yml up -d --build
```

---

## ⚙️ Available Automation Scripts

* `pnpm dev`: Start Next.js development server.
* `pnpm build`: Generate production-ready optimized build output.
* `pnpm start`: Launch the production build server.
* `pnpm lint`: Run ESLint analysis.
* `pnpm prepare`: Install Husky git hooks.

---

## 🔌 Admin API Integration Guide

All administrative operations are prefix-protected under `/api/admin`. You must supply the JWT token in the `Authorization` header (`Bearer <token>`).

### 1. Dashboard & Analytics
* **Overview Metrics**: `GET /api/admin/dashboard`
* **Revenue charts**: `GET /api/admin/analytics/revenue?period=daily|weekly|monthly`

### 2. User Administration
* **Fetch Users List**: `GET /api/admin/users?page=1&limit=20&search=John`
* **Toggle Status (Verify/Unverify)**: `PATCH /api/admin/users/:userId/toggle-status` (Prevents self-modification lockout)
* **Promote User to Admin**: `POST /api/admin/users/:userId/promote` (Prevents self-promotion)
* **Demote Admin to User**: `POST /api/admin/users/:userId/demote` (Prevents self-demotion)

### 3. Bookings Ledger
* **Fetch Bookings**: `GET /api/admin/bookings?page=1&limit=20&status=CONFIRMED&turfId=<uuid>&dateFrom=YYYY-MM-DD&dateTo=YYYY-MM-DD`
* **Manual Complete Booking**: `PATCH /api/admin/bookings/:bookingId/complete`

### 4. Turf & Payments Telemetry
* **Turf Analytics**: `GET /api/admin/turfs/:turfId/analytics`
* **Payments & Stripe Report**: `GET /api/admin/payments/report?dateFrom=YYYY-MM-DD&dateTo=YYYY-MM-DD`
* **System Audit Logs**: `GET /api/admin/audit-logs?page=1&limit=50`

---

## 🛡️ License

This repository is private. All rights reserved by the project owners.

