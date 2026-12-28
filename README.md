# E-Commerce Full Stack

Aplicación web de comercio electrónico construida con React y Node.js. Incluye un catálogo de productos, registro e inicio de sesión, carrito en el navegador y creación de una sesión de pago con Stripe Checkout. El backend ofrece una API REST y guarda usuarios y productos en MongoDB.

> El proyecto persiste pedidos, confirma su estado con webhooks firmados y descuenta inventario en la confirmación del pago. No ofrece todavía historial de compras.

## Tecnologías

| Área | Lenguajes y herramientas |
|---|---|
| Lenguaje | JavaScript con módulos ES; JSX para componentes de React. |
| Frontend | React 18, React Router 6, Vite 4, Axios y Tailwind CSS 3. |
| Backend | Node.js y Express 5. |
| Base de datos | MongoDB con Mongoose 8. |
| Autenticación | JSON Web Token (JWT) y bcryptjs para el hash de contraseñas. |
| Pagos | Stripe Checkout mediante Stripe Node y Stripe.js. |
| Interfaz | React, Tailwind CSS, componentes locales reutilizables y diseño responsive. |
| Administración | Dashboard independiente bajo `/admin`, protegido por JWT y rol `admin`. |
| Diseño frontend | Tailwind CSS 3 con paleta marfil/grafito/ámbar, tipografía DM Sans + Fraunces y utilidades reutilizables. |

El frontend está en [`frontend/`](./frontend/) y el servidor/API en [`backend/`](./backend/). Sus dependencias y scripts se declaran de forma independiente en [`frontend/package.json`](./frontend/package.json) y [`backend/package.json`](./backend/package.json).

## Funcionalidades principales

- Consulta del catálogo y detalle de productos.
- Registro e inicio de sesión con token JWT y restauración de la sesión vigente al recargar.
- Carrito de compras en memoria con contador por unidades, no por líneas de producto.
- Navegación móvil accesible y página 404 para rutas desconocidas.
- Estados de carga, errores recuperables y estados vacíos en autenticación, catálogo, formularios y checkout.
- Creación, edición y eliminación de productos solo para administradores.
- Inicio de una sesión de Stripe Checkout y páginas de retorno de éxito/cancelación.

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

`MONGO_URI` y `JWT_SECRET` son necesarios para la aplicación. `STRIPE_SECRET_KEY` se requiere para crear sesiones de pago y `STRIPE_WEBHOOK_SECRET` para aceptar webhooks firmados. Reemplaza los valores de ejemplo; usa las credenciales de prueba de Stripe durante el desarrollo. No compartas ni confirmes el archivo `.env`.

El backend valida `MONGO_URI` y `JWT_SECRET` al iniciar y solo abre el puerto después de conectarse a MongoDB. Para crear sesiones de pago se requieren `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` y MongoDB configurado como replica set, porque la confirmación del pago actualiza el pedido y todos sus productos en una transacción. Si MongoDB está en modo standalone, el checkout responde `503` antes de crear la sesión. `STRIPE_SECRET_KEY` puede omitirse si no vas a usar pagos. El endpoint `GET http://localhost:5000/health/ready` devuelve `200` cuando MongoDB está conectada y `503` si no está lista.

### Frontend

Crea `frontend/.env` (Git también lo ignora) con estos valores:

```dotenv
VITE_API_URL=http://localhost:5173/api
VITE_STRIPE_PUBLISHABLE_KEY=<CLAVE_PUBLICABLE_DE_STRIPE>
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
MONGO_HOST_PORT=27018
```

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

Las pruebas del backend simulan los modelos de MongoDB para no tocar la base local ni datos de otros entornos. Incluyen los casos `401`, `403`, registro, login y CRUD.

## Scripts disponibles

| Directorio | Comando | Descripción |
|---|---|---|
| `backend/` | `npm run dev` | Inicia el servidor con Nodemon para desarrollo. |
| `backend/` | `npm start` | Inicia el servidor con Node.js. |
| `backend/` | `npm run lint` | Analiza el código backend con ESLint. |
| `backend/` | `npm test` | Ejecuta pruebas API aisladas con el runner nativo de Node.js; no requiere una base de datos. |
| `backend/` | `npm run typecheck` | Verifica estrictamente los módulos backend migrados a TypeScript. |
| `backend/` | `npm run admin:grant -- <email> --confirm-email=<mismo-email>` | Promueve una cuenta existente a administradora mediante acceso local a MongoDB. |
| `backend/` | `npm run seed` | Siembra catálogo, usuarios y órdenes de demostración marcados con `source: seed`. |
| `backend/` | `npm run seed:clear` | Elimina únicamente los datos de demostración. |
| `frontend/` | `npm run dev` | Inicia el servidor de desarrollo de Vite. |
| `frontend/` | `npm run lint` | Analiza el código del frontend y las reglas de React Hooks con ESLint. |
| `frontend/` | `npm run build` | Genera el build de producción del frontend. |
| `frontend/` | `npm run typecheck` | Verifica estrictamente los módulos frontend migrados a TypeScript. |
| `frontend/` | `npm run preview` | Previsualiza localmente el build generado. |

