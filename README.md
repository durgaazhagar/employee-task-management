# Employee Task Management & Real-Time Productivity System

A college-level, industry-style employee task management app: owners create
and assign tasks, employees track and update them, and (in a later step)
everyone sees changes in real time over WebSocket.

**Status: project foundation only.** Authentication, database business
logic, WebSocket events, and reports are not implemented yet — see
[What's next](#whats-next).

## Stack

- **Frontend:** React + Vite, Tailwind CSS v4, React Router, Axios, Lucide icons
- **Backend:** Python, FastAPI, SQLAlchemy, PostgreSQL, JWT auth (planned), Pydantic
- **Real-time:** FastAPI WebSocket (planned)

## Project structure

```
employee-task-management/
├── frontend/               React + Vite app
│   └── src/
│       ├── components/     Sidebar, Topbar, StatCard, PlaceholderPage
│       ├── pages/           owner/, employee/, Login, NotFound
│       ├── layouts/        DashboardLayout (sidebar + topbar shell)
│       ├── services/       api.js (Axios instance)
│       ├── context/        AuthContext (skeleton)
│       └── utils/          constants.js (shared status/priority/role enums)
├── backend/                 FastAPI app
│   └── app/
│       ├── api/             health.py, router.py (route aggregator)
│       ├── core/            config.py (env-based settings)
│       ├── db/               base.py, session.py (SQLAlchemy setup)
│       ├── models/          empty — SQLAlchemy models go here next
│       ├── schemas/         empty — Pydantic schemas go here next
│       ├── services/        empty — business logic (e.g. deadline risk engine) goes here next
│       ├── websocket/       empty — WebSocket handlers go here next
│       └── main.py           FastAPI app entrypoint
└── README.md
```

## Running the frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Opens at **http://localhost:5173**. You'll see the login screen; the two
links under the form ("Preview owner dashboard" / "Preview employee
dashboard") jump straight to each dashboard shell since there's no auth yet.

## Running the backend

```bash
cd backend
python3 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload
```

Runs at **http://localhost:8000**. Check it's alive:

- http://localhost:8000/ → `{"message": "Employee Task Management API is running"}`
- http://localhost:8000/api/health → `{"status": "ok"}`
- http://localhost:8000/docs → interactive Swagger UI

**Note:** the backend starts fine without PostgreSQL running, because
SQLAlchemy doesn't open a connection until something actually queries the
database — and nothing does yet. You'll need PostgreSQL running and
`DATABASE_URL` set correctly before the next step (models + migrations).

## Environment variables

**frontend/.env** (copy from `.env.example`)
| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | Base URL of the FastAPI `/api` router |
| `VITE_WS_BASE_URL` | WebSocket URL (used once real-time is built) |

**backend/.env** (copy from `.env.example`)
| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `SECRET_KEY` | JWT signing secret — generate with `python -c "import secrets; print(secrets.token_urlsafe(48))"` |
| `ALGORITHM`, `ACCESS_TOKEN_EXPIRE_MINUTES` | JWT settings |
| `CORS_ORIGINS` | Comma-separated frontend origins allowed to call the API |

## What's next

In priority order, matching the PRD:

1. **Authentication** — JWT login/signup, password hashing, protected routes, role-based guards (owner vs employee) on both frontend and backend.
2. **Database models & migrations** — `users`, `tasks`, `task_activities`, `task_comments`, `leave_requests`, `notifications`, `task_reassignments` as SQLAlchemy models + Alembic migrations.
3. **Employee management** — CRUD endpoints and the Employee Management screen.
4. **Task management** — CRUD, assignment, progress/status updates, priority/deadline handling, and the Task Management + Task Details screens.
5. From there: activity tracking, comments, blockers, leave + reassignment workflow, the deadline risk engine, notifications, WebSocket real-time updates, and reports — each as its own step.

Say which one to build next and it'll be scoped the same way: smallest
necessary changes, clear list of files touched, and how to test it.
