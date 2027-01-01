# E-Commerce Full Stack

Aplicación web de comercio electrónico construida con React y Node.js. Incluye un catálogo con búsqueda, categorías y paginación, registro e inicio de sesión, carrito persistente, checkout con Stripe y panel administrativo. El backend ofrece una API REST y guarda usuarios, productos, pedidos, carritos y eventos de Stripe en MongoDB.

> El proyecto persiste pedidos, confirma su estado con webhooks firmados, descuenta inventario en la confirmación del pago y ofrece historial de compras a los clientes autenticados. La entrega de emails de verificación/recuperación y el almacenamiento de imágenes dependen de la configuración del entorno.

## Tecnologías

| Área | Lenguajes y herramientas |
|---|---|
| Lenguaje | TypeScript gradual y JavaScript con módulos ES; JSX/TSX para componentes de React. |
| Frontend | React 18, React Router 6, Vite 4, Axios, Tailwind CSS 3, Vitest y Testing Library. |
| Backend | Node.js, Express 5, Zod y `node:test`; `tsx` ejecuta el servidor. |
| Base de datos | MongoDB con Mongoose 8. |
| Autenticación | JSON Web Token (JWT) y bcryptjs para el hash de contraseñas. |
| Pagos | Stripe Checkout mediante Stripe Node y Stripe.js. |
| Interfaz | React, Tailwind CSS, componentes locales reutilizables y diseño responsive. |
| Administración | Dashboard independiente bajo `/admin`, protegido por JWT y rol `admin`. |
| Diseño frontend | Tailwind CSS 3 con paleta marfil/grafito/ámbar, tipografía DM Sans + Fraunces y utilidades reutilizables. |

El frontend está en [`frontend/`](./frontend/) y el servidor/API en [`backend/`](./backend/). Sus dependencias y scripts se declaran de forma independiente en [`frontend/package.json`](./frontend/package.json) y [`backend/package.json`](./backend/package.json).

## Funcionalidades principales

- Consulta del catálogo, búsqueda por texto y detalle de productos con múltiples imágenes.
- Registro e inicio de sesión con token JWT, restauración de sesión, Google Sign-In y recuperación de contraseña.
- Edición de perfil, cambio de contraseña, verificación de email e historial de pedidos del cliente.
- Carrito híbrido: persistente en `localStorage` para invitados y sincronizado con MongoDB al iniciar sesión, con límites por stock.
- Navegación móvil accesible y página 404 para rutas desconocidas.
- Estados de carga, errores recuperables y estados vacíos en autenticación, catálogo, formularios y checkout.
- Creación, edición y eliminación de productos con múltiples imágenes solo para administradores.
- Inicio de una sesión de Stripe Checkout, páginas de retorno y consulta segura del estado del pedido.
- Panel admin con reconciliación Stripe, resolución de conflictos de inventario y reembolsos parciales/totales.

El registro público siempre crea cuentas con rol `user`. Las escrituras del catálogo requieren un JWT con rol `admin`; las lecturas siguen siendo públicas. El catálogo, carrito y pagos deben considerarse una implementación básica, no un flujo transaccional de producción.

## Requisitos

- Docker Desktop con Docker Compose para el arranque integrado.
- Node.js 22.13 o superior dentro de la major 22 y npm si se ejecutará el proyecto sin Docker. `.nvmrc` selecciona la major 22 y `engines` declara el mínimo requerido en ambos proyectos.
- Claves de prueba de Stripe si se desea probar el checkout.

## Configuración

### Backend

Copia `backend/.env.example` como `backend/.env` y ajusta sus valores para tu entorno. No subas `backend/.env` al repositorio: Git lo ignora.

```powershell
Copy-Item backend/.env.example backend/.env
```

El archivo debe contener:

```dotenv
PORT=5000
MONGO_URI=<URI_DE_MONGODB>
JWT_SECRET=<SECRETO_ALEATORIO_LARGO>
STRIPE_SECRET_KEY=<CLAVE_SECRETA_DE_STRIPE>
STRIPE_WEBHOOK_SECRET=<SECRETO_DE_FIRMA_DEL_WEBHOOK>
```

