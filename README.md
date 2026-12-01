# KAIRA — Modern Full-Stack E-Commerce Platform

A complete, responsive, full-stack D2C e-commerce platform built with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, **Prisma ORM**, and **Razorpay-compatible Indian Payments**.

## Quick Start (Local Development)

```bash
npm install
npm run db:setup
npm run dev
```

Open `http://localhost:3000` in your browser.

### Demo Accounts
- **Admin Dashboard (`/admin`)**: `admin@kaira.in` / `Admin@123`
- **Customer Account (`/account`)**: `aarav@example.com` / `Customer@123`

### Sample Coupons
- `KAIRA10` — 10% off above ₹1,500 (max ₹1,500)
- `FESTIVE20` — 20% off above ₹5,000 (max ₹2,500)
- `WELCOME500` — Flat ₹500 off above ₹2,499

### Sample Order Tracking Numbers (`/track-order`)
- `KRA-20261129-1002` (Shipped)
- `KRA-20261125-1001` (Delivered)

## Switching to PostgreSQL in Production
1. Start Postgres using `docker compose up -d`.
2. Replace `prisma/schema.prisma` with `prisma/schema.postgres.prisma` and update `DATABASE_URL` in `.env`.
3. Run `npx prisma db push && npm run db:seed`.

## Payment Security
- Supports **UPI**, **Credit/Debit Cards**, **NetBanking**, **Digital Wallets**, and **Cash on Delivery (COD)**.
- Raw card numbers and CVVs are **never** stored in the database; payments use Razorpay order creation + server-side HMAC-SHA256 signature verification (`/api/payments/verify`).
- When `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` are omitted, the app runs a built-in HMAC-SHA256 verified Razorpay Sandbox Checkout modal.