### Dashboard administrativo

El dashboard está disponible en `/admin` y requiere una cuenta autenticada con rol `admin`.

- Resumen: ingresos netos/brutos, reembolsos, órdenes pagadas, ticket promedio y clientes.
- Órdenes: filtros por fecha y estado con paginación.
- Clientes: nuevos, recurrentes y rendimiento por usuario registrado.
- Productos: ventas y categorías por datos reales de los pedidos.
- Pagos: estado de sesión, PaymentIntent, reembolsos y importes.
- Reportes: página `/admin/reports` y exportación CSV paginada de todas las órdenes filtradas.
- Stripe: sincronización histórica desde `POST /api/admin/payments/sync-historical`.

No se generan ventas, clientes ni pedidos ficticios. El dashboard muestra estados vacíos hasta que existan datos reales en MongoDB o la sincronización encuentre órdenes reales de Stripe.

Las rutas administrativas se protegen en el frontend y, especialmente, en el backend con `isAuth` e `isAdmin`. Variables sensibles como `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `JWT_SECRET` y `MONGO_URI` deben configurarse fuera del repositorio.

### Componentes visuales con Tailwind y shadcn/ui

El frontend usa Tailwind CSS 3 junto con componentes locales inspirados en shadcn/ui. Los componentes se mantienen dentro de `frontend/src/components/ui/` y reutilizan `frontend/src/lib/utils.ts` para combinar clases sin conflictos.

- `Button`: variantes `default`, `secondary`, `outline` y `ghost`.
- `Card`, `CardHeader` y `CardContent`: superficies reutilizables para formularios y contenido.
- `Input`: campo textual consistente con estados de foco y deshabilitado.
- `Label`: etiqueta accesible asociable a controles mediante `htmlFor`.

`frontend/components.json` conserva la configuración local del ecosistema shadcn. El alias `@/` apunta a `frontend/src` en Vite y TypeScript.

Login y registro son los componentes piloto migrados. Los formularios mantienen labels asociados, `aria-busy`, mensajes de error y estados de carga existentes.

### Identidad visual y storefront premium

Toda la web comparte la paleta marfil, grafito y ámbar definida en `frontend/tailwind.config.js` y `frontend/src/index.css`. Los alias anteriores `brand`, `ink`, `slate` y `gray` se mapean a esa paleta para unificar catálogo, fichas, formularios, checkout, estados, footer y panel admin sin cambiar su lógica. La interfaz usa DM Sans y los títulos `h1`/`h2` usan Fraunces, cargados en `frontend/index.html` con fallback del sistema.

El encabezado es sticky e incluye barra promocional, navegación con anclas a `#colecciones` y `#beneficios`, acceso al carrito y menú móvil accesible.

`frontend/src/pages/Home.jsx` compone `HeroCarousel`, `TrustStrip`, `CategoryGrid`, `FeaturedProducts`, `PromoBanner` y `AccountCta`. El carrusel se implementa con React y CSS, sin dependencias nuevas, y admite flechas, dots, swipe, teclado, autoplay y pausa por hover/foco. Los productos destacados consultan `/api/products`; la página muestra estados de carga, error, vacío y reintento.

Las colecciones usan los SVG existentes en `frontend/public/images/`. Las CTAs de exploración llevan a `/products` sin filtros por query. `Products.jsx` conserva su catálogo y sus filtros actuales. El panel `/admin` comparte la misma identidad en sidebar, botones y gráfico, manteniendo tablas, filtros, exportación y sincronización intactos.

v0 puede usarse externamente para generar propuestas de React/Tailwind, pero su salida debe revisarse y adaptarse manualmente antes de incorporarla. No se debe copiar código que introduzca Tailwind u otra biblioteca incompatible o que genere claves secretas. Los cambios generados deben pasar lint, typecheck y build.

### Otorgar rol de administrador

Primero registra la cuenta que administrarás. Luego, desde `backend/`, ejecuta el comando con el email exacto dos veces para confirmar la cuenta objetivo:

```powershell
npm run admin:grant -- admin@example.com --confirm-email=admin@example.com
```

