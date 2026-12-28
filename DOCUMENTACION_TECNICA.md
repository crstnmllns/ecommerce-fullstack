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

El repositorio implementa una tienda web de demostración con una arquitectura cliente-servidor. El frontend permite navegar un catálogo, consultar el detalle de productos, mantener un carrito temporal, crear una cuenta e iniciar sesión. El backend expone una API HTTP con Express, persiste usuarios y productos en MongoDB mediante Mongoose, firma tokens JWT y puede crear sesiones de pago de Stripe Checkout.

### Problema y propósito

El proyecto reúne en una aplicación los flujos básicos de una tienda en línea: catálogo, autenticación, operaciones de mantenimiento de productos y redirección a una pasarela de pago. Es útil como ejercicio/prototipo Full Stack para mostrar la integración de React con una API Node.js, persistencia documental y un proveedor externo de pagos.

El código implementa pedidos, confirmación mediante webhook y descuento transaccional de inventario al confirmarse el pago. La página de éxito consulta el estado persistido del pedido, pero aún no ofrece historial de compras para el cliente. Existe un panel administrativo bajo `/admin`, protegido por JWT y rol `admin`, con resumen, órdenes, clientes, productos, pagos, reportes y sincronización histórica de Stripe.

### Capacidades observadas

| Capacidad | Estado en el código |
|---|---|
| Navegación a inicio y catálogo | Implementada |
| Consulta de productos y detalle | Implementada mediante API |
| Registro e inicio de sesión | Implementados; sin flujos de recuperación o verificación |
| Autenticación JWT | Implementada en backend para escritura de productos |
| Rol de usuario | El campo y el claim JWT se usan para autorizar escrituras de catálogo y el panel `/admin` |
| Carrito | Implementado en estado React en memoria; se pierde al recargar |
| Crear, editar y eliminar productos | API protegida por token; interfaz los muestra a todo usuario que el frontend considere conectado |
| Crear sesión Stripe Checkout | Implementado; el backend obtiene nombre y precio del catálogo en MongoDB y valida disponibilidad |
| Confirmación verificable de pago | Webhook Stripe firmado actualiza el pedido; aún no hay consulta de sesión/orden |
| Pedidos e historial | Se persisten pedidos; el histórico está disponible para administración, aún no para clientes |
| Panel administrativo | Implementado bajo `/admin`: resumen, órdenes, clientes, productos, pagos, reportes y sincronización; rutas protegidas por JWT y rol `admin` |
| Gestión de inventario | Descuento atómico de stock al confirmar el pago; exige MongoDB replica set para transacciones multi-documento |
| Notificaciones de interfaz | No se observa una librería ni un patrón de notificación; los errores suelen ir a consola |

### Interacción entre módulos

1. React Router presenta las páginas y los contextos comparten usuario/token y carrito.
2. Las páginas llaman a una instancia Axios configurada en `frontend/src/services/api.js`.
3. El servidor Express monta rutas bajo `/api/auth`, `/api/products`, `/api/payments` y `/api/admin`.
4. Los servicios backend ejecutan operaciones de Mongoose sobre las colecciones `users` y `products`.
5. En el pago, el frontend envía IDs de producto y cantidades; el backend consulta nombre, precio y stock en MongoDB, construye la sesión de Stripe y el navegador es redirigido a Checkout.

---

## 2. Stack tecnológico

Las versiones indicadas son los rangos declarados en los manifiestos (`package.json`), no necesariamente la versión exacta instalada en un entorno determinado.

| Tecnología | Qué aporta y por qué está aquí | Ubicación/evidencia |
|---|---|---|
| JavaScript con módulos ES | Lenguaje del frontend y backend; `import`/`export` permite separar módulos. | `frontend/src/**/*.jsx`; backend declara `"type": "module"` en `backend/package.json`. |
| Node.js 22.13+ (major 22) | Runtime requerido para desarrollo local y contenedores; `.nvmrc` selecciona la major y `engines` declara el mínimo. | `backend/package.json`, `frontend/package.json`, `.nvmrc` y Dockerfiles. |
| Express `^5.1.0` | Framework HTTP; configura middleware y agrupa endpoints. | `backend/src/server.js`, `backend/src/routes/`. |
| React `^18.2.0` y React DOM | Construcción de interfaz con componentes y estado. | `frontend/src/App.jsx`, `frontend/src/main.jsx`; dependencias en `frontend/package.json`. |
| React Router DOM `^6.30.0` | Enrutamiento del lado del cliente sin recargar la aplicación. | `BrowserRouter` en `frontend/src/main.jsx`, rutas en `frontend/src/App.jsx`. |
| Vite `^4.5.14` y plugin React | Servidor de desarrollo y compilación del frontend; el plugin procesa JSX. | `frontend/vite.config.js`, scripts de `frontend/package.json`. |
| Axios `^1.9.0` | Cliente HTTP utilizado para invocar la API. | Instancia en `frontend/src/services/api.js`; uso en páginas y contextos. |
| MongoDB y Mongoose `^8.15.0` | Base documental y ODM para definir esquemas y ejecutar consultas. | `backend/src/config/db.js`, `backend/src/models/`. |
| JSON Web Token (`jsonwebtoken ^9.0.2`) | Firma/verificación del token de autenticación. | `backend/src/services/authService.js`, `backend/src/middleware/auth.js`. |
| bcryptjs `^3.0.2` | Hash de contraseña y comparación durante login. | Hook y método en `backend/src/models/User.js`. |
| Stripe Node `^18.1.1` | Creación de sesiones de Stripe Checkout en el servidor. | `backend/src/services/checkoutService.js`. |
| Stripe.js `^1.49.0` | Redirección del navegador a Checkout con el identificador de sesión. | `frontend/src/pages/Checkout.jsx`. |
| `@stripe/react-stripe-js ^2.1.0` | Dependencia disponible para integración Stripe en React; no se importa en el código observado. | `frontend/package.json`. |
| CORS `^2.8.5` | Restringe orígenes permitidos en solicitudes de navegador. | Configuración en `backend/src/server.js`. |
| dotenv `^16.5.0` | Carga variables desde `.env` en backend. | `backend/src/config/config.js`. |
| Zod `^4.6.7` | Valida cuerpos y parámetros de las solicitudes en el servidor. | `backend/src/validators/requestSchemas.js`, rutas API y `backend/src/middleware/validateRequest.js`. |
| Tailwind CSS `^3.3.2` | Estilos utilitarios y breakpoints responsive. | Clases JSX y directivas en `frontend/src/index.css`; configuración en `frontend/tailwind.config.js`. |
| PostCSS y Autoprefixer | Procesamiento de CSS y prefijos de compatibilidad. | `frontend/postcss.config.js`, dependencias de desarrollo. |
| Nodemon `^3.1.10` | Reinicio del servidor durante desarrollo. | Script `dev` en `backend/package.json`. |

