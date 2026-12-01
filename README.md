# KAIRA — Decoupled Full-Stack E-Commerce Platform

KAIRA is structured as **two independent deployable applications** inside one repository so you can deploy **Frontend** and **Backend** separately on different platforms (e.g., Vercel + Render/Railway/VPS/Docker) or run them together locally.

```text
kaira-ecommerce/
├── backend/     # Standalone Express + TypeScript + Prisma REST API (port 4000)
├── frontend/    # Standalone Next.js 15 App Router Storefront & Admin UI (port 3000)
└── docker-compose.yml
```

---

## 1. Local Development

### Setup & Run Backend (`http://localhost:4000`)
```bash
cd backend
npm install
npm run db:setup
npm run dev
```

### Setup & Run Frontend (`http://localhost:3000`)
```bash
cd frontend
npm install
npm run dev
```

Or from the root directory:
```bash
npm run db:setup
npm run dev
```

### Demo Credentials
- **Admin Dashboard (`/admin`)**: `admin@kaira.in` / `Admin@123`
- **Customer Account (`/account`)**: `aarav@example.com` / `Customer@123`
- **Coupons**: `KAIRA10`, `FESTIVE20`, `WELCOME500`
- **Order Tracking (`/track-order`)**: `KRA-20261129-1002`, `KRA-20261125-1001`

---

## 2. Deploy Backend & Frontend Separately

### A. Deploy `backend/` (Render / Railway / Fly.io / AWS / VPS)
1. Set the **Root Directory** to `backend`.
2. **Build Command**: `npm install && npm run build`
3. **Start Command**: `npm run db:push && npm run start` (run `npm run db:seed` once to seed initial catalog & admin user).
4. **Environment Variables**:
   - `PORT`: `4000` (or platform-assigned port)
   - `NODE_ENV`: `production`
   - `DATABASE_URL`: Your PostgreSQL connection string (copy `prisma/schema.postgres.prisma` over `prisma/schema.prisma` when deploying with PostgreSQL)
   - `JWT_SECRET`: Strong random 32+ char secret
   - `CORS_ORIGINS`: Your deployed frontend URL, e.g. `https://kaira-store.vercel.app`
   - `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET`: Optional live Razorpay credentials (uses built-in HMAC-SHA256 sandbox when omitted)

### B. Deploy `frontend/` (Vercel / Netlify / Cloudflare / Docker)
1. Import the repository in **Vercel** (or Netlify) and set **Root Directory** to `frontend`.
2. **Build Command**: `npm run build`
3. **Environment Variables**:
   - `NEXT_PUBLIC_API_URL`: Your deployed backend URL, e.g. `https://kaira-api.onrender.com`
   - `API_URL`: Same backend URL (`https://kaira-api.onrender.com`) for Next.js SSR fetches
   - `NEXT_PUBLIC_SITE_URL`: Your frontend URL (`https://kaira-store.vercel.app`)
   - `NEXT_PUBLIC_WHATSAPP_NUMBER`: e.g. `919876543210`

Auth supports **both** HTTP-only cookies and `Authorization: Bearer <token>` headers, so cross-domain deployments (`vercel.app` ↔ `onrender.com`) work reliably across all browsers.

### C. Deploy Everything with Docker Compose
```bash
docker compose up --build -d
```
