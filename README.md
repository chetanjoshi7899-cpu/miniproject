# CivicLens – Smart Public Complaint & Management Platform

CivicLens is a full-stack civic technology web application built with **React.js, Tailwind CSS, Node.js, Express.js, MongoDB, Leaflet/OpenStreetMap, Chart.js, Multer, bcrypt, and JWT**. It enables citizens to report localized public problems with exact map coordinates and photo evidence, while giving municipal administrators and department staff structured tools to track, assign, and resolve issues transparently.

> **Important Architectural Principle:** CivicLens does **not** use AI, machine learning, chatbots, or LLM APIs. All routing, duplicate detection, prioritization, and analytics use deterministic rule-based algorithms and MongoDB queries.

---

## Features Overview

### 1. Citizen Features
- Secure registration with password strength validation, login, and password reset flow.
- Personal Citizen Dashboard showing total, pending, in-progress, and resolved complaints plus status notifications.
- Interactive **Report an Issue** workflow with multi-photo upload & preview, automatic browser GPS detection, and manual Leaflet/OpenStreetMap pin placement.
- **Rule-Based Duplicate Prevention** before submission (alerts citizens to nearby open reports in the same category within 500m so they can upvote instead of duplicating).
- Public Complaint Map with status-colored markers, category/status/search filters, and "Near Me" radius filtering.
- Complaint Tracking Page with Complaint ID lookup (`CL-YYYY-XXXX`), 6-stage progress stepper, audited timeline history, before-and-after photo gallery, upvoting, and comments.

### 2. Separate Admin Portal (`/admin/login` & `/admin`)
- Dedicated, role-protected Admin Portal login (`/admin/login`) separate from the Citizen & Staff portal (`/auth`), with Light and Dark theme toggle and collapsible SaaS sidebar.
- Overview analytics with 8 KPI cards, Chart.js graphs (category bar, status doughnut, monthly submission/resolution line, department workload), and recent activity feed.
- Full User Management (search, filter by role/status, sort, view user details & activity history, edit profile/role, block/unblock with reason, delete account).
- Filterable & sortable complaint management table (category, status, priority, search, date range), department/staff assignment, status/priority updates, and audit-logged removal.
- Feedback & Support inquiry management (filter by type/status, star rating display, resolution notes) and full System Activity Audit Log.
- One-click **CSV** (server-generated) and **PDF** (client-side jsPDF) data exports for complaints, users, feedback, and audit logs.
- Admin profile and password management (`PATCH /api/auth/profile`, `PATCH /api/auth/change-password`).

### 3. Department Staff Portal
- View assigned tasks filtered by All, Pending/Active, and Completed.
- Update field progress (`Assigned → In Progress → Resolved`), enter official work remarks, and upload completion ("After") photographs.

---

## Deterministic Rule Engines (Zero AI)

1. **Duplicate Complaint Detection:** Uses a bounding-box MongoDB pre-filter combined with exact Haversine great-circle distance (`<= 0.5 km`, configurable) within the same category and configurable day window (`30 days`).
2. **Department Suggestion:** Maps each of the 8 civic categories to its responsible municipal department code.
3. **Rule-Based Priority Scoring:** Evaluates baseline category severity, deterministic hazard keyword lists (e.g., `live wire`, `burst main`, `deep pothole`), and citizen upvote thresholds (`>= 5`, `>= 10`, `>= 25`), while allowing Admin manual override.

---

## Project Structure

