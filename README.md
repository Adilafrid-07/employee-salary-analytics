# Employee Salary Analytics System

UpStartInterns Full Stack Development Internship — **Task 03**.

> **Current Stage:** Complete full-stack Employee Salary Analytics System — SQLite persistence, Express CRUD API, analytics aggregation endpoint, responsive Employee Management UI, and live Chart.js visualizations.

## Tech Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Charts:** Chart.js (served locally at `/vendor/chart.umd.min.js`)
- **Backend:** Node.js, Express 5
- **Database:** SQLite (`better-sqlite3`, file-backed persistent storage with WAL mode)

## Project Structure

```text
Task-03-CRUD-Database/
├── backend/
│   ├── database/
│   │   ├── .gitkeep              # Keeps database directory tracked in git
│   │   └── employees.db          # Auto-created SQLite database (gitignored)
│   ├── src/
│   │   ├── config/
│   │   │   └── database.js       # SQLite connection, pragmas, schema auto-init
│   │   ├── controllers/
│   │   │   ├── analyticsController.js # HTTP handler for /api/analytics
│   │   │   └── employeeController.js  # HTTP handlers for employee CRUD endpoints
│   │   ├── middleware/
│   │   │   ├── errorHandler.js        # 404 and centralized JSON error handlers
│   │   │   └── validateEmployee.js    # Server-side ID and payload validation
│   │   ├── models/
│   │   │   ├── analyticsModel.js      # SQLite aggregation queries for charts
│   │   │   └── employeeModel.js       # Parameterized SQLite CRUD queries
│   │   ├── routes/
│   │   │   ├── analyticsRoutes.js     # /api/analytics Express router
│   │   │   └── employeeRoutes.js      # /api/employees Express router
│   │   └── server.js                  # Express entry point, static & vendor serving
│   ├── .env.example              # Environment variable template
│   ├── package.json
│   └── package-lock.json
├── frontend/
│   ├── assets/                   # Reserved for images/icons
│   ├── css/
│   │   └── styles.css            # Responsive white/blue dashboard design system
│   ├── js/
│   │   ├── api.js                # fetch() wrapper for /api/employees, /api/analytics, /api/health
│   │   ├── app.js                # App state, routing, modals, CRUD & analytics sync
│   │   ├── charts.js             # Chart.js bar, doughnut, scatter, and trend charts
│   │   ├── ui.js                 # Safe DOM renderers, KPIs, tables, toasts
│   │   └── validation.js         # Client-side form validation
│   └── index.html                # Dashboard, Employee Management, Analytics & modals
├── .gitignore
└── README.md
```

## Database Schema

The database file defaults to `backend/database/employees.db` (configurable via `DB_PATH`) and initializes automatically on startup using `CREATE TABLE IF NOT EXISTS` so existing records are preserved across server restarts.

### `employees` table

| Column         | Type     | Constraints                                 |
| -------------- | -------- | ------------------------------------------- |
| `id`           | INTEGER  | `PRIMARY KEY AUTOINCREMENT`                 |
| `name`         | TEXT     | `NOT NULL`, non-empty (`TRIM(name) <> ''`)  |
| `department`   | TEXT     | `NOT NULL`, non-empty                       |
| `job_role`     | TEXT     | `NOT NULL`, non-empty                       |
| `experience`   | INTEGER  | `NOT NULL`, `>= 0`                          |
| `salary`       | REAL     | `NOT NULL`, `>= 0`                          |
| `joining_date` | DATE     | `NOT NULL`, non-empty                       |
| `created_at`   | DATETIME | `DEFAULT CURRENT_TIMESTAMP`                 |

## Persistence Details

- Uses a file-backed SQLite database (`employees.db`), never in-memory storage or `localStorage`.
- Enables `journal_mode = WAL`, `synchronous = FULL`, `foreign_keys = ON`, and `busy_timeout = 5000`.
- Ensures `backend/database/` is created automatically if missing.
- Closes the SQLite connection gracefully on `SIGINT` and `SIGTERM`.

## Setup & Commands

Requires Node.js `>= 22`.

```bash
cd backend
npm install
```

Optional: copy `.env.example` to `.env` to override defaults (`PORT` or `DB_PATH`).

- **Initialize the database manually:**
  ```bash
  npm run db:init
  ```
- **Start the backend server (also auto-initializes the database and serves the frontend):**
  ```bash
  npm start
  ```
  Then open `http://localhost:3000` in your browser.
- **Start in watch mode (development):**
  ```bash
  npm run dev
  ```
- **Load a custom `.env` file (Node 22+):**
  ```bash
  node --env-file=.env src/server.js
  ```

### Health Check Endpoint

Once the server is running:

- `GET http://localhost:3000/api/health` → `{ "status": "ok", "database": "connected" }`

## Employee CRUD API

All employee endpoints return JSON with a consistent envelope (`success`, `message`, and `data` / `count` on success or `errors` on validation failures).

| Method | Endpoint | Description | Success Status |
| --- | --- | --- | --- |
| `GET` | `/api/employees` | Retrieve all employees | `200 OK` |
| `GET` | `/api/employees/:id` | Retrieve one employee by ID | `200 OK` |
| `POST` | `/api/employees` | Add a new employee | `201 Created` |
| `PUT` | `/api/employees/:id` | Update an existing employee | `200 OK` |
| `DELETE` | `/api/employees/:id` | Delete an employee | `200 OK` |

### Request Body (`POST` and `PUT`)

```json
{
  "name": "Asha Nair",
  "department": "Engineering",
  "job_role": "Software Engineer",
  "experience": 3,
  "salary": 85000.5,
  "joining_date": "2024-06-15"
}
```

### Validation Rules

- `id` route parameter must be a positive integer (otherwise `400 Bad Request`).
- `name`, `department`, `job_role`, and `joining_date` are required non-empty strings (trimmed on save).
- `joining_date` must be a valid calendar date in `YYYY-MM-DD` format.
- `experience` must be a non-negative integer (JSON number).
- `salary` must be a non-negative finite number (JSON number).
- Malformed JSON or missing/non-object bodies return `400 Bad Request`.
- Missing employee records and unknown routes return `404 Not Found`.
- Unexpected server errors return `500 Internal Server Error`.

## Salary Analytics API & Charts (Stage 4)

- `GET /api/analytics` — Computes real-time SQLite aggregations directly from the `employees` table:
  - `summary`: `totalEmployees`, `totalPayroll`, `averageSalary`, `highestSalary`, `lowestSalary`, `salarySpread`, `averageExperience`, `departmentCount`, `highestEarner`.
  - `byDepartment`: case-insensitive department grouping with `employeeCount`, `sharePercent`, `totalSalary`, `averageSalary`, `minSalary`, `maxSalary`, and `averageExperience`.
  - `experiencePoints`: employee records ordered by experience for scatter plotting.
  - `hiringTrends`: monthly hire counts, cumulative headcount, and average starting salary grouped by `joining_date` month (`YYYY-MM`).
- Interactive Chart.js visualizations:
  - Dashboard preview: **Average Salary by Department** bar chart.
  - Analytics view: **Salary by Department** (Average / Total toggle), **Employee Headcount Share** (doughnut), **Salary vs. Experience** (scatter), **Hiring Trends** (Cumulative / Monthly toggle), and **Department Breakdown** table.
