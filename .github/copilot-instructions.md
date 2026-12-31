# Copilot instructions

## Project context

- This repository is a Spanish-language full-stack ecommerce demo.
- `frontend/` is a React 18 SPA built with Vite, React Router, Axios, Tailwind CSS, Vitest and Testing Library.
- `backend/` is a Node.js ES-module API built with Express 5, Mongoose and Zod, executed with `tsx`.
- TypeScript adoption is gradual: `frontend/src/services/api.ts`, `frontend/src/pages/Checkout.tsx`, `frontend/src/components/ui/*.tsx`, `frontend/src/utils/getApiErrorMessage.ts`, `frontend/src/lib/utils.ts`, `frontend/src/types/api.ts`, `backend/src/config/config.ts`, `backend/src/types/api.ts` and `backend/test/scripts.test.js` are typed; other modules remain JavaScript/JSX.
- Use Node.js 22.13+ within major 22 for both packages and Docker; `.nvmrc` selects major 22 and package `engines` declare the minimum. Both package lockfiles are versioned; use `npm ci` for reproducible installs.
- MongoDB stores users, products, pending/paid orders and processed Stripe events.
- The API is mounted under `/api`; frontend calls use `VITE_API_URL`, which must include `/api`.
- `DOCUMENTACION_TECNICA.md` and `AGENTS.md` are useful maps, but current source code and package manifests are the source of truth when they disagree.
- Do not assume that a frontend visibility check is authorization. The backend must enforce permissions.

## Repository map

- Frontend entry and routing: `frontend/src/main.jsx`, `frontend/src/App.jsx`.
- Shared frontend state: `frontend/src/context/AuthContext.jsx`, `frontend/src/context/CartContext.jsx`.
- HTTP client: `frontend/src/services/api.ts`.
- Frontend pages: `frontend/src/pages/`; admin pages in `frontend/src/pages/admin/`.
- Shared frontend UI: `frontend/src/components/`; admin components in `frontend/src/components/admin/`.
- Frontend tests: `frontend/src/**/*.test.jsx`, configured by `frontend/vitest.config.js` and `frontend/src/test/setup.js`.
- Backend composition: `backend/src/server.js`.
- API route definitions: `backend/src/routes/`.
- HTTP adapters: `backend/src/controllers/`.
- Business/data operations: `backend/src/services/`.
- Mongoose documents: `backend/src/models/`.
- Authentication, validation and rate-limit middleware: `backend/src/middleware/`.
- Request schemas: `backend/src/validators/requestSchemas.js`.
- Environment/configuration: `backend/src/config/config.ts`, `backend/src/config/rateLimits.js`, `backend/src/config/checkoutLimits.js`, `backend/.env.example`.
- Backend API tests: `backend/test/api.test.js`, `backend/test/scripts.test.js`.
- Operational scripts: `backend/scripts/grant-admin.js`, `backend/scripts/seed.js`.

## Architecture and conventions

### Backend