No se identifica TypeScript, un framework de pruebas externo, Docker, una herramienta de migraciones ni una librería de formularios del frontend. El backend usa Zod para validar solicitudes y el runner nativo `node:test` para pruebas API; aún no existe una configuración de despliegue de backend visible en el inventario. `frontend/public/_redirects` configura el fallback de rutas SPA en un hosting compatible, pero no documenta por sí solo el despliegue integral.

---

## 3. Arquitectura del proyecto

### Vista general

La aplicación tiene una separación lógica en dos proyectos npm: el frontend y el backend. El frontend es una SPA (aplicación de página única) que se sirve como contenido estático; el backend es una API REST JSON. MongoDB almacena usuarios y productos. Stripe es un servicio externo utilizado para alojar el flujo de checkout.

```mermaid
flowchart LR
    U[Usuario / navegador] --> SPA[React SPA<br/>Vite + React Router]
    SPA -->|HTTP JSON vía Axios| API[Express API<br/>/api/auth, /api/products, /api/payments]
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

El patrón es una separación de responsabilidades por rutas, controladores, servicios y modelos, pero no se aplica de forma uniforme: el controlador de pagos llama directamente al SDK de Stripe y gestiona su propio error.

### Comunicación y prefijo de API

El backend monta rutas con el prefijo `/api` en `backend/src/server.js`, mientras el frontend configura `baseURL` desde `import.meta.env.VITE_API_URL` en `frontend/src/services/api.js`. Las llamadas agregan rutas como `/products` y `/auth/login`. Por tanto, en local `VITE_API_URL` debe apuntar, por ejemplo, a `http://localhost:5173/api` (aprovechando el proxy de Vite) o a `http://localhost:5000/api` (llamada directa con CORS). Si se deja sin definir, las rutas Axios quedan como `/products`, `/auth/login`, etc.; no coinciden con `/api/...` en el backend ni activan el proxy que solo atiende `/api`.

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
| `frontend/src/services/api.js` | Crea una instancia Axios con base URL de entorno. |
| `frontend/src/components/home/` | Carrusel, beneficios, colecciones, destacados, banner y CTA de cuenta de la home. |
| `frontend/src/pages/` | Pantallas de inicio, catálogo, detalle, formularios, perfil y estados del checkout. |
| `frontend/src/index.css` | Carga las capas base, componentes, utilidades y estilos storefront de Tailwind. |
| `frontend/tailwind.config.js` | Define los archivos inspeccionados y los tokens de la paleta storefront. |
| `frontend/vite.config.js` | Habilita plugin React y proxy de desarrollo para `/api`. |

### Montaje, rutas y navegación

`frontend/src/main.jsx` usa `React.StrictMode` y `BrowserRouter`. En `frontend/src/App.jsx`, `AuthProvider` envuelve a `CartProvider`; ambos rodean `Header` y las rutas. La aplicación registra `/`, `/products`, `/product/:id`, `/login`, `/signup`, `/profile`, `/checkout`, `/products/new`, `/products/:id/edit`, `/success` y `/cancel`; `*` muestra `NotFound` para rutas desconocidas.

No se observa un componente de ruta protegida: rutas de perfil/formulario se pueden abrir directamente, y el formulario solo presenta “Acceso denegado” si el estado React no tiene usuario. La protección real de modificaciones de producto está en el middleware backend, no en el router de React.

### Estado y componentes reutilizables

- `AuthContext` expone `user`, `login`, `signup`, `logout` e `isLoading`. Mantiene el token en `localStorage`, consulta `/api/auth/me` al iniciar y configura el header Authorization de Axios. Logout elimina token, usuario y header.
- `CartContext` mantiene `items`, `addToCart`, `removeFromCart`, `total` e `itemCount`. Si se añade de nuevo un producto con el mismo `_id`, incrementa su propiedad `qty`; `itemCount` suma las cantidades.
- `Header` reutiliza esos contextos, presenta `itemCount` como cantidad de unidades en el carrito y mantiene navegación sticky con anclas, buscador, acciones de sesión y menú móvil.
- El carrito sigue siendo temporal y se pierde al recargar. Si hay un token guardado, `AuthContext` consulta `GET /api/auth/me` para restaurar el usuario vigente; si el token es inválido o la cuenta ya no existe, limpia token y header. Mientras valida la sesión, expone `isLoading`.

### Páginas

- `frontend/src/pages/Home.jsx`: compone carrusel, beneficios, colecciones, productos destacados, banner y CTA de cuenta; resuelve el hash de la URL con scroll accesible.
- `frontend/src/pages/Products.jsx`: obtiene la lista, muestra tarjetas, permite agregar al carrito y, si `user` existe, ofrece crear/editar/eliminar.
- `frontend/src/pages/ProductDetail.jsx`: consulta producto por ID, muestra imagen/descripción/precio y acciones de carrito y mantenimiento.
- `frontend/src/pages/ProductForm.jsx`: un formulario único para crear y editar, con precarga por ID. Convierte `price` y `stock` a números antes de enviar.
- `frontend/src/pages/SignUp.jsx` y `frontend/src/pages/Login.jsx`: capturan datos básicos y delegan operaciones al contexto.
- `frontend/src/pages/Profile.jsx`: muestra nombre/email de `user` si el contexto lo contiene; no solicita datos al backend.
- `frontend/src/pages/Checkout.jsx`: muestra artículos y total calculados localmente, elimina líneas y crea la sesión Stripe.
- `frontend/src/pages/Success.jsx`: consulta el estado persistido del pedido y distingue pendiente, confirmado y fallido.
- `frontend/src/pages/Cancel.jsx`: muestra la cancelación del retorno de Stripe.

### API, formularios, validación y errores

Las llamadas usan Axios a través de `frontend/src/services/api.js`. Los formularios de autenticación, catálogo, detalle y mantenimiento de productos, y checkout muestran estados de carga o errores en la interfaz. Los errores HTTP reutilizan el `message` de la API y los fallos de red muestran mensajes de respaldo; catálogo, detalle y carga del formulario permiten reintentar. El catálogo distingue una lista vacía y el detalle separa un `404` de una carga pendiente. No se usa un sistema global de notificaciones.

