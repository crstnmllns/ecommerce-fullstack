# Backlog para importar a Notion

Documento de planificación/importación local. La integración de Notion no está disponible en esta sesión, por lo que el seguimiento se realiza en este archivo. `BACKLOG-01` a `BACKLOG-18` quedaron implementados y mergeados en `release/1.0.0` (PR #8 y fix PR #9). `BACKLOG-19` a `BACKLOG-34` quedaron implementados en ramas `feature/BACKLOG-<ID>-...` y mergeados a `release/1.1.0`; falta el push/PR de la release y la actualización de Estado en Notion cuando corresponda.

## Reglas de importación

1. Buscar primero tareas equivalentes en el workspace de Notion; reutilizar su estructura y no crear duplicados.
2. Si existe un backlog asociado al proyecto, usarlo; si no, crear una base con las propiedades del esquema inferior.
3. No eliminar información existente, no inventar estados ni responsables.
4. Estado inicial de toda tarea nueva: `Pendiente`.
5. Registrar dependencias explícitas entre IDs.
6. Cotejar con `DOCUMENTACION_TECNICA.md:641-658` («Oportunidades de mejora»): lo ya marcado `(completado)` o `(implementado)` no se duplica; cuando un ítem abierto o parcial coincide, se trata como actualización del mismo.
7. Tareas de tamaño suficientemente pequeño para implementarse individualmente.

## Esquema de propiedades

| Propiedad | Valores |
|---|---|
| Título | Texto corto |
| Descripción | Texto |
| Problema identificado | Texto con evidencia |
| Objetivo | Texto |
| Solución propuesta | Texto |
| Módulo | `frontend/auth`, `frontend/cart`, `frontend/checkout`, `frontend/admin`, `frontend/catalog`, `frontend/ui`, `backend/auth`, `backend/payments`, `backend/admin`, `backend/config`, `backend/models`, `infra`, `docs`, `testing` |
| Tipo de tarea | `FEATURE`, `BUG`, `REFACTOR`, `SECURITY`, `PERFORMANCE`, `TECHNICAL DEBT`, `DOCUMENTATION` |
| Prioridad | `P0` Crítica, `P1` Alta, `P2` Media, `P3` Baja |
| Complejidad | `S`, `M`, `L` |
| Dependencias | IDs de este documento o decisión externa |
| Criterios de aceptación | Lista verificable |
| Evidencia técnica | `ruta:línea` comprobada en el repositorio |
| Archivos relacionados | Rutas exactas |
| Estado inicial | `Pendiente` |

## Correspondencia con el roadmap existente

- `DOCUMENTACION_TECNICA.md:648` («Mejorar sesión y rehidratación», implementado) → `BACKLOG-01`, `BACKLOG-07` corrigen defectos residuales verificados, no duplican la funcionalidad.
- `DOCUMENTACION_TECNICA.md:649` (P1 «Endurecer configuración y abuso») → `BACKLOG-04`, `BACKLOG-05`, `BACKLOG-08`, `BACKLOG-18`.
- `DOCUMENTACION_TECNICA.md:646-647` (P1 «Validación de servidor» y «Manejo uniforme de errores», ya implementados en `validators/requestSchemas.js` y `middleware/errorHandler.js`) → no se recrean; `BACKLOG-05` y `BACKLOG-18` cierran huecos concretos.
- `DOCUMENTACION_TECNICA.md:653` (P2 «Persistir carrito») → `BACKLOG-09`.
- `DOCUMENTACION_TECNICA.md:654` (P2 «Escalar catálogo», parcial) → `BACKLOG-12`.
- `DOCUMENTACION_TECNICA.md:656-657` (P3 «Automatizar calidad» / «Mejorar mantenibilidad») → `BACKLOG-11`, `BACKLOG-15`.
- `DOCUMENTACION_TECNICA.md:658` (P3 «Revisar dependencias») → `BACKLOG-16`.
- `AGENTS.md:25` y `.github/copilot-instructions.md:127`: actualizar Estado a `Completado` en Notion solo después de que commit y push hayan terminado correctamente.

## Resumen

| ID | Título | Tipo | Prioridad | Complejidad | Módulo | Dependencias | Estado |
|---|---|---|---|---|---|---|---|
| BACKLOG-01 | Corregir carga infinita tras 401 en rehidratación de sesión | BUG | P1 | M | frontend/auth | BACKLOG-11 | Completado |
| BACKLOG-02 | Alinear selector «Periodo» con KPIs y export CSV | BUG | P1 | M | frontend/admin | — | Completado |
| BACKLOG-03 | Asociar `userId` al checkout y reflejar cliente en admin | FEATURE | P1 | L | backend/payments | BACKLOG-11 | Completado |
| BACKLOG-04 | Limitar abuso de autenticación y creación de sesiones Stripe | SECURITY | P1 | M | backend/config | Aprobación de dependencia o implementación propia | Completado |
| BACKLOG-05 | Estandarizar rechazo CORS y exponer metadatos CSV | SECURITY | P2 | S | backend/config | — | Completado |
| BACKLOG-06 | Alinear autorización de UI de CRUD de productos con rol admin | BUG | P2 | S | frontend/catalog | — | Completado |
| BACKLOG-07 | Manejar expiración de JWT y error de red en el cliente | BUG | P2 | M | frontend/auth | BACKLOG-11 | Completado |
| BACKLOG-08 | Evitar `role` obsoleto en JWT de administrador | SECURITY | P2 | M | backend/auth | — | Completado |
| BACKLOG-09 | Persistir carrito y permitir edición de cantidades con stock | FEATURE | P2 | M | frontend/cart | BACKLOG-11 | Completado |
| BACKLOG-10 | Endurecer `Success.jsx` y `Cancel.jsx` frente a `orderId` externo | BUG | P2 | M | frontend/checkout | BACKLOG-03 | Completado |
| BACKLOG-11 | Incorporar tests frontend y cubrir huecos de backend | TESTING* | P2 | L | testing | Aprobación de dependencias frontend | Completado |
| BACKLOG-12 | Búsqueda/filtro de catálogo y categorías reales | FEATURE | P2 | L | frontend/catalog | — | Completado |
| BACKLOG-13 | Corregir accesibilidad y estados de error en admin/carrusel | BUG | P2 | M | frontend/ui | — | Completado |
| BACKLOG-14 | Versionar o reemplazar los SVG referenciados por Home | TECHNICAL DEBT | P2 | S | frontend/ui | Decisión de propiedad/licencia de los SVG | Completado |
| BACKLOG-15 | Sincronizar documentación técnica con el código actual | DOCUMENTATION | P2 | M | docs | — | Completado |
| BACKLOG-16 | Reducir duplicación visual y retirar dependencias sin uso | TECHNICAL DEBT | P3 | M | frontend/ui | — | Completado |
| BACKLOG-17 | Code splitting, lazy load de Stripe y optimización de render | PERFORMANCE | P3 | M | frontend/ui | — | Completado |
| BACKLOG-18 | Alinear validación Mongoose y configuración de arranque | TECHNICAL DEBT | P3 | M | backend/models | — | Completado |
| BACKLOG-19 | Reconciliación de pedidos pendientes y trazabilidad de webhooks Stripe | BUG | P0 | L | backend/payments | — | Completado |
| BACKLOG-20 | Servicio modular de almacenamiento de imágenes y adaptador Cloudinary | FEATURE | P1 | L | backend/models | Credenciales Cloudinary / decisión de proveedor | Completado |
| BACKLOG-21 | Formulario admin de productos con múltiples imágenes | FEATURE | P1 | L | frontend/admin | BACKLOG-20 | Completado |
| BACKLOG-22 | API de perfil: actualizar nombre y cambiar contraseña | FEATURE | P1 | M | backend/auth | — | Completado |
| BACKLOG-23 | Menú y pantalla de administración del perfil | FEATURE | P1 | M | frontend/auth | BACKLOG-22 | Completado |
| BACKLOG-24 | Google OAuth backend y vinculación de cuentas | FEATURE | P1 | L | backend/auth | BACKLOG-22 / credenciales Google | Completado |
| BACKLOG-25 | Google Sign-In en login y registro | FEATURE | P1 | M | frontend/auth | BACKLOG-24 | Completado |
| BACKLOG-26 | Modelo y API de carrito híbrido persistente | FEATURE | P1 | L | backend/models | — | Completado |
| BACKLOG-27 | Sincronización frontend del carrito híbrido | FEATURE | P1 | L | frontend/cart | BACKLOG-26 | Completado |
| BACKLOG-28 | Rediseño visual del carrito con miniaturas y enlaces | FEATURE | P2 | M | frontend/cart | BACKLOG-20, BACKLOG-27 | Completado |
| BACKLOG-29 | Historial de pedidos del cliente | FEATURE | P2 | M | backend/payments | BACKLOG-23 | Completado |
| BACKLOG-30 | Verificación de email y recuperación de contraseña | FEATURE | P2 | L | backend/auth | BACKLOG-22, BACKLOG-24 | Completado |
| BACKLOG-31 | Resolver conflictos de inventario y reembolsos desde admin | FEATURE | P2 | L | backend/admin | BACKLOG-19 | Completado |
| BACKLOG-32 | Cabeceras de seguridad y límites de payload | SECURITY | P2 | S | backend/config | — | Completado |
| BACKLOG-33 | Índices y búsqueda eficiente del catálogo | PERFORMANCE | P3 | M | backend/models | — | Completado |
| BACKLOG-34 | Adaptador S3-compatible (Cloudflare R2) y migración de imágenes | FEATURE | P3 | L | backend/models | BACKLOG-20 | Completado |

\* El tipo `TESTING` no está en la lista de tipos permitidos; importar como `TECHNICAL DEBT` (o `FEATURE` si la base de Notion habilita un tipo propio). No inventar un tipo nuevo sin confirmar el esquema de Notion.

---

## BACKLOG-01 — Corregir carga infinita tras 401 en rehidratación de sesión
- **Descripción**: Al expirar el JWT (2h) o eliminarse la cuenta, la rehidratación de sesión deja `isLoading: true` de forma permanente.
- **Problema identificado**: En el `.catch` de `api.get('/auth/me')`, un 401 elimina `'token'` de `localStorage`; después `.finally()` evalúa `isCurrentSession()`, que compara `localStorage.getItem('token') === token` (`null === token` → `false`), por lo que nunca ejecuta `setIsLoading(false)`.
- **Objetivo**: Que cualquier respuesta 401 durante la restauración de sesión finalize el estado de carga y muestre los controles de autenticación.
- **Solución propuesta**: Establecer `setIsLoading(false)` explícitamente en la rama 401 antes de retornar, o separar el indicador de «sesión vigente» del de cancelación del efecto; cubrir también el fallo de red con acción de reintento/logout.
- **Módulo**: `frontend/auth`
- **Tipo de tarea**: `BUG`
- **Prioridad**: `P1`
- **Complejidad**: `M`
- **Dependencias**: `BACKLOG-11`
- **Criterios de aceptación**:
  - Tras 401 en `/auth/me`, `isLoading` pasa a `false`, `token` y el header `Authorization` se limpian.
  - `Header` muestra Iniciar sesión/Crear cuenta en lugar de «Verificando sesión...».
  - `/profile`, `/admin/*` y `/products/new` no quedan bloqueados en pantalla de carga.
  - Existe prueba de regresión automatizada.
- **Evidencia técnica**: `frontend/src/context/AuthContext.jsx:8,21,31-42`; `backend/src/services/authService.js:31`; `frontend/src/components/Header.jsx:68-70`; `frontend/src/pages/Profile.jsx:8-10`; `frontend/src/layouts/AdminLayout.jsx:19-21`.
- **Archivos relacionados**: `frontend/src/context/AuthContext.jsx`, `frontend/src/components/Header.jsx`, `frontend/src/layouts/AdminLayout.jsx`, `frontend/src/pages/Profile.jsx`, `frontend/src/pages/ProductForm.jsx`.
- **Estado inicial**: `Pendiente`

## BACKLOG-02 — Alinear selector «Periodo» con KPIs y export CSV
- **Descripción**: El selector «Día / Semana / Mes / Año» del panel admin solo cambia la agrupación de la tendencia; los KPIs y el CSV siguen filtrando únicamente por `from`/`to`.
- **Problema identificado**: `period` se usa en `getAdminSummary` solo para el formato `$dateToString` de `trend`; sin `from`/`to`, KPIs, estados, top productos, categorías y `exportAdminOrdersCsv` devuelven datos de todo el historial etiquetados como período diario/mensual.
- **Objetivo**: Que el control «Periodo» corresponda a un filtro temporal real o que la interfaz deje explícito que solo agrupa la tendencia.
- **Solución propuesta**: Derivar `from`/`to` a partir de `period` en frontend o backend y enviarlos en todas las llamadas, o renombrar el control a «Agrupación de tendencia» y documentar que los KPIs/CSV dependen de «Desde/Hasta».
- **Módulo**: `frontend/admin`
- **Tipo de tarea**: `BUG`
- **Prioridad**: `P1`
- **Complejidad**: `M`
- **Dependencias**: —
- **Criterios de aceptación**:
  - Seleccionar «Día/Semana/Mes/Año» restringe de forma verificable KPIs y export CSV; o el label y la ayuda dejan claro el alcance real del control.
  - Los reportes muestran la fecha efectiva del rango aplicado.
  - La exportación CSV coincide con los KPIs visibles para el mismo rango.
- **Evidencia técnica**: `frontend/src/pages/admin/AdminDashboard.jsx:15,73-84`; `frontend/src/pages/admin/AdminReports.jsx:11,69-81`; `backend/src/services/adminService.js:5-22,81,309`.
- **Archivos relacionados**: `frontend/src/pages/admin/AdminDashboard.jsx`, `frontend/src/pages/admin/AdminReports.jsx`, `backend/src/services/adminService.js`, `backend/src/validators/requestSchemas.js`.
- **Estado inicial**: `Pendiente`

## BACKLOG-03 — Asociar `userId` al checkout y reflejar cliente en admin
- **Descripción**: Los pedidos creados por checkout público no guardan `userId`, por lo que `/admin/customers`, los KPIs de clientes y la columna «Cliente» de órdenes no reflejan transacciones reales.
- **Problema identificado**: `checkoutService.js` construye `Order` sin asignar `userId` y `routes/payments.js` no autentica la petición; `adminService.js` filtra clientes y órdenes con `userId: { $ne: null }`. Solo `scripts/seed.js` pobla `userId`.
- **Objetivo**: Reconocer al usuario autenticado al pagar sin romper el checkout invitado, y mostrar su identidad en el panel admin.
- **Solución propuesta**: Añadir autenticación opcional a `POST /api/payments/create-checkout-session` (si hay JWT válido, asignar `userId`; si no, mantener `null`); conservar la etiqueta «Invitado» para pedidos anónimos.
- **Módulo**: `backend/payments`
- **Tipo de tarea**: `FEATURE`
- **Prioridad**: `P1`
- **Complejidad**: `L`
- **Dependencias**: `BACKLOG-11`
- **Criterios de aceptación**:
  - Un checkout con token válido persiste `Order.userId` y el cliente aparece en `/admin/customers` y `/admin/orders`.
  - Un checkout sin token sigue funcionando y se muestra como «Invitado».
  - Un token inválido no impide el checkout invitado ni asigna un `userId` falso.
  - Tests cubren ambos caminos.
- **Evidencia técnica**: `backend/src/services/checkoutService.js:120`; `backend/src/models/Order.js:13-14`; `backend/src/routes/payments.js:8-9`; `backend/src/services/adminService.js:60,186`; `frontend/src/pages/admin/AdminOrders.jsx:39`; `frontend/src/pages/admin/AdminCustomers.jsx:10-56`; `backend/scripts/seed.js:123`.
- **Archivos relacionados**: `backend/src/routes/payments.js`, `backend/src/services/checkoutService.js`, `backend/src/models/Order.js`, `backend/src/services/adminService.js`, `frontend/src/pages/admin/AdminCustomers.jsx`, `frontend/src/pages/admin/AdminOrders.jsx`, `backend/test/api.test.js`.
- **Estado inicial**: `Pendiente`

## BACKLOG-04 — Limitar abuso de autenticación y creación de sesiones Stripe
- **Descripción**: `/api/auth/*` y `/api/payments/create-checkout-session` no tienen rate limiting; un cliente puede crear pedidos pendientes y sesiones de Stripe repetidamente sin autenticación.
- **Problema identificado**: No existe middleware de limitación ni bloqueo ante fuerza bruta; el endpoint de checkout es público y llama a la API externa de Stripe.
- **Objetivo**: Proteger los endpoints sensibles frente a abuso sin afectar el flujo legítimo.
- **Solución propuesta**: Incorporar limitación por IP y ventana configurables para login/signup y creación de sesión de checkout, con respuesta `429` y cabecera `Retry-After`; evaluar `express-rate-limit` antes de instalar cualquier dependencia nueva.
- **Módulo**: `backend/config`
- **Tipo de tarea**: `SECURITY`
- **Prioridad**: `P1`
- **Complejidad**: `M`
- **Dependencias**: Aprobación para nueva dependencia o implementación propia sin librerías nuevas.
- **Criterios de aceptación**:
  - Al superar el umbral documentado, las peticiones devuelven `429` con mensaje público y `Retry-After`.
  - El flujo normal de login/registro/checkout no se ve afectado.
  - Los límites son configurables por variables de entorno documentadas en `.env.example` y `README.md`.
  - Hay tests del comportamiento de límite.
- **Evidencia técnica**: `backend/src/routes/payments.js:7-9`; `backend/src/services/checkoutService.js:120-152`; `backend/src/routes/auth.js`; `DOCUMENTACION_TECNICA.md:649`.
- **Archivos relacionados**: `backend/src/server.js`, `backend/src/routes/auth.js`, `backend/src/routes/payments.js`, `backend/.env.example`, `README.md`, `backend/test/api.test.js`.
- **Estado inicial**: `Pendiente`

## BACKLOG-05 — Estandarizar rechazo CORS y exponer metadatos CSV
- **Descripción**: Un origen no permitido produce un `500` genérico en producción, y en despliegues cross-origin el cliente no puede leer `X-Export-Total` ni `X-Export-Truncated`.
- **Problema identificado**: La callback de CORS lanza `new Error('Not allowed by CORS')`, normalizado como error interno; la configuración de CORS no define `exposedHeaders`, mientras `adminApi.js` intenta leer ambas cabeceras.
- **Objetivo**: Responder `403` controlado a orígenes denegados y hacer visibles los metadatos de exportación en producción.
- **Solución propuesta**: Usar una respuesta `403` explícita en lugar de lanzar `Error`, y añadir `exposedHeaders: ['X-Export-Total', 'X-Export-Truncated']` a `cors(...)`; actualizar el test que actualmente espera `500` en producción.
- **Módulo**: `backend/config`
- **Tipo de tarea**: `SECURITY`
- **Prioridad**: `P2`
- **Complejidad**: `S`
- **Dependencias**: —
- **Criterios de aceptación**:
  - Origen no permitido recibe `403` con mensaje público estable.
  - En petición cross-origin autorizada, `adminApi.js` lee valores reales de `x-export-total` y `x-export-truncated`.
  - Tests de CORS y exportación actualizados.
- **Evidencia técnica**: `backend/src/server.js:32-44`; `backend/src/middleware/errorHandler.js:42-48`; `backend/test/api.test.js:557-575`; `frontend/src/services/adminApi.js:34-64`.
- **Archivos relacionados**: `backend/src/server.js`, `backend/test/api.test.js`, `frontend/src/services/adminApi.js`, `frontend/src/pages/admin/AdminDashboard.jsx`, `frontend/src/pages/admin/AdminReports.jsx`.
- **Estado inicial**: `Pendiente`

## BACKLOG-06 — Alinear autorización de UI de CRUD de productos con rol admin
- **Descripción**: Usuarios con `role: 'user'` ven y pueden completar formularios de creación/edición/eliminación de productos que luego fallan con `403` en el servidor.
- **Problema identificado**: Las comprobaciones de UI usan `Boolean(user)` en lugar de `user?.role === 'admin'`; `ProductForm.jsx` además ejecuta `GET /products/:id` antes de validar el rol.
- **Objetivo**: Mostrar las acciones de gestión solo a cuentas administradoras y evitar cargas innecesarias o confusiones.
- **Solución propuesta**: Centralizar la comprobación `user?.role === 'admin'` en `Products`, `ProductCard`, `ProductDetail` y `ProductForm`; redirigir o mostrar estado claro a usuarios no autorizados antes de solicitar datos del producto.
- **Módulo**: `frontend/catalog`
- **Tipo de tarea**: `BUG`
- **Prioridad**: `P2`
- **Complejidad**: `S`
- **Dependencias**: —
- **Criterios de aceptación**:
  - Con `role: 'user'` no se renderizan «Crear Producto», «Editar» ni «Eliminar».
  - Con `role: 'admin'` las acciones siguen operativas.
  - El backend mantiene `isAuth, isAdmin` en POST/PUT/DELETE (`routes/products.js`).
- **Evidencia técnica**: `frontend/src/pages/Products.jsx:63,101`; `frontend/src/components/ProductCard.jsx:37-46`; `frontend/src/pages/ProductDetail.jsx:124-141`; `frontend/src/pages/ProductForm.jsx:31-70,76-87`; `backend/src/routes/products.js:9,12-13`.
- **Archivos relacionados**: `frontend/src/pages/Products.jsx`, `frontend/src/pages/ProductDetail.jsx`, `frontend/src/pages/ProductForm.jsx`, `frontend/src/components/ProductCard.jsx`.
- **Estado inicial**: `Pendiente`

## BACKLOG-07 — Manejar expiración de JWT y error de red en el cliente
- **Descripción**: Durante una sesión activa, al expirar el JWT de 2h no se limpia el estado local; los botones de admin/CRUD siguen visibles y las peticiones fallan con 401 sin opción de reingresar.
- **Problema identificado**: `services/api.ts` no tiene interceptor de respuestas; `AuthContext` solo maneja 401 en el montaje inicial; un fallo de red en `/auth/me` deja `authError` y oculta los controles de login en `Header` (y en móvil queda dentro del menú cerrado).
- **Objetivo**: Sincronizar el estado de autenticación del cliente con respuestas 401 y ofrecer recuperación ante errores de red.
- **Solución propuesta**: Añadir interceptor de 401 en `api.ts` que limpie token/header y dispare cierre de sesión o recarga de `/auth/me`; mostrar acciones «Reintentar» / «Cerrar sesión» cuando `authError` esté presente, incluida la vista móvil.
- **Módulo**: `frontend/auth`
- **Tipo de tarea**: `BUG`
- **Prioridad**: `P2`
- **Complejidad**: `M`
- **Dependencias**: `BACKLOG-11`
- **Criterios de aceptación**:
  - Tras un 401 en cualquier petición protegida, se limpia la sesión y se presentan controles de login.
  - Un error de red durante `/auth/me` permite reintentar o cerrar sesión en desktop y móvil.
  - No se producen bucles de redirección.
- **Evidencia técnica**: `frontend/src/services/api.ts:1-7`; `frontend/src/context/AuthContext.jsx:27-42,71`; `frontend/src/components/Header.jsx:68-74,211`; `backend/src/services/authService.js:31`.
- **Archivos relacionados**: `frontend/src/services/api.ts`, `frontend/src/context/AuthContext.jsx`, `frontend/src/components/Header.jsx`.
- **Estado inicial**: `Pendiente`

## BACKLOG-08 — Evitar `role` obsoleto en JWT de administrador
- **Descripción**: `isAdmin` confía en el claim `role` del JWT durante hasta 2h, sin consultar MongoDB; revocar o promover un rol no surte efecto inmediato en el backend.
- **Problema identificado**: `authService.js:31` firma `{ id, role }` con `expiresIn: '2h'` y `middleware/auth.js:17` comprueba `req.user?.role` sin recargar el usuario, mientras `AuthContext` sí consulta `/auth/me` al montar.
- **Objetivo**: Que los cambios de rol en la base de datos se respeten en el servidor sin esperar la expiración del token.
- **Solución propuesta**: Verificar `role` contra `User.findById` en `isAdmin` (o acortar TTL / implementar refresh), evaluando el coste de una consulta adicional por petición admin.
- **Módulo**: `backend/auth`
- **Tipo de tarea**: `SECURITY`
- **Prioridad**: `P2`
- **Complejidad**: `M`
- **Dependencias**: —
- **Criterios de aceptación**:
  - Un JWT válido de un usuario cuyo rol fue revocado en DB recibe `403` en rutas admin.
  - Un usuario promovido a admin obtiene acceso tras rehidratación o re-login según la estrategia elegida.
  - Tests cubren ambos casos.
- **Evidencia técnica**: `backend/src/middleware/auth.js:8-17`; `backend/src/services/authService.js:18-23,31`; `frontend/src/context/AuthContext.jsx:23-25`.
- **Archivos relacionados**: `backend/src/middleware/auth.js`, `backend/src/services/authService.js`, `backend/test/api.test.js`.
- **Estado inicial**: `Pendiente`

## BACKLOG-09 — Persistir carrito y permitir edición de cantidades con stock
- **Descripción**: El carrito se pierde al recargar, no permite ajustar cantidades (solo `+1` o quitar toda la línea) y no valida stock ni límites del checkout hasta hacer clic en pagar.
- **Problema identificado**: `CartContext.jsx:6` usa `useState([])` sin persistencia; `addToCart` ignora `product.stock` y `MAX_CHECKOUT_QUANTITY = 100`; `Checkout.tsx` calcula el total con precios cacheados mientras Stripe cobra precios actuales de DB.
- **Objetivo**: Carrito persistente, editable y coherente con las reglas del servidor.
- **Solución propuesta**: Persistir `items` en `localStorage` (o asociarlos al usuario), añadir controles de cantidad por línea, validar contra `stock` y `MAX_CHECKOUT_QUANTITY`, y avisar de que el total se recalcula en el servidor al iniciar el pago.
- **Módulo**: `frontend/cart`
- **Tipo de tarea**: `FEATURE`
- **Prioridad**: `P2`
- **Complejidad**: `M`
- **Dependencias**: `BACKLOG-11`
- **Criterios de aceptación**:
  - El carrito sobrevive a una recarga y al retorno desde `/cancel`.
  - Es posible cambiar de 5 a 3 unidades sin eliminar y reañadir el producto.
  - No se pueden añadir cantidades que excedan stock o `MAX_CHECKOUT_QUANTITY`.
  - El mensaje de total indica que los precios se verifican al pagar.
- **Evidencia técnica**: `frontend/src/context/CartContext.jsx:6-29,32`; `frontend/src/pages/Checkout.tsx:89-107,115`; `backend/src/config/checkoutLimits.js:1-2`; `backend/src/services/checkoutService.js:46-48,75-77,84-97`.
- **Archivos relacionados**: `frontend/src/context/CartContext.jsx`, `frontend/src/pages/Checkout.tsx`, `frontend/src/components/ProductCard.jsx`, `frontend/src/pages/ProductDetail.jsx`.
- **Estado inicial**: `Pendiente`

## BACKLOG-10 — Endurecer `Success.jsx` y `Cancel.jsx` frente a `orderId` externo
- **Descripción**: Cualquier `?orderId=` en la URL se trata como propio: puede mostrar «Compra completada» y vaciar el carrito de un visitante; además, los estados fallidos/expirados no limpian `sessionStorage` y el mensaje de polling contradice el límite de 60s.
- **Problema identificado**: `Success.jsx:15-16` lee el query param sin validación de propiedad; `:32` interpola `orderId` sin `encodeURIComponent`; `:42-45` no borra `pendingOrderId` en `failed`/`expired`; `Cancel.jsx` tampoco lo limpia; `:50-52` detiene el polling tras 30 intentos mientras `:93` afirma que continúa.
- **Objetivo**: Que la confirmación de compra y el vaciado del carrito dependan solo del pedido de la sesión actual, con estados terminales limpios y mensajes veraces.
- **Solución propuesta**: vincular `orderId` a la sesión/usuario (según `BACKLOG-03`), usar `encodeURIComponent`, limpiar `pendingOrderId` en `failed`, `expired` y `Cancel`, y añadir botón de reintento o ajustar la copia al límite real de polling.
- **Módulo**: `frontend/checkout`
- **Tipo de tarea**: `BUG`
- **Prioridad**: `P2`
- **Complejidad**: `M`
- **Dependencias**: `BACKLOG-03`
- **Criterios de aceptación**:
  - Abrir `/success?orderId=<pedido_ajeno>` no vacía el carrito ni muestra confirmación de compra propia.
  - Tras `failed`, `expired` o `/cancel`, navegar a `/success` no resucita una orden antigua de `sessionStorage`.
  - El URL de consulta codifica `orderId` y el texto de polling refleja el comportamiento real.
- **Evidencia técnica**: `frontend/src/pages/Success.jsx:15-16,32,35-39,42-45,50-52,93`; `frontend/src/pages/Cancel.jsx:3-13`; `backend/src/routes/payments.js:9`.
- **Archivos relacionados**: `frontend/src/pages/Success.jsx`, `frontend/src/pages/Cancel.jsx`, `backend/src/routes/payments.js`.
- **Estado inicial**: `Pendiente`

## BACKLOG-11 — Incorporar tests frontend y cubrir huecos de backend
- **Descripción**: No existe ningún test automatizado en frontend y el backend deja sin cobertura readiness, scripts, happy-path de agregados, CORS 403/headers y ramas de sincronización.
- **Problema identificado**: `frontend/package.json:8-14` no declara script `test` ni dependencias de testing; `backend/test/api.test.js` tiene 36 casos con mocks y no cubre las rutas/scripts indicados.
- **Objetivo**: Detectar regresiones de los flujos críticos (P1/P2) en CI.
- **Solución propuesta**: Añadir Vitest + Testing Library (previa aprobación de dependencias) para `AuthContext` 401, carrito, `Success` y selector de periodo; ampliar `backend/test/api.test.js` con `/health/ready`, `grant-admin`/`seed`, formas de `getDashboardSummary`/`getAdminOrders`, CORS 403 + `exposedHeaders`, paginación `has_more` de Stripe sync y manejo de errores de Stripe.
- **Módulo**: `testing`
- **Tipo de tarea**: `TECHNICAL DEBT` (importar como tal; no inventar tipo `TESTING` en Notion)
- **Prioridad**: `P2`
- **Complejidad**: `L`
- **Dependencias**: Aprobación de dependencias de testing para frontend.
- **Criterios de aceptación**:
  - `npm test` existe y pasa en `frontend/` y `backend/`.
  - `.github/workflows/ci.yml` ejecuta ambos suites.
  - Las regresiones de `BACKLOG-01`, `BACKLOG-09` y `BACKLOG-10` quedan cubiertas.
- **Evidencia técnica**: `frontend/package.json:8-14`; `backend/package.json:13`; `backend/test/api.test.js`; `.github/workflows/ci.yml:28-50`.
- **Archivos relacionados**: `frontend/package.json`, `frontend/src/**/*.test.*`, `backend/test/api.test.js`, `.github/workflows/ci.yml`.
- **Estado inicial**: `Pendiente`

## BACKLOG-12 — Búsqueda/filtro de catálogo y categorías reales
- **Descripción**: El icono de búsqueda del Header y los enlaces de categorías de Home llevan a `/products` sin filtrar; el formulario de producto no permite asignar `category` aunque el backend y los reportes la soportan.
- **Problema identificado**: `Header.jsx:12-17` enlaza a `/products`; `Products.jsx:53-110` no tiene input, filtros ni paginación; `HeroCarousel.jsx:132` y `CategoryGrid.jsx:45` usan `to="/products"` sin query; `ProductForm.jsx:145-151` omite `category`; `productService.js:14-16` devuelve toda la colección sin parámetros.
- **Objetivo**: Hacer efectivas la búsqueda, las categorías y la paginación del catálogo, de extremo a extremo.
- **Solución propuesta**: Aceptar `q`, `category` y `page` en `GET /api/products` con límites Zod; renderizar controles en `Products.jsx`; propagar `?category=...` desde HeroCarousel y CategoryGrid; añadir selector de `category` en `ProductForm.jsx`.
- **Módulo**: `frontend/catalog`
- **Tipo de tarea**: `FEATURE`
- **Prioridad**: `P2`
- **Complejidad**: `L`
- **Dependencias**: —
- **Criterios de aceptación**:
  - Buscar por texto y filtrar por categoría devuelve resultados correctos y paginados.
  - Los CTA de Home abren `/products` con el filtro de categoría aplicado.
  - Un producto creado/editado desde UI con categoría aparece en los reportes por categoría.
- **Evidencia técnica**: `frontend/src/components/Header.jsx:12-17`; `frontend/src/pages/Products.jsx:53-110`; `frontend/src/components/home/HeroCarousel.jsx:9,19,29,132`; `frontend/src/components/home/CategoryGrid.jsx:3-22,45`; `frontend/src/pages/ProductForm.jsx:23-29,145-151`; `backend/src/services/productService.js:14-16`; `backend/src/validators/requestSchemas.js:22,31,40`.
- **Archivos relacionados**: `frontend/src/components/Header.jsx`, `frontend/src/pages/Products.jsx`, `frontend/src/pages/ProductForm.jsx`, `frontend/src/components/home/HeroCarousel.jsx`, `frontend/src/components/home/CategoryGrid.jsx`, `backend/src/routes/products.js`, `backend/src/services/productService.js`, `backend/src/validators/requestSchemas.js`.
- **Estado inicial**: `Pendiente`

## BACKLOG-13 — Corregir accesibilidad y estados de error en admin/carrusel
- **Descripción**: Varios contrastes no alcanzan WCAG AA, el carrusel no usa roving `tabIndex` ni botón de pausa explícito, y los errores de sincronización/exportación del admin se muestran con estilo informativo y `role="status"`.
- **Problema identificado**: `accent-600 (#b4651e)` sobre blanco = 4.36:1 y sobre `canvas` = 3.97:1; placeholder `graphite-400` sobre blanco = 3.50:1; `HeroCarousel.jsx:164-176` pone todos los tabs en el orden de foco; `AdminReports.jsx:85` muestra errores en caja gris; `AdminTable.jsx:8,13-15` omite `scope="col"`; `SalesChart.jsx:19` mezcla `period` en inglés en `aria-label`.
- **Objetivo**: Cumplir AA en texto normal y hacer perceptibles los fallos y el estado del carrusel para teclado y lectores de pantalla.
- **Solución propuesta**: Ajustar tonos de acento/texto a ≥4.5:1, implementar roving `tabIndex` + control Pausa/Reanudar, usar `role="alert"` y estilo de error en sync/export, añadir `scope="col"`/`aria-busy`, y localizar el `aria-label` del gráfico aportando valores accesibles.
- **Módulo**: `frontend/ui`
- **Tipo de tarea**: `BUG`
- **Prioridad**: `P2`
- **Complejidad**: `M`
- **Dependencias**: —
- **Criterios de aceptación**:
  - Contraste medido ≥4.5:1 en botones primarios, eyebrows, badges y placeholders.
  - El carrusel permit navegar con flechas y Tab según patrón ARIA tabs, con pausa explícita.
  - Los errores de sync/export usan `role="alert"` y estilo de error.
- **Evidencia técnica**: `frontend/tailwind.config.js:22`; `frontend/src/index.css:93,109,120`; `frontend/src/components/ui/Input.tsx:12`; `frontend/src/components/home/HeroCarousel.jsx:107-112,164-176`; `frontend/src/pages/admin/AdminDashboard.jsx:91-92`; `frontend/src/pages/admin/AdminReports.jsx:85`; `frontend/src/components/admin/AdminTable.jsx:8,13-15`; `frontend/src/components/admin/SalesChart.jsx:19,56-58`.
- **Archivos relacionados**: `frontend/tailwind.config.js`, `frontend/src/index.css`, `frontend/src/components/ui/Input.tsx`, `frontend/src/components/home/HeroCarousel.jsx`, `frontend/src/pages/admin/AdminDashboard.jsx`, `frontend/src/pages/admin/AdminReports.jsx`, `frontend/src/components/admin/AdminTable.jsx`, `frontend/src/components/admin/SalesChart.jsx`.
- **Estado inicial**: `Pendiente`

## BACKLOG-14 — Versionar o reemplazar los SVG referenciados por Home
- **Descripción**: `HeroCarousel` y `CategoryGrid` referencian tres SVG que no están en el repositorio; se encuentran en `stash@{0}: On main: images`, por lo que un clone limpio o un deploy desde Netlify sirve imágenes 404.
- **Problema identificado**: `git stash list` confirma `stash@{0}: On main: images`; `git status` está limpio y `git ls-files frontend/public` solo incluye `_redirects`; los componentes apuntan a `/images/televisor.svg`, `/images/parlante.svg` y `/images/zapatillas.svg`.
- **Objetivo**: Garantizar que las imágenes de Home existan en cualquier checkout limpio y despliegue.
- **Solución propuesta**: Decidir, tras confirmar origen/licencia, si se versionan los tres SVG desde el stash o se sustituyen por assets propios/inline; documentar la decisión.
- **Módulo**: `frontend/ui`
- **Tipo de tarea**: `TECHNICAL DEBT`
- **Prioridad**: `P2`
- **Complejidad**: `S`
- **Dependencias**: Decisión sobre propiedad/licencia de los SVG actuales.
- **Criterios de aceptación**:
  - En un clone limpio, `npm run build` y el servidor estático devuelven `200` para las tres rutas `/images/*.svg`.
  - No quedan referencias a archivos ausentes ni datos sin licencia verificada.
- **Evidencia técnica**: `git stash list` (`stash@{0}: On main: images`); `frontend/src/components/home/HeroCarousel.jsx:11,21,31,142`; `frontend/src/components/home/CategoryGrid.jsx:7,13,19,54`; `README.md:216,218`; `DOCUMENTACION_TECNICA.md:153,288`.
- **Archivos relacionados**: `frontend/public/images/`, `frontend/src/components/home/HeroCarousel.jsx`, `frontend/src/components/home/CategoryGrid.jsx`, `README.md`, `DOCUMENTACION_TECNICA.md`.
- **Estado inicial**: `Pendiente`

## BACKLOG-15 — Sincronizar documentación técnica con el código actual
- **Descripción**: Varias afirmaciones de `AGENTS.md`, `README.md`, `DOCUMENTACION_TECNICA.md` y `.github/copilot-instructions.md` quedaron obsoletas tras la migración parcial a TypeScript, Docker, CI, Zod, seed y el panel admin.
- **Problema identificado**: `DOCUMENTACION_TECNICA.md:90` afirma «No se identifica TypeScript»; `:135` y `:389` usan extensiones `.js`/`.jsx` inexistentes; `:216/:425/:547` describen CORS de dos orígenes fijos; `:298` niega seed; `:392/:434/:439/:783` describen validación/config/pruebas como pendientes; `AGENTS.md:8,32` niega persistencia de pedidos, webhook, inventario y scripts de prueba; tablas de endpoints omiten `/api/admin/*` y `/health/ready`.
- **Objetivo**: Que la documentación refleje el código sin contradicciones internas y cumpla la regla de sincronía existente.
- **Solución propuesta**: Revisar cada sección contra el código actual, actualizar tablas de rutas/env/scripts/limitaciones y aplicar la regla `.github/copilot-instructions.md:11,119` («When AGENTS.md or DOCUMENTACION_TECNICA.md is modified, review and update .github/copilot-instructions.md»). `AGENTS.md` permanece gitignored.
- **Módulo**: `docs`
- **Tipo de tarea**: `DOCUMENTATION`
- **Prioridad**: `P2`
- **Complejidad**: `M`
- **Dependencias**: —
- **Criterios de aceptación**:
  - No quedan afirmaciones contradictorias entre `README.md`, `DOCUMENTACION_TECNICA.md` y `.github/copilot-instructions.md`.
  - La tabla de endpoints incluye `/api/admin/*` y `/health/ready`.
  - Stack, scripts, seed, Zod, CI typecheck y estado de `/success` coinciden con el código.
- **Evidencia técnica**: `AGENTS.md:8,32`; `.gitignore:4`; `DOCUMENTACION_TECNICA.md:90,135,216,298,323,389,392,425,434,439,507,584,646,783`; `README.md:11,167,193,250-274`; `.github/copilot-instructions.md:100-114,119`; `backend/src/server.js:58-63`; `backend/src/routes/admin.js:19-26`; `backend/src/validators/requestSchemas.js`.
- **Archivos relacionados**: `AGENTS.md`, `README.md`, `DOCUMENTACION_TECNICA.md`, `.github/copilot-instructions.md`.
- **Estado inicial**: `Pendiente`

## BACKLOG-16 — Reducir duplicación visual y retirar dependencias sin uso
- **Descripción**: Existen sistemas de botones y tokens duplicados, un scaffold shadcn solo parcialmente adoptado, dependencias sin uso y tipos obsoletos.
- **Problema identificado**: `.ui-button-primary` es idéntico a `.ui-button-accent`; `.ui-eyebrow` == `.ui-store-eyebrow`; `brand` == `accent` y `ink` == `graphite`; `components.json` declara `cssVariables: true` sin variables CSS shadcn; `@stripe/react-stripe-js` y `nodemon` no se usan; `src/types/api.ts:1-14` define `PublicUser` sin `role` y sin importadores.
- **Objetivo**: Un único sistema de tokens/botones y manifiestos limpios.
- **Solución propuesta**: Unificar componentes y clases, eliminar duplicados de `tailwind.config.js`/`index.css`, retirar dependencias sin uso y actualizar o retirar `PublicUser` y `components.json`.
- **Módulo**: `frontend/ui`
- **Tipo de tarea**: `TECHNICAL DEBT`
- **Prioridad**: `P3`
- **Complejidad**: `M`
- **Dependencias**: —
- **Criterios de aceptación**:
  - No quedan clases ni tokens duplicados sin propósito.
  - `package.json` solo declara dependencias utilizadas.
  - `lint`, `typecheck` y `build` pasan sin regresión visual.
- **Evidencia técnica**: `frontend/src/index.css:72-126`; `frontend/tailwind.config.js:48-51`; `frontend/components.json:9-10`; `frontend/package.json:16`; `frontend/src/types/api.ts:1-14`; `backend/package.json:41`.
- **Archivos relacionados**: `frontend/src/index.css`, `frontend/tailwind.config.js`, `frontend/components.json`, `frontend/package.json`, `frontend/src/types/api.ts`, `backend/package.json`.
- **Estado inicial**: `Pendiente`

## BACKLOG-17 — Code splitting, lazy load de Stripe y optimización de render/imágenes
- **Descripción**: Todas las páginas admin y `Checkout.tsx` se importan estáticamente, Stripe.js se carga al evaluar el módulo de Checkout, los contextos no memoizan su valor y las imágenes no usan lazy loading.
- **Problema identificado**: `App.jsx:3-23` importa todo; `Checkout.tsx:25-27` ejecuta `loadStripe` a nivel de módulo; `AuthContext.jsx:71` y `CartContext.jsx:8,20,32` exponen valores/funciones sin memoizar; `ProductCard.jsx:13-17` y `ProductDetail.jsx:102-106` omiten `loading="lazy"`; `adminApi.js:58` revoca el ObjectURL inmediatamente tras `click()`.
- **Objetivo**: Reducir el bundle inicial y los re-renders sin alterar funcionalidad.
- **Solución propuesta**: `React.lazy` + `Suspense` para rutas admin/Checkout, cargar `loadStripe` dentro del flujo de Checkout, `useMemo`/`useCallback` en contextos, `loading="lazy"`/`decoding="async"` en imágenes y diferir `URL.revokeObjectURL`.
- **Módulo**: `frontend/ui`
- **Tipo de tarea**: `PERFORMANCE`
- **Prioridad**: `P3`
- **Complejidad**: `M`
- **Dependencias**: —
- **Criterios de aceptación**:
  - El bundle inicial no incluye el código admin ni Stripe.js hasta necesitarlos.
  - `lint`, `typecheck` y `build` pasan; flujos de checkout y admin siguen funcionando.
- **Evidencia técnica**: `frontend/src/App.jsx:3-23`; `frontend/src/pages/Checkout.tsx:25-27`; `frontend/src/context/AuthContext.jsx:71`; `frontend/src/context/CartContext.jsx:8,20,32`; `frontend/src/components/ProductCard.jsx:13-17`; `frontend/src/pages/ProductDetail.jsx:102-106`; `frontend/src/services/adminApi.js:58`.
- **Archivos relacionados**: `frontend/src/App.jsx`, `frontend/src/pages/Checkout.tsx`, `frontend/src/context/AuthContext.jsx`, `frontend/src/context/CartContext.jsx`, `frontend/src/components/ProductCard.jsx`, `frontend/src/pages/ProductDetail.jsx`, `frontend/src/services/adminApi.js`.
- **Estado inicial**: `Pendiente`

## BACKLOG-18 — Alinear validación Mongoose y configuración de arranque
- **Descripción**: El esquema de `Product` es más permisivo que Zod, `validateConfig()` solo comprueba tres variables y `err.publicMessage` está soportado pero nunca se usa.
- **Problema identificado**: `models/Product.js:3-10` permite valores numéricos no enteros/negativos que `requestSchemas.js:18-35` rechaza; `config.ts:15-26` no valida Stripe/CORS aunque `checkoutService.js:12-29` y `stripeWebhookController.js:7-8` los requieren en uso; `errorHandler.js:31` lee `err.publicMessage` sin productor.
- **Objetivo**: Mantener invariantes en la capa de persistencia y detectar configuración incompleta al arrancar.
- **Solución propuesta**: Añadir validadores Mongoose equivalentes a Zod (precio entero positivo, stock entero ≥0, longitudes/categoría), ampliar `validateConfig()` según las funcionalidades habilitadas y usar o retirar `err.publicMessage`.
- **Módulo**: `backend/models`
- **Tipo de tarea**: `TECHNICAL DEBT`
- **Prioridad**: `P3`
- **Complejidad**: `M`
- **Dependencias**: —
- **Criterios de aceptación**:
  - Escrituras directas a MongoDB respetan las mismas invariantes que la API.
  - Falta de `STRIPE_SECRET_KEY` o `STRIPE_WEBHOOK_SECRET` cuando el flujo de pagos está habilitado se detecta al inicio.
  - No queda código muerto en `errorHandler`.
- **Evidencia técnica**: `backend/src/models/Product.js:3-10`; `backend/src/validators/requestSchemas.js:18-35`; `backend/src/config/config.ts:15-26`; `backend/src/services/checkoutService.js:12-29`; `backend/src/controllers/stripeWebhookController.js:7-8`; `backend/src/middleware/errorHandler.js:31`.
- **Archivos relacionados**: `backend/src/models/Product.js`, `backend/src/config/config.ts`, `backend/src/middleware/errorHandler.js`, `backend/test/api.test.js`.
- **Estado inicial**: `Pendiente`

## BACKLOG-19 — Reconciliación de pedidos pendientes y trazabilidad de webhooks Stripe
- **Descripción**: Pedidos pagados en Stripe pueden quedar pendientes si no llega el webhook o falla su procesamiento.
- **Objetivo**: Reconciliar sesiones pendientes contra Stripe, reintentar de forma idempotente y exponer trazabilidad al admin.
- **Solución propuesta**: Servicio de reconciliación por sesión/pedido con verificación de importe/moneda, decremento atómico de inventario, registro en `StripeEvent` y endpoint admin de reintento.
- **Módulo**: `backend/payments` · **Tipo**: `BUG` · **Prioridad**: `P0` · **Complejidad**: `L` · **Dependencias**: —
- **Criterios de aceptación**: Un pedido pendiente con pago confirmado en Stripe se marca `paid` o `conflict`; reintentos no duplican eventos ni descuentos; el admin puede consultar y reintentar; tests cubren reconciliación y conflictos.
- **Estado inicial**: `Pendiente`

## BACKLOG-20 — Servicio modular de almacenamiento de imágenes y adaptador Cloudinary
- **Descripción**: Los productos solo aceptan una URL externa y no existe almacenamiento gestionado ni abstracción de proveedor.
- **Objetivo**: Subir varias imágenes por producto mediante un contrato de almacenamiento independiente del proveedor.
- **Solución propuesta**: Puerto `StorageService` (`upload`/`delete`) con factory por `STORAGE_PROVIDER`, adaptador Cloudinary vía REST firmada, adaptador falso para tests, metadatos normalizados por imagen (`provider`, `key`, `url`, `alt`, dimensiones) y configuración validada. Cambiar a Cloudflare R2 u otro proveedor solo requerirá un adaptador nuevo.
- **Módulo**: `backend/models` · **Tipo**: `FEATURE` · **Prioridad**: `P1` · **Complejidad**: `L` · **Dependencias**: credenciales Cloudinary / decisión de proveedor
- **Criterios de aceptación**: Ningún controller/modelo importa SDK de Cloudinary; se pueden subir y eliminar imágenes con permisos admin; validación de MIME, tamaño, cantidad y compatibilidad con `imageURL`; tests con adaptador falso; cambiar `STORAGE_PROVIDER` no obliga a tocar el frontend.
- **Estado inicial**: `Pendiente`

## BACKLOG-21 — Formulario admin de productos con múltiples imágenes
- **Descripción**: El formulario solo captura una `imageURL` y no permite previsualizar, ordenar ni eliminar imágenes.
- **Objetivo**: Permitir gestionar hasta 5 imágenes por producto desde el panel admin.
- **Solución propuesta**: Componente de carga con previsualización, texto alternativo, eliminación, reordenamiento y envío de `images[]`; conservar compatibilidad con URL manual.
- **Módulo**: `frontend/admin` · **Tipo**: `FEATURE` · **Prioridad**: `P1` · **Complejidad**: `L` · **Dependencias**: `BACKLOG-20`
- **Criterios de aceptación**: Crear/editar producto con varias imágenes; respetar límites de MIME/tamaño/cantidad; errores claros; galería visible en detalle y miniatura en catálogo.
- **Estado inicial**: `Pendiente`

## BACKLOG-22 — API de perfil: actualizar nombre y cambiar contraseña
- **Descripción**: El perfil es de solo lectura y no existen endpoints para modificar datos de la cuenta.
- **Objetivo**: Permitir actualizar nombre y cambiar contraseña de forma segura.
- **Solución propuesta**: `PATCH /api/auth/profile` y `POST /api/auth/change-password` con validación Zod, verificación de contraseña actual, política de contraseña, rate limit y mensajes genéricos; invalidar sesiones tras cambio mediante `passwordChangedAt`/`tokenVersion`.
- **Módulo**: `backend/auth` · **Tipo**: `FEATURE` · **Prioridad**: `P1` · **Complejidad**: `M` · **Dependencias**: —
- **Criterios de aceptación**: Nombre actualizado en `/auth/me` y en tokens/sesiones; cambio de contraseña exige actual y cierra sesiones anteriores; tests de validación y autorización.
- **Estado inicial**: `Pendiente`

## BACKLOG-23 — Menú y pantalla de administración del perfil
- **Descripción**: No hay acceso visible al perfil desde la navegación ni formularios de edición.
- **Objetivo**: Centralizar la gestión de cuenta en `/profile`.
- **Solución propuesta**: Enlace al perfil en menú de usuario, formulario de nombre, cambio de contraseña con confirmación y mensajes de éxito/error.
- **Módulo**: `frontend/auth` · **Tipo**: `FEATURE` · **Prioridad**: `P1` · **Complejidad**: `M` · **Dependencias**: `BACKLOG-22`
- **Criterios de aceptación**: Usuario puede actualizar nombre y contraseña desde la UI; estado de sesión se mantiene coherente; tests de componentes.
- **Estado inicial**: `Pendiente`

## BACKLOG-24 — Google OAuth backend y vinculación de cuentas
- **Descripción**: Solo existe autenticación local con email y contraseña.
- **Objetivo**: Permitir inicio de sesión y registro con Google de forma segura.
- **Solución propuesta**: Verificar ID token de Google con `google-auth-library` o verificación equivalente, almacenar `googleId` único, hacer `password` opcional, vincular solo cuentas con email verificado y emitir el mismo JWT; documentar credenciales.
- **Módulo**: `backend/auth` · **Tipo**: `FEATURE` · **Prioridad**: `P1` · **Complejidad**: `L` · **Dependencias**: `BACKLOG-22`, credenciales Google
- **Criterios de aceptación**: Login/registro con Google crea o vincula un único usuario; tokens inválidos se rechazan; cuentas sin contraseña local no rompen el login normal; tests con verificador inyectado.
- **Estado inicial**: `Pendiente`

## BACKLOG-25 — Google Sign-In en login y registro
- **Descripción**: La UI no ofrece alternativa de autenticación con Google.
- **Objetivo**: Integrar botón de Google Identity Services en login y registro.
- **Solución propuesta**: Cargar script de Google solo cuando se configura `VITE_GOOGLE_CLIENT_ID`, enviar credential al backend y manejar errores/cancelaciones.
- **Módulo**: `frontend/auth` · **Tipo**: `FEATURE` · **Prioridad**: `P1` · **Complejidad**: `M` · **Dependencias**: `BACKLOG-24`
- **Criterios de aceptación**: Con `VITE_GOOGLE_CLIENT_ID` el botón inicia sesión y navega como login normal; sin variable la UI sigue funcionando sin errores; accesible y testeado.
- **Estado inicial**: `Pendiente`

## BACKLOG-26 — Modelo y API de carrito híbrido persistente
- **Descripción**: El carrito solo persiste en `localStorage` y no se sincroniza entre dispositivos ni usuarios.
- **Objetivo**: Persistir carrito para usuarios autenticados con merge al iniciar sesión.
- **Solución propuesta**: Modelo `Cart` por `userId` con TTL, endpoints `GET/PUT/DELETE /api/cart`, validación de cantidades/stock y merge aditivo con topes; invitados siguen usando `localStorage`.
- **Módulo**: `backend/models` · **Tipo**: `FEATURE` · **Prioridad**: `P1` · **Complejidad**: `L` · **Dependencias**: —
- **Criterios de aceptación**: Carrito autenticado sobrevive recargas/dispositivos; merge no supera stock ni límite 100; endpoints requieren JWT y tests cubren aislamiento entre usuarios.
- **Estado inicial**: `Pendiente`

## BACKLOG-27 — Sincronización frontend del carrito híbrido
- **Descripción**: El cliente no sincroniza el carrito local con el servidor al autenticarse.
- **Objetivo**: Mantener una única fuente coherente según estado de sesión.
- **Solución propuesta**: `CartProvider` detecta usuario, fusiona carrito invitado al login, usa API autenticada y conserva carrito local si falla el merge; logout limpia solo estado local.
- **Módulo**: `frontend/cart` · **Tipo**: `FEATURE` · **Prioridad**: `P1` · **Complejidad**: `L` · **Dependencias**: `BACKLOG-26`
- **Criterios de aceptación**: Login fusiona y persiste; logout no borra carrito servidor; fallos de red no pierden carrito local; tests de merge y aislamiento.
- **Estado inicial**: `Pendiente`

## BACKLOG-28 — Rediseño visual del carrito con miniaturas y enlaces
- **Descripción**: El carrito muestra solo texto y precio, sin imagen ni acceso al producto.
- **Objetivo**: Mejorar reconocimiento y navegación de los artículos del carrito.
- **Solución propuesta**: Miniatura, enlace al detalle, categoría y estado de stock por línea, con diseño responsive y accesible.
- **Módulo**: `frontend/cart` · **Tipo**: `FEATURE` · **Prioridad**: `P2` · **Complejidad**: `M` · **Dependencias**: `BACKLOG-20`, `BACKLOG-27`
- **Criterios de aceptación**: Cada línea muestra imagen (o fallback), nombre enlazado y controles accesibles; tests de render.
- **Estado inicial**: `Pendiente`

## BACKLOG-29 — Historial de pedidos del cliente
- **Descripción**: Los clientes no pueden consultar sus compras anteriores.
- **Objetivo**: Mostrar pedidos propios con estado, fecha, artículos y total.
- **Solución propuesta**: `GET /api/orders` paginado para el usuario autenticado y sección en perfil con estados vacío/carga/error.
- **Módulo**: `backend/payments` · **Tipo**: `FEATURE` · **Prioridad**: `P2` · **Complejidad**: `M` · **Dependencias**: `BACKLOG-23`
- **Criterios de aceptación**: Solo se devuelven pedidos del usuario; paginación y estados correctos; tests de autorización.
- **Estado inicial**: `Pendiente`

## BACKLOG-30 — Verificación de email y recuperación de contraseña
- **Descripción**: No existe verificación de correo ni flujo de recuperación de contraseña.
- **Objetivo**: Permitir recuperar acceso de forma segura y verificar propiedad del email.
- **Solución propuesta**: Tokens aleatorios con hash y expiración, endpoints de solicitud/confirmación, proveedor de correo configurable y respuestas genéricas; en desarrollo registrar enlace de forma controlada.
- **Módulo**: `backend/auth` · **Tipo**: `FEATURE` · **Prioridad**: `P2` · **Complejidad**: `L` · **Dependencias**: `BACKLOG-22`, `BACKLOG-24`
- **Criterios de aceptación**: Solicitud no revela existencia de cuentas; tokens de un solo uso y expiración; tests de flujo y rate limit.
- **Estado inicial**: `Pendiente`

## BACKLOG-31 — Resolver conflictos de inventario y reembolsos desde admin
- **Descripción**: Los pedidos con `inventoryStatus: conflict` no tienen acción operativa y los reembolsos solo se consultan.
- **Objetivo**: Dar al admin herramientas para resolver conflictos y solicitar reembolsos.
- **Solución propuesta**: Endpoints admin para reintentar inventario y reembolsar total/parcialmente vía Stripe, con idempotencia y trazabilidad en `Order`/`StripeEvent`.
- **Módulo**: `backend/admin` · **Tipo**: `FEATURE` · **Prioridad**: `P2` · **Complejidad**: `L` · **Dependencias**: `BACKLOG-19`
- **Criterios de aceptación**: Admin ve conflictos y puede resolverlos; reembolso actualiza montos/estado y evita doble reembolso; tests con Stripe simulado.
- **Estado inicial**: `Pendiente`

## BACKLOG-32 — Cabeceras de seguridad y límites de payload
- **Descripción**: Faltan cabeceras de seguridad básicas y el límite JSON es implícitamente 100 KB sin configuración explícita por ruta.
- **Objetivo**: Reducir superficie de abuso y dejar límites documentados.
- **Solución propuesta**: Middleware propio con `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, limitar JSON normal y permitir payload acotado solo en subida de imágenes.
- **Módulo**: `backend/config` · **Tipo**: `SECURITY` · **Prioridad**: `P2` · **Complejidad**: `S` · **Dependencias**: —
- **Criterios de aceptación**: Cabeceras presentes en respuestas; payload excesivo devuelve 413 JSON; tests de cabeceras y límite.
- **Estado inicial**: `Pendiente`

## BACKLOG-33 — Índices y búsqueda eficiente del catálogo
- **Descripción**: La búsqueda usa regex sin índice de texto y faltan índices para filtros/ordenamientos frecuentes.
- **Objetivo**: Mejorar rendimiento del catálogo y búsqueda.
- **Solución propuesta**: Índices compuestos para `category`, `createdAt`, `isActive` y `source`; búsqueda con índice de texto o prefijo según necesidad, manteniendo compatibilidad con filtros.
- **Módulo**: `backend/models` · **Tipo**: `PERFORMANCE` · **Prioridad**: `P3` · **Complejidad**: `M` · **Dependencias**: —
- **Criterios de aceptación**: Índices declarados en Mongoose; búsqueda sigue funcionando; tests de filtros y paginación.
- **Estado inicial**: `Pendiente`

## BACKLOG-34 — Adaptador S3-compatible (Cloudflare R2) y migración de imágenes
- **Descripción**: Aunque el almacenamiento es modular, falta un adaptador S3-compatible y una herramienta de migración de assets.
- **Objetivo**: Permitir migrar de Cloudinary a Cloudflare R2/S3 sin downtime ni cambio de contrato de producto.
- **Solución propuesta**: Adaptador S3 con firma AWS SigV4, configuración por entorno, script idempotente de copia/actualización de referencias y coexistencia por `provider` en cada imagen.
- **Módulo**: `backend/models` · **Tipo**: `FEATURE` · **Prioridad**: `P3` · **Complejidad**: `L` · **Dependencias**: `BACKLOG-20`
- **Criterios de aceptación**: Adaptador seleccionable por `STORAGE_PROVIDER`; migración reanudable y sin borrar origen hasta verificar; tests de firma/contrato y documentación operativa.
- **Estado inicial**: `Pendiente`
