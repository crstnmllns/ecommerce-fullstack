# E-Commerce Full Stack

Aplicación web de comercio electrónico construida con React y Node.js. Incluye un catálogo de productos, registro e inicio de sesión, carrito en el navegador y creación de una sesión de pago con Stripe Checkout. El backend ofrece una API REST y guarda usuarios y productos en MongoDB.

> El proyecto cubre flujos básicos de demostración. Persiste pedidos y actualiza su estado mediante webhook firmado; todavía no actualiza inventario ni ofrece historial de compras.

## Tecnologías

| Área | Lenguajes y herramientas |
|---|---|
| Lenguaje | JavaScript con módulos ES; JSX para componentes de React. |
| Frontend | React 18, React Router 6, Vite 4, Axios y Tailwind CSS 3. |
| Backend | Node.js y Express 5. |
| Base de datos | MongoDB con Mongoose 8. |
| Autenticación | JSON Web Token (JWT) y bcryptjs para el hash de contraseñas. |
| Pagos | Stripe Checkout mediante Stripe Node y Stripe.js. |

El frontend está en [`frontend/`](./frontend/) y el servidor/API en [`backend/`](./backend/). Sus dependencias y scripts se declaran de forma independiente en [`frontend/package.json`](./frontend/package.json) y [`backend/package.json`](./backend/package.json).

## Funcionalidades principales

- Consulta del catálogo y detalle de productos.
- Registro e inicio de sesión con token JWT.
- Carrito de compras mantenido en memoria en el navegador.
- Creación, edición y eliminación de productos solo para administradores.
- Inicio de una sesión de Stripe Checkout y páginas de retorno de éxito/cancelación.

El registro público siempre crea cuentas con rol `user`. Las escrituras del catálogo requieren un JWT con rol `admin`; las lecturas siguen siendo públicas. El catálogo, carrito y pagos deben considerarse una implementación básica, no un flujo transaccional de producción.

## Requisitos

- Node.js y npm instalados.
- Acceso a una instancia de MongoDB local o remota.
- Claves de Stripe si se desea probar el checkout.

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

El backend valida `MONGO_URI` y `JWT_SECRET` al iniciar y solo abre el puerto después de conectarse a MongoDB. `STRIPE_SECRET_KEY` puede omitirse si no vas a usar pagos; `STRIPE_WEBHOOK_SECRET` solo hace falta para recibir eventos firmados. El endpoint `GET http://localhost:5000/health/ready` devuelve `200` cuando MongoDB está conectada y `503` si no está lista.

### Frontend

Crea `frontend/.env` (Git también lo ignora) con estos valores:

```dotenv
VITE_API_URL=http://localhost:5173/api
VITE_STRIPE_PUBLISHABLE_KEY=<CLAVE_PUBLICABLE_DE_STRIPE>
```

La configuración de Vite reenvía las solicitudes `/api` a `http://localhost:5000` durante el desarrollo. Por eso `VITE_API_URL` debe incluir `/api`; también puedes apuntar directamente a `http://localhost:5000/api`.

Las variables con prefijo `VITE_` se incluyen en el código enviado al navegador. No pongas en ellas claves secretas, contraseñas ni credenciales de MongoDB. La clave secreta de Stripe y `JWT_SECRET` solo deben configurarse en el backend.

## Instalación y ejecución

Instala y arranca el backend desde una terminal:

```bash
cd backend
npm install
npm run dev
```

En otra terminal, instala y arranca el frontend:

```bash
cd frontend
npm install
npm run dev
```

Vite muestra en la terminal la dirección local de la aplicación (normalmente `http://localhost:5173`). El backend escucha en el puerto `5000` de forma predeterminada. Mantén ambas terminales ejecutándose mientras trabajas.

No hay un script en la raíz que inicie ambos procesos a la vez.

Las pruebas del backend simulan los modelos de MongoDB para no tocar la base local ni datos de otros entornos. Incluyen los casos `401`, `403`, registro, login y CRUD.

## Scripts disponibles

| Directorio | Comando | Descripción |
|---|---|---|
| `backend/` | `npm run dev` | Inicia el servidor con Nodemon para desarrollo. |
| `backend/` | `npm start` | Inicia el servidor con Node.js. |
| `backend/` | `npm test` | Ejecuta pruebas API aisladas con el runner nativo de Node.js; no requiere una base de datos. |
| `backend/` | `npm run admin:grant -- <email> --confirm-email=<mismo-email>` | Promueve una cuenta existente a administradora mediante acceso local a MongoDB. |
| `frontend/` | `npm run dev` | Inicia el servidor de desarrollo de Vite. |
| `frontend/` | `npm run build` | Genera el build de producción del frontend. |
| `frontend/` | `npm run preview` | Previsualiza localmente el build generado. |

