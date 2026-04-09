# Task Manager App

A full-stack task manager with a React + Vite frontend and a Node.js + Express backend.

## Features

- Create, edit, complete, archive, restore, and delete tasks
- Organize tasks with category, priority, due date, notes, and pinning
- Filter by active, completed, overdue, pinned, and archived states
- Search tasks and sort them in multiple ways
- File-based backend persistence through `backend/tasks.json`
- Automated backend API tests
- Docker support for running frontend and backend together

## Project Structure

```text
Task Manager app/
├── backend/
│   ├── app.js
│   ├── index.js
│   ├── tasks.json
│   ├── test/
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   ├── nginx.conf
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
└── README.md
```

## Local Setup

Install dependencies in both apps:

```bash
cd backend
npm install
```

```bash
cd frontend
npm install
```

## Run Locally

Start the backend:

```bash
cd backend
npm run dev
```

Start the frontend in another terminal:

```bash
cd frontend
npm run dev
```

Default URLs:

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:3001`

## Automated Tests

The backend API test suite uses Node's built-in test runner plus `supertest`.

Run tests with:

```bash
cd backend
npm test
```

Covered flows include:

- listing tasks
- including archived tasks
- creating tasks
- validation errors
- updating tasks
- deleting tasks

## Docker Setup

Run the full stack with Docker Compose:

```bash
docker compose up --build
```

This starts:

- frontend on `http://localhost:8080`
- backend on `http://localhost:3001`

Stop containers with:

```bash
docker compose down
```

## Build Check

Frontend production build:

```bash
cd frontend
npm run build
```

## Notes

- Backend data is stored in [tasks.json](c:/Users/salon/OneDrive/Desktop/Task%20Manager%20app/backend/tasks.json).
- The frontend API base URL can be configured with `VITE_API_URL`.
- Docker uses the frontend build output served by Nginx.