Los formularios usan controles HTML (`required`, `type="email"`, `type="password"`, `type="number"`) y estado React controlado. La validación del navegador mejora la experiencia, mientras que Zod en el backend valida los cuerpos de registro, login, productos y checkout. Los campos de `ProductForm` se generan desde nombres de campo y todos quedan como requeridos desde el cliente, aunque algunos campos del esquema Mongo no lo son.

Ejemplo real del cálculo de subtotal en `frontend/src/context/CartContext.jsx`:

```jsx
const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);
```

Este total sirve para presentar la interfaz, pero no debe ser fuente autoritativa del importe de una venta: el cliente puede modificar los datos enviados.

### Estilos y responsive

Se usan utilidades Tailwind directamente en JSX, por ejemplo `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4` en `frontend/src/pages/Products.jsx`, además de contenedores flexibles y breakpoints en la vista de detalle. La intención es adaptar catálogo y producto a distintos tamaños.

Los tokens `canvas`, `sand`, `graphite` y `accent` en `frontend/tailwind.config.js` son la base visual de toda la web; `brand`, `ink`, `slate` y `gray` se reasignan a esa paleta para unificar los componentes anteriores sin alterar su comportamiento. `frontend/index.html` carga DM Sans para interfaz y Fraunces para `h1`/`h2`, con fallback del sistema, y `frontend/src/index.css` agrupa utilidades `ui-*`, `ui-store-*`, `ui-eyebrow` y `ui-alert-error`. El sidebar admin y `SalesChart` también usan la nueva paleta.

`HeroCarousel` usa `role="region"`, `role="tabpanel"`, `role="tablist"`, `aria-selected` y `aria-live` mientras está en pausa, además de flechas, dots, swipe y teclado; pausa el autoplay al interactuar y respeta `prefers-reduced-motion`.

En `frontend/src/components/Header.jsx`, el botón del menú controla la navegación móvil con `aria-expanded` y `aria-controls`. Los enlaces permiten navegación por teclado; Escape cierra el menú y devuelve el foco al botón. La navegación de escritorio permanece visible desde el breakpoint `lg`.

Los formularios de login, registro y producto usan etiquetas `label` asociadas a sus campos, nombres/autocompletado semánticos cuando corresponde y foco visible. El catálogo adapta sus acciones a una columna en pantallas estrechas y mantiene controles con nombres accesibles que incluyen el producto.

---

## 5. Análisis del backend

### Inicio y configuración del servidor

`backend/src/server.js` carga dotenv, crea Express, configura CORS para `http://localhost:5173` y `https://e-full-stack.netlify.app`, permite solicitudes sin `Origin`, activa `express.json()`, monta las rutas y finalmente el middleware de errores. `startServer()` valida la configuración y espera la conexión a MongoDB antes de abrir el puerto. El puerto predeterminado es `5000`; `PORT`, si se define, debe ser un entero entre 1 y 65535.

`GET /health/ready` responde `200` con `{"status":"ready","database":"connected"}` si Mongoose está conectado y `503` con `{"status":"not_ready","database":"disconnected"}` en caso contrario. Si falta `MONGO_URI` o `JWT_SECRET`, o la conexión inicial a MongoDB falla, el backend informa el problema y no abre el puerto. La clave Stripe solo es necesaria al solicitar un checkout.

`backend/src/config/config.js` centraliza puerto, URI Mongo, secreto JWT y clave secreta Stripe, y valida las variables obligatorias antes de iniciar. Los módulos de autenticación y base de datos usan esta configuración; el middleware JWT todavía lee `process.env.JWT_SECRET` directamente.

### Rutas y operaciones

Todas las rutas API llevan prefijo `/api` por el montaje en `backend/src/server.js`.

| Método | Ruta completa | Middleware | Resultado esperado |
|---|---|---|---|
| POST | `/api/auth/signup` | — | Crear usuario; respuesta 201 `{ msg: 'Usuario creado' }`. |
| POST | `/api/auth/login` | — | Validar credenciales y devolver token y datos públicos del usuario. |
| GET | `/api/auth/me` | `isAuth` | Devolver `{ user: { id, name, email } }` para el token vigente; cuenta inexistente responde 401. |
| GET | `/api/products` | — | Devolver todos los productos. |
| GET | `/api/products/:id` | — | Buscar producto por ID. |
| POST | `/api/products` | `isAuth` | Crear producto. |
| PUT | `/api/products/:id` | `isAuth` | Actualizar producto. |
| DELETE | `/api/products/:id` | `isAuth` | Eliminar producto. |
| POST | `/api/payments/create-checkout-session` | — | Recibir `items: [{ productId, quantity }]`, consultar el catálogo, persistir un pedido pendiente y crear una sesión Stripe asociada. |
| GET | `/api/payments/orders/:orderId/status` | — | Consultar el estado persistido y el estado de inventario de un pedido. |
| POST | `/api/payments/webhook` | Cuerpo raw + `stripe-signature` | Verificar firma e idempotencia; cambiar el estado del pedido ante eventos válidos. |

Definiciones en `backend/src/routes/auth.js`, `backend/src/routes/products.js` y `backend/src/routes/payments.js`.

### Controllers, services y modelos

- Los controladores de autenticación (`backend/src/controllers/authController.js`) llaman a `authService`, responden con códigos JSON y delegan excepciones con `next(error)`.
- `backend/src/services/authService.js` crea usuarios, verifica el hash, genera JWT y entrega DTOs públicos sin contraseña para login y consulta de sesión.
- Los controladores de productos (`backend/src/controllers/productController.js`) adaptan parámetros/JSON a los servicios.
- `backend/src/services/productService.js` usa Mongoose para `save`, `find`, `findById`, `findByIdAndUpdate` y `findByIdAndDelete`.
- `backend/src/controllers/paymentController.js` solicita al servicio de checkout el pedido y la sesión Stripe; devuelve `sessionId` y `orderId`.
- `backend/src/services/checkoutService.js` consulta precios/stock, guarda el pedido pendiente y crea la sesión Stripe con `orderId` en `metadata` y `client_reference_id`.
- `backend/src/services/stripeWebhookService.js` valida la firma y procesa eventos Checkout completados, fallidos o expirados, `payment_intent` y reembolsos; registra eventos ignorados en `StripeEvent` y evita reintentos duplicados mediante `_id` determinista.

