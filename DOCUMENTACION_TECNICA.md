# Documentación técnica integral

## E-Commerce Full Stack

> Análisis basado en el código presente en el repositorio. Se diferencia entre capacidades implementadas, limitaciones observables y recomendaciones; no se atribuyen al proyecto funcionalidades que no aparecen en el código.

## Índice

1. [Descripción general](#1-descripción-general-del-proyecto)
2. [Stack tecnológico](#2-stack-tecnológico)
3. [Arquitectura](#3-arquitectura-del-proyecto)
4. [Frontend](#4-análisis-del-frontend)
5. [Backend](#5-análisis-del-backend)
6. [Base de datos](#6-base-de-datos)
7. [Funcionalidades de e-commerce](#7-funcionalidades-del-e-commerce)
8. [Seguridad](#8-seguridad)
9. [Flujos principales](#9-flujo-completo-de-funcionamiento)
10. [Instalación y ejecución](#10-instalación-y-ejecución)
11. [Buenas prácticas y decisiones técnicas](#11-buenas-prácticas-y-decisiones-técnicas)
12. [Oportunidades de mejora](#12-oportunidades-de-mejora)
13. [Glosario](#13-glosario-técnico)
14. [Preparación para entrevista](#14-preparación-para-entrevista-técnica)

---

## 1. Descripción general del proyecto

El repositorio implementa una tienda web de demostración con una arquitectura cliente-servidor. El frontend permite navegar un catálogo con búsqueda, categorías y paginación, consultar el detalle de productos, mantener un carrito persistente en el navegador, crear una cuenta e iniciar sesión. El backend expone una API HTTP con Express, persiste usuarios, productos, pedidos y eventos de Stripe en MongoDB mediante Mongoose, valida solicitudes con Zod, firma tokens JWT y crea sesiones de pago de Stripe Checkout.

### Problema y propósito

El proyecto reúne en una aplicación los flujos básicos de una tienda en línea: catálogo, autenticación, operaciones de mantenimiento de productos y redirección a una pasarela de pago. Es útil como ejercicio/prototipo Full Stack para mostrar la integración de React con una API Node.js, persistencia documental y un proveedor externo de pagos.

El código implementa pedidos, confirmación mediante webhook y descuento transaccional de inventario al confirmarse el pago. La página de éxito consulta el estado persistido del pedido, pero aún no ofrece historial de compras para el cliente. Existe un panel administrativo bajo `/admin`, protegido por JWT y rol `admin`, con resumen, órdenes, clientes, productos, pagos, reportes y sincronización histórica de Stripe.

### Capacidades observadas

| Capacidad | Estado en el código |
|---|---|
| Navegación a inicio y catálogo | Implementada |
| Consulta de productos y detalle | Implementada mediante API |
| Registro e inicio de sesión | Implementados; sin flujos de recuperación o verificación |
| Autenticación JWT | Implementada en backend para escritura de productos, panel `/admin` y asociación de pedidos; `GET /api/auth/me` rehidrata la sesión |
| Rol de usuario | El campo y el claim JWT se usan para autorizar escrituras de catálogo y el panel `/admin`; `isAdmin` verifica el rol actual en MongoDB en cada solicitud |
| Carrito | Persistente en `localStorage` (`cartItems`), con edición de cantidades y límites por stock y máximos de 100 unidades por ítem; los precios y el stock se revalidan en checkout |
| Crear, editar y eliminar productos | API protegida por token de administrador; la interfaz de gestión solo se muestra a usuarios con `role === 'admin'` |
| Crear sesión Stripe Checkout | Implementado; el backend obtiene nombre y precio del catálogo en MongoDB y valida disponibilidad; admite invitados y usuarios autenticados |
| Confirmación verificable de pago | Webhook Stripe firmado actualiza el pedido; `/api/payments/orders/:orderId/status` devuelve estado e inventario con control de propiedad y `/success` sondea hasta un estado terminal |
| Pedidos e historial | Se persisten pedidos; el histórico está disponible para administración, aún no para clientes |
| Panel administrativo | Implementado bajo `/admin`: resumen, órdenes, clientes, productos, pagos, reportes y sincronización; rutas protegidas por JWT y rol `admin` verificado en base de datos |
| Gestión de inventario | Descuento atómico de stock al confirmar el pago; exige MongoDB replica set para transacciones multi-documento |
| Notificaciones de interfaz | No hay librería de notificaciones; los flujos muestran estados de carga, error y éxito inline, con `role="alert"`/`role="status"` y mensajes reutilizables |

### Interacción entre módulos

1. React Router presenta las páginas y los contextos comparten usuario/token y carrito.
2. Las páginas llaman a una instancia Axios configurada en `frontend/src/services/api.ts`; un interceptor despacha `auth:unauthorized` ante `401`.
3. El servidor Express monta rutas bajo `/api/auth`, `/api/products`, `/api/payments`, `/api/admin` y `/health/ready`.
4. Los servicios backend ejecutan operaciones de Mongoose sobre las colecciones `users`, `products`, `orders` y `stripeevents`.
5. En el pago, el frontend envía IDs de producto y cantidades; el backend consulta nombre, precio y stock en MongoDB, construye la sesión de Stripe y el navegador es redirigido a Checkout.

---

## 2. Stack tecnológico

Las versiones indicadas son los rangos declarados en los manifiestos (`package.json`), no necesariamente la versión exacta instalada en un entorno determinado.

| Tecnología | Qué aporta y por qué está aquí | Ubicación/evidencia |
|---|---|---|
| JavaScript/TypeScript con módulos ES | JavaScript y JSX en la mayor parte del frontend/backend, con migración gradual a TypeScript en módulos seleccionados; `import`/`export` separa módulos. | `frontend/src/**/*.{js,jsx,ts,tsx}`, `backend/src/**/*.{js,ts}`; `"type": "module"` en `backend/package.json`. |
| TypeScript `^5.9.3` | Tipado estricto gradual del cliente HTTP, checkout, componentes UI, utilidades y configuración/tipos del backend. | `frontend/src/services/api.ts`, `frontend/src/pages/Checkout.tsx`, `frontend/src/components/ui/*.tsx`, `frontend/src/types/api.ts`, `backend/src/config/config.ts`, `backend/src/types/api.ts`, `backend/tsconfig.json`, `frontend/tsconfig.json`. |
| Node.js 22.13+ (major 22) | Runtime requerido para desarrollo local y contenedores; `.nvmrc` selecciona la major y `engines` declara el mínimo. | `backend/package.json`, `frontend/package.json`, `.nvmrc` y Dockerfiles. |
| Express `^5.1.0` | Framework HTTP; configura middleware y agrupa endpoints. | `backend/src/server.js`, `backend/src/routes/`. |
| React `^18.2.0` y React DOM | Construcción de interfaz con componentes y estado. | `frontend/src/App.jsx`, `frontend/src/main.jsx`; dependencias en `frontend/package.json`. |
| React Router DOM `^6.30.0` | Enrutamiento del lado del cliente sin recargar la aplicación. | `BrowserRouter` en `frontend/src/main.jsx`, rutas en `frontend/src/App.jsx`. |
| Vite `^4.5.14` y plugin React | Servidor de desarrollo y compilación del frontend; el plugin procesa JSX. | `frontend/vite.config.js`, scripts de `frontend/package.json`. |
| Axios `^1.9.0` | Cliente HTTP utilizado para invocar la API. | Instancia e interceptor en `frontend/src/services/api.ts`; uso en páginas y contextos. |
| MongoDB y Mongoose `^8.15.0` | Base documental y ODM para definir esquemas y ejecutar consultas. | `backend/src/config/db.js`, `backend/src/models/`. |
| JSON Web Token (`jsonwebtoken ^9.0.2`) | Firma/verificación del token de autenticación. | `backend/src/services/authService.js`, `backend/src/middleware/auth.js`. |
| bcryptjs `^3.0.2` | Hash de contraseña y comparación durante login. | Hook y método en `backend/src/models/User.js`. |
| Stripe Node `^18.1.1` | Creación de sesiones de Stripe Checkout en el servidor. | `backend/src/services/checkoutService.js`. |
| Stripe.js `^1.49.0` | Redirección del navegador a Checkout con el identificador de sesión. | `frontend/src/pages/Checkout.tsx`. |
| CORS `^2.8.5` | Restringe orígenes permitidos en solicitudes de navegador; lista configurable, rechazo `403` y headers de exportación expuestos. | Configuración en `backend/src/server.js`. |
| dotenv `^16.5.0` | Carga variables desde `.env` en backend. | `backend/src/config/config.ts`. |
| Zod `^4.6.7` | Valida cuerpos y parámetros de las solicitudes en el servidor. | `backend/src/validators/requestSchemas.js`, rutas API y `backend/src/middleware/validateRequest.js`. |
| Tailwind CSS `^3.3.2` | Estilos utilitarios y breakpoints responsive. | Clases JSX y directivas en `frontend/src/index.css`; configuración en `frontend/tailwind.config.js`. |
| PostCSS y Autoprefixer | Procesamiento de CSS y prefijos de compatibilidad. | `frontend/postcss.config.js`, dependencias de desarrollo. |
| `tsx` `^4.23.16` | Ejecuta el backend con TypeScript/ESM y lo reinicia en desarrollo mediante `tsx watch`. | Scripts `dev` y `start` en `backend/package.json`. |
| Vitest `^0.34.6`, Testing Library y jsdom | Pruebas unitarias/componentes del frontend. | `frontend/vitest.config.js`, `frontend/src/test/setup.js` y archivos `*.test.jsx`. |
| `node:test` con `tsx` | Runner nativo de pruebas del backend con modelos simulados. | `backend/package.json` (`node --import tsx --test`), `backend/test/`. |
| Docker Compose y GitHub Actions | Arranque integrado con MongoDB replica set, backend, frontend y Stripe CLI; CI ejecuta lint, typecheck, pruebas y build. | `docker-compose.yml`, `backend/Dockerfile`, `frontend/Dockerfile`, `.github/workflows/ci.yml`. |
| Nodemon `^3.1.10` | Declarado en `devDependencies` pero sin uso en los scripts activos (candidato a limpieza). | `backend/package.json`. |

La adopción de TypeScript es gradual: el frontend y el backend combinan JavaScript/JSX con módulos `.ts`/`.tsx`. Las pruebas usan `node:test` en backend y Vitest/Testing Library en frontend; Zod valida solicitudes y los scripts de `seed`/`grant-admin` operan datos de demostración y roles. No hay herramienta de migraciones de base de datos ni librería de formularios en el frontend. `frontend/public/_redirects` configura el fallback de rutas SPA en hosts compatibles. El despliegue de staging/producción se describe en `README.md`, aunque el repositorio no incluye configuración de Railway/Netlify más allá de `_redirects`.

---

## 3. Arquitectura del proyecto

### Vista general

La aplicación tiene una separación lógica en dos proyectos npm: el frontend y el backend. El frontend es una SPA (aplicación de página única) que se sirve como contenido estático; el backend es una API REST JSON. MongoDB almacena usuarios, productos, pedidos y eventos de Stripe. Stripe es un servicio externo utilizado para alojar el flujo de checkout y notificar pagos mediante webhook.

```mermaid
flowchart LR
    U[Usuario / navegador] --> SPA[React SPA<br/>Vite + React Router]
    SPA -->|HTTP JSON vía Axios| API[Express API<br/>/api/auth, /api/products, /api/payments, /api/admin]
    API -->|Mongoose| DB[(MongoDB)]
    API -->|Stripe SDK: crear sesión| ST[Stripe Checkout]
    SPA -->|Stripe.js: redirigir por sessionId| ST
    ST -->|success_url / cancel_url| SPA
    ST -->|webhook firmado| API
```

El navegador vuelve a las rutas de éxito/cancelación, mientras Stripe notifica el resultado al webhook del backend. El estado persistido cambia solo después de verificar la firma, la sesión y, para pagos exitosos, moneda e importe.

### Organización por capas en el servidor

```mermaid
flowchart TD
    R[Solicitud HTTP] --> M[CORS y express.json]
    M --> RT[Rutas Express]
    RT -->|auth/products| AU[Middleware JWT, cuando aplica]
    AU --> C[Controller]
    RT --> C
    C --> S[Service]
    S --> MO[Modelo Mongoose]
    MO --> DB[(MongoDB)]
    C --> RESP[Respuesta JSON]
    C -. error con next .-> EH[Middleware errorHandler]
    EH --> RESP
    C -->|payments| STR[Stripe API]
```

El patrón es una separación de responsabilidades por rutas, controladores, servicios y modelos; los controladores de pagos delegan en `checkoutService`/`orderService` y el servicio de checkout encapsula el SDK de Stripe. El webhook se monta antes del parser JSON para conservar el cuerpo raw.

### Comunicación y prefijo de API

El backend monta rutas con el prefijo `/api` en `backend/src/server.js`, mientras el frontend configura `baseURL` desde `import.meta.env.VITE_API_URL` en `frontend/src/services/api.ts`. Las llamadas agregan rutas como `/products` y `/auth/login`. Por tanto, en local `VITE_API_URL` debe apuntar, por ejemplo, a `http://localhost:5173/api` (aprovechando el proxy de Vite) o a `http://localhost:5000/api` (llamada directa con CORS). Si se deja sin definir, las rutas Axios quedan como `/products`, `/auth/login`, etc.; no coinciden con `/api/...` en el backend ni activan el proxy que solo atiende `/api`.

El proxy de `frontend/vite.config.js` reenvía `/api` a `http://localhost:5000`, pero no reescribe prefijos. En despliegue, `VITE_API_URL` debe indicar la URL base correcta incluyendo `/api`.

---

## 4. Análisis del frontend

### Estructura

| Ruta | Responsabilidad |
|---|---|
| `frontend/src/main.jsx` | Punto de entrada; crea el root React, monta `BrowserRouter`, `App` y CSS global. |
| `frontend/src/App.jsx` | Define proveedores globales, encabezado y rutas de páginas. |
| `frontend/src/components/Header.jsx` | Barra promocional, marca, navegación con anclas, buscador/carrito, acciones de sesión y menú móvil accesible. |
| `frontend/src/context/AuthContext.jsx` | Estado y acciones de autenticación compartidos. |
| `frontend/src/context/CartContext.jsx` | Estado y operaciones del carrito compartidos. |
| `frontend/src/services/api.ts` | Crea una instancia Axios con base URL de entorno y maneja `401` despachando `auth:unauthorized`. |
| `frontend/src/types/api.ts`, `frontend/src/utils/getApiErrorMessage.ts` | Contratos tipados y extracción reutilizable de mensajes de error. |
| `frontend/src/components/home/` | Carrusel, beneficios, colecciones, destacados, banner y CTA de cuenta de la home. |
| `frontend/src/pages/` y `frontend/src/pages/admin/` | Pantallas de tienda, formularios, perfil, checkout y panel administrativo. |
| `frontend/src/layouts/AdminLayout.jsx` | Layout administrativo con verificación visual de sesión/rol y navegación `/admin/*`. |
| `frontend/src/test/setup.js`, `frontend/vitest.config.js` | Configuración de pruebas Vitest/Testing Library. |
| `frontend/src/index.css` | Carga las capas base, componentes, utilidades y estilos storefront de Tailwind. |
| `frontend/tailwind.config.js` | Define los archivos inspeccionados y los tokens de la paleta storefront. |
| `frontend/vite.config.js` | Habilita plugin React y proxy de desarrollo para `/api`. |

### Montaje, rutas y navegación

`frontend/src/main.jsx` usa `React.StrictMode` y `BrowserRouter`. En `frontend/src/App.jsx`, `AuthProvider` envuelve a `CartProvider`; ambos rodean las rutas de tienda y administración. La aplicación registra `/`, `/products`, `/product/:id`, `/login`, `/signup`, `/profile`, `/checkout`, `/products/new`, `/products/:id/edit`, `/success`, `/cancel`, `/admin`, `/admin/orders`, `/admin/customers`, `/admin/products`, `/admin/payments` y `/admin/reports`; `*` dentro de tienda muestra `NotFound` para rutas desconocidas.

No hay un guard de rutas independiente: `AdminLayout` presenta login o “Acceso denegado” según el usuario/rol del contexto, y las pantallas de producto restringen la UI de gestión a `role === 'admin'`. Son controles de presentación; el middleware backend (`isAuth`/`isAdmin`) es la autorización real. `/profile` y los formularios pueden abrirse directamente, pero el backend sigue protegiendo las operaciones.

### Estado y componentes reutilizables

- `AuthContext` expone `user`, `login`, `signup`, `logout`, `retryAuth`, `isLoading` y `authError`. Mantiene el token en `localStorage`, consulta `/api/auth/me` al iniciar y configura el header Authorization de Axios; un interceptor de solicitud también lee el token vigente de `localStorage` en cada llamada para que rutas como `/success` lo envíen aunque se monten antes de los efectos de `AuthContext`. Logout elimina token, usuario y header. Ante `401` (incluido el evento `auth:unauthorized` del interceptor) limpia credenciales; ante fallos de red conserva el token, expone `authError` y permite reintentar.
- `CartContext` mantiene `items`, `addToCart`, `updateQuantity`, `removeFromCart`, `clearCart`, `total` e `itemCount`, y persiste en `localStorage` bajo `cartItems`. Cada cantidad se limita por stock y por `MAX_CART_QUANTITY` (100); `itemCount` suma las cantidades. Si se añade de nuevo un producto con el mismo `_id`, incrementa su propiedad `qty`.
- `Header` reutiliza esos contextos, presenta `itemCount` como cantidad de unidades en el carrito, vincula la búsqueda y las categorías con `/products?...#catalog-search`, y mantiene navegación sticky, acciones de sesión y menú móvil.
- El carrito sobrevive recargas mediante `localStorage`, pero no se sincroniza con el servidor ni es autoritativo para precios/stock. Si hay un token guardado, `AuthContext` consulta `GET /api/auth/me` para restaurar el usuario vigente; si el token es inválido o la cuenta ya no existe, limpia token y header. Mientras valida la sesión, expone `isLoading`.

### Páginas

- `frontend/src/pages/Home.jsx`: compone carrusel, beneficios, colecciones, productos destacados, banner y CTA de cuenta; resuelve el hash de la URL con scroll accesible.
- `frontend/src/pages/Products.jsx`: obtiene el catálogo paginado con búsqueda y filtro de categoría sincronizados con la URL, muestra tarjetas, permite agregar al carrito y solo ofrece crear/editar/eliminar a administradores.
- `frontend/src/pages/ProductDetail.jsx`: consulta producto por ID, muestra imagen/descripción/categoría/precio y acciones de carrito; las acciones de mantenimiento solo aparecen para administradores.
- `frontend/src/pages/ProductForm.jsx`: un formulario único para crear y editar, con precarga por ID, campo `category` con datalist y conversión de `price`/`stock` a números antes de enviar.
- `frontend/src/pages/SignUp.jsx` y `frontend/src/pages/Login.jsx`: capturan datos básicos y delegan operaciones al contexto.
- `frontend/src/pages/Profile.jsx`: muestra nombre/email de `user` si el contexto lo contiene; no solicita datos al backend.
- `frontend/src/pages/Checkout.tsx`: muestra artículos y total calculados localmente, permite ajustar cantidades según stock, elimina líneas y crea la sesión Stripe; guarda `pendingOrderId` en `sessionStorage`.
- `frontend/src/pages/Success.jsx`: lee `pendingOrderId` de `sessionStorage`, rechaza un `orderId` de URL distinto, consulta el estado persistido y sondea durante hasta 60 segundos hasta un estado terminal; limpia el pending al finalizar.
- `frontend/src/pages/Cancel.jsx`: muestra la cancelación del retorno de Stripe y elimina `pendingOrderId`.
- `frontend/src/pages/admin/`: resumen, órdenes, clientes, productos, pagos y reportes; consumen `/api/admin/*` y comparten `AdminLayout`.

### Pruebas del frontend

Vitest con jsdom y Testing Library cubre `AuthContext` (rehidratación, `401`, error de red y reintento), `CartContext` (persistencia y límites), `Success` (pending propio, rechazo de pedidos ajenos) y `AdminDashboard`. La configuración está en `frontend/vitest.config.js` y `frontend/src/test/setup.js`; se ejecuta con `npm test`.

### API, formularios, validación y errores

Las llamadas usan Axios a través de `frontend/src/services/api.ts`; un interceptor de solicitud adjunta el token actual de `localStorage` como Bearer en cada llamada y uno de respuesta despacha `auth:unauthorized` ante `401` cuando hay token y la solicitud no es de login/signup, y `AuthContext` limpia la sesión. Los formularios de autenticación, catálogo, detalle, mantenimiento de productos, checkout y administración muestran estados de carga o errores inline. Los errores HTTP reutilizan `getApiErrorMessage` para extraer `message` y los fallos de red muestran mensajes de respaldo; catálogo, detalle y carga del formulario permiten reintentar. El catálogo distingue una lista vacía y el detalle separa un `404` de una carga pendiente. No se usa un sistema global de notificaciones.

Los formularios usan controles HTML (`required`, `type="email"`, `type="password"`, `type="number"`) y estado React controlado. La validación del navegador mejora la experiencia, mientras que Zod en el backend valida los cuerpos de registro, login, productos y checkout. Los campos de `ProductForm` se generan desde nombres de campo y todos quedan como requeridos desde el cliente, aunque algunos campos del esquema Mongo no lo son.

Ejemplo real del cálculo de subtotal en `frontend/src/context/CartContext.jsx`:

```jsx
const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);
```

Este total sirve para presentar la interfaz, pero no debe ser fuente autoritativa del importe de una venta: el cliente puede modificar los datos enviados.

### Estilos y responsive

Se usan utilidades Tailwind directamente en JSX, por ejemplo `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4` en `frontend/src/pages/Products.jsx`, además de contenedores flexibles y breakpoints en la vista de detalle. La intención es adaptar catálogo y producto a distintos tamaños.

Los tokens `canvas`, `sand`, `graphite` y `accent` en `frontend/tailwind.config.js` son la única base visual de toda la web; se retiraron los alias `brand`, `ink`, `slate` y `gray`. `frontend/index.html` carga DM Sans para interfaz y Fraunces para `h1`/`h2`, con fallback del sistema, y `frontend/src/index.css` agrupa utilidades `ui-*` para botones, títulos, textos, tarjetas, secciones de tienda y alertas, sin duplicados. Los componentes locales de `frontend/src/components/ui/` no requieren CLI ni variables CSS de shadcn (`components.json` fue retirado). El sidebar admin y `SalesChart` usan la misma paleta.

`HeroCarousel` usa `role="region"`, `role="tabpanel"`, `role="tablist"`, `aria-selected`, `aria-controls` y `aria-live` mientras está en pausa, con roving `tabIndex` (solo la pestaña activa es tabulable), navegación por flechas/Home/End, botón explícito Pausar/Reanudar y soporte de swipe; pausa el autoplay al interactuar y respeta `prefers-reduced-motion`.

`frontend/src/App.jsx` carga con `React.lazy` y `Suspense` las rutas `/checkout` y `/admin/*`; el chunk de `Checkout` importa dinámicamente `@stripe/stripe-js` y ejecuta `loadStripe` al iniciar el pago. `AuthContext` y `CartContext` memoizan funciones y valores con `useCallback`/`useMemo`; las imágenes de `ProductCard` y `ProductDetail` usan `loading="lazy"` y `decoding="async"`, y la descarga CSV difiere `URL.revokeObjectURL` para no revocar el enlace antes de que el navegador lo procese. Los tokens de acento y placeholder se ajustaron para contraste AA (≥4.5:1), y los errores de sincronización/exportación del admin usan `role="alert"` con estilo de error; `AdminTable` agrega `scope="col"`/`aria-busy` y `SalesChart` localiza su etiqueta accesible e incluye valores.

En `frontend/src/components/Header.jsx`, el botón del menú controla la navegación móvil con `aria-expanded` y `aria-controls`. Los enlaces permiten navegación por teclado; Escape cierra el menú y devuelve el foco al botón. La navegación de escritorio permanece visible desde el breakpoint `lg`.

Los formularios de login, registro y producto usan etiquetas `label` asociadas a sus campos, nombres/autocompletado semánticos cuando corresponde y foco visible. El catálogo adapta sus acciones a una columna en pantallas estrechas y mantiene controles con nombres accesibles que incluyen el producto.

---

## 5. Análisis del backend

### Inicio y configuración del servidor

`backend/src/server.js` carga la configuración, crea Express y configura CORS con los orígenes predeterminados `http://localhost:5173` y `https://e-full-stack.netlify.app`, más los orígenes de `CORS_ALLOWED_ORIGINS` separados por comas. Permite solicitudes sin `Origin`, acepta previews de Netlify solo con `CORS_ALLOW_NETLIFY_PREVIEWS=true` y responde `403` ante un origen no permitido. Expone `X-Export-Total` y `X-Export-Truncated`. El webhook se monta antes de `express.json()` con `express.raw()`; después se activa el parser JSON, se montan las rutas y el middleware de errores. `startServer()` valida la configuración y espera la conexión a MongoDB antes de abrir el puerto. El puerto predeterminado es `5000`; `PORT`, si se define, debe ser un entero entre 1 y 65535.

`GET /health/ready` usa `createReadinessHandler`/`isDatabaseReady` y responde `200` con `{"status":"ready","database":"connected"}` si Mongoose está conectado y `503` con `{"status":"not_ready","database":"disconnected"}` en caso contrario. Si falta `MONGO_URI` o `JWT_SECRET`, o la conexión inicial a MongoDB falla, el backend informa el problema y no abre el puerto. La clave Stripe solo es necesaria al solicitar un checkout y el secreto webhook al recibir eventos.

`backend/src/config/config.ts` centraliza puerto, URI Mongo, secreto JWT, claves Stripe y CORS, y `validateConfig()` valida `MONGO_URI`, `JWT_SECRET`, `PORT`, exige ambas claves Stripe si alguna está definida y rechaza orígenes inválidos en `CORS_ALLOWED_ORIGINS` antes de iniciar. `backend/src/config/rateLimits.js` lee `RATE_LIMIT_WINDOW_MS`, `AUTH_RATE_LIMIT_MAX` y `CHECKOUT_RATE_LIMIT_MAX`; `backend/src/config/checkoutLimits.js` define los máximos de líneas y cantidades del checkout. Los módulos de autenticación usan `config`; el middleware JWT lee `process.env.JWT_SECRET` directamente. El rate limiter es en memoria por IP, devuelve `429` y cabecera `Retry-After`.

### Rutas y operaciones

Todas las rutas API llevan prefijo `/api` por el montaje en `backend/src/server.js`.

| Método | Ruta completa | Middleware | Resultado esperado |
|---|---|---|---|
| POST | `/api/auth/signup` | Rate limit + `validateBody` | Crear usuario; respuesta 201 `{ msg: 'Usuario creado' }`. |
| POST | `/api/auth/login` | Rate limit + `validateBody` | Validar credenciales y devolver token y datos públicos del usuario. |
| GET | `/api/auth/me` | `isAuth` | Devolver `{ user: { id, name, email, role } }` para el token vigente; cuenta inexistente responde 401. |
| GET | `/api/products` | `validateQuery` | Listar productos con `q`, `category`, `page` y `limit`; devuelve `{ products, pagination }`. |
| GET | `/api/products/:id` | `validateParams` | Buscar producto por ID ObjectId. |
| POST | `/api/products` | `isAuth`, `isAdmin`, `validateBody` | Crear producto (admin). |
| PUT | `/api/products/:id` | `isAuth`, `isAdmin`, `validateParams`, `validateBody` | Actualizar producto (admin). |
| DELETE | `/api/products/:id` | `isAuth`, `isAdmin`, `validateParams` | Eliminar producto (admin). |
| POST | `/api/payments/create-checkout-session` | Rate limit, `optionalAuth`, `validateBody` | Recibir `items: [{ productId, quantity }]`, consultar el catálogo, persistir un pedido pendiente (con `userId` si hay token) y crear una sesión Stripe asociada. |
| GET | `/api/payments/orders/:orderId/status` | `optionalAuth`, `validateParams` | Consultar estado e inventario del pedido; si tiene `userId`, solo su dueño puede verlo. |
| POST | `/api/payments/webhook` | Cuerpo raw + `stripe-signature` | Verificar firma e idempotencia; cambiar el estado del pedido ante eventos válidos. |
| GET | `/health/ready` | — | Comprobar preparación del backend/MongoDB (`200`/`503`). |
| GET | `/api/admin/dashboard/summary` | `isAuth`, `isAdmin`, `validateQuery` | KPIs y resumen filtrado por fecha/período. |
| GET | `/api/admin/orders` | `isAuth`, `isAdmin`, `validateQuery` | Listar órdenes con filtros y paginación (máx. 100). |
| GET | `/api/admin/customers/stats` | `isAuth`, `isAdmin`, `validateQuery` | Estadísticas de clientes nuevos/recurrentes. |
| GET | `/api/admin/products/performance` | `isAuth`, `isAdmin`, `validateQuery` | Rendimiento por producto/categoría. |
| GET | `/api/admin/payments` | `isAuth`, `isAdmin`, `validateQuery` | Listar pagos, reembolsos e importes. |
| GET | `/api/admin/reports/orders.csv` y `/reports/export` | `isAuth`, `isAdmin`, `validateQuery` | Exportar órdenes filtradas a CSV con headers de total/truncado. |
| POST | `/api/admin/payments/sync-historical` | `isAuth`, `isAdmin`, `validateQuery` | Sincronizar historial de Stripe de forma paginada. |

Definiciones en `backend/src/routes/auth.js`, `backend/src/routes/products.js`, `backend/src/routes/payments.js`, `backend/src/routes/stripeWebhook.js` y `backend/src/routes/admin.js`; el montaje está en `backend/src/server.js`.

### Controllers, services y modelos

- Los controladores de autenticación (`backend/src/controllers/authController.js`) llaman a `authService`, responden con códigos JSON y delegan excepciones con `next(error)`.
- `backend/src/services/authService.js` crea usuarios, verifica el hash, genera JWT y entrega DTOs públicos sin contraseña para login y consulta de sesión.
- Los controladores de productos (`backend/src/controllers/productController.js`) adaptan parámetros/JSON/query a los servicios.
- `backend/src/services/productService.js` usa Mongoose para `save`, `find` con filtros/paginación, `countDocuments`, `findById`, `findByIdAndUpdate` y `findByIdAndDelete`. `getAll` normaliza `q`/`category`, escapa regex y devuelve `{ products, pagination }`.
- `backend/src/controllers/paymentController.js` solicita al servicio de checkout el pedido y la sesión Stripe; devuelve `sessionId` y `orderId`. Para el estado delega en `orderService.getStatus`, que aplica la propiedad por `userId`.
- `backend/src/services/checkoutService.js` consulta precios/stock, guarda el pedido pendiente (con `userId` opcional) y crea la sesión Stripe con `orderId` en `metadata` y `client_reference_id`.
- `backend/src/services/stripeWebhookService.js` valida la firma y procesa eventos Checkout completados, fallidos o expirados, `payment_intent` y reembolsos; registra eventos ignorados en `StripeEvent` y evita reintentos duplicados mediante `_id` determinista.
- `backend/src/services/adminService.js` calcula el rango de fechas efectivo por `period`/`from`/`to`, KPIs, órdenes, clientes, rendimiento y pagos; `stripeSyncService.js` sincroniza sesiones/reembolsos con paginación y límites.
- `backend/src/middleware/validateRequest.js` valida body, params o query con Zod y devuelve errores estructurados; `rateLimit.js` implementa el limitador en memoria.

### Recorrido de petición

Para, por ejemplo, crear un producto:

1. El formulario envía `POST /products` con Axios; la URL base configurada debe incluir `/api`.
2. Express aplica CORS y analiza el JSON.
3. `backend/src/server.js` dirige la solicitud al router montado en `/api/products`.
4. `backend/src/routes/products.js` ejecuta `isAuth`, `isAdmin` y `validateBody`.
5. `backend/src/middleware/auth.js` extrae el token Bearer, lo verifica, asigna los claims a `req.user` y `isAdmin` consulta el usuario actual en MongoDB para comprobar `role === 'admin'`.
6. `validateBody` valida el cuerpo con Zod y `productController.createProduct` invoca `productService.create`.
7. `productService` crea y guarda un documento Mongoose `Product`.
8. El controller responde `201` con el documento creado. Si falla, pasa el error al middleware global `errorHandler`.

Los errores de autenticación, validación, productos y pagos se pasan al middleware global (`backend/src/middleware/errorHandler.js`). Las respuestas de error usan `{ "message": "..." }` y pueden incluir `errors` para errores de validación. El handler normaliza errores de MongoDB: duplicados como `409`, validaciones como `400` y conversiones como `400`; devuelve `404` para rutas o productos inexistentes y `502` para errores del proveedor de pagos. Los errores inesperados responden con un mensaje genérico en producción; sus detalles se registran en el servidor.

Ejemplo real de delegación de errores en `backend/src/controllers/productController.js`:

```js
export const getAllProducts = async (req, res, next) => {
  try {
    const list = await productService.getAll();
    res.json(list);
  } catch (err) {
    next(err);
  }
};
```

### Validación y autorización

Las rutas de registro, login, escritura de productos, catálogo, administración, parámetros y checkout validan con esquemas Zod (`validateBody`/`validateParams`/`validateQuery`). Registro y login recortan y normalizan email a minúsculas; registro permite solo nombre (máx. 100), email y contraseña (1-72), y fuerza `role: 'user'`. Los productos aceptan una allowlist de nombre (1-120), descripción opcional (máx. 2000), categoría opcional (1-100), precio entero positivo, URL de imagen opcional (máx. 2048) y stock entero no negativo. Las actualizaciones son estrictas, exigen al menos un campo y Mongoose ejecuta `runValidators`. Los IDs deben tener formato ObjectId de 24 caracteres hexadecimales. El catálogo público acepta `q`/`category` (máx. 100) y `page`/`limit` (por defecto 1/12, máximo 50). El checkout acepta de 1 a 100 líneas con `productId` y cantidad de 1 a 100. Las consultas administrativas validan fechas `YYYY-MM-DD`, enums de estado/período, rango `from <= to` y paginación máxima de 100. El backend consulta los productos en MongoDB, usa sus nombres y precios actuales, combina IDs repetidos y rechaza productos inexistentes o cantidades superiores al stock disponible antes de contactar a Stripe.

`isAuth` valida el JWT (2 horas) y `isAdmin` comprueba el rol actual consultando `User.findById(req.user.id)` en cada solicitud; un usuario inexistente o no admin recibe `403`. Las rutas `POST`, `PUT` y `DELETE /api/products` y todas las rutas `/api/admin/*` aplican ambos middlewares; las rutas de lectura del catálogo siguen siendo públicas. El registro explícitamente asigna `role: 'user'` e ignora un campo `role` enviado por el cliente. El esquema limita los roles a `user` y `admin`. El registro/login usan rate limiting por IP y el checkout tiene su propio límite; superarlo responde `429` con `Retry-After`.

La promoción de una cuenta se realiza con el comando local `npm run admin:grant -- <email> --confirm-email=<mismo-email>` desde `backend/`. El script solo actualiza una cuenta existente, exige confirmación explícita del email y requiere acceso a `MONGO_URI`; no hay endpoint público para asignar privilegios. Como `isAdmin` consulta el rol en base de datos en cada solicitud, una promoción o revocación se aplica en la siguiente petición protegida sin esperar la expiración del JWT.

Para llenar el entorno de demostración, `npm run seed` inserta catálogo de zapatillas/televisores/parlantes con imágenes locales, cinco usuarios (uno administrador) y doce órdenes pagadas con reembolsos parciales/totales. Todo se marca con `source: seed`; `npm run seed:clear` elimina solo esos documentos. Las credenciales demo son `admin@demo.cl` / `Admin123!`. Los IDs `cs_seed_demo_*` y `pi_seed_demo_*` son ficticios y no existen en Stripe: el webhook y la sincronización histórica no deben usarse con ellos como prueba de pago real.

El servicio de producto convierte resultados inexistentes de `findById`, `findByIdAndUpdate` y `findByIdAndDelete` en un error `404 Producto no encontrado`. Los IDs con formato inválido se rechazan con `400` en la validación de ruta antes de llegar a Mongoose. La consulta de estado del pedido y `Success.jsx` también rechazan pedidos con otro `userId` o un `orderId` de URL distinto al pending de la sesión. Las rutas desconocidas reciben `404` con el formato JSON común.

---

## 6. Base de datos

### Tecnología y conexión

La persistencia es MongoDB, conectada mediante Mongoose. `backend/src/config/db.js` usa `mongoose.connect(config.mongoUri)`; por tanto, se necesita una URI válida suministrada por entorno. No se incluyen migraciones de esquema; los scripts `npm run seed` y `npm run seed:clear` crean y eliminan datos de demostración marcados con `source: seed`.

### Modelos y campos

| Modelo/colección Mongoose | Campos | Reglas observadas |
|---|---|---|
| `User` / `users` | `name`, `email`, `password`, `role`, `source`, timestamps | `name`, `email`, `password` requeridos; `email` único; `role` predeterminado a `user`; `source` distingue `live` de `seed`; contraseña se hashea en hook `pre('save')`. |
| `Product` / `products` | `name`, `description`, `category`, `price`, `imageURL`, `stock`, `source`, timestamps | `name` y `price` requeridos; `category` por defecto `'Sin categoría'`; `stock` predeterminado a 0; `source` distingue datos reales de demo. La API valida nombre/descripción/categoría/precio entero positivo/stock entero no negativo con Zod; el checkout comprueba disponibilidad y el webhook descuenta stock con actualización condicional dentro de una transacción. |
| `Order` / `orders` | `userId`, `stripeSessionId`, `stripePaymentIntentId`, `items`, `totalAmount`, `refundedAmount`, `netAmount`, `currency`, `status`, `paymentStatus`, `refundStatus`, `inventoryStatus`, `source`, `lastStripeEventAt`, timestamps | `userId` es opcional para conservar checkout de invitado. Los artículos guardan copia de ID, nombre, precio unitario, cantidad y subtotal. `netAmount` = `totalAmount - refundedAmount`; `paymentStatus` y `refundStatus` reflejan webhooks y sincronización; `inventoryStatus` distingue `not_applied`, `committed` y `conflict`; `source` marca datos demo. |
| `StripeEvent` / `stripeevents` | `eventId`, `eventType`, `orderId`, `status`, `reason`, `processedAt`, timestamps | `eventId` es único; guarda webhooks procesados e ignorados para que reintentos no repitan transiciones; `reason` explica por qué un evento se marcó `ignored`. |

Los esquemas se encuentran en `backend/src/models/User.js`, `backend/src/models/Product.js`, `backend/src/models/Order.js` y `backend/src/models/StripeEvent.js`. Habilitan `timestamps`, agregando marcas de creación y actualización.

### Relaciones y consultas

`Order.items.productId` referencia productos, `Order.userId` puede referenciar un usuario y `stripeSessionId`/`stripePaymentIntentId` asocian la orden con Stripe. Los pedidos guardan una instantánea de los datos facturados para que cambios futuros del catálogo no alteren el importe histórico. `StripeEvent.orderId` enlaza cada notificación procesada con el pedido. Las rutas `/api/admin/*` consultan estos datos con filtros por fecha, estado y paginación; `/api/admin/reports/export` genera el CSV completo de forma paginada. Las transacciones multi-documento requieren una instancia MongoDB configurada como replica set.

Operaciones CRUD de producto:

- Crear: `new Product(data).save()` en `backend/src/services/productService.js`.
- Leer colección: `Product.find(filter).sort(...).skip(...).limit(...)` y `Product.countDocuments(filter)`.
- Leer por ID: `Product.findById(id)`.
- Actualizar: `Product.findByIdAndUpdate(id, data, { new: true, runValidators: true })`.
- Eliminar: `Product.findByIdAndDelete(id)`.

La API valida los cambios con un esquema estricto y las actualizaciones de Mongoose activan `runValidators: true`. El catálogo público implementa búsqueda por texto (`q`), filtro por `category` y paginación (`page`/`limit`, máximo 50, por defecto 12); la administración tiene filtros y paginación propios (máximo 100). La ordenación pública es por `createdAt` descendente. No hay migraciones de esquema.

```mermaid
erDiagram
    USER {
        ObjectId _id
        string name
        string email UK
        string password_hash
        string role
        datetime createdAt
        datetime updatedAt
    }
    PRODUCT {
        ObjectId _id
        string name
        string description
        number price
        string imageURL
        number stock
        datetime createdAt
        datetime updatedAt
    }
```

El diagrama resume las colecciones principales; `products` y `users` son independientes a nivel de esquema, mientras `orders` referencia opcionalmente un `userId` y guarda una instantánea de cada producto facturado. `stripeevents` enlaza eventos procesados con pedidos y evita repetir transiciones.

---

## 7. Funcionalidades del e-commerce

### Catálogo y detalle de producto

- **Qué hace:** consulta productos con búsqueda, filtro de categoría y paginación sincronizados con la URL, y muestra tarjetas o página de detalle. Home y Header enlazan categorías/búsqueda a `/products`.
- **Frontend:** `frontend/src/pages/Products.jsx`, `frontend/src/pages/ProductDetail.jsx`, `frontend/src/components/home/*`, `frontend/src/components/ProductCard.jsx`.
- **API:** `GET /api/products` (query `q`, `category`, `page`, `limit`) y `GET /api/products/:id`, declaradas en `backend/src/routes/products.js`.
- **Persistencia:** documentos `Product`; el servicio usa `find` con filtros/paginación y `findById`.
- **Límite:** la búsqueda es por regex escapada sobre nombre/descripción/categoría, no un motor de texto completo; no hay ordenación configurable por el usuario ni imágenes propias.

### Registro, login y perfil

- **Qué hace:** registro guarda una cuenta; login valida credenciales y recibe JWT; perfil muestra nombre/email almacenados en contexto.
- **Frontend:** `frontend/src/pages/SignUp.jsx`, `frontend/src/pages/Login.jsx`, `frontend/src/pages/Profile.jsx`, `frontend/src/context/AuthContext.jsx`.
- **Backend:** `POST /api/auth/signup`, `POST /api/auth/login`, `GET /api/auth/me`, controladores y `authService`.
- **Rehidratación:** `/api/auth/me` valida el JWT y recupera el usuario desde MongoDB. Si el token no es válido o la cuenta fue eliminada, el frontend elimina la credencial local.
- **Datos:** `User` con hash de contraseña, email único y role default.
- **Límite:** no hay recuperación de contraseña, verificación de correo ni manejo de sesiones persistidas en servidor. El token sigue en `localStorage`, accesible al JavaScript del sitio; evaluar cookies `HttpOnly` implica diseñar también las defensas CSRF.

### Carrito

- **Qué hace:** agrupa productos en el cliente, incrementa `qty`, permite editar cantidades (`updateQuantity`), quitar/limpiar y calcula importe referencial.
- **Frontend:** `frontend/src/context/CartContext.jsx`, acciones en `frontend/src/pages/Products.jsx`, `frontend/src/pages/ProductDetail.jsx` y `frontend/src/pages/Checkout.tsx`.
- **Persistencia local:** `localStorage` bajo `cartItems`; al cargar valida estructura, descarta entradas inválidas y ajusta cantidades al stock/máximo de 100 por ítem.
- **Backend/modelo:** no participa ni existe modelo de carrito; el servidor valida stock y precios al crear checkout.
- **Límite:** no se sincroniza entre dispositivos, no reserva stock y el total local no es autoritativo para el cobro.

### Creación y gestión de productos

- **Qué hace:** formulario común para crear o editar con nombre, descripción, categoría (datalist), precio, imagen y stock; catálogo/detalle ofrecen eliminar.
- **Frontend:** `frontend/src/pages/ProductForm.jsx`, `frontend/src/pages/Products.jsx`, `frontend/src/pages/ProductDetail.jsx`; los controles de gestión solo se renderizan si `user.role === 'admin'`.
- **Backend:** `POST`, `PUT`, `DELETE /api/products...`, protegidos por `isAuth`, `isAdmin` y validación Zod.
- **Datos:** modelo `Product` con `category` por defecto.
- **Autorización:** el backend exige rol `admin` y `isAdmin` lo verifica contra MongoDB en cada solicitud. El registro público no permite asignar ese rol; una cuenta existente se promueve mediante el script local `backend/scripts/grant-admin.js`.

### Pago con Stripe Checkout

- **Qué hace:** el navegador envía IDs de productos y cantidades; el backend consulta los datos vigentes del catálogo y devuelve una sesión Stripe para redirección.
- **Frontend:** `frontend/src/pages/Checkout.tsx` obtiene Stripe.js con `VITE_STRIPE_PUBLISHABLE_KEY`, permite ajustar cantidades según stock, llama a `/payments/create-checkout-session`, conserva `pendingOrderId` en `sessionStorage` y ejecuta `redirectToCheckout`. `Success.jsx` consulta `/payments/orders/:orderId/status` y `Cancel.jsx` limpia el pending.
- **Backend:** `backend/src/controllers/paymentController.js` delega en `backend/src/services/checkoutService.js`. El servicio carga los productos con Mongoose, verifica stock disponible y crea la sesión Stripe Node con nombre y precio de MongoDB, método `card`, modo `payment`, moneda `CLP` y URLs de retorno basadas en `Origin`. `optionalAuth` asocia `userId` cuando hay token válido.
- **Persistencia:** se guarda una orden pendiente con instantánea de artículos e importes; `StripeEvent` registra IDs de eventos procesados. La consulta de estado es puntual, con polling de hasta 60 segundos hasta estado terminal, y solo es accesible para el dueño de pedidos con `userId`.
- **Límites:** el backend no confía en nombre o precio del navegador y comprueba disponibilidad al crear la sesión; el stock se descuenta en transacción al confirmar el pago. Si no alcanza, se marca `inventoryStatus: conflict` y no se surte el pedido; la devolución del pago requiere un proceso futuro. No hay historial de pedidos para clientes.

La construcción de las líneas de pago en `backend/src/services/checkoutService.js` usa nombre y precio del catálogo consultado:

```js
price_data: {
  currency: 'CLP',
  product_data: { name: product.name },
  unit_amount: product.price,
},
quantity,
```

El navegador solo envía `productId` y `quantity`; el servicio rechaza IDs sin producto y cantidades mayores al stock antes de crear la sesión Stripe.

### Capacidades que no aparecen implementadas

Existe administración de pedidos, clientes, productos, pagos, reportes y sincronización para roles `admin`, y el catálogo tiene categorías/búsqueda/paginación. No hay historial de compras para clientes, cálculo de envío/impuestos, descuentos, reseñas, recuperación de acceso ni notificaciones de correo. La consulta puntual del estado del pedido sigue disponible con control de propiedad; el historial del cliente sigue pendiente.

---

## 8. Seguridad

Esta sección describe lo encontrado en el código y recomendaciones defensivas; no reemplaza una prueba de seguridad ni una configuración de producción.

### Medidas presentes

| Medida | Evidencia y alcance |
|---|---|
| Hash de contraseña | `backend/src/models/User.js` aplica `bcrypt.hash(password, 10)` y compara con `bcrypt.compare`. |
| JWT firmado | `backend/src/services/authService.js` firma `id` y `role` con `JWT_SECRET` y expiración de dos horas. |
| Verificación de token | `backend/src/middleware/auth.js` acepta `Authorization: Bearer ...` y responde 401 ante ausencia o invalidez. |
| Protección de escritura de productos y admin | Las rutas `POST`, `PUT` y `DELETE` y todo `/api/admin/*` incorporan `isAuth` y `isAdmin`; `isAdmin` relee el rol desde MongoDB en cada solicitud. |
| CORS con lista configurable | El servidor permite orígenes predeterminados, `CORS_ALLOWED_ORIGINS` y previews Netlify opcionales; deniega otros orígenes con `403`. Las solicitudes sin `Origin` también se aceptan. Expone solo los headers de exportación necesarios. |
| Rate limiting | Login, signup y checkout limitan por IP con ventana configurable; responden `429` y `Retry-After`. El almacenamiento es en memoria y por instancia. |
| Secretos por entorno | Se referencian `MONGO_URI`, `JWT_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, CORS y rate limits; `.gitignore` raíz y de backend ignoran `.env` y variantes, excepto la plantilla `.env.example`; `frontend/.gitignore` ignora `.env`. |
| Validación de entrada | Zod valida body, params y query en auth, productos, catálogo, admin, checkout y webhook de configuración. IDs, números, fechas, enums, longitudes y listas tienen reglas; los formularios HTML son solo una capa de UX. |
| Consulta de estado con propiedad | `getStatus` oculta con `404` pedidos con `userId` ajeno; `Success.jsx` rechaza un `orderId` de URL distinto al pending de la sesión. |

### Riesgos y aspectos no observados

1. **Revocación de administrador:** `isAdmin` consulta el rol actual en MongoDB en cada solicitud, por lo que una degradación se aplica en la siguiente petición protegida aunque el JWT conserve el claim anterior. El claim se sobrescribe con el rol vigente.
2. **Pago válido sin stock suficiente:** se permiten sesiones concurrentes para las últimas unidades, pero el webhook descuenta atómicamente al confirmar. El pago que no alcance stock queda marcado para revisión y requiere un futuro flujo de devolución; para evitar ventas negativas, no se marca como surtible.
3. **Consulta de pago pendiente:** el webhook firmado actualiza el estado e ignora eventos repetidos. `Success.jsx` lee `pendingOrderId` de `sessionStorage`, rechaza un `orderId` de URL distinto, consulta `GET /api/payments/orders/:orderId/status`, sondea hasta 60 segundos y limpia el carrito solo cuando el estado es `paid`; `Cancel.jsx` elimina el pending.
4. **Controles de autenticación limitados:** hay validación de longitudes/formato/rangos e IDs con Zod, pero no política de fortaleza de contraseña, verificación de email ni recuperación de acceso. El rate limiting es en memoria por IP y no se comparte entre instancias.
5. **Token en `localStorage`:** permite rehidratar la sesión mediante `/api/auth/me`, pero queda accesible al JavaScript de la página. Una vulnerabilidad XSS podría exponerlo. La cookie `HttpOnly`, `Secure`, `SameSite` reduciría ese acceso, pero requiere diseñar también protecciones CSRF; no se cambia el modelo de almacenamiento en esta implementación.
6. **Logs del servidor sin estructura:** las respuestas de errores internos son genéricas en producción, pero los errores `5xx` todavía se registran con `console.error`. Al incorporar logging estructurado, se debe mantener la redacción de secretos y datos personales.
7. **CORS y URLs de retorno:** CORS no reemplaza autorización ni protección contra llamadas no navegador. El endpoint de pago usa el header `Origin` para formar `success_url`/`cancel_url`; conviene usar dominios permitidos/configurados, no confiar en un valor entrante.
8. **Controles operativos ausentes:** fuera del rate limiting de auth/checkout no se observan Helmet/CSP, logging estructurado, límites explícitos de JSON ni almacenamiento distribuido de rate limit. Las cabeceras de seguridad y la observabilidad siguen pendientes.
9. **Validación de configuración de pagos y CORS:** `validateConfig()` detiene el arranque si faltan `MONGO_URI`/`JWT_SECRET`, el `PORT` es inválido o `CORS_ALLOWED_ORIGINS` contiene orígenes mal formados; si cualquiera de las claves Stripe está definida, exige también la otra para evitar un flujo de pagos incompleto.
10. **Revocación del JWT:** logout elimina el token del almacenamiento del navegador y el header Axios, pero no invalida un JWT copiado antes del cierre de sesión; el backend lo acepta hasta su expiración de dos horas.

---

## 9. Flujo completo de funcionamiento

### Registro e inicio de sesión

```mermaid
sequenceDiagram
    actor U as Usuario
    participant UI as SignUp/Login + AuthContext
    participant API as Express
    participant S as authService
    participant DB as MongoDB
    U->>UI: Completa formulario
    alt Registro
        UI->>API: POST /api/auth/signup
        API->>S: signupService(name,email,password)
        S->>DB: User.save() (hash bcrypt en pre-save)
        DB-->>API: Usuario guardado
        API-->>UI: 201 {msg}
        UI-->>U: Navega a /login
    else Login
        UI->>API: POST /api/auth/login
        API->>S: loginService(email,password)
        S->>DB: User.findOne(email)
        DB-->>S: Usuario
        S->>S: comparePwd + firmar JWT (2h)
        API-->>UI: {token,user}
        UI->>UI: Guarda token en localStorage
        UI-->>U: Navega a /
    end
```

### Navegación, detalle y carrito

1. `Products` carga `GET /api/products` con `q`, `category`, `page` y `limit` y sincroniza los filtros con la URL.
2. El usuario abre `/product/:id`; `ProductDetail` solicita `GET /api/products/:id`.
3. Al añadir, `CartContext` copia el documento al arreglo local o aumenta `qty` hasta el límite de stock/máximo 100 y persiste el carrito en `localStorage`.
4. `Checkout` presenta líneas y total calculados en el navegador, permite editar cantidades según stock y quitar líneas; esos cambios actualizan el estado React y el carrito persistido.
5. Al pagar, el navegador envía ID y cantidad. El backend consulta productos actuales, valida disponibilidad y calcula las líneas de Stripe con precio y nombre de MongoDB. Al confirmarse el pago por webhook, descuenta las unidades en una transacción MongoDB. `Success` consulta el estado con `pendingOrderId` de la sesión y sondea hasta un estado terminal.

### Checkout

```mermaid
sequenceDiagram
    actor U as Usuario
    participant UI as Checkout UI
    participant API as Express / payments
    participant DB as MongoDB / Product
    participant ST as Stripe Checkout
    U->>UI: Proceder al pago
    UI->>API: POST items [{productId, quantity}]
    API->>DB: Consultar productos por ID
    DB-->>API: Nombre, precio y stock vigentes
    API->>API: Validar existencia y disponibilidad
    API->>DB: Guardar Order pending
    API->>ST: Crear sesión con datos del catálogo y orderId
    ST-->>API: session.id
    API->>DB: Guardar relación con sesión
    API-->>UI: {sessionId, orderId}
    UI->>ST: redirectToCheckout(sessionId)
    ST-->>UI: Redirección posterior a /success o /cancel
    ST->>API: POST webhook con firma y evento
    API->>API: Verificar firma e idempotencia
    API->>DB: Cambiar estado solo si importe y moneda coinciden
    Note over UI,API: /success consulta el estado persistido con pendingOrderId y control de propiedad
```

### Gestión de productos

El cliente envía `POST`, `PUT` o `DELETE`; `isAuth` verifica JWT y `isAdmin` comprueba el rol actual en MongoDB antes de que el service aplique la operación de Mongoose. La UI de gestión solo se muestra a administradores. Las rutas de lectura del catálogo permanecen públicas; la gestión de pedidos/clientes/pagos existe solo como API y panel administrativo de lectura/sincronización, no como historial de cliente.

---

## 10. Instalación y ejecución

### Requisitos

- Node.js 22.13 o superior dentro de la major 22 y npm compatibles con los paquetes declarados.
- Una instancia accesible de MongoDB y su URI.
- Cuenta/credenciales de Stripe para pagos de prueba o producción.
- Dos terminales para frontend y backend.

### Variables de entorno

La plantilla versionada `backend/.env.example` documenta las variables del servidor con valores de reemplazo, no credenciales válidas. Copiarla como `backend/.env` y sustituir los valores para el entorno local. Git ignora el `.env` real. El frontend no tiene plantilla versionada; crear `frontend/.env` localmente, también ignorado por Git:

**`backend/.env`**

```dotenv
PORT=5000
MONGO_URI=<URI_DE_MONGODB>
JWT_SECRET=<SECRETO_LARGO_ALEATORIO>
STRIPE_SECRET_KEY=<CLAVE_SECRETA_STRIPE>
STRIPE_WEBHOOK_SECRET=<SECRETO_FIRMA_WEBHOOK>
CORS_ALLOWED_ORIGINS=http://localhost:5173,https://e-full-stack.netlify.app
CORS_ALLOW_NETLIFY_PREVIEWS=false
RATE_LIMIT_WINDOW_MS=900000
AUTH_RATE_LIMIT_MAX=20
CHECKOUT_RATE_LIMIT_MAX=30
```

**`frontend/.env`**

```dotenv
VITE_API_URL=http://localhost:5173/api
VITE_STRIPE_PUBLISHABLE_KEY=<CLAVE_PUBLICABLE_STRIPE>
```

Con el valor propuesto para `VITE_API_URL`, el servidor Vite recibe llamadas `/api/...` y el proxy de `frontend/vite.config.js` las reenvía a `http://localhost:5000`. Alternativamente, usar `http://localhost:5000/api` como base URL para llamar al backend directamente. Las variables `VITE_*` se incorporan al bundle del cliente y no deben contener secretos. La clave secreta de Stripe y `JWT_SECRET` deben permanecer exclusivamente en backend.

El CORS del backend permite por defecto `http://localhost:5173` y `https://e-full-stack.netlify.app`, además de los orígenes configurados en `CORS_ALLOWED_ORIGINS`; los orígenes desconocidos reciben `403`. Para previews de Netlify se puede activar `CORS_ALLOW_NETLIFY_PREVIEWS=true`. El webhook necesita `STRIPE_WEBHOOK_SECRET` (o el servicio `stripe-cli` de Docker Compose).

### Instalación y comandos

Desde la raíz del repositorio:

```bash
cd backend
npm ci
npm run dev
```

En otra terminal:

```bash
cd frontend
npm ci
npm run dev
```

Scripts declarados:

| Proyecto | Comando | Resultado |
|---|---|---|
| Backend | `npm run dev` | Ejecuta `tsx watch src/server.js`. |
| Backend | `npm start` | Ejecuta `tsx src/server.js`. |
| Backend | `npm run lint` | Analiza `src/` y `test/` con ESLint. |
| Backend | `npm test` | Ejecuta `node --import tsx --test` sobre pruebas con modelos simulados. |
| Backend | `npm run typecheck` | Verifica con `tsc --noEmit` los módulos TypeScript. |
| Backend | `npm run admin:grant -- <email> --confirm-email=<email>` | Promueve una cuenta existente a administradora. |
| Backend | `npm run seed` / `npm run seed:clear` | Crea/elimina datos demo con `source: seed`. |
| Frontend | `npm run dev` | Inicia Vite. |
| Frontend | `npm run lint` | Analiza `src/` y aplica reglas de React Hooks con ESLint. |
| Frontend | `npm run build` | Compila assets de producción a `dist`. |
| Frontend | `npm run typecheck` | Verifica con `tsc --noEmit` los módulos TypeScript. |
| Frontend | `npm test` | Ejecuta Vitest (jsdom + Testing Library). |
| Frontend | `npm run preview` | Sirve localmente el build de Vite. |

Los lockfiles de ambos proyectos se versionan y `npm ci` instala las versiones fijadas sin resolver nuevas dependencias. Los Dockerfiles usan también `npm ci` con Node 22 para reproducirlas al construir las imágenes; ESLint 10 requiere Node 22.13 o superior.

No hay scripts raíz para arrancar ambos proyectos en conjunto; `docker compose up --build` levanta MongoDB replica set, backend, frontend y Stripe CLI. GitHub Actions ejecuta `npm ci`, lint, pruebas y typecheck de backend y frontend, más el build del frontend en Pull Requests y pushes a `main`.

El frontend desplegado usa `VITE_API_URL` con la base pública del backend, siempre incluyendo `/api`. El backend admite orígenes adicionales con `CORS_ALLOWED_ORIGINS` y puede permitir previews de Netlify mediante `CORS_ALLOW_NETLIFY_PREVIEWS=true`. Las variables `VITE_*` son visibles en el navegador y no deben contener secretos.

La migración a TypeScript es gradual. Los contratos del frontend están en `frontend/src/types/api.ts`; el cliente HTTP (`api.ts`), la utilidad de errores, el checkout, los componentes `components/ui/*.tsx` y `lib/utils.ts` usan TypeScript con comprobación estricta. En el backend, `backend/src/types/api.ts` y `backend/src/config/config.ts` definen y verifican los tipos centrales de configuración; `backend/test/scripts.test.js` también está tipado. El resto permanece en JavaScript/JSX hasta migrarlo por módulos.

Staging y producción deben usar bases MongoDB, secretos JWT/Stripe y servicios de API separados. El rollback consiste en redesplegar el commit conocido y verificar `/health/ready` antes de aceptar tráfico. El webhook Stripe de cada entorno debe apuntar a `/api/payments/webhook` del backend correspondiente.

El build de frontend es estático y debe desplegarse junto con una API accesible por HTTPS. `frontend/public/_redirects` contiene un fallback a `index.html` para rutas SPA en hosts que soporten ese formato. `docker-compose.yml` y los Dockerfiles permiten el arranque local en contenedores.

---

## 11. Buenas prácticas y decisiones técnicas

### Elementos positivos observables

- **Separación frontend/backend:** paquetes independientes y API JSON con prefijo común.
- **Organización backend por responsabilidad:** rutas, controllers, services, middleware, models y config son carpetas diferenciadas.
- **Hash de contraseñas:** no se guarda el texto plano; hook `pre('save')` centraliza el hash en el modelo.
- **Token con expiración:** JWT tiene una vida configurada de dos horas.
- **DTO de login reducido:** la respuesta pública incluye `id`, `name` y `email`, no password ni hash.
- **Esquemas declarativos:** Mongoose hace explícitos campos requeridos, unicidad de email y timestamps.
- **Estado compartido en contextos:** autenticación y carrito no se pasan manualmente a cada componente; el carrito se persiste localmente y la sesión se sincroniza ante `401`.
- **Instancia HTTP común:** Axios centraliza configuración de URL y el interceptor de `401` coordina la sesión con `AuthContext`.
- **Estilos utilitarios:** Tailwind mantiene los estilos de las pantallas cerca del marcado, con tokens AA y breakpoints.
- **Retorno de error a middleware:** controllers de autenticación/producto/pagos usan `next(error)` en lugar de duplicar respuestas.
- **Pruebas automatizadas y CI:** backend con `node:test` y frontend con Vitest/Testing Library; el workflow ejecuta lint, typecheck, pruebas y build.

### Decisiones y compromisos actuales

- MongoDB permite documentos flexibles; los pedidos usan transacciones multi-documento para confirmar pago e inventario, pero el catálogo no usa índices de texto completo ni migraciones.
- El carrito persistente en `localStorage` simplifica la demo y sobrevive recargas, pero no se sincroniza entre dispositivos ni es confiable para precios/stock; el checkout valida en servidor.
- Los controles de admin condicionales en React son solo una decisión de presentación. La autorización se impone en backend y `isAdmin` verifica el rol actual en MongoDB.
- Stripe Checkout delega la captura de datos de tarjeta al proveedor; el backend valida importes/moneda/stock y el webhook firmado con idempotencia confirma el evento. El flujo de devolución ante conflicto sigue pendiente.
- Las variables de entorno separan credenciales del código, existe `.env.example` y `validateConfig()` detiene el arranque ante falta de `MONGO_URI`/`JWT_SECRET`, `PORT` inválido, CORS mal formado o configuración Stripe incompleta cuando se habilita algún pago.

Ejemplos reales de seguridad:

```js
// backend/src/models/User.js
this.password = await bcrypt.hash(this.password, 10);

// backend/src/services/authService.js
const token = jwt.sign(
  { id: user._id, role: user.role },
  config.jwtSecret,
  { expiresIn: '2h' }
);
```

La primera línea forma parte del hook `pre('save')`; la segunda resume la firma que ocurre tras verificar la contraseña.

---

## 12. Oportunidades de mejora

Prioridad sugerida: **P0** bloquea seguridad/integridad de una operación; **P1** alta; **P2** calidad/escala; **P3** ergonomía.

| Prioridad | Mejora | Motivo / enfoque |
|---|---|---|
| P0 (completado) | Calcular precio en servidor | El checkout acepta IDs y cantidades, carga productos desde MongoDB, valida disponibilidad y construye los `line_items` con precios del catálogo. Falta reservar o descontar stock de forma atómica al avanzar el flujo de pago. |
| P0 (completado) | Confirmar pago y persistir pedidos | El checkout crea un `Order` pendiente; el webhook firmado valida importe/moneda e idempotencia y actualiza su estado. `/success` consulta el estado persistido y no trata la redirección como evidencia de pago. |
| P0 (completado) | Autorizar administración por rol | Middleware `isAdmin` protege escrituras y todas las rutas `/api/admin/*`; el registro público asigna `user`; un script local promueve cuentas existentes. `isAdmin` consulta MongoDB en cada solicitud y aplica promociones/revocaciones de inmediato. |
| P1 (implementado) | Validación de servidor | Esquemas Zod para registro, login, productos, catálogo, administración, checkout, params y query; validan IDs, longitudes, números, fechas, enums y cantidades. Queda pendiente una política de contraseña más estricta y verificación de email. |
| P1 (implementado) | Manejo uniforme de errores | Errores Stripe y validaciones pasan por `errorHandler`; respuestas `{ message, errors? }` con códigos HTTP consistentes y mensajes internos genéricos en producción. |
| P1 (implementado) | Mejorar sesión y rehidratación | `GET /api/auth/me` rehidrata el usuario con un JWT válido; `401` limpia la sesión local; fallos de red exponen `authError`/`retryAuth`; logout elimina el header Axios. Evaluar más adelante cookie segura y defensas CSRF según los requisitos. |
| P1 (parcialmente implementado) | Endurecer configuración y abuso | `validateConfig()` valida variables obligatorias, `PORT`, CORS y coherencia de claves Stripe; hay rate limit en auth/checkout y CORS configurable con rechazo `403`. Faltan Helmet/CSP, límite explícito de JSON, logging estructurado y rate limit distribuido. |
| P0 (implementado) | Sincronizar inventario | Descontar el stock dentro de la transacción que confirma el pedido; pagos fallidos/expirados no cambian existencias. Un conflicto de stock se registra para revisión. |
| P2 (implementado) | Estados de carga y error en flujos críticos | Autenticación, catálogo, formularios de producto, CRUD y checkout muestran progreso y errores recuperables; el catálogo tiene estado vacío y el detalle distingue `404` de carga. |
| P2 (implementado) | Accesibilidad y responsive de flujos críticos | Login, registro y formulario de producto tienen etiquetas asociadas; catálogo y acciones adaptan su layout a móvil, con foco visible y controles con nombre accesible. |
| P2 (implementado) | Persistir carrito | Guardado en `localStorage` con límites de stock/máximo 100, edición de cantidades y cálculo referencial; el checkout valida inventario/precios actuales en servidor. No se sincroniza entre dispositivos. |
| P2 (implementado) | Escalar catálogo | Catálogo público con búsqueda, filtro de categoría y paginación (`page`/`limit` máx. 50); administración con filtros/paginación máx. 100. Queda pendiente optimizar búsqueda con índices de texto y validar URLs de imagen. |
| P2 (implementado) | Reforzar actualización Mongoose | `runValidators` activo en actualizaciones, allowlist Zod estricta, validaciones de query y sincronización/export con límites; el esquema Mongoose de `Product` replica las invariantes de Zod (precio entero positivo, stock entero no negativo, longitudes, categoría requerida y trim) para escrituras directas. |
| P3 (parcialmente implementado) | Automatizar calidad | CI por Pull Request y push a `main`, lint/typecheck/pruebas en backend y frontend, build de frontend y pruebas de admin/sync/readiness/scripts. Evaluar formato automático y cobertura. |
| P3 (implementado) | Mejorar mantenibilidad | `README`, `DOCUMENTACION_TECNICA.md` y `.github/copilot-instructions.md` sincronizados con stack, scripts, seed, API admin, catálogo, auth y limitaciones actuales. |
| P3 (implementado) | Revisar dependencias | Se retiraron `@stripe/react-stripe-js` del frontend y `nodemon` del backend por no usarse en el código ni en scripts; los manifiestos y lockfiles solo declaran dependencias activas. |

---

## 13. Glosario técnico

| Término | Explicación sencilla y ejemplo del proyecto |
|---|---|
| API REST | Interfaz HTTP organizada por recursos y verbos; `GET /api/products` obtiene catálogo y `POST /api/products` crea un producto. |
| SPA | Aplicación que carga una página base y cambia vistas en el navegador; `BrowserRouter` resuelve rutas React. |
| Componente | Pieza de interfaz React; `Header` presenta navegación y botones compartidos. |
| Context | Mecanismo React para compartir valores entre componentes; `AuthContext` y `CartContext` evitan pasar props por muchos niveles. |
| Estado | Datos reactivos de la interfaz; `items` del carrito se mantiene con `useState`. |
| Middleware | Función que procesa solicitud antes del handler o error después; `isAuth` verifica JWT. |
| Controller | Capa HTTP que toma request/response; `productController` llama al service y responde JSON. |
| Service | Capa con operación de negocio/acceso a datos; `productService.getAll()` ejecuta `Product.find()`. |
| ODM | Mapeador entre objetos JavaScript y documentos MongoDB; Mongoose define `ProductSchema`. |
| Documento | Registro individual en colección Mongo; un producto tiene `_id`, nombre, precio y stock. |
| Esquema | Definición de campos/reglas de un documento; `UserSchema` declara email único y password requerido. |
| CRUD | Crear, leer, actualizar y borrar; el catálogo implementa esas operaciones para productos. |
| Hash | Transformación unidireccional de una contraseña; bcryptjs se usa antes de guardar password. No es cifrado reversible. |
| JWT | Token firmado que transporta claims; el servidor incluye `id`/`role` y lo expira en dos horas. |
| Bearer token | Convención para enviar un token en `Authorization`; `isAuth` toma el segundo segmento de la cabecera. |
| CORS | Política del navegador para llamadas entre orígenes; Express define orígenes permitidos. No es autenticación. |
| Pasarela de pago | Servicio que procesa pagos; el proyecto usa Stripe Checkout y redirige al comprador. |
| Webhook | Notificación servidor-a-servidor; Stripe firma los eventos que recibe `/api/payments/webhook`. |
| Variable de entorno | Configuración externa al código; `MONGO_URI` conecta Mongo y `VITE_API_URL` configura el cliente. |
| Build | Compilación de los archivos fuente para servirlos; `npm run build` ejecuta Vite. |
| Proxy de desarrollo | Reenvío local de rutas durante desarrollo; Vite pasa `/api` al servidor puerto 5000. |
| Idempotencia | Garantía de que repetir una operación no duplica sus efectos; el modelo `StripeEvent` guarda los IDs webhook procesados. |

---

## 14. Preparación para entrevista técnica

Las respuestas siguientes están redactadas para defender lo que efectivamente existe y reconocer con claridad los límites actuales.

### Arquitectura

**1. ¿Cómo está dividida la aplicación?**  
**Respuesta:** En dos aplicaciones npm. El frontend es una SPA de React/Vite y el backend una API Express/Node. El backend expone rutas JSON, usa servicios/modelos Mongoose para MongoDB y llama a Stripe para crear sesiones. La composición del servidor está en `backend/src/server.js`; la entrada React y sus rutas están en `frontend/src/main.jsx` y `frontend/src/App.jsx`.

**2. ¿Qué patrón arquitectónico se utiliza en el servidor?**  
**Respuesta:** Hay separación por responsabilidades: routers asocian paths, controllers procesan HTTP, services ejecutan operaciones y models representan documentos. El pago utiliza `checkoutService` para consultar el catálogo, persistir pedidos y crear sesiones Stripe.

**3. ¿Cómo se comunican frontend y backend?**  
**Respuesta:** El frontend usa Axios (`frontend/src/services/api.ts`) y rutas relativas a `VITE_API_URL`; el backend monta los routers bajo `/api`. En desarrollo Vite tiene un proxy `/api` a `http://localhost:5000`. La base URL del cliente debe incluir `/api`; no se configura un valor por defecto en `api.ts`.

### Frontend

**4. ¿Cómo está implementado el enrutamiento?**  
**Respuesta:** `BrowserRouter` envuelve la app en `frontend/src/main.jsx`; `frontend/src/App.jsx` define las rutas con `Routes` y `Route`. Es navegación de cliente. `frontend/public/_redirects` devuelve `index.html` para que un hosting SPA pueda resolver rutas profundas.

**5. ¿Cómo se comparte el estado de autenticación?**  
**Respuesta:** `AuthProvider` guarda el token en `localStorage` y consulta `GET /api/auth/me` al cargar para reconstruir el usuario mientras el JWT sea válido. Si el token no sirve o la cuenta no existe, elimina la credencial. Logout también borra el header Authorization de Axios. El token todavía es accesible al JavaScript del sitio, por lo que existe un riesgo XSS; cambiar a cookies HttpOnly requiere abordar CSRF.

**6. ¿Cómo funciona el carrito y cuáles son sus límites?**  
**Respuesta:** `CartContext` mantiene un arreglo en `useState`, lo persiste en `localStorage` bajo `cartItems`, agrega productos por `_id`, incrementa `qty` hasta el stock/máximo 100, permite editar cantidades, quitar/limpiar y calcula el total referencial. No se sincroniza con el servidor; el checkout revalida stock y precios en MongoDB.

**7. ¿Qué validaciones tienen los formularios?**  
**Respuesta:** `Login` y `SignUp` usan etiquetas asociadas, autocompletado semántico y validaciones HTML como `required` y `type=email`; `ProductForm` etiqueta los campos, limita valores numéricos de precio/stock y convierte esos valores antes de enviar. La validación del navegador mejora la experiencia, pero el servidor sigue siendo la autoridad.

**8. ¿Cómo se adaptan las páginas a móvil?**  
**Respuesta:** Tailwind utiliza breakpoints en la grilla, catálogo, formularios y detalle. Las acciones de producto se apilan en pantallas estrechas. El encabezado expone un botón accesible para abrir/cerrar la navegación móvil; se puede operar con teclado y Escape devuelve el foco al botón. En escritorio los enlaces aparecen desde `lg`. El carrusel usa patrón ARIA tabs con roving `tabIndex`, flechas/Home/End y botón Pausar/Reanudar.

### Backend

**9. ¿Qué ocurre al llegar una petición de productos?**  
**Respuesta:** Express procesa CORS y JSON, despacha al router `/api/products`, ejecuta `isAuth` si el método modifica datos, invoca el controller, luego el service y finalmente Mongoose. El controller responde JSON; los errores de productos se pasan con `next` al handler común. El ejemplo concreto está en `backend/src/routes/products.js`, `backend/src/controllers/productController.js` y `backend/src/services/productService.js`.

**10. ¿Cómo se manejan los errores?**  
**Respuesta:** Los controllers, middlewares y errores de validación entregan los errores al middleware común mediante `next`. Las respuestas mantienen el formato `{ "message": "..." }`, con `errors` opcional para detalles de validación. El handler devuelve `404` para rutas y productos inexistentes, `409` para claves duplicadas, y no expone el mensaje de errores internos en producción.

**11. ¿Cómo se implementa el CRUD del catálogo?**  
**Respuesta:** `productService` utiliza `save`, `find`, `countDocuments`, `findById`, `findByIdAndUpdate` y `findByIdAndDelete`. El catálogo público soporta `q`, `category`, `page` y `limit` (máx. 50) y devuelve `{ products, pagination }`; escritura requiere `isAuth` + `isAdmin` y validación Zod estricta.

**12. ¿Qué diferencia hay entre autenticación y autorización aquí?**  
**Respuesta:** `isAuth` valida el token y `isAdmin` consulta `User.findById` en cada solicitud para comprobar el rol actual antes de crear, actualizar o borrar productos o acceder a `/api/admin/*`. Sin token se responde 401; un usuario autenticado sin rol admin o inexistente recibe 403. El registro fuerza rol `user`; para promover una cuenta se usa `npm run admin:grant` con confirmación del email, y el cambio aplica en la siguiente petición protegida.

### Base de datos

**13. ¿Qué base de datos usa y cómo se conecta?**  
**Respuesta:** MongoDB se conecta a través de Mongoose en `backend/src/config/db.js`, usando `MONGO_URI`. Mongoose modela usuarios, productos, pedidos y eventos Stripe en `backend/src/models/` (`User`, `Product`, `Order`, `StripeEvent`).

**14. ¿Qué relaciones existen entre usuario, producto y compra?**  
**Respuesta:** El modelo `Order` guarda una referencia opcional a usuario (`userId`) y a cada producto, además de una copia de nombres/categorías/importes y el ID de sesión Stripe. El checkout admite invitados (`userId` nulo) y asocia usuarios autenticados. Existe consulta puntual de estado con control de propiedad, pero no una API de historial de pedidos para clientes.

**15. ¿Qué validaciones de persistencia destacan?**  
**Respuesta:** Mongoose requiere nombre, email y contraseña para usuarios; el índice declara email único y el hook `pre('save')` hashea la contraseña. La API valida productos con Zod (nombre, descripción/categoría opcionales con longitud, precio entero positivo, stock entero no negativo e imageURL), las actualizaciones ejecutan `runValidators` y el esquema Mongoose de `Product` aplica las mismas invariantes (incluidos trim, longitudes, categoría por defecto y precio/stock enteros) a escrituras directas. Todos los modelos incluyen timestamps.

### Seguridad y pagos

**16. ¿Cómo se almacenan y verifican las contraseñas?**  
**Respuesta:** El hook `pre('save')` de `backend/src/models/User.js` hace hash con bcryptjs y coste 10. `comparePwd` usa `bcrypt.compare` para validar el login. Es hashing unidireccional, no cifrado reversible.

**17. ¿Qué contiene el JWT y cuánto dura?**  
**Respuesta:** `authService.loginService` firma `id` y `role` con `JWT_SECRET` y expiración de dos horas. El token se manda como Bearer. `isAuth` verifica la firma/expiración con `process.env.JWT_SECRET`, e `isAdmin` consulta el usuario actual en MongoDB para usar el rol vigente en lugar de confiar solo en el claim; conviene mantener la configuración sincronizada.

**18. ¿El flujo de pago confirma realmente la compra?**  
**Respuesta:** El backend crea un pedido `pending` (con `userId` si hay token) y una sesión Stripe enlazada. Un webhook firmado valida el evento y actualiza el estado. `/success` lee `pendingOrderId` de `sessionStorage`, rechaza un `orderId` de URL distinto, consulta el estado persistido con control de propiedad, sondea hasta 60 segundos, distingue estados terminales y limpia el carrito solo cuando recibe `paid`.

**19. ¿Cómo evitaría que un cliente manipule el precio?**  
**Respuesta:** El contrato envía identificador de producto y cantidad. El servicio recupera nombre y precio vigentes desde MongoDB y comprueba disponibilidad; persiste una copia de esos importes y construye la sesión Stripe con los mismos datos. El webhook también compara moneda e importe antes de confirmar y descuenta el stock atómicamente.

**20. ¿Qué información nunca debe ir en el frontend?**  
**Respuesta:** `STRIPE_SECRET_KEY`, `JWT_SECRET` y credenciales de MongoDB. Las variables `VITE_*` se publican en el bundle del navegador, por lo que solo deben contener valores públicos, como la clave publicable Stripe y una URL de API.

### Decisiones y evolución

**21. ¿Qué mejoras priorizaría antes de producción?**  
**Respuesta:** La autorización de rol con verificación en base de datos, las pruebas backend/frontend, la validación Zod, el manejo uniforme de errores, el cálculo del precio desde MongoDB, el pedido persistido, el webhook firmado, el descuento transaccional de inventario, el rate limiting de auth/checkout, la consulta de estado con propiedad y el hardening del flujo `/success` ya están implementados. Antes de producción priorizaría el flujo de devolución ante conflicto de stock, Helmet/CSP, logging estructurado, rate limit distribuido y revisar la política de contraseñas/sesiones.

**22. ¿Qué ventaja y desventaja tiene el carrito en Context?**  
**Respuesta:** Context ofrece una implementación sencilla para compartir el mismo carrito entre catálogo, detalle y checkout, sin una dependencia adicional, y ahora se persiste en `localStorage` con límites locales de stock/cantidad. La desventaja es que no coordina dispositivos ni es autoritativo: el servidor revalida precios, stock y cantidades al pagar. En un desarrollo mayor evaluaría persistencia backend y sincronización, sin sustituir la validación del servidor.

**23. ¿Por qué usar Stripe Checkout en vez de manejar tarjetas directamente?**  
**Respuesta:** Checkout permite delegar la interfaz de pago al proveedor y el frontend solo usa `sessionId` para redirigir. En este proyecto se guarda el pedido pendiente y un webhook firmado valida el importe, moneda e idempotencia. El repositorio no muestra procesamiento directo de datos de tarjeta.

**24. ¿Qué mostraría para evidenciar que entiende las limitaciones?**  
**Respuesta:** Distinguiría claramente lo que hace el prototipo de lo que falta: catálogo con búsqueda/categorías/paginación, CRUD protegido por rol verificado en MongoDB, autenticación básica, pedidos persistidos, webhooks verificados, inventario transaccional, rate limiting, consulta de estado segura desde `/success`, carrito persistente y pruebas backend/frontend sí están en código; el flujo de devolución ante conflicto de stock, el historial de compra, Helmet/CSP y logging estructurado no. También explicaría que los controles visuales nunca reemplazan permisos del backend.

---

## Alcance y verificación de este documento

El análisis se basa en los archivos fuente, configuraciones, manifiestos, README y plantilla de entorno presentes en el repositorio, especialmente `backend/src/`, `backend/test/`, `frontend/src/` y `.github/workflows/ci.yml`. La suite del backend cubre autenticación, `401`/`403`, CRUD, catálogo, rate limiting, admin, readiness, Stripe y scripts con modelos/procesos simulados; el frontend cubre contextos, `Success` y `AdminDashboard` con Vitest/Testing Library. CI ejecuta lint, pruebas, typecheck y build. El despliegue de staging/producción se documenta en `README.md`, pero las credenciales y configuraciones reales de esos proveedores no están versionadas; las conclusiones se limitan al código y configuraciones presentes.
