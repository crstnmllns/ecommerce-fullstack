# Copilot instructions

## Project context

- This repository is a Spanish-language full-stack ecommerce demo.
- `frontend/` is a React 18 SPA built with Vite, React Router, Axios and Tailwind CSS.
- `backend/` is a Node.js ES-module API built with Express 5 and Mongoose.
- Use Node.js 22.13+ within major 22 for both packages and Docker; `.nvmrc` selects major 22 and package `engines` declare the minimum. Both package lockfiles are versioned; use `npm ci` for reproducible installs.
- MongoDB stores users, products, pending/paid orders and processed Stripe events.
- The API is mounted under `/api`; frontend calls use `VITE_API_URL`, which must include `/api`.
- `DOCUMENTACION_TECNICA.md` and `AGENTS.md` are useful maps, but current source code and package manifests are the source of truth when they disagree.
- Do not assume that a frontend visibility check is authorization. The backend must enforce permissions.

## Repository map

- Frontend entry and routing: `frontend/src/main.jsx`, `frontend/src/App.jsx`.
- Shared frontend state: `frontend/src/context/AuthContext.jsx`, `frontend/src/context/CartContext.jsx`.
- HTTP client: `frontend/src/services/api.js`.
- Frontend pages: `frontend/src/pages/`.
- Shared frontend UI: `frontend/src/components/`.
- Backend composition: `backend/src/server.js`.
- API route definitions: `backend/src/routes/`.
- HTTP adapters: `backend/src/controllers/`.
- Business/data operations: `backend/src/services/`.
- Mongoose documents: `backend/src/models/`.
- Authentication and validation middleware: `backend/src/middleware/`.
- Request schemas: `backend/src/validators/requestSchemas.js`.
- Environment/configuration: `backend/src/config/config.js`, `backend/.env.example`.
- Backend API tests: `backend/test/api.test.js`.

## Architecture and conventions

### Backend

- Keep the existing flow: route -> middleware -> controller -> service -> Mongoose model.
- Controllers should catch errors and pass them to `next(error)`; do not duplicate error response logic.
- Use `HttpError` for expected HTTP errors and let `errorHandler` normalize responses.
- Use Zod schemas from `requestSchemas.js` for request validation. Keep schemas strict where fields are allowlisted.
- Product write routes use `isAuth` followed by `isAdmin`. Read routes remain public.
- Authentication uses JWT Bearer tokens with `id` and `role` claims. Signup always forces `role: 'user'`.
- `isAuth` currently reads `process.env.JWT_SECRET`; keep it synchronized with `config.jwtSecret` if configuration changes.
- The Stripe webhook route must remain before `express.json()` and use `express.raw()` so signature verification receives the exact bytes.
- Preserve webhook idempotency through `StripeEvent`; do not repeat paid order transitions.
- Checkout is server-authoritative: accept product IDs and quantities only, load current product name/price/stock from MongoDB, persist an order snapshot, and create Stripe Checkout from server data.
- Paid webhook processing updates order state and decrements inventory atomically in a MongoDB transaction. Do not introduce negative stock or decrement inventory outside the transaction.
- MongoDB transaction support requires a replica set, sharded cluster or load-balanced topology.
- `POST /api/payments/create-checkout-session` is public and supports guest orders. Do not assume `userId` is present.

### Frontend

- Use the shared Axios instance from `frontend/src/services/api.js`.
- Keep shared auth/cart state in the existing contexts unless the task explicitly requires a different state design.
- `VITE_API_URL` must point to the API base including `/api`; the Vite proxy forwards `/api` to `http://localhost:5000`.
- `VITE_*` variables are browser-visible. Never place secrets in them.
- Use React Router routes declared in `frontend/src/App.jsx`.
- The frontend currently has no route guard component. UI checks are presentation-only; backend authorization remains mandatory.
- Preserve the existing Tailwind utility style and responsive breakpoints.
- The cart is in-memory only. It is lost on reload and must never be trusted as the source of price or stock.
- `AuthContext` rehydrates from `localStorage` with `GET /api/auth/me`; invalid/missing users clear local credentials. It exposes `isLoading` while validation is pending.
- `AuthContext.logout()` removes the token and user and deletes the Axios Authorization default.
- The JWT remains in `localStorage` and is exposed to page JavaScript; treat XSS as a token theft risk. Switching to HttpOnly cookies also requires CSRF defenses.
- `Header` has an accessible mobile navigation toggle; it closes when a link is selected or Escape is pressed. The cart count uses total item quantities from `CartContext.itemCount`.
- `App.jsx` includes a `*` fallback that renders `NotFound` for unknown frontend routes.
- Login, signup and product form inputs have associated labels; product catalog actions stack on narrow viewports. Preserve visible keyboard focus and accessible names when extending these flows.
- `Success.jsx` verifies persisted payment state through `GET /api/payments/orders/:orderId/status`, polls pending orders, and clears the cart only after `paid`.