`MONGO_URI` y `JWT_SECRET` son necesarios para la aplicación. Si se define `STRIPE_SECRET_KEY` o `STRIPE_WEBHOOK_SECRET`, ambos pasan a ser obligatorios al iniciar; si ninguno está presente, los pagos quedan deshabilitados. Reemplaza los valores de ejemplo; usa las credenciales de prueba de Stripe durante el desarrollo. No compartas ni confirmes el archivo `.env`.

Al iniciar, el backend valida `MONGO_URI`, `JWT_SECRET`, el rango de `PORT`, la configuración completa de Stripe cuando se habilita algún pago, los orígenes de `CORS_ALLOWED_ORIGINS`, `GOOGLE_CLIENT_ID` si se usa Google Sign-In, proveedor de email y credenciales de almacenamiento; solo abre el puerto después de conectarse a MongoDB. Para crear sesiones de pago se requieren `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` y MongoDB configurado como replica set, porque la confirmación del pago actualiza el pedido y todos sus productos en una transacción. Si MongoDB está en modo standalone, el checkout responde `503` antes de crear la sesión. Las claves Stripe pueden omitirse por completo si no vas a usar pagos. El rate limiting se configura con `RATE_LIMIT_WINDOW_MS` (900000), `AUTH_RATE_LIMIT_MAX` (20) y `CHECKOUT_RATE_LIMIT_MAX` (30); CORS usa `CORS_ALLOWED_ORIGINS` y `CORS_ALLOW_NETLIFY_PREVIEWS`. La configuración completa de Google, email, Cloudinary y S3/R2 está documentada en `backend/.env.example`. El endpoint `GET http://localhost:5000/health/ready` devuelve `200` cuando MongoDB está conectada y `503` si no está lista.

`STORAGE_PROVIDER` admite `cloudinary`, `s3` o `memory`. `EMAIL_PROVIDER` admite `console` (desarrollo), `resend` (requiere `RESEND_API_KEY` y `EMAIL_FROM`) o `none`; `APP_URL` debe ser una URL http(s) para enlaces de verificación/recuperación. `GOOGLE_CLIENT_ID` es necesario para validar tokens de Google Sign-In. Las cabeceras de seguridad se aplican por defecto y el límite JSON es de 100 KB (salvo la subida de imágenes, hasta 7 MB).

### Frontend

Crea `frontend/.env` (Git también lo ignora) con estos valores:

```dotenv
VITE_API_URL=http://localhost:5173/api
VITE_STRIPE_PUBLISHABLE_KEY=<CLAVE_PUBLICABLE_DE_STRIPE>
VITE_GOOGLE_CLIENT_ID=<CLIENT_ID_DE_GOOGLE>
```

La configuración de Vite reenvía las solicitudes `/api` a `http://localhost:5000` durante el desarrollo. Por eso `VITE_API_URL` debe incluir `/api`; también puedes apuntar directamente a `http://localhost:5000/api`.

Las variables con prefijo `VITE_` se incluyen en el código enviado al navegador. No pongas en ellas claves secretas, contraseñas ni credenciales de MongoDB. La clave secreta de Stripe y `JWT_SECRET` solo deben configurarse en el backend.

## Instalación y ejecución

### Levantar todo con Docker Compose

Desde la raíz del repositorio, crea el archivo de entorno:

```powershell
Copy-Item .env.example .env
```

Edita `.env` y configura:

```dotenv
JWT_SECRET=<SECRETO_ALEATORIO_LARGO>
STRIPE_SECRET_KEY=<CLAVE_SECRETA_DE_PRUEBA_DE_STRIPE>
VITE_STRIPE_PUBLISHABLE_KEY=<CLAVE_PUBLICABLE_DE_PRUEBA_DE_STRIPE>
VITE_GOOGLE_CLIENT_ID=<CLIENT_ID_DE_GOOGLE>
GOOGLE_CLIENT_ID=<CLIENT_ID_DE_GOOGLE>
MONGO_HOST_PORT=27018
```

