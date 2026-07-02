# Store Rating Platform

A full-stack web app where users rate stores (1-5). Single login, three roles:
**System Administrator**, **Normal User**, **Store Owner**.

**Stack:** Express.js · PostgreSQL · React (Vite)

---

## Project Structure

```
store-rating-app/
├── backend/     Express API (JWT auth, role-based access)
└── frontend/    React SPA (Vite + React Router)
```

## 1. Database Setup

Create a PostgreSQL database:

```sql
CREATE DATABASE store_rating_db;
```

## 2. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your PostgreSQL credentials and a strong JWT_SECRET

npm run migrate   # creates tables (users, stores, ratings)
npm run seed       # creates the default admin account (see .env for credentials)

npm run dev         # starts on http://localhost:5000 (nodemon)
# or: npm start
```

Default admin login (from `.env.example`, change before production):
- Email: `admin@storerating.com`
- Password: `Admin@1234`

## 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev          # starts on http://localhost:3000, proxies /api to :5000
```

Open `http://localhost:3000` in your browser.

---

## How Roles Work

| Role | How they're created | What they can do |
|---|---|---|
| **System Administrator** | Seeded, or created by another admin | Add users/stores/admins, view dashboard stats, filter/sort/view all users & stores |
| **Normal User** | Self-signup via `/signup` | Browse & search stores, submit/modify ratings (1-5), change password |
| **Store Owner** | Created by an admin (role = Store Owner), then optionally assigned to a store when the admin creates that store | View who rated their store, see average rating, change password |

To make someone a Store Owner and connect them to a store:
1. Admin → Users → Add User → role = "Store Owner".
2. Admin → Stores → Add Store → pick that user in the "Store Owner" dropdown.

## API Overview

All endpoints are under `/api`. JWT is sent as `Authorization: Bearer <token>`.

- `POST /auth/signup` – Normal user self-registration
- `POST /auth/login`
- `PUT  /auth/update-password` (any authenticated user)
- `GET  /admin/dashboard`, `POST /admin/users`, `GET /admin/users`, `GET /admin/users/:id`
- `POST /admin/stores`, `GET /admin/stores`
- `GET  /stores` (list + search, Normal User), `POST /stores/:id/rating`, `PUT /stores/:id/rating`
- `GET  /owner/dashboard` (Store Owner)

## Validation Rules (enforced both client & server side)

- **Name:** 20–60 characters
- **Address:** up to 400 characters
- **Password:** 8–16 characters, ≥1 uppercase, ≥1 special character
- **Email:** standard email format
- **Rating:** integer 1–5

## Notes on Design Decisions

- Passwords are hashed with **bcrypt**; never stored in plain text.
- `ratings` has a `UNIQUE(user_id, store_id)` constraint — a user rates a store once, then updates it (enforced via `POST` for first submission and `PUT`/upsert for edits).
- Table sorting (name, email, address, role, rating) is implemented server-side via query params (`sortBy`, `order`) with a whitelist of sortable columns to prevent SQL injection.
- Filters use case-insensitive partial matches (`ILIKE`).
- Role-based access is enforced with Express middleware (`authenticate` + `authorize(...)`), not just hidden UI.