### Recorrido de petición

Para, por ejemplo, crear un producto:

1. El formulario envía `POST /products` con Axios; la URL base configurada debe incluir `/api`.
2. Express aplica CORS y analiza el JSON.
3. `backend/src/server.js` dirige la solicitud al router montado en `/api/products`.
4. `backend/src/routes/products.js` ejecuta `isAuth`.
5. `backend/src/middleware/auth.js` extrae el token Bearer, lo verifica y asigna los claims a `req.user`.
6. `productController.createProduct` invoca `productService.create`.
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

Las rutas de registro, login, escritura de productos y checkout validan el body con esquemas Zod. Registro y login recortan y normalizan email a minúsculas; registro permite solo nombre, email y contraseña, y fuerza `role: 'user'`. Los productos aceptan una allowlist de nombre, descripción, precio entero positivo, URL de imagen como texto y stock entero no negativo. Las actualizaciones son estrictas, exigen al menos un campo y Mongoose ejecuta `runValidators`. Los IDs de producto deben tener formato ObjectId de 24 caracteres hexadecimales. El checkout acepta de 1 a 100 líneas con `productId` y cantidad de 1 a 100. El backend consulta los productos en MongoDB, usa sus nombres y precios actuales, combina IDs repetidos y rechaza productos inexistentes o cantidades superiores al stock disponible antes de contactar a Stripe.

`isAuth` valida el JWT y `isAdmin` exige `req.user.role === 'admin'`. Las rutas `POST`, `PUT` y `DELETE /api/products` aplican ambos middlewares; las rutas de lectura siguen siendo públicas. El registro explícitamente asigna `role: 'user'` e ignora un campo `role` enviado por el cliente. El esquema limita los roles a `user` y `admin`.

La promoción de una cuenta se realiza con el comando local `npm run admin:grant -- <email> --confirm-email=<mismo-email>` desde `backend/`. El script solo actualiza una cuenta existente, exige confirmación explícita del email y requiere acceso a `MONGO_URI`; no hay endpoint público para asignar privilegios. Los JWT administrativos conservan su rol hasta expirar, por lo que una revocación también requiere que expire el token ya emitido.

Para llenar el entorno de demostración, `npm run seed` inserta catálogo de zapatillas/televisores/parlantes con imágenes locales, cinco usuarios (uno administrador) y doce órdenes pagadas con reembolsos parciales/totales. Todo se marca con `source: seed`; `npm run seed:clear` elimina solo esos documentos. Las credenciales demo son `admin@demo.cl` / `Admin123!`. Los IDs `cs_seed_demo_*` y `pi_seed_demo_*` son ficticios y no existen en Stripe: el webhook y la sincronización histórica no deben usarse con ellos como prueba de pago real.

El servicio de producto convierte resultados inexistentes de `findById`, `findByIdAndUpdate` y `findByIdAndDelete` en un error `404 Producto no encontrado`. Los IDs con formato inválido se rechazan con `400` en la validación de ruta antes de llegar a Mongoose. Las rutas desconocidas también reciben `404` con el formato JSON común.

---

## 6. Base de datos

### Tecnología y conexión

La persistencia es MongoDB, conectada mediante Mongoose. `backend/src/config/db.js` usa `mongoose.connect(process.env.MONGO_URI)`; por tanto, se necesita una URI válida suministrada por entorno. No se incluyen migraciones ni semilla de datos en el código analizado.

### Modelos y campos

| Modelo/colección Mongoose | Campos | Reglas observadas |
|---|---|---|
| `User` / `users` | `name`, `email`, `password`, `role`, `source`, timestamps | `name`, `email`, `password` requeridos; `email` único; `role` predeterminado a `user`; `source` distingue `live` de `seed`; contraseña se hashea en hook `pre('save')`. |
| `Product` / `products` | `name`, `description`, `price`, `imageURL`, `stock`, `source`, timestamps | `name` y `price` requeridos; `stock` predeterminado a 0; `source` distingue datos reales de demo. La API valida precio entero positivo y stock entero no negativo con Zod; el checkout comprueba disponibilidad y el webhook descuenta stock con actualización condicional dentro de una transacción. |
| `Order` / `orders` | `userId`, `stripeSessionId`, `stripePaymentIntentId`, `items`, `totalAmount`, `refundedAmount`, `netAmount`, `currency`, `status`, `paymentStatus`, `refundStatus`, `inventoryStatus`, `source`, `lastStripeEventAt`, timestamps | `userId` es opcional para conservar checkout de invitado. Los artículos guardan copia de ID, nombre, precio unitario, cantidad y subtotal. `netAmount` = `totalAmount - refundedAmount`; `paymentStatus` y `refundStatus` reflejan webhooks y sincronización; `inventoryStatus` distingue `not_applied`, `committed` y `conflict`; `source` marca datos demo. |
| `StripeEvent` / `stripeevents` | `eventId`, `eventType`, `orderId`, `status`, `reason`, `processedAt`, timestamps | `eventId` es único; guarda webhooks procesados e ignorados para que reintentos no repitan transiciones; `reason` explica por qué un evento se marcó `ignored`. |

Los esquemas se encuentran en `backend/src/models/User.js`, `backend/src/models/Product.js`, `backend/src/models/Order.js` y `backend/src/models/StripeEvent.js`. Habilitan `timestamps`, agregando marcas de creación y actualización.

### Relaciones y consultas

`Order.items.productId` referencia productos, `Order.userId` puede referenciar un usuario y `stripeSessionId`/`stripePaymentIntentId` asocian la orden con Stripe. Los pedidos guardan una instantánea de los datos facturados para que cambios futuros del catálogo no alteren el importe histórico. `StripeEvent.orderId` enlaza cada notificación procesada con el pedido. Las rutas `/api/admin/*` consultan estos datos con filtros por fecha, estado y paginación; `/api/admin/reports/export` genera el CSV completo de forma paginada. Las transacciones multi-documento requieren una instancia MongoDB configurada como replica set.

Operaciones CRUD de producto:

- Crear: `new Product(data).save()` en `backend/src/services/productService.js`.
- Leer colección: `Product.find()`.
- Leer por ID: `Product.findById(id)`.
- Actualizar: `Product.findByIdAndUpdate(id, data, { new: true, runValidators: true })`.
- Eliminar: `Product.findByIdAndDelete(id)`.