Agrega además las variables de almacenamiento (`STORAGE_PROVIDER`, `CLOUDINARY_*` o `S3_*`) y email (`EMAIL_PROVIDER`, `EMAIL_FROM`, `APP_URL`, `RESEND_API_KEY`) que necesites; están documentadas en `.env.example` y `backend/.env.example`. Sin credenciales de almacenamiento, la subida de imágenes falla (el catálogo demo con imágenes locales sigue funcionando).

El secreto `STRIPE_WEBHOOK_SECRET` no se configura manualmente en Docker. El servicio `stripe-cli` obtiene el secreto de Stripe CLI, lo comparte con el backend y mantiene el reenvío de eventos hacia `http://backend:5000/api/payments/webhook`.

Inicia toda la pila:

```powershell
docker compose up --build
```

Compose levanta:

- MongoDB con replica set `rs0`.
- Inicialización automática del replica set.
- Backend Express en `http://localhost:5000`.
- Frontend Vite en `http://localhost:5173`.
- Stripe CLI reenviando los eventos de checkout al backend.

El puerto de MongoDB en el host es `27018` para evitar conflictos con una instalación local de MongoDB en `27017`. El backend se conecta internamente a `mongo:27017`.

Comprueba el backend:

```powershell
curl.exe http://localhost:5000/health/ready
```

El resultado esperado es:

```json
{"status":"ready","database":"connected"}
```

Para detener los contenedores:

```powershell
docker compose down
```

Para eliminar también la base de datos y el secreto compartido:

```powershell
docker compose down -v
```

### Ejecución manual sin Docker

Instala y arranca el backend desde una terminal:

```bash
cd backend
npm ci
npm run dev
```

En otra terminal, instala y arranca el frontend:

```bash
cd frontend
npm ci
npm run dev
```

Vite muestra en la terminal la dirección local de la aplicación (normalmente `http://localhost:5173`). El backend escucha en el puerto `5000` de forma predeterminada. Mantén ambas terminales ejecutándose mientras trabajas.

No hay un script npm en la raíz que inicie ambos procesos a la vez. Docker Compose sí ofrece un arranque integrado con un solo comando.

Las pruebas del backend simulan los modelos de MongoDB para no tocar la base local ni datos de otros entornos. Incluyen autenticación, `401`/`403`, CRUD, catálogo, rate limiting, admin, readiness y Stripe. El frontend usa Vitest y Testing Library para contextos y flujos críticos.

## Scripts disponibles

| Directorio | Comando | Descripción |
|---|---|---|
| `backend/` | `npm run dev` | Inicia el servidor con `tsx watch` para desarrollo. |
| `backend/` | `npm start` | Inicia el servidor con `tsx`. |
| `backend/` | `npm run lint` | Analiza el código backend con ESLint. |
| `backend/` | `npm test` | Ejecuta pruebas API aisladas con el runner nativo de Node.js; no requiere una base de datos. |
| `backend/` | `npm run typecheck` | Verifica estrictamente los módulos backend migrados a TypeScript. |
| `backend/` | `npm run admin:grant -- <email> --confirm-email=<mismo-email>` | Promueve una cuenta existente a administradora mediante acceso local a MongoDB. |
| `backend/` | `npm run seed` | Siembra catálogo, usuarios y órdenes de demostración marcados con `source: seed`. |
| `backend/` | `npm run seed:clear` | Elimina únicamente los datos de demostración. |
| `backend/` | `npm run migrate:images` | Migra imágenes existentes al proveedor de almacenamiento configurado (idempotente, no borra originales). |
| `frontend/` | `npm run dev` | Inicia el servidor de desarrollo de Vite. |
| `frontend/` | `npm run lint` | Analiza el código del frontend y las reglas de React Hooks con ESLint. |
| `frontend/` | `npm run build` | Genera el build de producción del frontend. |
| `frontend/` | `npm run typecheck` | Verifica estrictamente los módulos frontend migrados a TypeScript. |
| `frontend/` | `npm test` | Ejecuta la suite de Vitest y Testing Library. |
| `frontend/` | `npm run preview` | Previsualiza localmente el build generado. |

