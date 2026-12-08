# Fahmak 3alena (فهمك علينا)

A learning platform: courses, adaptive quizzes with an integrity monitor, gamification, an AI study assistant, and live tutoring rooms. The repository holds a Spring Boot API, an Angular 21 portal, a Postgres + Redis dev stack, and the project's requirements and design documents.

## What the system does

The backend is a modular monolith under `backend/src/main/java/com/fahmak/alena/`, one package per module, each with its own controller, service, repository, entity and DTO layer. The HTTP surface is:

| Module | Base path | What it covers |
|---|---|---|
| `user` | `/api/auth`, `/api/users`, `/api/preferences` | Registration, login, profile updates, accessibility preferences |
| `course` | `/api/courses` | Course catalogue, course details, enrolment |
| `assessment` | `/api/assessments` | Quiz sessions, answers, session submission, integrity events and reports |
| `gamification` | `/api/gamification` | XP, achievements, leaderboard, user profile |
| `ai` | `/api/ai` | AI assistant chat and conversation history |
| `immersive` | `/api/immersive-hub` | Immersive study sessions and peers |
| `instructor` | `/api/instructor` | Instructor-side course and grading endpoints |
| `admin` | `/api/admin` | Administration endpoints |
| `notification` | `/api/notifications` | In-app notifications |
| `payment` | `/api/payment` | Stripe-backed payment endpoints |

The portal in `frontend/src/app/features/` mirrors that: `landing`, `auth` (login and register with Google/Facebook), `student-dashboard`, `instructor-dashboard`, `admin-dashboard`, `course-management`, `course-details`, `adaptive-assessment`, `ai-chat`, `gamification` screens (`leaderboard`, `achievements`), `library`, `tutoring-room` and `virtual-classroom` (ZegoCloud video), `immersive-hub`, `accessibility-preferences`, `pricing` and `profile-settings`.

Requirements, API notes, the design and the ERD live in `document/` and `schema/` (`schema/schema.mmd` and rendered variants).

## Stack

Versions are taken from `backend/pom.xml` and `frontend/package.json`.

| Part | Technology |
|---|---|
| API | Spring Boot 4.1.0, Java 17, Spring Web, Spring Data JPA, Spring Security, Spring Cache, Spring Data Redis, WebSocket, Bean Validation |
| API libraries | JJWT 0.12.6, google-api-client 2.7.2, stripe-java 24.1.0, Lombok, H2 and PostgreSQL drivers, Testcontainers + JUnit 5 for tests |
| Portal | Angular 21.2 with zoneless change detection and signals, Angular SSR (`@angular/ssr` 21.2), TypeScript 5.9, Tailwind CSS 4, GSAP 3.15, RxJS 7.8 |
| Portal extras | `@splinetool/viewer` 1.12, `@zegocloud/zego-uikit-prebuilt` 2.17, `@ngrx/signals` 21 |
| Portal tests | Vitest 4 with jsdom through `@analogjs/vite-plugin-angular`, Cypress for end-to-end specs |
| Infrastructure | Docker Compose with PostgreSQL 15, Redis 7 and a backup job |

## Repository layout

```
backend/     Spring Boot API (modular monolith: user, course, assessment, gamification, ai, immersive, instructor, admin, notification, payment)
frontend/    Angular 21 portal (SSR), Vitest specs, Cypress e2e specs
devops/      docker-compose.yml for PostgreSQL, Redis and database backups
schema/      database schema in Mermaid plus rendered PNG/SVG/PDF
document/    context, requirements, design and UX, API endpoints, planning, reports
scripts/     run.bat to start backend and frontend together on Windows
```

## Run it locally

Requirements: JDK 17 or newer, Node.js 20 or newer, and PostgreSQL plus Redis. The quickest way to get the two services is:

```bash
cd devops
docker compose up -d postgres redis
```

### API

```bash
cd backend
./mvnw spring-boot:run
```

It listens on `http://localhost:8080` and connects to PostgreSQL on `localhost:5432/fahmak_alena`. Redis is used for caching, so the cache-backed endpoints need it running.

### Portal

```bash
cd frontend
npm ci
npm start          # http://localhost:4200
```

`npm ci` works against the lockfile in this repository. The portal talks to the API on port 8080.

On Windows, `scripts\run.bat` starts both processes.

### Demo accounts

The backend seeds demo users when its initialiser runs: `ahmed@fahmak.com` and `sara@fahmak.com` (instructors), `youssef@fahmak.com` (student) and `admin@fahmak.com` (admin). Passwords are set by the seeder; check `backend/src/main/java/com/fahmak/alena/config/` before relying on them.

## Tests

Portal unit tests:

```bash
cd frontend
npm test
```

63 specs in 16 files pass, covering the auth store and guards, login and register, both dashboards, the adaptive assessment, the AI chat, the tutoring room, the immersive hub, the sidebar and header, and the accessibility preferences screen.

The API has 23 JUnit test classes under `backend/src/test/java`, including service tests, controller tests and Testcontainers integration tests. They need JDK 17+ and Docker for the container-backed ones, so they were not run while preparing this README (the machine available had JDK 11 and no Docker).

Cypress end-to-end specs are in `frontend/cypress/e2e/`; they need both apps running.

## Known limitations

- **Secrets are committed.** The API's `application.properties` carries a JWT signing secret and the database password, the tutoring room component carries a ZEGOCLOUD server secret in client code, and `backend/data/fahmak_alena.mv.db` (a local H2 database file) is tracked. Rotate all of them and supply them through the environment instead (`JWT_SECRET` and `SPRING_DATASOURCE_PASSWORD` are picked up by Spring Boot's relaxed binding); a server secret must never be shipped inside the Angular bundle.
- **No migrations.** The schema is created by Hibernate from the entities.
- **No CI.** Nothing runs the test suites automatically.
- **The production build was not verified here.** `ng build` needs more memory than the 2 GB machine used for this pass had, so the portal was verified through its test suite rather than a built bundle, and no screenshots are included.
- **Third-party keys.** Google/Facebook sign-in, ZegoCloud video rooms, Stripe payments and the AI assistant each need their own credentials before those features work end to end.

## Author

Youssef Hassan.

## License

MIT, see [LICENSE](LICENSE).