- Keep the existing flow: route -> middleware -> controller -> service -> Mongoose model.
- Controllers should catch errors and pass them to `next(error)`; do not duplicate error response logic.
- Use `HttpError` for expected HTTP errors and let `errorHandler` normalize responses.
- Use Zod schemas from `requestSchemas.js` with `validateBody`, `validateParams` or `validateQuery`; update schemas when contracts change. Admin queries use `validateQuery(adminQuerySchema)`.
- Product write routes use `isAuth` followed by `isAdmin`. Read routes remain public. All `/api/admin/*` routes use `isAuth` and `isAdmin`.
- Authentication uses JWT Bearer tokens with `id` and `role` claims. Signup always forces `role: 'user'`. `isAdmin` reloads the user with `User.findById` on every request and checks the current database role, so role revocation takes effect on the next protected request.
- `isAuth` currently reads `process.env.JWT_SECRET`; keep it synchronized with `config.jwtSecret` if configuration changes.
- Auth and checkout routes use the in-memory per-IP rate limiter from `middleware/rateLimit.js`; limits come from `config/rateLimits.js` (`RATE_LIMIT_WINDOW_MS`, `AUTH_RATE_LIMIT_MAX`, `CHECKOUT_RATE_LIMIT_MAX`). Exceeding a limit returns `429` with `Retry-After`.
- CORS allows default origins, comma-separated `CORS_ALLOWED_ORIGINS` and optionally Netlify previews when `CORS_ALLOW_NETLIFY_PREVIEWS=true`. Denied browser origins receive `403`. Export headers `X-Export-Total` and `X-Export-Truncated` are exposed.
- The Stripe webhook route must remain mounted before `express.json()` and use `express.raw()` so signature verification receives the exact bytes.
- Preserve webhook idempotency through `StripeEvent`; do not repeat paid order transitions.
- Checkout is server-authoritative: accept product IDs and quantities only, load current product name/price/stock from MongoDB, persist an order snapshot, and create Stripe Checkout from server data. It uses `optionalAuth` so guest and authenticated checkouts both work; authenticated orders store `userId`.
- Paid webhook processing updates order state and decrements inventory atomically in a MongoDB transaction. Do not introduce negative stock or decrement inventory outside the transaction.
- MongoDB transaction support requires a replica set, sharded cluster or load-balanced topology.
- `GET /api/payments/orders/:orderId/status` uses `optionalAuth` and `orderService.getStatus`; orders with `userId` are visible only to their owner, and mismatches return `404`.
- `GET /health/ready` uses `createReadinessHandler`/`isDatabaseReady` and returns `200` or `503` without exposing internals.
- `validateConfig()` checks required `MONGO_URI`, `JWT_SECRET`, valid `PORT` and well-formed `CORS_ALLOWED_ORIGINS` at startup. If either Stripe key is configured, both `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` are required; if neither is set, payments are disabled.

### Frontend

- Use the shared Axios instance from `frontend/src/services/api.ts`.
- The Axios request interceptor reads the current token from `localStorage` and sets `Authorization: Bearer <token>` on every request. The response interceptor dispatches `auth:unauthorized` on `401` responses when a token exists and the request is not `/auth/login` or `/auth/signup`; `AuthContext` listens, clears local auth and updates state.
- Keep shared auth/cart state in the existing contexts unless the task explicitly requires a different state design.
- `VITE_API_URL` must point to the API base including `/api`; the Vite proxy forwards `/api` to `http://localhost:5000`.
- `VITE_*` variables are browser-visible. Never place secrets in them.
- Use React Router routes declared in `frontend/src/App.jsx`. Admin routes live under `/admin/*` and `AdminLayout` shows login/access-denied states when the user is missing or not `admin`; route guards are presentation-only and backend authorization remains mandatory.
- Product management UI (create/edit/delete controls) is shown only to users with `role === 'admin'`, but backend checks remain authoritative.
- Preserve the existing Tailwind utility style and responsive breakpoints. Keep contrast tokens AA-compliant; `HeroCarousel` uses ARIA tab behavior with roving `tabIndex` and an explicit Pausar/Reanudar control.
- The cart persists in `localStorage` under `cartItems`, limits each quantity by product stock and `MAX_CART_QUANTITY` (100), and exposes `updateQuantity` and `clearCart`. Stored cart data must never be trusted as the source of price or stock; checkout revalidates on the server.
- `AuthContext` rehydrates from `localStorage` with `GET /api/auth/me`; invalid `401` clears credentials, while network failures expose `authError` and `retryAuth()` without discarding the session. It exposes `isLoading` while validation is pending.
- `AuthContext.logout()` removes the token and user and deletes the Axios Authorization default.
- The JWT remains in `localStorage` and is exposed to page JavaScript; treat XSS as a token theft risk. Switching to HttpOnly cookies also requires CSRF defenses.
- `Header` has an accessible mobile navigation toggle; it closes when a link is selected or Escape is pressed. The cart count uses total item quantities from `CartContext.itemCount`. Search and category navigation link to `/products?...#catalog-search`.
- `Products.jsx` syncs `q`, `category` and `page` with URL query parameters and paginates results; `FeaturedProducts` consumes `{ products, pagination }`. Home category CTAs pass `?category=...`.
- Login, signup, product form and checkout controls have associated labels or accessible names; preserve visible keyboard focus and responsive layouts.
- `Success.jsx` reads `pendingOrderId` from `sessionStorage`, rejects a different URL `orderId`, polls `GET /api/payments/orders/:orderId/status` for up to 60 seconds, cleans up on terminal states and clears the cart only after `paid`. `Cancel.jsx` removes `pendingOrderId`.
- Frontend tests use Vitest (`npm test`); preserve existing tests and add focused tests for context or checkout-result regressions.