### Dashboard administrativo

El dashboard está disponible en `/admin` y requiere una cuenta autenticada con rol `admin`.

- Resumen: ingresos netos/brutos, reembolsos, órdenes pagadas, ticket promedio y clientes.
- Órdenes: filtros por fecha y estado con paginación.
- Clientes: nuevos, recurrentes y rendimiento por usuario registrado.
- Productos: ventas y categorías por datos reales de los pedidos.
- Pagos: estado de sesión, PaymentIntent, reembolsos, importes, conflictos de inventario y reconciliación de pedidos pendientes.
- Pagos: acciones para resolver conflictos de inventario y emitir reembolsos parciales/totales idempotentes.
- Reportes: página `/admin/reports` y exportación CSV paginada de todas las órdenes filtradas.
- Stripe: sincronización histórica desde `POST /api/admin/payments/sync-historical` y trazabilidad de eventos en `StripeEvent`.

No se generan ventas, clientes ni pedidos ficticios. El dashboard muestra estados vacíos hasta que existan datos reales en MongoDB o la sincronización encuentre órdenes reales de Stripe.

Las rutas administrativas se protegen en el frontend (la UI de gestión de productos solo aparece para `role === 'admin'`) y, especialmente, en el backend con `isAuth` e `isAdmin`; `isAdmin` verifica el rol contra MongoDB en cada solicitud. El registro, login y checkout tienen rate limiting. Variables sensibles como `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `JWT_SECRET` y `MONGO_URI` deben configurarse fuera del repositorio.

### Componentes visuales con Tailwind y shadcn/ui

El frontend usa Tailwind CSS 3 junto con componentes locales inspirados en shadcn/ui. Los componentes se mantienen dentro de `frontend/src/components/ui/` y reutilizan `frontend/src/lib/utils.ts` para combinar clases sin conflictos.

- `Button`: variantes `default`, `secondary`, `outline` y `ghost`.
- `Card`, `CardHeader` y `CardContent`: superficies reutilizables para formularios y contenido.
- `Input`: campo textual consistente con estados de foco y deshabilitado.
- `Label`: etiqueta accesible asociable a controles mediante `htmlFor`.

Los componentes son locales y no dependen de la CLI ni de variables CSS de shadcn; no se mantiene `components.json`. El alias `@/` apunta a `frontend/src` en Vite y TypeScript.

Login y registro son los componentes piloto migrados. Los formularios mantienen labels asociados, `aria-busy`, mensajes de error y estados de carga existentes.

### Identidad visual y storefront premium

Toda la web comparte la paleta marfil, grafito y ámbar definida en `frontend/tailwind.config.js` y `frontend/src/index.css` mediante los tokens canónicos `canvas`, `sand`, `graphite` y `accent`; no existen alias de paleta duplicados. Las utilidades `ui-*` cubren botones, títulos, textos, tarjetas y alertas compartidas entre catálogo, fichas, formularios, checkout, estados, footer y panel admin. La interfaz usa DM Sans y los títulos `h1`/`h2` usan Fraunces, cargados en `frontend/index.html` con fallback del sistema.

El encabezado es sticky e incluye barra promocional, navegación con anclas a `#colecciones` y `#beneficios`, acceso al carrito y menú móvil accesible.

`frontend/src/pages/Home.jsx` compone `HeroCarousel`, `TrustStrip`, `CategoryGrid`, `FeaturedProducts`, `PromoBanner` y `AccountCta`. El carrusel se implementa con React y CSS, sin dependencias nuevas, y admite flechas, dots, swipe, teclado ARIA con roving `tabIndex`, autoplay y botón explícito Pausar/Reanudar. Los productos destacados consultan `/api/products`; la página muestra estados de carga, error, vacío y reintento.