## API contracts

- `POST /api/auth/signup`: validates name, email and password; returns 201 `{ msg: 'Usuario creado' }`.
- `POST /api/auth/login`: returns `{ token, user }`; the public user contains `id`, `name` and `email`.
- `GET /api/auth/me`: requires a valid Bearer token; returns `{ user: { id, name, email } }`.
- `GET /api/products` and `GET /api/products/:id`: public reads.
- `POST`, `PUT` and `DELETE /api/products...`: require `isAuth` and `isAdmin`.
- `POST /api/payments/create-checkout-session`: body is `{ items: [{ productId, quantity }] }`; 1-100 lines, quantity 1-100, ObjectIds of 24 hexadecimal characters.
- `GET /api/payments/orders/:orderId/status`: returns `{ status, inventoryStatus }` for a persisted order.
- `POST /api/payments/webhook`: raw JSON body with `stripe-signature`; requires `STRIPE_WEBHOOK_SECRET`.
- Expected error JSON is `{ message, errors? }`. Validation errors use 400; missing auth 401; insufficient role 403; missing resources 404; duplicate MongoDB keys 409.

## Current behavior and known limits

- Product price and stock are trusted only after server-side lookup. Browser price/name fields are not checkout inputs.
- Checkout persists an order with a catalog snapshot and creates a Stripe session linked by `orderId`.
- The webhook verifies signature, amount/currency, event idempotency and inventory. A paid order with insufficient stock is marked `inventoryStatus: 'conflict'` and requires operational review/refund handling.
- There is no order-history endpoint.
- Both packages have an ESLint script. The backend has a native `node:test` suite; the frontend has no test script.
- GitHub Actions runs lint, backend tests and the frontend production build on pull requests and pushes to `main`. Typechecking will be added with the TypeScript migration.
- Auth forms, catalog, product detail/form, CRUD and checkout show inline loading/error states; catalog and checkout also handle empty states. API messages use the shared `getApiErrorMessage` helper. Preserve these patterns when extending the flows.
- Product form fields are all visually required, but the backend schema permits optional description/imageURL/stock on create.
- `@stripe/react-stripe-js` is declared but the current checkout uses `@stripe/stripe-js` directly.

## Environment and secrets

- Backend required startup variables: `MONGO_URI`, `JWT_SECRET`.
- Payment variables: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`.
- Frontend variables: `VITE_API_URL`, `VITE_STRIPE_PUBLISHABLE_KEY`.
- Never commit `.env` files or expose backend secrets through `VITE_*`.
- `backend/.env.example` is the server template. The frontend currently has no versioned `.env.example`.
- CORS is explicitly configured in `backend/src/server.js`; update the allowlist when adding a deployed frontend origin.

## Commands

Run package commands from their respective directories:

- Backend development: `npm run dev`
- Backend production-style start: `npm start`
- Backend lint: `npm run lint`
- Backend tests: `npm test`
- Backend admin promotion: `npm run admin:grant -- <email> --confirm-email=<email>`
- Frontend development: `npm run dev`
- Frontend lint: `npm run lint`
- Frontend production build: `npm run build`
- Frontend preview: `npm run preview`

There is no root script that starts both applications or frontend test script.

## Change workflow

- Read the relevant source files and package scripts before changing behavior.
- When `AGENTS.md` or `DOCUMENTACION_TECNICA.md` is modified, review and update `.github/copilot-instructions.md` so the Copilot context stays synchronized with the project guidance and technical documentation.
- Make surgical changes and preserve existing ES-module, naming and layer boundaries.
- For backend behavior changes, add focused cases to `backend/test/api.test.js` when the change introduces or fixes behavior.
- Run the smallest relevant verification:
  - Backend: `cd backend && npm test`.
  - Frontend: `cd frontend && npm run build`.
- Do not claim a command was run unless it was executed.
- Update `README.md` or `DOCUMENTACION_TECNICA.md` when architecture, API contracts, environment variables or documented limitations change.
- When a roadmap task is complete, update its Notion status to `Completado` only after its commit and push succeed; never mark it complete if the push fails.
- Never commit secrets, credentials or real Stripe/MongoDB values.
- For deployment environments, keep staging and production MongoDB databases, JWT/Stripe secrets and API/frontend origins separate. CORS uses `CORS_ALLOWED_ORIGINS`; Netlify previews are enabled only with `CORS_ALLOW_NETLIFY_PREVIEWS=true`.