## API contracts

- `POST /api/auth/signup`: rate-limited, validates name, email and password; returns 201 `{ msg: 'Usuario creado' }`.
- `POST /api/auth/login`: rate-limited; returns `{ token, user }`; the public user contains `id`, `name`, `email` and `role`.
- `GET /api/auth/me`: requires a valid Bearer token; returns `{ user: { id, name, email, role } }`.
- `GET /api/products`: public; query params `q` (max 100), `category` (max 100), `page` (default 1, min 1) and `limit` (default 12, max 50); returns `{ products, pagination }`.
- `GET /api/products/:id`: public; validates ObjectId params.
- `POST`, `PUT` and `DELETE /api/products...`: require `isAuth` and `isAdmin`; product fields allowlist `name`, `description`, `category`, `price` (positive integer), `imageURL` and `stock` (non-negative integer).
- `POST /api/payments/create-checkout-session`: rate-limited, `optionalAuth`; body is `{ items: [{ productId, quantity }] }`; 1-100 lines, quantity 1-100, ObjectIds of 24 hexadecimal characters.
- `GET /api/payments/orders/:orderId/status`: `optionalAuth`; returns `{ status, inventoryStatus }` for the owner (or guest order), otherwise `404`.
- `POST /api/payments/webhook`: raw JSON body with `stripe-signature`; requires `STRIPE_WEBHOOK_SECRET`.
- `/api/admin/*`: require `isAuth` and `isAdmin`; endpoints cover dashboard summary, orders, customers stats, products performance, payments, CSV/export reports and historical Stripe sync. List queries use `adminQuerySchema` (`from`, `to`, `period`, `status`, `paymentStatus`, `refundStatus`, `page`, `limit` max 100).
- `GET /health/ready`: public readiness check.
- Expected error JSON is `{ message, errors? }`. Validation errors use 400; missing auth 401; insufficient role, denied CORS origin or non-admin 403; missing resources 404; duplicate MongoDB keys 409; rate limiting 429; payment provider failures 502.

## Current behavior and known limits

- Product price and stock are trusted only after server-side lookup. Browser price/name fields are not checkout inputs.
- Checkout persists an order with a catalog snapshot and creates a Stripe session linked by `orderId`. Guest and authenticated flows are supported.
- The webhook verifies signature, amount/currency, event idempotency and inventory. A paid order with insufficient stock is marked `inventoryStatus: 'conflict'` and requires operational review/refund handling.
- There is no customer order-history endpoint, refund workflow, shipping/tax calculation or password recovery/email verification.
- Both packages have ESLint, typecheck and test scripts. Backend tests use `node --import tsx --test` with simulated models; frontend tests use Vitest with jsdom.
- GitHub Actions runs lint, backend tests, typecheck, frontend lint/typecheck/tests and production build on pull requests and pushes to `main`.
- Auth forms, catalog, product detail/form, checkout and admin pages use inline loading/error states; recoverable errors use `getApiErrorMessage`. Preserve these patterns.
- Product form `category` is optional in the backend schema with a default in Mongoose; description/imageURL/stock are also optional on create.
- `@stripe/stripe-js` is the only Stripe browser dependency; keep frontend and backend manifests free of unused packages and lockfiles in sync.
- `Success.jsx`/`Cancel.jsx` and order status checks are hardened against foreign `orderId` values and stale sessions; keep this behavior.
- Admin routes and Checkout are lazy-loaded with `React.lazy`/`Suspense`; Checkout imports `@stripe/stripe-js` dynamically when payment starts. Keep code splitting, memoized context values and lazy/async product images when editing these areas.
- No structured logging, Helmet/CSP or distributed rate-limit store is configured.