Las colecciones usan los SVG versionados en `frontend/public/images/` y sus CTAs navegan a `/products?category=...`. `Products.jsx` sincroniza búsqueda, categoría y paginación con la URL. El panel `/admin` comparte la identidad visual y mantiene tablas accesibles, filtros, exportación y sincronización.

v0 puede usarse externamente para generar propuestas de React/Tailwind, pero su salida debe revisarse y adaptarse manualmente antes de incorporarla. No se debe copiar código que introduzca Tailwind u otra biblioteca incompatible o que genere claves secretas. Los cambios generados deben pasar lint, typecheck y build.

### Otorgar rol de administrador

Primero registra la cuenta que administrarás. Luego, desde `backend/`, ejecuta el comando con el email exacto dos veces para confirmar la cuenta objetivo:

```powershell
npm run admin:grant -- admin@example.com --confirm-email=admin@example.com
```

El comando requiere `MONGO_URI` en `backend/.env`, actualiza una cuenta existente y no expone una ruta pública para otorgar privilegios. Como `isAdmin` consulta el rol actual en MongoDB en cada solicitud, el cambio se aplica en la siguiente petición protegida sin esperar a que expire el token. Un cambio de `role` enviado durante el registro se ignora.

Con Docker, ambos comandos se ejecutan dentro del contenedor:

```powershell
docker compose up -d --build
docker compose run --rm backend npm run admin:grant -- admin@demo.cl --confirm-email=admin@demo.cl
```

### Datos de demostración

`npm run seed` crea un catálogo realista (zapatillas, televisores y parlantes con precio, stock e imagen), cuatro clientes, una cuenta administradora y órdenes pagadas con reembolsos parciales/totales. Todo queda marcado con `source: seed` y puede eliminarse sin afectar datos reales:

```powershell
docker compose run --rm backend npm run seed
docker compose run --rm backend npm run seed:clear
```

La cuenta de acceso es `admin@demo.cl` / `Admin123!`. Los IDs de Stripe de estas órdenes son de demostración (`cs_seed_demo_*`, `pi_seed_demo_*`): no existen en Stripe y la sincronización histórica no los modifica. Estas órdenes son datos de ejemplo visibles en el dashboard; en producción se debe ejecutar `seed:clear` y trabajar solo con pedidos reales o con la sincronización de Stripe.

## API disponible

Las rutas del backend están montadas bajo el prefijo `/api`:

| Método | Ruta | Uso |
|---|---|---|
| `POST` | `/api/auth/signup` | Registrar una cuenta. |
| `POST` | `/api/auth/login` | Iniciar sesión y obtener JWT. |
| `GET` | `/api/auth/me` | Obtener los datos públicos de la cuenta autenticada; requiere Bearer token. |
| `PATCH` | `/api/auth/profile` | Actualizar el nombre del usuario autenticado. |
| `POST` | `/api/auth/change-password` | Cambiar la contraseña; invalida tokens anteriores. |
| `POST` | `/api/auth/google` | Iniciar sesión o registrar cuenta con un ID token de Google. |
| `POST` | `/api/auth/verify-email/request` y `/verify-email/confirm` | Solicitar y confirmar la verificación del email. |
| `POST` | `/api/auth/password-reset/request` y `/password-reset/confirm` | Solicitar y completar la recuperación de contraseña. |
| `GET` | `/api/products` | Consultar productos con `q`, `category`, `page` y `limit` (máximo 50); devuelve `{ products, pagination }`. |
| `GET` | `/api/products/:id` | Consultar un producto. |
| `POST` | `/api/products` | Crear un producto; requiere token de administrador. |
| `PUT` | `/api/products/:id` | Actualizar un producto; requiere token de administrador. |
| `DELETE` | `/api/products/:id` | Eliminar un producto; requiere token de administrador. |
| `POST` | `/api/products/images` y `DELETE /api/products/images` | Subir o eliminar imágenes del almacenamiento configurado; requiere administrador. |
| `GET`, `PUT`, `DELETE` | `/api/cart` | Consultar, sincronizar (`{ items, merge }`) o vaciar el carrito del usuario autenticado. |
| `GET` | `/api/orders` | Listar el historial paginado de pedidos del usuario autenticado. |
| `POST` | `/api/payments/create-checkout-session` | Crear una sesión de Stripe Checkout; asocia el pedido si hay token válido y aplica rate limit. |
| `GET` | `/api/payments/orders/:orderId/status` | Consultar estado e inventario del pedido; los pedidos con `userId` solo son visibles para su dueño. |
| `POST` | `/api/payments/webhook` | Recibir eventos Stripe; requiere firma válida y configuración del secreto webhook. |
| `GET` | `/health/ready` | Comprobar preparación del backend y conexión a MongoDB (`200`/`503`). |
| `GET` | `/api/admin/dashboard/summary` | Resumen y KPIs administrativos; requiere `isAuth` + `isAdmin`. |
| `GET` | `/api/admin/orders` | Listar órdenes con filtros y paginación; requiere administrador. |
| `GET` | `/api/admin/customers/stats` | Estadísticas de clientes; requiere administrador. |
| `GET` | `/api/admin/products/performance` | Rendimiento de productos/categorías; requiere administrador. |
| `GET` | `/api/admin/payments` | Listar pagos y reembolsos; requiere administrador. |
| `GET` | `/api/admin/payments/reconciliation` | Revisar pedidos pendientes, estados de pago y conflictos de inventario; requiere administrador. |
| `POST` | `/api/admin/orders/:orderId/reconcile` | Reconciliar un pedido puntual con Stripe; requiere administrador. |
| `POST` | `/api/admin/orders/:orderId/resolve-inventory` | Resolver un conflicto de inventario; requiere administrador. |
| `POST` | `/api/admin/orders/:orderId/refund` | Emitir un reembolso parcial/total idempotente; requiere administrador. |
| `GET` | `/api/admin/reports/orders.csv` y `/reports/export` | Exportar órdenes filtradas a CSV; requiere administrador. |
| `POST` | `/api/admin/payments/sync-historical` | Sincronizar historial de Stripe; requiere administrador. |

Una respuesta de checkout incluye `sessionId` y `orderId`. El pedido se guarda inicialmente como `pending`, con una copia de los productos, cantidades, precios y total del catálogo; Stripe recibe el `orderId` en `metadata` para que el webhook pueda asociarlo. El checkout admite invitados y asocia `userId` cuando hay sesión. La consulta puntual del estado exige ser dueño del pedido si tiene `userId`; los usuarios autenticados pueden consultar su historial en `GET /api/orders`. Los eventos procesados e ignorados se registran en `StripeEvent` para trazabilidad e idempotencia.

El endpoint `POST /api/payments/webhook` recibe eventos Stripe con cuerpo raw, valida `stripe-signature` usando `STRIPE_WEBHOOK_SECRET` y registra el ID del evento para que los reintentos no repitan la transición. En desarrollo manual, configura el reenvío de Stripe CLI hacia `http://localhost:5000/api/payments/webhook` y copia el secreto `whsec_...` que entrega en `STRIPE_WEBHOOK_SECRET`. Con Docker Compose, el servicio `stripe-cli` genera ese secreto y lo comparte automáticamente con el backend.

El checkout recibe un cuerpo con IDs de producto y cantidades, por ejemplo: `{"items":[{"productId":"<ObjectId>","quantity":2}]}`. El servidor consulta nombre, precio y stock en MongoDB; no se deben enviar precio ni nombre como fuente de cobro.

Las rutas de registro, login, cuenta, escritura de productos, catálogo, administración, parámetros, carrito y checkout validan los datos con Zod. Los errores de entrada responden `400`; los IDs deben ser ObjectIds de 24 caracteres hexadecimales. Los formularios de producto aceptan nombre, descripción, categoría opcional, precio entero positivo en CLP, hasta varias imágenes (`images[]`), SKU opcional, stock entero no negativo y `isActive`. Al editar, solo se permiten esos campos. El checkout recibe de 1 a 100 artículos con `productId` y `quantity`, y limita la cantidad a 100 por producto. El catálogo público acepta `q`, `category`, `page` y `limit` (1-50); la búsqueda de una palabra usa prefijos y varias palabras usan el índice de texto.