### Otorgar rol de administrador

Primero registra la cuenta que administrarás. Luego, desde `backend/`, ejecuta el comando con el email exacto dos veces para confirmar la cuenta objetivo:

```powershell
npm run admin:grant -- admin@example.com --confirm-email=admin@example.com
```

El comando requiere `MONGO_URI` en `backend/.env`, actualiza una cuenta existente y no expone una ruta pública para otorgar privilegios. Después, cierra la sesión e inicia sesión de nuevo para recibir un JWT con el rol actualizado. Un cambio de `role` enviado durante el registro se ignora.

## API disponible

Las rutas del backend están montadas bajo el prefijo `/api`:

| Método | Ruta | Uso |
|---|---|---|
| `POST` | `/api/auth/signup` | Registrar una cuenta. |
| `POST` | `/api/auth/login` | Iniciar sesión y obtener JWT. |
| `GET` | `/api/products` | Consultar productos. |
| `GET` | `/api/products/:id` | Consultar un producto. |
| `POST` | `/api/products` | Crear un producto; requiere token de administrador. |
| `PUT` | `/api/products/:id` | Actualizar un producto; requiere token de administrador. |
| `DELETE` | `/api/products/:id` | Eliminar un producto; requiere token de administrador. |
| `POST` | `/api/payments/create-checkout-session` | Crear una sesión de Stripe Checkout. |
| `POST` | `/api/payments/webhook` | Recibir eventos Stripe; requiere firma válida y configuración del secreto webhook. |

Una respuesta de checkout incluye `sessionId` y `orderId`. El pedido se guarda inicialmente como `pending`, con una copia de los productos, cantidades, precios y total del catálogo; Stripe recibe el `orderId` en `metadata` para que el webhook pueda asociarlo. Actualmente el checkout admite invitados. Todavía no hay endpoint de consulta de pedidos.

El endpoint `POST /api/payments/webhook` recibe eventos Stripe con cuerpo raw, valida `stripe-signature` usando `STRIPE_WEBHOOK_SECRET` y registra el ID del evento para que los reintentos no repitan la transición. En desarrollo, configura el reenvío de Stripe CLI hacia `http://localhost:5000/api/payments/webhook` y copia el secreto `whsec_...` que entrega en `STRIPE_WEBHOOK_SECRET`.

El checkout recibe un cuerpo con IDs de producto y cantidades, por ejemplo: `{"items":[{"productId":"<ObjectId>","quantity":2}]}`. El servidor consulta nombre, precio y stock en MongoDB; no se deben enviar precio ni nombre como fuente de cobro.

Las rutas de registro, login, escritura de productos y checkout validan los datos con Zod. Los errores de entrada responden `400`; los IDs de producto deben ser ObjectIds de 24 caracteres hexadecimales. Los formularios de producto aceptan nombre, descripción, precio entero positivo en CLP, URL de imagen como texto y stock entero no negativo. Al editar, solo se permiten esos campos. El checkout recibe de 1 a 100 artículos con `productId` y `quantity`, y limita la cantidad a 100 por producto.

Los errores de API usan un JSON con `message` y, para validaciones, una lista `errors` opcional. La API responde `401` sin autenticación, `403` sin permisos, `404` si la ruta o el producto no existe y `409` ante datos duplicados. Los errores internos muestran un mensaje genérico en producción.

El checkout consulta nombre, precio y stock actuales en MongoDB. No recibe precios ni nombres del navegador y no crea la sesión si falta el producto o no hay unidades suficientes. Esta comprobación no reserva ni descuenta stock; la actualización atómica y la liberación ante fallos se abordarán en la tarea de inventario del Hito 2.

## Notas de despliegue

El frontend puede compilarse con `npm run build` desde `frontend/`. El repositorio no incluye una guía integral ni configuración de despliegue del backend. Para otro entorno, configura `VITE_API_URL`, las variables del backend, el dominio permitido por CORS en [`backend/src/server.js`](./backend/src/server.js) y el fallback para rutas SPA en el hosting del frontend. No incluyas secretos en el bundle del frontend ni en el repositorio.