La API valida los cambios con un esquema estricto y las actualizaciones de Mongoose activan `runValidators: true`. No se implementan paginación, búsqueda, filtros, ordenación ni control transaccional.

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

El diagrama muestra las dos colecciones y sus campos, sin conectarlas porque **no existe** una relación de negocio persistida entre ellas. Usuario y producto son documentos independientes.

---

## 7. Funcionalidades del e-commerce

### Catálogo y detalle de producto

- **Qué hace:** consulta productos y muestra una tarjeta o página de detalle.
- **Frontend:** `frontend/src/pages/Products.jsx`, `frontend/src/pages/ProductDetail.jsx`.
- **API:** `GET /api/products` y `GET /api/products/:id`, declaradas en `backend/src/routes/products.js`.
- **Persistencia:** documentos `Product`; el servicio usa `find`/`findById`.
- **Límite:** no hay paginación, búsqueda/filtro ni tratamiento visual específico de producto no encontrado; errores de fetch van a consola.

### Registro, login y perfil

- **Qué hace:** registro guarda una cuenta; login valida credenciales y recibe JWT; perfil muestra nombre/email almacenados en contexto.
- **Frontend:** `frontend/src/pages/SignUp.jsx`, `frontend/src/pages/Login.jsx`, `frontend/src/pages/Profile.jsx`, `frontend/src/context/AuthContext.jsx`.
- **Backend:** `POST /api/auth/signup`, `POST /api/auth/login`, `GET /api/auth/me`, controladores y `authService`.
- **Rehidratación:** `/api/auth/me` valida el JWT y recupera el usuario desde MongoDB. Si el token no es válido o la cuenta fue eliminada, el frontend elimina la credencial local.
- **Datos:** `User` con hash de contraseña, email único y role default.
- **Límite:** no hay recuperación de contraseña, verificación de correo ni manejo de sesiones persistidas en servidor. El token sigue en `localStorage`, accesible al JavaScript del sitio; evaluar cookies `HttpOnly` implica diseñar también las defensas CSRF.

### Carrito

- **Qué hace:** agrupa productos en el cliente, incrementa `qty`, permite quitar y calcula importe.
- **Frontend:** `frontend/src/context/CartContext.jsx`, acciones en `frontend/src/pages/Products.jsx` y `frontend/src/pages/ProductDetail.jsx`, presentación en `frontend/src/pages/Checkout.jsx`.
- **Backend/modelo:** no participa ni existe modelo de carrito.
- **Límite:** estado en memoria, sin persistencia, cantidades máximas, validación de stock, modificación de cantidades ni sincronización con el servidor.

### Creación y gestión de productos

- **Qué hace:** formulario común para crear o editar; catálogo/detalle ofrecen eliminar.
- **Frontend:** `frontend/src/pages/ProductForm.jsx`, `frontend/src/pages/Products.jsx`, `frontend/src/pages/ProductDetail.jsx`.
- **Backend:** `POST`, `PUT`, `DELETE /api/products...`, protegidos por `isAuth` y `isAdmin`.
- **Datos:** modelo `Product`.
- **Autorización:** el backend exige rol `admin` para escribir. El registro público no permite asignar ese rol; una cuenta existente se promueve mediante el script local `backend/scripts/grant-admin.js`.

### Pago con Stripe Checkout

- **Qué hace:** el navegador envía IDs de productos y cantidades; el backend consulta los datos vigentes del catálogo y devuelve una sesión Stripe para redirección.
- **Frontend:** `frontend/src/pages/Checkout.jsx` obtiene Stripe.js con `VITE_STRIPE_PUBLISHABLE_KEY`, llama a `/payments/create-checkout-session`, conserva `orderId` en `sessionStorage` y ejecuta `redirectToCheckout`.
- **Backend:** `backend/src/controllers/paymentController.js` delega en `backend/src/services/checkoutService.js`. El servicio carga los productos con Mongoose, verifica stock disponible y crea la sesión Stripe Node con nombre y precio de MongoDB, método `card`, modo `payment`, moneda `CLP` y URLs de retorno basadas en `Origin`.
- **Persistencia:** se guarda una orden pendiente con instantánea de artículos e importes; `StripeEvent` registra IDs de eventos procesados.
- **Límites:** el backend no confía en nombre o precio del navegador y comprueba disponibilidad al crear la sesión; el stock se descuenta en transacción al confirmar el pago. Si no alcanza, se marca `inventoryStatus: conflict` y no se surte el pedido; la devolución del pago requiere un proceso futuro. La página `Success` todavía no consulta el estado.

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

Existe administración de pedidos, clientes, productos, pagos, reportes y sincronización para roles `admin`, pero no hay historial de compras para clientes, cálculo de envío/impuestos, descuentos, categorías, reseñas, recuperación de acceso ni notificaciones de correo. La consulta puntual del estado del pedido sigue disponible; el historial del cliente sigue pendiente.

---

## 8. Seguridad

Esta sección describe lo encontrado en el código y recomendaciones defensivas; no reemplaza una prueba de seguridad ni una configuración de producción.

### Medidas presentes

| Medida | Evidencia y alcance |
|---|---|
| Hash de contraseña | `backend/src/models/User.js` aplica `bcrypt.hash(password, 10)` y compara con `bcrypt.compare`. |
| JWT firmado | `backend/src/services/authService.js` firma `id` y `role` con `JWT_SECRET` y expiración de dos horas. |
| Verificación de token | `backend/src/middleware/auth.js` acepta `Authorization: Bearer ...` y responde 401 ante ausencia o invalidez. |
| Protección de escritura de productos | Las rutas `POST`, `PUT` y `DELETE` incorporan `isAuth` y `isAdmin`. |
| CORS con lista | El servidor permite dos orígenes explícitos; solicitudes sin `Origin` también se aceptan. |
| Secretos por entorno | Se referencian `MONGO_URI`, `JWT_SECRET` y `STRIPE_SECRET_KEY`; `backend/.gitignore` ignora `.env` y variantes, excepto la plantilla `.env.example`; `frontend/.gitignore` ignora `.env`. |
| Validación de tipos básica | Los formularios tienen atributos HTML y los esquemas exigen ciertos campos. Esto no sustituye validación de servidor completa. |

### Riesgos y aspectos no observados