```text
├── .env.example
├── package.json
├── README.md
├── client/                     # React + Vite + Tailwind CSS Frontend
│   ├── src/
│   │   ├── components/         # Navbar, Footer, ComplaintMap, DashboardLayout, Badges
│   │   ├── constants/          # Categories, workflow statuses, styling maps
│   │   ├── context/            # AuthContext (JWT + role & notifications)
│   │   ├── pages/              # Home, Auth, Citizen, Report, Map, Track, Admin, Staff, About
│   │   └── services/           # Axios API client
└── server/                     # Node.js + Express + MongoDB Backend
    ├── src/
    │   ├── config/             # DB connection & deterministic rule constants
    │   ├── controllers/        # Auth, Complaint, Admin, Staff, Notification, Contact
    │   ├── middleware/         # JWT auth, role authorization, Multer upload, error handler
    │   ├── models/             # 8+ Mongoose schemas (User, Complaint, Department, Staff, etc.)
    │   ├── routes/             # REST API endpoints
    │   ├── seeds/              # Sample demo data & before/after SVG assets
    │   └── utils/              # Haversine & rule engine helpers
    └── tests/                  # Automated Node + Supertest integration suite
```

---

## Database Setup & Installation

### Prerequisites
- **Node.js** v18+ (tested with v24)
- **MongoDB** (local `mongod` instance or MongoDB Atlas connection string).
  - *Optional quick-demo mode:* Setting `USE_IN_MEMORY_DB=true` in `server/.env` boots an isolated local `mongodb-memory-server` instance with auto-seeded demo data if no MongoDB service is installed locally.

### Step 1: Install Dependencies
From the root directory:
```bash
npm install
npm run install:all
```

### Step 2: Configure Environment Variables
Copy `.env.example` into `server/.env` and update values as needed:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/civiclens
USE_IN_MEMORY_DB=false
JWT_SECRET=your_strong_random_secret_here
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
DUPLICATE_RADIUS_KM=0.5
DUPLICATE_WINDOW_DAYS=30
MAX_FILE_SIZE_MB=5
MAX_FILES_PER_UPLOAD=5
```

### Step 3: Seed Sample Demo Data (when using external MongoDB)
```bash
npm run seed
```

### Step 4: Run the Full-Stack Application
```bash
npm run dev
```
- Frontend runs on: `http://localhost:5173`
- Backend API runs on: `http://localhost:5000`

### Step 5: Run Automated Tests & Production Build
```bash
npm test
npm run build
```

---

## Demo Accounts (Pre-Seeded)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Citizen** | `citizen@civiclens.gov` | `Civic@123` |
| **Admin** | `admin@civiclens.gov` | `Civic@123` |
| **Staff (Roads)** | `staff.roads@civiclens.gov` | `Civic@123` |
| **Staff (Water)** | `staff.water@civiclens.gov` | `Civic@123` |
| **Staff (Sanitation)** | `staff.sanitation@civiclens.gov` | `Civic@123` |

---

## Key REST API Endpoints

- `POST /api/auth/register` — Citizen registration
- `POST /api/auth/login` — Login (Citizen / Admin / Staff)
- `GET /api/auth/me` — Authenticated user profile
- `POST /api/auth/forgot-password` & `POST /api/auth/reset-password` — Password reset flow
- `GET /api/complaints/stats` — Public landing statistics
- `GET /api/complaints/check-duplicates` — Deterministic proximity + category duplicate check
- `GET /api/complaints` — Public complaint listing with category, status, priority, search, and radius filters
- `POST /api/complaints` — Submit complaint with up to 5 images (Multer)
- `GET /api/complaints/:id` — Full complaint details, history timeline, comments, and nearby issues
- `POST /api/complaints/:id/upvote` — Toggle upvote and recalculate rule-based priority
- `POST /api/complaints/:id/comments` — Post citizen or official comment
- `GET /api/admin/analytics` — Aggregated Chart.js analytics
- `PATCH /api/admin/complaints/:id/status` — Update workflow status, priority override, and official remarks
- `PATCH /api/admin/complaints/:id/assign` — Assign department & staff member
- `DELETE /api/admin/complaints/:id` — Remove duplicate/inappropriate complaint with recorded reason
- `GET /api/staff/tasks` & `PATCH /api/staff/tasks/:id` — Staff task list, progress updates, and completion photo uploads
- `GET /api/notifications` & `PATCH /api/notifications/:id/read` — User notification center
- `POST /api/contact` — Submit public contact inquiry