## Environment and secrets

- Backend required startup variables: `MONGO_URI`, `JWT_SECRET`; optional `PORT`.
- Payment variables: `STRIPE_SECRET_KEY` (checkout) and `STRIPE_WEBHOOK_SECRET` (webhook); both are required together whenever either is present.
- Rate limit variables: `RATE_LIMIT_WINDOW_MS`, `AUTH_RATE_LIMIT_MAX`, `CHECKOUT_RATE_LIMIT_MAX`.
- CORS variables: `CORS_ALLOWED_ORIGINS`, `CORS_ALLOW_NETLIFY_PREVIEWS`.
- Frontend variables: `VITE_API_URL`, `VITE_STRIPE_PUBLISHABLE_KEY`.
- Never commit `.env` files or expose backend secrets through `VITE_*`.
- `backend/.env.example` is the server template. The frontend currently has no versioned `.env.example`.
- CORS is configured in `backend/src/server.js`; update allowed origins or the preview rule when adding a deployed frontend origin.

## Commands

Run package commands from their respective directories (or use `npm --prefix <dir> run ...` from the root):

- Backend development: `npm run dev` (`tsx watch`)
- Backend production-style start: `npm start` (`tsx`)
- Backend lint: `npm run lint`
- Backend typecheck: `npm run typecheck`
- Backend tests: `npm test`
- Backend admin promotion: `npm run admin:grant -- <email> --confirm-email=<email>`
- Backend seed: `npm run seed`; cleanup: `npm run seed:clear`
- Frontend development: `npm run dev`
- Frontend lint: `npm run lint`
- Frontend typecheck: `npm run typecheck`
- Frontend tests: `npm test`
- Frontend production build: `npm run build`
- Frontend preview: `npm run preview`
- Full local stack with Docker: `docker compose up --build` from the root.

There is no root npm script that starts both applications.

## Change workflow

- Read the relevant source files and package scripts before changing behavior.
- When `AGENTS.md` or `DOCUMENTACION_TECNICA.md` is modified, review and update `.github/copilot-instructions.md` so the Copilot context stays synchronized with the project guidance and technical documentation.
- Make surgical changes and preserve existing ES-module, naming and layer boundaries.
- For backend behavior changes, add focused cases to `backend/test/api.test.js` (or `backend/test/scripts.test.js`) when the change introduces or fixes behavior.
- For frontend context/checkout/admin changes, add focused Vitest coverage when feasible.
- Run the relevant verification:
  - Backend: `npm run lint`, `npm run typecheck`, `npm test`.
  - Frontend: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.
- Do not claim a command was run unless it was executed.
- Update `README.md` or `DOCUMENTACION_TECNICA.md` when architecture, API contracts, environment variables or documented limitations change.
- When a roadmap task is complete, update its Notion status to `Completado` only after its commit and push succeed; never mark it complete if the push fails.
- Never commit secrets, credentials or real Stripe/MongoDB values.
- For deployment environments, keep staging and production MongoDB databases, JWT/Stripe secrets and API/frontend origins separate. CORS uses `CORS_ALLOWED_ORIGINS`; Netlify previews are enabled only with `CORS_ALLOW_NETLIFY_PREVIEWS=true`.