1. **Revocación de administrador:** los permisos se leen del claim firmado en el JWT. Si se degrada una cuenta, un token admin ya emitido conserva ese rol hasta expirar (dos horas); se debe esperar su expiración para que deje de autorizar.
2. **Pago válido sin stock suficiente:** se permiten sesiones concurrentes para las últimas unidades, pero el webhook descuenta atómicamente al confirmar. El pago que no alcance stock queda marcado para revisión y requiere un futuro flujo de devolución; para evitar ventas negativas, no se marca como surtible.
3. **Consulta de pago pendiente:** el webhook firmado actualiza el estado e ignora eventos repetidos. `/success` consulta `GET /api/payments/orders/:orderId/status`, sondea mientras el pedido sigue pendiente y solo limpia el carrito cuando el estado es `paid`.
4. **Validación de entrada incompleta:** faltan reglas de longitud/formato, rangos de precio/cantidad, validación de IDs y sanitización/normalización consistente. El endpoint de registro tampoco valida políticas de contraseña.
5. **Token en `localStorage`:** permite rehidratar la sesión mediante `/api/auth/me`, pero queda accesible al JavaScript de la página. Una vulnerabilidad XSS podría exponerlo. La cookie `HttpOnly`, `Secure`, `SameSite` reduciría ese acceso, pero requiere diseñar también protecciones CSRF; no se cambia el modelo de almacenamiento en esta implementación.
6. **Logs del servidor sin estructura:** las respuestas de errores internos son genéricas en producción, pero los errores `5xx` todavía se registran con `console.error`. Al incorporar logging estructurado, se debe mantener la redacción de secretos y datos personales.
7. **CORS y URLs de retorno:** CORS no reemplaza autorización ni protección contra llamadas no navegador. El endpoint de pago usa el header `Origin` para formar `success_url`/`cancel_url`; conviene usar dominios permitidos/configurados, no confiar en un valor entrante.
8. **Controles operativos no visibles:** no se observan rate limiting, Helmet/CSP, logging estructurado, límites explícitos de JSON, protección anti-abuso de login o políticas de rotación de secretos.
9. **Configuración obligatoria sin validación temprana:** no hay comprobación central que detenga el arranque con un mensaje claro cuando faltan secretos o URI. Stripe se instancia con `config.stripeSecretKey`.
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

1. `Products` carga `GET /api/products`.
2. El usuario abre `/product/:id`; `ProductDetail` solicita `GET /api/products/:id`.
3. Al añadir, `CartContext` copia el documento al arreglo local o aumenta `qty`.
4. `Checkout` presenta líneas y total calculados en el navegador; quitar un artículo solo cambia el estado React.
5. Al pagar, el navegador envía ID y cantidad. El backend consulta productos actuales, valida disponibilidad y calcula las líneas de Stripe con precio y nombre de MongoDB. Al confirmarse el pago por webhook, descuenta las unidades en una transacción MongoDB.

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
    Note over UI,API: La página de retorno aún no consulta el estado persistido
```

### Gestión de productos

El cliente envía `POST`, `PUT` o `DELETE`; `isAuth` verifica JWT y `isAdmin` exige el rol `admin` antes de que el service aplique la operación de Mongoose. Las rutas de lectura permanecen públicas y no existe UI o API de gestión de pedidos.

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
```

**`frontend/.env`**

```dotenv
VITE_API_URL=http://localhost:5173/api
VITE_STRIPE_PUBLISHABLE_KEY=<CLAVE_PUBLICABLE_STRIPE>
```

Con el valor propuesto para `VITE_API_URL`, el servidor Vite recibe llamadas `/api/...` y el proxy de `frontend/vite.config.js` las reenvía a `http://localhost:5000`. Alternativamente, usar `http://localhost:5000/api` como base URL para llamar al backend directamente. Las variables `VITE_*` se incorporan al bundle del cliente y no deben contener secretos. La clave secreta de Stripe y `JWT_SECRET` deben permanecer exclusivamente en backend.

El CORS del backend permite `http://localhost:5173` y `https://e-full-stack.netlify.app`. Para otro dominio desplegado, actualizar explícitamente la lista en `backend/src/server.js`.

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
| Backend | `npm run dev` | Ejecuta `nodemon src/server.js`. |
| Backend | `npm start` | Ejecuta `node src/server.js`. |
| Backend | `npm run lint` | Analiza `src/` y `test/` con ESLint. |
| Backend | `npm test` | Ejecuta las pruebas API aisladas con `node --test`. |
| Backend | `npm run typecheck` | Verifica los módulos migrados a TypeScript. |
| Frontend | `npm run dev` | Inicia Vite. |
| Frontend | `npm run lint` | Analiza `src/` y aplica reglas de React Hooks con ESLint. |
| Frontend | `npm run build` | Compila assets de producción a `dist`. |
| Frontend | `npm run typecheck` | Verifica los módulos migrados a TypeScript. |
| Frontend | `npm run preview` | Sirve localmente el build de Vite. |

Los lockfiles de ambos proyectos se versionan y `npm ci` instala las versiones fijadas sin resolver nuevas dependencias. Los Dockerfiles usan también `npm ci` con Node 22 para reproducirlas al construir las imágenes; ESLint 10 requiere Node 22.13 o superior.

No hay scripts raíz para arrancar ambos proyectos en conjunto. GitHub Actions ejecuta `npm ci`, lint, pruebas del backend y build del frontend en Pull Requests y pushes a `main`. El typecheck se añadirá junto con la migración de módulos a TypeScript; el pipeline no simula una comprobación de tipos mientras el código siga en JavaScript.

El frontend desplegado usa `VITE_API_URL` con la base pública del backend, siempre incluyendo `/api`. El backend admite orígenes adicionales con `CORS_ALLOWED_ORIGINS` y puede permitir previews de Netlify mediante `CORS_ALLOW_NETLIFY_PREVIEWS=true`. Las variables `VITE_*` son visibles en el navegador y no deben contener secretos.

La migración a TypeScript es gradual. Los contratos compartidos del frontend están en `frontend/src/types/api.ts`; el cliente HTTP, la utilidad de errores y el checkout usan módulos `.ts`/`.tsx` con comprobación estricta. En el backend, `backend/src/types/api.ts` y `backend/src/config/config.ts` definen y verifican los tipos centrales de configuración. El resto permanece en JavaScript hasta migrarlo por módulos.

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
- **Estado compartido en contextos:** autenticación y carrito no se pasan manualmente a cada componente.
- **Instancia HTTP común:** Axios centraliza configuración de URL y permite incorporar interceptores en una evolución futura.
- **Estilos utilitarios:** Tailwind mantiene los estilos de las pantallas cerca del marcado y facilita breakpoints.
- **Retorno de error a middleware:** controllers de autenticación/producto usan `next(error)` en lugar de duplicar respuestas.