La API aplica cabeceras de seguridad (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`), limita el cuerpo JSON a 100 KB (salvo subidas de imágenes, 7 MB) y responde `413` si se excede. Los tokens de verificación/reset son de un solo uso, se guardan como hash y expiran (24 h verificación, 1 h reset). Los cambios de contraseña incrementan `tokenVersion` e invalidan tokens JWT emitidos antes.

Los errores de API usan un JSON con `message` y, para validaciones, una lista `errors` opcional. La API responde `400` ante validación fallida, `401` sin autenticación, `403` sin permisos u origen CORS no permitido, `404` si la ruta, producto o pedido no existe, `409` ante datos duplicados y `429` al superar el rate limit. Los errores internos muestran un mensaje genérico en producción.

El checkout consulta nombre, precio y stock actuales en MongoDB. No recibe precios ni nombres del navegador y no crea la sesión si falta el producto o no hay unidades suficientes. El stock se descuenta de forma atómica al procesar el webhook de pago. Si dos pagos concurrentes compiten por las últimas unidades, Stripe podría cobrar ambos, pero solo uno descontará stock; el otro pedido queda marcado con conflicto de inventario y puede revisarse/reembolsarse desde el panel admin. El inventario nunca queda negativo.

Las imágenes se sirven desde `imageURL` o el arreglo `images[]`; los adaptadores disponibles son Cloudinary, S3-compatible (SigV4 propio) y memoria. La migración `npm run migrate:images` es reanudable e idempotente por imagen, verifica la copia y no elimina los originales. Para Google Sign-In se valida el ID token contra el endpoint `tokeninfo` de Google usando `GOOGLE_CLIENT_ID`.

### Limitaciones conocidas

- Los rate limits son en memoria por proceso; no se comparten entre instancias.
- No hay verificación de propiedad del dominio ni plantillas de email avanzadas; `EMAIL_PROVIDER=none` deshabilita el envío.
- El carrito de invitado vive en `localStorage`; la sincronización con el servidor requiere iniciar sesión.
- La reconciliación y los reembolsos dependen de credenciales reales de Stripe y de la configuración de webhooks.

## Notas de despliegue

El frontend puede compilarse con `npm run build` desde `frontend/`. Para otro entorno, configura `VITE_API_URL` y el fallback de rutas SPA en el hosting del frontend.

### Entornos de staging y producción

Mantén dos conjuntos separados de configuración y secretos:

| Entorno | Frontend | Backend | MongoDB | Secrets |
|---|---|---|---|---|
| Staging | Netlify Deploy Preview o branch dedicada | Servicio separada en Railway/otro proveedor | Base o cluster separado de staging | Variables distintas en ese entorno |
| Producción | `https://e-full-stack.netlify.app` | Servicio de producción con dominio público HTTPS | Base o cluster separado de producción | Variables protegidas fuera del repositorio |

El backend acepta orígenes adicionales mediante `CORS_ALLOWED_ORIGINS`, separados por comas; los orígenes no permitidos reciben `403`. Para los previews de Netlify del sitio `e-full-stack`, activa `CORS_ALLOW_NETLIFY_PREVIEWS=true`. Ejemplo:

```dotenv
CORS_ALLOWED_ORIGINS=https://staging.e-full-stack.example,https://e-full-stack.netlify.app
CORS_ALLOW_NETLIFY_PREVIEWS=true
```

Configura `VITE_API_URL` en Netlify con la base pública del backend, siempre incluyendo `/api`. Los valores `VITE_*` quedan visibles en el navegador; nunca coloques claves privadas.

Para rollback, conserva el commit publicado y vuelve a desplegar ese commit desde Netlify/Railway. No apuntes staging ni producción a la misma base MongoDB. Stripe requiere claves y secretos propios por entorno y sus webhooks deben apuntar a `/api/payments/webhook` del backend correspondiente.