El comando requiere `MONGO_URI` en `backend/.env`, actualiza una cuenta existente y no expone una ruta pública para otorgar privilegios. Después, cierra la sesión e inicia sesión de nuevo para recibir un JWT con el rol actualizado. Un cambio de `role` enviado durante el registro se ignora.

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
| `GET` | `/api/products` | Consultar productos. |
| `GET` | `/api/products/:id` | Consultar un producto. |
| `POST` | `/api/products` | Crear un producto; requiere token de administrador. |
| `PUT` | `/api/products/:id` | Actualizar un producto; requiere token de administrador. |
| `DELETE` | `/api/products/:id` | Eliminar un producto; requiere token de administrador. |
| `POST` | `/api/payments/create-checkout-session` | Crear una sesión de Stripe Checkout. |
| `GET` | `/api/payments/orders/:orderId/status` | Consultar el estado persistido y el estado de inventario de un pedido. |
| `POST` | `/api/payments/webhook` | Recibir eventos Stripe; requiere firma válida y configuración del secreto webhook. |

Una respuesta de checkout incluye `sessionId` y `orderId`. El pedido se guarda inicialmente como `pending`, con una copia de los productos, cantidades, precios y total del catálogo; Stripe recibe el `orderId` en `metadata` para que el webhook pueda asociarlo. Actualmente el checkout admite invitados. Existe una consulta puntual del estado por `orderId`, pero no hay historial de pedidos.

El endpoint `POST /api/payments/webhook` recibe eventos Stripe con cuerpo raw, valida `stripe-signature` usando `STRIPE_WEBHOOK_SECRET` y registra el ID del evento para que los reintentos no repitan la transición. En desarrollo manual, configura el reenvío de Stripe CLI hacia `http://localhost:5000/api/payments/webhook` y copia el secreto `whsec_...` que entrega en `STRIPE_WEBHOOK_SECRET`. Con Docker Compose, el servicio `stripe-cli` genera ese secreto y lo comparte automáticamente con el backend.

El checkout recibe un cuerpo con IDs de producto y cantidades, por ejemplo: `{"items":[{"productId":"<ObjectId>","quantity":2}]}`. El servidor consulta nombre, precio y stock en MongoDB; no se deben enviar precio ni nombre como fuente de cobro.

Las rutas de registro, login, escritura de productos y checkout validan los datos con Zod. Los errores de entrada responden `400`; los IDs de producto deben ser ObjectIds de 24 caracteres hexadecimales. Los formularios de producto aceptan nombre, descripción, precio entero positivo en CLP, URL de imagen como texto y stock entero no negativo. Al editar, solo se permiten esos campos. El checkout recibe de 1 a 100 artículos con `productId` y `quantity`, y limita la cantidad a 100 por producto.

Los errores de API usan un JSON con `message` y, para validaciones, una lista `errors` opcional. La API responde `401` sin autenticación, `403` sin permisos, `404` si la ruta o el producto no existe y `409` ante datos duplicados. Los errores internos muestran un mensaje genérico en producción.

El checkout consulta nombre, precio y stock actuales en MongoDB. No recibe precios ni nombres del navegador y no crea la sesión si falta el producto o no hay unidades suficientes. El stock se descuenta de forma atómica al procesar el webhook de pago. Si dos pagos concurrentes compiten por las últimas unidades, Stripe podría cobrar ambos, pero solo uno descontará stock; el otro pedido queda marcado con conflicto de inventario y requiere revisión/devolución. El inventario nunca queda negativo.

## Notas de despliegue

El frontend puede compilarse con `npm run build` desde `frontend/`. Para otro entorno, configura `VITE_API_URL` y el fallback de rutas SPA en el hosting del frontend.

### Entornos de staging y producción

Mantén dos conjuntos separados de configuración y secretos:

| Entorno | Frontend | Backend | MongoDB | Secrets |
|---|---|---|---|---|
| Staging | Netlify Deploy Preview o branch dedicada | Servicio separada en Railway/otro proveedor | Base o cluster separado de staging | Variables distintas en ese entorno |
| Producción | `https://e-full-stack.netlify.app` | Servicio de producción con dominio público HTTPS | Base o cluster separado de producción | Variables protegidas fuera del repositorio |

El backend acepta orígenes adicionales mediante `CORS_ALLOWED_ORIGINS`, separados por comas. Para los previews de Netlify del sitio `e-full-stack`, activa `CORS_ALLOW_NETLIFY_PREVIEWS=true`. Ejemplo:

```dotenv
CORS_ALLOWED_ORIGINS=https://staging.e-full-stack.example,https://e-full-stack.netlify.app
CORS_ALLOW_NETLIFY_PREVIEWS=true
```

Configura `VITE_API_URL` en Netlify con la base pública del backend, siempre incluyendo `/api`. Los valores `VITE_*` quedan visibles en el navegador; nunca coloques claves privadas.

Para rollback, conserva el commit publicado y vuelve a desplegar ese commit desde Netlify/Railway. No apuntes staging ni producción a la misma base MongoDB. Stripe requiere claves y secretos propios por entorno y sus webhooks deben apuntar a `/api/payments/webhook` del backend correspondiente.