### Decisiones y compromisos actuales

- MongoDB permite documentos flexibles, adecuado para un catálogo sencillo, pero no se aprovechan referencias, búsquedas avanzadas o transacciones.
- El carrito en memoria simplifica la demo, con el costo de perderse al recargar y no ser confiable para cálculo de pagos.
- Los controles de admin condicionales en React son solo una decisión de presentación. La política de autorización debe imponerse en backend.
- Stripe Checkout delega la captura de datos de tarjeta al proveedor, pero la aplicación aún necesita validar importes y confirmar el evento de pago.
- Variables de entorno separan credenciales del código, pero la ausencia de plantilla y validación de configuración dificulta la instalación.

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
| P0 (completado) | Autorizar administración por rol | Middleware `isAdmin` protege escrituras y todas las rutas `/api/admin/*`; el registro público asigna `user`; un script local promueve cuentas existentes. Los tokens mantienen el rol hasta su expiración. |
| P1 | Validación de servidor | Incorporar esquemas para registro, login, productos y checkout; validar IDs, números finitos/rangos, cantidades positivas, email normalizado y políticas de contraseña. |
| P1 | Manejo uniforme de errores | Pasar errores Stripe al middleware, filtrar mensajes sensibles en producción y estandarizar respuestas con códigos de error rastreables. |
| P1 (implementado) | Mejorar sesión y rehidratación | `GET /api/auth/me` rehidrata el usuario con un JWT válido; token inválido/cuenta inexistente limpia la sesión local; logout elimina el header Axios. Evaluar más adelante cookie segura y defensas CSRF según los requisitos. |
| P1 | Endurecer configuración y abuso | Validar env al arranque; agregar rate limit para autenticación, Helmet/CSP, límite explícito de JSON, logging estructurado y gestión de secretos en plataforma. |
| P0 (implementado) | Sincronizar inventario | Descontar el stock dentro de la transacción que confirma el pedido; pagos fallidos/expirados no cambian existencias. Un conflicto de stock se registra para revisión. |
| P2 (implementado) | Estados de carga y error en flujos críticos | Autenticación, catálogo, formularios de producto, CRUD y checkout muestran progreso y errores recuperables; el catálogo tiene estado vacío y el detalle distingue `404` de carga. |
| P2 (implementado) | Accesibilidad y responsive de flujos críticos | Login, registro y formulario de producto tienen etiquetas asociadas; catálogo y acciones adaptan su layout a móvil, con foco visible y controles con nombre accesible. |
| P2 | Persistir carrito | Guardar localmente o asociarlo a usuario en backend; validar siempre con inventario/precios actuales al iniciar pago. |
| P2 (parcialmente implementado) | Escalar catálogo | Las consultas administrativas tienen paginación, filtros y límite de 100 por página; el catálogo público sigue sin paginación y depende de URL de imagen libre para productos creados por API. |
| P2 (parcialmente implementado) | Reforzar actualización Mongoose | La sincronización usa `runValidators: true` y el export controla campos permitidos; las rutas de producto aún necesitan revisión de allowlist completa. |
| P3 (parcialmente implementado) | Automatizar calidad | CI por Pull Request, lint y typecheck en backend/frontend implementados; ampliar pruebas de admin/sync y evaluar formato automático. |
| P3 (parcialmente implementado) | Mejorar mantenibilidad | `README` y documentación técnica actualizados con scripts de seed y panel admin; falta documentar contratos API individuales y scripts raíz. |
| P3 | Revisar dependencias | `@stripe/react-stripe-js` aparece declarada pero no se usa; mantener dependencias solo si la integración futura la requiere. |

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
**Respuesta:** El frontend usa Axios y rutas relativas a `VITE_API_URL`; el backend monta los routers bajo `/api`. En desarrollo Vite tiene un proxy `/api` a `http://localhost:5000`. La base URL del cliente debe incluir `/api`; no se configura un valor por defecto en `frontend/src/services/api.js`.

### Frontend

**4. ¿Cómo está implementado el enrutamiento?**  
**Respuesta:** `BrowserRouter` envuelve la app en `frontend/src/main.jsx`; `frontend/src/App.jsx` define las rutas con `Routes` y `Route`. Es navegación de cliente. `frontend/public/_redirects` devuelve `index.html` para que un hosting SPA pueda resolver rutas profundas.

**5. ¿Cómo se comparte el estado de autenticación?**  
**Respuesta:** `AuthProvider` guarda el token en `localStorage` y consulta `GET /api/auth/me` al cargar para reconstruir el usuario mientras el JWT sea válido. Si el token no sirve o la cuenta no existe, elimina la credencial. Logout también borra el header Authorization de Axios. El token todavía es accesible al JavaScript del sitio, por lo que existe un riesgo XSS; cambiar a cookies HttpOnly requiere abordar CSRF.

**6. ¿Cómo funciona el carrito y cuáles son sus límites?**  
**Respuesta:** `CartContext` mantiene un arreglo en `useState`; agrega productos por `_id`, incrementa `qty`, permite quitar y calcula total. No se guarda en servidor ni almacenamiento persistente, no valida stock y se pierde al recargar.

**7. ¿Qué validaciones tienen los formularios?**  
**Respuesta:** `Login` y `SignUp` usan etiquetas asociadas, autocompletado semántico y validaciones HTML como `required` y `type=email`; `ProductForm` etiqueta los campos, limita valores numéricos de precio/stock y convierte esos valores antes de enviar. La validación del navegador mejora la experiencia, pero el servidor sigue siendo la autoridad.

**8. ¿Cómo se adaptan las páginas a móvil?**  
**Respuesta:** Tailwind utiliza breakpoints en la grilla, catálogo, formularios y detalle. Las acciones de producto se apilan en pantallas estrechas. El encabezado expone un botón accesible para abrir/cerrar la navegación móvil; se puede operar con teclado y Escape devuelve el foco al botón. En escritorio los enlaces aparecen desde `md`.

### Backend

**9. ¿Qué ocurre al llegar una petición de productos?**  
**Respuesta:** Express procesa CORS y JSON, despacha al router `/api/products`, ejecuta `isAuth` si el método modifica datos, invoca el controller, luego el service y finalmente Mongoose. El controller responde JSON; los errores de productos se pasan con `next` al handler común. El ejemplo concreto está en `backend/src/routes/products.js`, `backend/src/controllers/productController.js` y `backend/src/services/productService.js`.

