# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

- Presentation tier decision: Keep route components responsible for rendering and user-visible loading, empty, success, and error states. Use the shared frontend API client for relative `/api` requests; keep request construction and fetch behavior out of individual components.
- Logic tier decision: Keep HTTP handling in Express routes and capability behavior in explicit services. Validate request input at the API boundary and return deliberate 4xx responses for invalid or missing resources; do not add authentication in this exercise.
- Data tier decision: Enforce required fields and references in Mongoose schemas, and use the shared database configuration. Seed stable demo records with upserts, preserve unrelated records, and reconcile a seeded user's membership when their demo team changes.
- Activity tracking approach: Validate activity type, positive minutes, and well-formed IDs, then confirm the referenced user and team exist before writing. Store those references and submitted activity fields, calculate points from minutes at one point per minute, and assign the occurrence timestamp on creation.
- Team management approach: List teams with their submitted names, mascots, and members. Create teams with the submitted name and mascot, default omitted members to an empty list, and reject a missing name with `400`.
- Leaderboard approach: Include teams with zero activity points, total each team's activity points, sort highest total first, and assign ranks starting at 1.
- Workout suggestions approach: Find the user by email, prefer workouts matching their fitness goal, and use recent activity as a fallback or additional matching signal. Explain the selected match in each suggestion's reason; return a deliberate 4xx when the user does not exist.

## Test plan

Run these commands from the repository root. Contract-test failures indicate the named tier is not meeting its behavior contract; build failures indicate a compile or production-bundle problem.

| Tier/check | Command | What a failure indicates | Baseline result |
| --- | --- | --- | --- |
| Data contract | `npm run test:data --prefix octofit-tracker/backend` | Missing schema validation or incorrect/non-idempotent seed behavior. | 4 failed, 1 passed: required fields were not enforced for User, Team, Activity, or Workout; seed preservation/idempotency passed. |
| API contract | `npm run test:api --prefix octofit-tracker/backend` | Route status codes, validation, persistence, aggregation, or recommendation behavior violates the API contract. | 4 failed: activity and team POST returned `501`; leaderboard was empty; workout suggestions returned a non-matching first result. |
| Presentation contract | `npm test --prefix octofit-tracker/frontend` | A route is missing fetched-data rendering or accessible loading, empty, or error states, or does not request the expected API path. | 15 failed: all routes still rendered placeholder content instead of the contract states/data or expected workout request. |
| Backend build | `npm run build --prefix octofit-tracker/backend` | Backend TypeScript does not type-check. | Passed. |
| Frontend build | `npm run build --prefix octofit-tracker/frontend` | Frontend TypeScript or Vite production build fails. | Passed. |

After each implementation tier, rerun its contract command before proceeding. Once all three tier contracts pass, rerun both builds to verify the integrated application still compiles.
