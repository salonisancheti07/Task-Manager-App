# Task Manager App

A small full stack Task Manager application built with:

- `React` + `Vite` for the frontend
- `Node.js` + `Express` for the backend

The app allows users to create, view, update, complete, archive, and delete tasks through a simple interface connected to a REST API.

## Features

- View all tasks
- Add a new task
- Edit an existing task
- Mark tasks as completed
- Delete tasks
- Search and filter tasks
- Filter by active, completed, overdue, pinned, and archived states
- Persist tasks using file-based storage
- Show loading and error states
- Basic backend validation for incoming task data

## Project Structure

```text
Task Manager app/
├── backend/
│   ├── index.js
│   ├── tasks.json
│   └── package.json
├── frontend/
│   ├── src/
│   └── package.json
└── README.md
```

## Requirements

Make sure these are installed:

- `Node.js` 18+ recommended
- `npm`

## Setup

Install dependencies for both apps.

### Backend

```bash
cd backend
npm install
```

### Frontend

```bash
cd frontend
npm install
```

## Running the Project

You need two terminals.

### 1. Start the backend

```bash
cd backend
npm run dev
```

The backend runs on:

```text
http://localhost:3001
```

### 2. Start the frontend

```bash
cd frontend
npm run dev
```

The frontend runs on the Vite local URL, usually:

```text
http://localhost:5173
```

## API Endpoints

### `GET /tasks`

Returns all tasks.

### `POST /tasks`

Creates a new task.

Example body:

```json
{
  "title": "Prepare project demo",
  "category": "Work",
  "priority": "high",
  "dueDate": "2026-04-15T00:00:00.000Z",
  "notes": "Final review before sending",
  "pinned": true
}
```

### `PATCH /tasks/:id`

Updates task fields such as:

- `title`
- `completed`
- `priority`
- `category`
- `dueDate`
- `notes`
- `pinned`
- `archived`

### `DELETE /tasks/:id`

Deletes a task permanently.

## Data Storage

This project uses simple file-based persistence.

- Tasks are stored in [backend/tasks.json](/c:/Users/salon/OneDrive/Desktop/Task%20Manager%20app/backend/tasks.json)
- This keeps tasks available after backend restarts
- A database was intentionally not added because the assignment allows in-memory or file-based storage

## Validation

The backend validates:

- `title` must be a non-empty string
- `completed` must be a boolean
- `priority` must be `low`, `medium`, or `high`
- `notes` must be a string
- `dueDate` must be empty or a valid date string
- `pinned` must be a boolean
- `archived` must be a boolean

## Assumptions and Trade-offs

- I kept the stack lightweight and used file storage instead of a database to match the assignment scope.
- I included some extra features like pinning, archiving, category filters, and dashboard insights after the core CRUD requirements were completed.
- The original assignment only requires updating task status with `PATCH`, but the current API supports broader task updates for a better editing experience.
- Completed tasks can be archived instead of immediately removed, which is safer for day-to-day use.
- Tests and Docker were not added yet.

## Build Check

Frontend production build:

```bash
cd frontend
npm run build
```

Backend syntax check:

```bash
node --check backend/index.js
```

## Assignment Coverage

### Core requirements covered

- Display task list
- Add new task
- Mark task as completed
- Delete task
- Loading and error states
- REST API with `GET`, `POST`, `PATCH`, and `DELETE`
- Basic validation
- Clear JSON responses

### Bonus items covered

- Filter tasks by completed/incomplete status
- Edit an existing task title
- Persist tasks after refresh

### Not included yet

- Automated tests
- Docker setup