**10. ¿Cómo se manejan los errores?**  
**Respuesta:** Los controllers, middlewares y errores de validación entregan los errores al middleware común mediante `next`. Las respuestas mantienen el formato `{ "message": "..." }`, con `errors` opcional para detalles de validación. El handler devuelve `404` para rutas y productos inexistentes, `409` para claves duplicadas, y no expone el mensaje de errores internos en producción.

**11. ¿Cómo se implementa el CRUD del catálogo?**  
**Respuesta:** `productService` utiliza `save`, `find`, `findById`, `findByIdAndUpdate` y `findByIdAndDelete`. Los endpoints de lectura son públicos; escritura requiere token de administrador. No hay filtros, paginación ni límites de campos.

**12. ¿Qué diferencia hay entre autenticación y autorización aquí?**  
**Respuesta:** `isAuth` valida el token y `isAdmin` comprueba el rol para crear, actualizar o borrar productos. Sin token se responde 401; un usuario autenticado sin rol admin recibe 403. El registro fuerza rol `user`; para promover una cuenta se usa el comando local `npm run admin:grant` con confirmación del email.

### Base de datos

**13. ¿Qué base de datos usa y cómo se conecta?**  
**Respuesta:** MongoDB se conecta a través de Mongoose en `backend/src/config/db.js`, usando `MONGO_URI`. Mongoose modela usuarios y productos con esquemas en `backend/src/models/User.js` y `backend/src/models/Product.js`.

**14. ¿Qué relaciones existen entre usuario, producto y compra?**  
**Respuesta:** El modelo `Order` guarda referencias opcionales a usuario y a cada producto, además de una copia de los nombres e importes y el ID de sesión Stripe. El checkout público permite pedidos de invitado, por lo que `userId` puede ser nulo. Aún no existe una API de historial/consulta de pedidos.

**15. ¿Qué validaciones de persistencia destacan?**  
**Respuesta:** Mongoose requiere nombre, email y contraseña para usuarios; el servicio normaliza el email y el índice lo declara único. La API valida productos con nombre requerido, precio entero positivo y stock entero no negativo; las actualizaciones ejecutan los validadores de Mongoose. Los dos modelos incluyen timestamps.

### Seguridad y pagos

**16. ¿Cómo se almacenan y verifican las contraseñas?**  
**Respuesta:** El hook `pre('save')` de `backend/src/models/User.js` hace hash con bcryptjs y coste 10. `comparePwd` usa `bcrypt.compare` para validar el login. Es hashing unidireccional, no cifrado reversible.

**17. ¿Qué contiene el JWT y cuánto dura?**  
**Respuesta:** `authService.loginService` firma `id` y `role` con `JWT_SECRET` y expiración de dos horas. El token se manda como Bearer. La verificación usa `process.env.JWT_SECRET` en el middleware; es importante mantener ambas referencias sincronizadas con la misma configuración.

**18. ¿El flujo de pago confirma realmente la compra?**  
**Respuesta:** El backend crea un pedido `pending` y una sesión Stripe enlazada. Un webhook firmado valida el evento y actualiza el estado. `/success` consulta el estado persistido, distingue pendiente/pagado/fallido y limpia el carrito solo cuando recibe `paid`.

**19. ¿Cómo evitaría que un cliente manipule el precio?**  
**Respuesta:** El contrato envía identificador de producto y cantidad. El servicio recupera nombre y precio vigentes desde MongoDB y comprueba disponibilidad; persiste una copia de esos importes y construye la sesión Stripe con los mismos datos. El webhook también compara moneda e importe antes de confirmar y descuenta el stock atómicamente.

**20. ¿Qué información nunca debe ir en el frontend?**  
**Respuesta:** `STRIPE_SECRET_KEY`, `JWT_SECRET` y credenciales de MongoDB. Las variables `VITE_*` se publican en el bundle del navegador, por lo que solo deben contener valores públicos, como la clave publicable Stripe y una URL de API.

### Decisiones y evolución

**21. ¿Qué mejoras priorizaría antes de producción?**  
**Respuesta:** La autorización de rol, la base de pruebas API, la validación de entradas, el manejo uniforme de errores, el cálculo del precio desde MongoDB, el pedido persistido, el webhook firmado y el descuento transaccional de inventario ya están implementados. Antes de producción priorizaría el flujo de devolución ante conflicto de stock, consulta segura de pedidos, rate limiting, hardening de cabeceras y revocación inmediata de permisos admin.

**22. ¿Qué ventaja y desventaja tiene el carrito en Context?**  
**Respuesta:** Context ofrece una implementación sencilla para compartir el mismo carrito entre catálogo, detalle y checkout, sin una dependencia adicional. La desventaja es que el estado solo vive en memoria, no coordina dispositivos ni se valida en servidor. En un desarrollo mayor evaluaría persistencia backend o un estado persistido, sin dejar que eso sustituya la validación al pagar.

**23. ¿Por qué usar Stripe Checkout en vez de manejar tarjetas directamente?**  
**Respuesta:** Checkout permite delegar la interfaz de pago al proveedor y el frontend solo usa `sessionId` para redirigir. En este proyecto se guarda el pedido pendiente y un webhook firmado valida el importe, moneda e idempotencia. El repositorio no muestra procesamiento directo de datos de tarjeta.

**24. ¿Qué mostraría para evidenciar que entiende las limitaciones?**  
**Respuesta:** Distinguiría claramente lo que hace el prototipo de lo que falta: catálogo, CRUD protegido por rol, autenticación básica, pedidos persistidos, webhooks verificados, inventario transaccional y consulta del estado desde `/success` sí están en código; el flujo de devolución ante conflicto y el historial de compra no. También explicaría que los controles visuales nunca reemplazan permisos del backend.

---

## Alcance y verificación de este documento

El análisis se basa en los archivos fuente, configuraciones, manifiestos, README y plantilla de entorno presentes en el repositorio, especialmente `backend/src/`, `backend/test/` y `frontend/src/`. La suite del backend cubre signup/login, respuestas 401 y CRUD con modelos simulados; la verificación 403 queda pendiente de la tarea de autorización. No se encontró una configuración de despliegue integral. Las conclusiones sobre comportamiento se limitan a ese código; el documento no asume configuraciones de servicios externos que no estén versionadas.
