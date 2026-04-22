# shiftro-course-service

Course management microservice for the Shiftro edtech platform. Owns courses, cohorts (scheduled batches of a course), and enrollments. Validates JWTs by calling `shiftro-auth-service` over gRPC.

## Architecture

```
 Frontend (React)
      │  REST
      ▼
┌─────────────────────┐       gRPC        ┌──────────────────────┐
│ shiftro-course-svc  │ ────VerifyToken──▶ │ shiftro-auth-service │
│     (port 5002)     │ ◀─── user info ── │    (port 50051)      │
└─────────────────────┘                    └──────────────────────┘
      │
      ▼
┌─────────────────────┐
│ PostgreSQL          │
│ (shiftro_courses)   │
└─────────────────────┘
```

This service is a **gRPC client** — it does not expose a gRPC server. It depends on auth-service being reachable on its configured gRPC port.

## Responsibilities

- **Courses**: CRUD for course offerings (admin)
- **Cohorts**: CRUD for scheduled batches of each course (admin)
- **Enrollments**: users reserve seats in cohorts, admins confirm them
- **Public catalog**: anyone can browse published courses
- **gRPC client to auth-service**: validates tokens, fetches user info for admin dashboards

## Data model

| Table         | Owns / references                                      |
|---------------|--------------------------------------------------------|
| `courses`     | Course offerings                                       |
| `cohorts`     | FK → `courses.id`                                      |
| `enrollments` | FK → `cohorts.id`; `user_id` references auth-service (no cross-DB FK) |

> **Why no FK from `enrollments.user_id` to `users`?** Each microservice owns its own database — this is the "database per service" pattern. Cross-service integrity is maintained at the application layer (via gRPC calls), not via FKs.

## Tech stack

- Node.js + Express (REST)
- `@grpc/grpc-js` (gRPC client)
- PostgreSQL (via `pg`)
- express-validator

## Project structure

```
shiftro-course-service/
├── migrations/
│   └── 001_create_courses_cohorts_enrollments.sql
├── src/
│   ├── config/db.js
│   ├── controllers/
│   │   ├── course.controller.js
│   │   ├── cohort.controller.js
│   │   └── enrollment.controller.js
│   ├── middleware/auth.middleware.js     # Uses gRPC to validate tokens
│   ├── models/
│   │   ├── course.model.js
│   │   ├── cohort.model.js
│   │   └── enrollment.model.js
│   ├── routes/
│   │   ├── course.routes.js
│   │   ├── cohort.routes.js
│   │   └── enrollment.routes.js
│   ├── grpc/authClient.js                # gRPC client to auth-service
│   ├── utils/
│   │   ├── migrate.js
│   │   └── slug.js
│   ├── app.js
│   └── server.js
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Prerequisites

- Node.js 18+
- PostgreSQL 14+
- The `shiftro-proto` and `shiftro-auth-service` repos cloned in sibling directories:
  ```
  ~/projects/shiftro/
  ├── shiftro-proto/
  ├── shiftro-auth-service/
  └── shiftro-course-service/   ← you are here
  ```
- `shiftro-auth-service` must be **running** (so its gRPC server on port 50051 is reachable)

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Create the database

```bash
createdb shiftro_courses
```

### 3. Configure environment

```bash
cp .env.example .env
# Edit .env as needed. Defaults assume auth-service runs on localhost:50051.
```

### 4. Run migrations

```bash
npm run migrate
```

### 5. Start auth-service first

In a separate terminal:
```bash
cd ../shiftro-auth-service
npm run dev
```

### 6. Start course-service

```bash
npm run dev
```

You should see:
```
Course service REST listening on http://localhost:5002
Auth service gRPC target: localhost:50051
```

## REST API reference

Base URL: `http://localhost:5002/api`

### Public endpoints

| Method | Path                     | Description                            |
|--------|--------------------------|----------------------------------------|
| GET    | `/courses`               | List all published courses             |
| GET    | `/courses/slug/:slug`    | Get one course by slug, with cohorts   |
| GET    | `/health`                | Health check                           |

### Student endpoints (require `Authorization: Bearer <token>`)

| Method | Path                                   | Description                           |
|--------|----------------------------------------|---------------------------------------|
| POST   | `/enrollments`                         | Reserve a seat in a cohort            |
| GET    | `/enrollments/me`                      | List my enrollments                   |
| DELETE | `/enrollments/cohort/:cohortId`        | Withdraw from a cohort                |

### Admin endpoints (require role `admin`)

| Method | Path                                   | Description                      |
|--------|----------------------------------------|----------------------------------|
| GET    | `/courses/admin/all`                   | List all courses (incl. drafts)  |
| POST   | `/courses`                             | Create a course                  |
| PATCH  | `/courses/:id`                         | Update a course                  |
| DELETE | `/courses/:id`                         | Delete a course                  |
| POST   | `/cohorts`                             | Create a cohort                  |
| PATCH  | `/cohorts/:id`                         | Update a cohort                  |
| DELETE | `/cohorts/:id`                         | Delete a cohort                  |
| GET    | `/enrollments/cohort/:cohortId`        | List enrollments for a cohort    |
| PATCH  | `/enrollments/:id/confirm`             | Confirm an enrollment            |

## Example: create a course (admin)

```bash
# 1. Login as admin to get a token (against auth-service)
TOKEN=$(curl -s -X POST http://localhost:5001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@shiftro.dev","password":"yourpassword"}' | jq -r .token)

# 2. Create a course
curl -X POST http://localhost:5002/api/courses \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "title": "Full-Stack Web Development",
    "description": "Learn React, Node.js, PostgreSQL from scratch",
    "syllabus": "Week 1-4: Frontend...",
    "instructor": "Your Name",
    "durationWeeks": 12,
    "priceInr": 49999,
    "level": "beginner",
    "isPublished": true
  }'

# 3. Create a cohort for this course
curl -X POST http://localhost:5002/api/cohorts \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "courseId": "<course-uuid-from-step-2>",
    "name": "Batch January 2026",
    "startDate": "2026-01-15",
    "endDate": "2026-04-10",
    "capacity": 30
  }'
```

## Example: student enrolls

```bash
# Login as student, get token
STUDENT_TOKEN=$(curl -s -X POST http://localhost:5001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@example.com","password":"password123"}' | jq -r .token)

# Reserve a seat
curl -X POST http://localhost:5002/api/enrollments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $STUDENT_TOKEN" \
  -d '{"cohortId": "<cohort-uuid>"}'

# View my enrollments
curl http://localhost:5002/api/enrollments/me \
  -H "Authorization: Bearer $STUDENT_TOKEN"
```

## How the gRPC call works

When a request with a JWT arrives at a protected endpoint:

1. `requireAuth` middleware extracts the token from the `Authorization` header
2. Middleware calls `authClient.verifyToken(token)` which opens a gRPC connection to auth-service
3. Auth-service decodes the JWT using its private `JWT_SECRET` and returns `{ valid, userId, email, role }`
4. If valid, the request proceeds with `req.user` populated; if not, 401 is returned

Only auth-service knows the JWT secret. This is the correct security boundary.

## Future work

- Caching VerifyToken responses briefly (reduces gRPC load)
- Pagination on list endpoints
- Soft-delete for courses
- Full-text search
- Integration tests with a test PostgreSQL container

## License

MIT
