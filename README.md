# COMP 3123 Assignment 2  PeopleDesk

A secure MERN employee directory. The React app calls an Express API; only the API connects to MongoDB. Each employee is tied to the authenticated user on the server.

## Stack and structure

- **Backend:** Node.js, Express, MongoDB/Mongoose, JWT, bcrypt, Helmet, express-validator, rate limits, Winston, Multer and CORS.
- **Frontend:** React, Vite, React Router and Axios with a shared interceptor.
- **Run:** Docker Compose (MongoDB, mongo-express, backend and frontend).

```text
Browser â†’ React (localhost:5173) â†’ Express API (localhost:5000) â†’ MongoDB (Compose network only)
                                              â””â†’ /uploads (persistent volume)
```

## Run with Docker Compose

1. Install Docker Desktop and clone this repository.
2. Copy `.env.example` to `.env`. Set a private `JWT_SECRET` (32+ random characters) and change the local mongo-express password. Never commit `.env`.
3. Run `docker compose up --build` from the project root.
4. Open the app at [http://localhost:5173](http://localhost:5173). The backend health endpoint is [http://localhost:5000/health](http://localhost:5000/health); mongo-express is at [http://localhost:8081](http://localhost:8081).
5. To stop, press Ctrl+C, then run `docker compose down`. The named MongoDB and picture volumes remain. Use `docker compose down -v` only when you intend to erase that local data.

MongoDB is not published to the host; only the backend connects to it by the Compose service name `mongo`. Uploaded images persist in the `employee-uploads` volume. Logs persist in `backend-logs`.

## Run locally without Docker

Start MongoDB locally, then set `MONGODB_URI` to `mongodb://127.0.0.1:27017/comp3123_assignment2` in `backend/.env`. Set `JWT_SECRET`, `PORT=5000`, and `CORS_ORIGIN=http://localhost:5173`. In separate terminals run `npm install && npm run dev` from `backend/` and `npm install && npm run dev` from `frontend/`. The frontend API base can be set in `frontend/.env` as `VITE_API_BASE_URL=http://localhost:5000/api/v1`.

## Environment variables

| Variable | Used by | Purpose |
|---|---|---|
| `MONGODB_URI` | backend | Mongo connection; Compose uses `mongo` and database `comp3123_assignment2` |
| `JWT_SECRET` | backend | Signs and verifies bearer tokens; keep private |
| `JWT_EXPIRES_IN` | backend | Token lifetime, default `1h` |
| `PORT` | backend | API port (Compose: `5000`) |
| `CORS_ORIGIN` | backend | Allowed browser origin(s), comma separated; no wildcard |
| `AUTH_RATE_LIMIT_WINDOW_MIN`, `AUTH_RATE_LIMIT_MAX` | backend | Signup/login limit window and request count |
| `API_RATE_LIMIT_WINDOW_MIN`, `API_RATE_LIMIT_MAX` | backend | General API limit window and request count |
| `VITE_API_BASE_URL` | frontend build | Public API base URL; frontend values are visible to visitors |
| `ME_CONFIG_BASICAUTH_USERNAME`, `ME_CONFIG_BASICAUTH_PASSWORD` | Compose | Local mongo-express login |

## API

Base path: `/api/v1`. Protected employee requests require `Authorization: Bearer <jwt>`.

| Method | Path | Auth | Result |
|---|---|---|---|
| POST | `/user/signup` | No | 201; `{ username, email, password }` |
| POST | `/user/login` | No | 200 and JWT; provide username or email plus password |
| GET | `/emp/employees` | Yes | 200, current user's employees |
| GET | `/emp/employees/search?department=&position=` | Yes | 200; owner-scoped, case-insensitive partial match; either or both filters |
| POST | `/emp/employees` | Yes | 201; multipart employee fields, optional `profile_picture` |
| GET | `/emp/employees/:eid` | Yes | 200; owned employee only |
| PUT | `/emp/employees/:eid` | Yes | 200; changed fields and optional replacement picture |
| DELETE | `/emp/employees?eid=...` | Yes | 204; owned employee only |
| GET | `/health` | No | 200 service and database status |

Profile images accept JPEG, PNG and WebP up to 2 MB. The API verifies file signatures, generates random names, serves them under `/uploads/`, and removes replaced/deleted files when possible. Passwords, tokens, file paths and request bodies are excluded from application logs.

## Authentication and authorization

Signup hashes passwords with bcrypt. Login returns a JWT. The frontend stores the token and basic user display data in `localStorage`, attaches the bearer token through an Axios request interceptor, and clears the session/redirects on a 401. Protected routes return to `/login` when signed out. `localStorage` is convenient and survives refreshes, but JavaScript can read it; an XSS flaw could expose the token. The backend derives the owner from the verified JWT and scopes every list, search, update and delete query to that user. Never trust a client-supplied owner ID.

## Frontend

Routes: `/login`, `/signup`, `/employees`, `/employees/add`, `/employees/:id`, `/employees/:id/edit`, plus a not-found screen. Employee forms use `FormData`; search calls the server API. The UI includes loading, empty and error states, image preview, upload limits, delete confirmation, responsive layouts, and friendly 401/409/400/403/404/429/network messages.

## Assignment submission checklist

The assignment submission asks for the following items:

- A ZIP of the backend Node.js application.
- A ZIP of the frontend React application.
- One screenshot showing data in MongoDB.
- Five to eight screenshots showing REST API tests in Postman.
- Five to eight screenshots showing React CRUD screens.
- Two to three screenshots showing search.
- GitHub repositories for the backend and frontend applications.
- The `docker-compose.yml` file for MongoDB, backend and frontend containers.

Keep `.env`, database credentials, JWTs and real personal information out of screenshots and ZIP files. Include `.env.example` so the project can be configured, but do not include your actual `.env`. Exclude `node_modules` from the ZIP files; dependencies can be installed from the package files.

## Postman and screenshot evidence

The Postman collection is `backend/postman/COMP3123_Assignment2.postman_collection.json`. It contains signup/login, employee CRUD, validation, ID errors, rate limiting, two-user ownership, search and picture upload requests. Run requests against the same backend and MongoDB used by the React app.

A clear set of seven Postman screenshots is:

1. Successful signup (`201`).
2. Successful login (`200`).
3. Create employee (`201`).
4. Get all employees (`200`).
5. Get one employee by ID (`200`).
6. Update employee (`200`).
7. Delete employee (`204`).

Show the request and response status/body where possible. Include at least one expected failure (for example, missing JWT or invalid input) if it fits within the requested five-to-eight screenshots. Redact the login JWT and any saved token variables before capturing images; never submit a bearer token.

For React CRUD, capture five to eight screens that demonstrate the workflow: the employee directory, the add form, the directory after creating a record, the employee detail page, the edit form, the updated record, and the directory after deleting the test record. This is seven screenshots when each state is captured separately. Use test data.

For search, capture two or three screens showing filtered results (for example, by department and by position). A no-results search can be used as a third screen if useful.

For the MongoDB screenshot, create a test user and employee first. Open mongo-express at `http://localhost:8081`, select the `comp3123_assignment2` database, then the `employees` collection and show a sample document. The original Compose setup keeps MongoDB private from the host; mongo-express can view it without exposing port `27017`. If using MongoDB Compass instead, only add a temporary `27017:27017` mapping while capturing the screenshot, then remove it and restart Compose. Hide password hashes and secrets.

The assignment also calls for a screenshot of the UI security demonstration. For that check, create User A and User B in separate browser sessions, add an employee under each, then verify that each user's list/search only shows their own employees. Try opening the other user's employee URL and verify view/update/delete are rejected by the API. Other useful negative cases include a logged-out redirect, invalid login, duplicate signup, invalid or oversized image, and rate limiting (`429`). Follow the instructor's requirements if the screenshot categories overlap.

Logs are written to `backend/logs/app.log` and `backend/logs/error.log` locally (Compose volume `backend-logs`). `GET /health` reports API uptime, timestamp and MongoDB connection state. Use test-only credentials and redact personal information in evidence.

## AI and academic integrity

Generative AI assistance is allowed by the provided assignment brief. Review and understand the implementation, cite assistance as required by the course, and submit the D2L AI Usage Declaration. You are responsible for verifying the final behavior and explaining it during evaluation.

