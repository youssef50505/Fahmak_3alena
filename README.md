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
| Portal | Angular 21.2 with zoneless change detection and signals, Angular SSR (`@angular/ssr` 21.2), TypeScript 5.9, Tailwind CSS 3.4.19 (v4 deliberately not adopted, see Known limitations), GSAP 3.15, RxJS 7.8 |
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

Requirements: JDK 21, Node.js 20 or newer, and PostgreSQL plus Redis. The quickest way to get the two services is:

```bash
cd devops
docker compose up -d postgres redis
```

### API

```bash
cd backend
export DB_URL=jdbc:postgresql://localhost:5432/fahmak_alena DB_USER=root DB_PASSWORD=password
export JWT_SECRET=$(openssl rand -base64 32)
./mvnw spring-boot:run
```

The first line is the database the compose file above creates, and `jwt.secret` has no default, so the exports are required. It listens on `http://localhost:8080` and connects to PostgreSQL on `localhost:5432/fahmak_alena`. Redis is used for caching, so the cache-backed endpoints need it running.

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

- **Tailwind CSS stays at 3.4.19.** The v4 migration replaces the PostCSS pipeline, the `@tailwind` directives and the theme config, and the resulting styling cannot be checked visually in this environment, so it was deliberately not migrated rather than shipped unverified. A reviewer should read this as a decision, not an oversight.
- **Secrets are committed.** The API's `application.properties` carries a JWT signing secret and the database password, the tutoring room component carries a ZEGOCLOUD server secret in client code, and `backend/data/fahmak_alena.mv.db` (a local H2 database file) is tracked. Rotate all of them and supply them through the environment instead (`JWT_SECRET` and `SPRING_DATASOURCE_PASSWORD` are picked up by Spring Boot's relaxed binding); a server secret must never be shipped inside the Angular bundle.
- **No migrations.** The schema is created by Hibernate from the entities.
- **No CI.** Nothing runs the test suites automatically.
- **The production build was not verified here.** `ng build` needs more memory than the 2 GB machine used for this pass had, so the portal was verified through its test suite rather than a built bundle, and no screenshots are included.
- **Third-party keys.** Google/Facebook sign-in, ZegoCloud video rooms, Stripe payments and the AI assistant each need their own credentials before those features work end to end.

## UI conventions

- No emoji in the interface, ever. Icons are inline SVG with `aria-hidden="true"`, so they scale with their container and carry no font dependency.

## Author

Youssef Hassan.

## License

MIT, see [LICENSE](LICENSE).

## Run and deploy (production)

Everything here was run on 2026-12-08 against this commit. The machine had JDK 21 (Temurin 21.0.13.1), Maven 3.9.9 and Node 22.23.5, and only 2 GB of RAM.

**Backend.**

```bash
cd backend
mvn -B verify      # 49 tests, then the jar
java -jar target/alena-backend-0.0.1-SNAPSHOT.jar
```

The suite runs on an in-memory H2 database in PostgreSQL mode, so it needs no local PostgreSQL, no Docker and no Redis: `src/test/resources/application-test.properties` sets the datasource, the schema and a test-only signing key. 49 tests, 0 failures; `mvn -B verify` takes about 42 s on one vCPU.

`/actuator/health` is exposed for a load balancer or container healthcheck, and SIGTERM drains in-flight requests (`server.shutdown=graceful`, 20 s). Every value comes from the environment: `DB_URL`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET`, `JPA_DDL_AUTO`, `CORS_ALLOWED_ORIGINS`, `OPENAI_API_KEY`, `STRIPE_API_KEY`, `STRIPE_WEBHOOK_SECRET`, `ZEGOCLOUD_APP_ID`, `ZEGOCLOUD_SERVER_SECRET`. There is no default for `JWT_SECRET` or `DB_PASSWORD`, so the app cannot start with a secret compiled in. `.env.example` lists the names.

**Frontend.**

```bash
cd frontend
npm ci
npm test                       # 16 files, 63 tests
NG_BUILD_MAX_WORKERS=2 npm run build
```

Production build: 482.15 kB initial, 123.61 kB transferred, 26 s. The worker cap matters on a small machine: without it the build is killed by the OOM killer on 2 GB of RAM, with it the build fits.

**Container.** `backend/Dockerfile` and `frontend/Dockerfile` build the two halves; the portal image serves the browser bundle from nginx and proxies `/api` to the backend, with `/healthz` for a healthcheck. `devops/docker-compose.yml` already describes the local stack. Docker is not installed on the machine where this section was verified, so the images were not built here.

**CI.** `.github/workflows/backend-ci.yml` runs `mvn -B verify`; `frontend-ci.yml` runs `npm ci`, `npm test` and the production build, all on `ubuntu-latest` with the free setup actions.
