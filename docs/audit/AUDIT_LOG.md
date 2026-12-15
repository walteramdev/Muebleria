# Registro de Auditoría — Proyecto Chenille

- **Repositorio:** `Muebleria` (Chenille)
- **Rama auditada:** `Changes`
- **Commit base auditado:** `6d8a6ba` (`fix(auth): align frontend login/session flow with HTTP-only cookie`, sobre historial limpio `3a05aaa` en rama `Changes`).
- **Nota de working tree:** La corrección del Login (I.1) quedó commiteada en `6d8a6ba` (aún sin `git push`). El respaldo temporal `.chenille_tmp_backup` fue eliminado con autorización del usuario el 2026-12-04. Solo `docs/audit/AUDIT_LOG.md` está sin commitear.
- **Entorno de BD declarado por el usuario:** MongoDB Atlas (datos de desarrollo).
- **Última actualización:** 2026-12-04

> Este documento es la **fuente de verdad del avance** de la Fase 1 (Auditoría Técnica por Módulos). La auditoría NO está completa mientras existan módulos relevantes en estado `pendiente` o `parcial`.

---

## Convención de certeza

- `[VERIFICADO: ruta:línea]` — Comprobado directamente en el archivo/código o mediante ejecución autorizada documentada.
- `[INFERIDO]` — Deducido de la estructura o el código, sin comprobación directa en ejecución.
- `[PENDIENTE DE CONFIRMAR]` — Requiere validación humana, pruebas en ejecución o decisión de negocio.

---

## Resumen de avance por módulo

| ID | Módulo | Área | Lote | Estado | Última revisión | Hallazgos vinculados |
|---|---|---|---|---|---|---|
| `B-CFG` | Configuración y arranque | Backend | 1 | `revisado` | 2026-12-04 | AUD-001 a AUD-005 |
| `B-AUTH` | Autenticación y autorización | Backend | 1 | `revisado` | 2026-12-04 | AUD-006 a AUD-016 |
| `B-LOG` | Logging | Backend | 1 | `revisado` | 2026-12-04 | AUD-017 |
| `B-PROD` | Productos y categorías | Backend | 2 | `revisado` | 2026-12-04 | AUD-018 a AUD-021, E-8, E-14, E-18 |
| `B-CLI` | Clientes | Backend | 2 | `revisado` | 2026-12-04 | AUD-022 a AUD-024 |
| `B-EMP` | Empleados | Backend | 2 | `revisado` | 2026-12-04 | AUD-025 a AUD-028, E-1, E-17 |
| `B-CONT` | Contacto | Backend | 2 | `revisado` | 2026-12-04 | AUD-029 |
| `B-ORD` | Pedidos | Backend | 3 | `revisado` | 2026-12-04 | AUD-030 a AUD-036, E-7, E-9, E-20, E-21 |
| `B-SAL` | Ventas | Backend | 3 | `revisado` | 2026-12-04 | AUD-030, AUD-037 a AUD-040, E-5, E-6, E-7, E-11 |
| `B-CASH` | Caja registradora | Backend | 3 | `revisado` | 2026-12-04 | AUD-038, AUD-041, AUD-042 |
| `B-INV` | Inventario y cálculos | Backend | 3 | `revisado` | 2026-12-04 | AUD-043 a AUD-045, E-10 |
| `F-CORE` | Core y routing | Frontend | 4 | `revisado` | 2026-12-04 | AUD-046 a AUD-048 |
| `F-AUTH` | Autenticación (cliente) | Frontend | 4 | `revisado` | 2026-12-04 | AUD-049 a AUD-052, E-4, E-16 |
| `F-LAYOUT` | Layout (Header/Footer) | Frontend | 4 | `revisado` | 2026-12-04 | AUD-053, AUD-054 |
| `F-UTIL` | Utilidades y mockData | Frontend | 4 | `revisado` | 2026-12-04 | AUD-055 |
| `F-PROD` | Productos y catálogo | Frontend | 5 | `revisado` | 2026-12-04 | AUD-056 a AUD-059, E-15 |
| `F-CART` | Carrito | Frontend | 5 | `revisado` | 2026-12-04 | AUD-060 |
| `F-SALE` | Ventas POS | Frontend | 5 | `revisado` | 2026-12-04 | AUD-061, AUD-062, E-5, E-13 |
| `F-CAT` | Servicio de categorías | Frontend | 5 | `revisado` | 2026-12-04 | AUD-063 |
| `F-PAGES` | Páginas públicas | Frontend | 5 | `revisado` | 2026-12-04 | AUD-064, AUD-065, E-15, E-22 |
| `F-HOME` | Secciones del Home | Frontend | 5 | `revisado` | 2026-12-04 | AUD-066 |
| `F-STYLE` | Estilos CSS | Frontend | 6 | `revisado` | 2026-12-04 | AUD-067 |
| `F-EMPTY` | Carpetas vacías / planificadas | Frontend | 6 | `revisado` | 2026-12-04 | AUD-068, AUD-069 |

**Progreso:** 23 / 23 módulos revisados (Lotes 1–6 completados — **Fase 1 de auditoría estática completada al 100%**; sin pruebas automatizadas ni validación en ejecución sobre Atlas).

---

## Registro detallado por módulo

### [B-CFG] Configuración y arranque (Lote 1)

- **Estado:** `revisado`
- **Fecha:** 2026-12-04 · **Commit base:** `3a05aaa`
- **Alcance inspeccionado:**
  - `backend/server.js` (completo, L1–135): carga de `dotenv`, inicialización de Express, middlewares globales, `seedCategories`, montaje de los 9 routers `/api/*`, manejador 404, middleware central de errores y `startServer`.
  - `backend/src/config/db.js` (completo, L1–13): `connectDB`.
  - `backend/package.json` (completo, L1–30): manifiesto, scripts y dependencias declaradas.
  - Búsqueda transversal de `process.env.*` en todo `backend/` (sin abrir `backend/.env`).
- **Variables de entorno detectadas por inspección de código (`[VERIFICADO]`):**
  - `PORT` (`backend/server.js:21`, valor por defecto `5000`) — puerto HTTP del servidor.
  - `DB_URI` (`backend/src/config/db.js:5`, sin valor por defecto) — cadena de conexión de MongoDB.
  - `JWT_SECRET` (`backend/src/controllers/UserController.js:107`, `backend/src/middleware/authMiddleware.js:13`) — secreto de firma/verificación de JWT.
  - `NODE_ENV` (`backend/src/controllers/UserController.js:114, 149`) — determina el atributo `secure` de la cookie `authToken` (`=== "production"`).
  - `EMAIL_USER` y `EMAIL_PASS` (`backend/src/controllers/contactController.js:11, 19-20, 25-26`) — credenciales SMTP de Gmail para el formulario de contacto.
- **Exclusiones / limitaciones:**
  - No se abrió `backend/.env` (regla de seguridad).
  - No se ejecutó el servidor ni se probó la conexión real contra MongoDB Atlas ni el seed en ejecución.
  - La inspección de `Category` (usado en `seedCategories`) corresponde al Lote 2 (`B-PROD`).
- **Hallazgos vinculados:** `AUD-001`, `AUD-002`, `AUD-003`, `AUD-004`, `AUD-005`.
- **Contrastación con informe previo (19/10):**
  - `E-3` (CORS abierto con credenciales) → **confirmado** (`AUD-001`).
  - Compatibilidad Express 5 (`5.2.1` instalada) → no se detectaron patrones removidos de Express 4 en `server.js` ni en los archivos del Lote 1 `[VERIFICADO: lectura estática]`.
- **Dudas / decisiones pendientes:**
  - ¿En producción, el frontend y el backend estarán en el mismo dominio o en dominios distintos? (Impacta CORS en `AUD-001` y `sameSite: "strict"` en `AUD-016`).
- **Próximos pasos:** Contrastar el seed de categorías (`server.js:49-75`) con el modelo `Category` (Lote 2) y `mockData.js` (Lotes 4 y 6).

---

### [B-AUTH] Autenticación y autorización (Lote 1)

- **Estado:** `revisado`
- **Fecha:** 2026-12-04 · **Commit base:** `3a05aaa`
- **Alcance inspeccionado:**
  - `backend/src/models/User.js` (completo, L1–39): `userSchema` y modelo `User`.
  - `backend/src/routes/userRoutes.js` (completo, L1–22): 8 rutas montadas bajo `/api/users`.
  - `backend/src/controllers/UserController.js` (completo, L1–292): `registerUser`, `loginUser`, `getUserProfile`, `logoutUser`, `checkSession`, `updateUser`, `softDeleteUser`, `restoreUser`.
  - `backend/src/middleware/authMiddleware.js` (completo, L1–22): `protect`.
  - `backend/src/middleware/authorizeRoles.js` (completo, L1–19): `authorizeRoles`.
  - Búsqueda transversal de `adminGuard` en todo `backend/` (0 coincidencias).
- **Reglas y mecanismos verificados:**
  - Roles definidos en enum: `["client", "employee", "manager", "admin"]`, default `"client"` `[VERIFICADO: backend/src/models/User.js:24-28]`.
  - Registro público (`POST /api/users/register`) fuerza `role: "client"` y hashea con `bcrypt` (10 rondas) `[VERIFICADO: backend/src/controllers/UserController.js:59-68]`.
  - Login (`POST /api/users/login`) exige `isDeleted: false` y `isActive: true`, selecciona `+password`, compara con `bcrypt.compare`, firma JWT con `{ id, username, role }` y expiración `"1h"`, emite cookie HTTP-only `authToken` (`sameSite: "strict"`, `maxAge: 3600000`, `secure: NODE_ENV === "production"`) y responde `{ message, user: { id, username, email, role } }` sin `token` en JSON `[VERIFICADO: backend/src/controllers/UserController.js:93-126]`.
  - `protect` lee token desde `req.cookies?.authToken` o header `Authorization: Bearer ...` y verifica con `jwt.verify` `[VERIFICADO: backend/src/middleware/authMiddleware.js:5-14]`.
  - Matriz de rutas de `/api/users` `[VERIFICADO: backend/src/routes/userRoutes.js:8-21]`:
    - Públicas: `POST /register`, `POST /login`.
    - Autenticadas (`protect`): `POST /logout`, `GET /profile`, `GET /check-session`.
    - `manager` / `admin`: `PUT /:id`, `DELETE /:id`.
    - Solo `admin`: `PATCH /:id/restore`.
- **Exclusiones / limitaciones:**
  - No se ejecutaron pruebas automatizadas contra `/api/users/*` (no existen tests en el repositorio).
  - La parte frontend de autenticación se auditará en el Lote 4 (`F-AUTH`).
- **Hallazgos vinculados:** `AUD-006` a `AUD-016`.
- **Contrastación con informe previo (19/10):**
  - `E-0` ("login devuelve JSON con token") → **refutado** `[VERIFICADO: backend/src/controllers/UserController.js:118-126]`. La desalineación del frontend (`N-3`) fue corregida en el working tree antes de iniciar la Fase 1.
  - `E-2` (`authMiddleware` no valida contra BD) → **confirmado** (`AUD-007`).
  - `E-12` (validación de email duplicada en `updateUser`) → **confirmado** (`AUD-013`).
  - `N-4` (posibles referencias remanentes a `adminGuard`) → **refutado / limpio** (0 coincidencias en `backend/`).
- **Dudas / decisiones pendientes:**
  - ¿Cómo se prevé gestionar cuentas con roles `employee`, `manager` y `admin` (creación/promoción desde API o administración manual en BD)? (`AUD-011`).
  - ¿Un `manager` debe poder editar/eliminar cuentas `admin` o debe restringirse por jerarquía? (`AUD-010`).
  - ¿Se requiere revocación inmediata de sesión al desactivar/eliminar un usuario (consulta a BD en `protect`) o es aceptable la ventana de 1 hora del JWT? (`AUD-007`).
- **Próximos pasos:** Verificar en Lotes 2 y 3 cómo el resto de routers aplican `protect` y `authorizeRoles`, y en Lote 4 auditar `F-AUTH`.

---

### [B-LOG] Logging (Lote 1)

- **Estado:** `revisado`
- **Fecha:** 2026-12-04 · **Commit base:** `3a05aaa`
- **Alcance inspeccionado:**
  - `backend/src/middleware/loggerMiddleware.js` (completo, L1–8).
- **Exclusiones / limitaciones:** Solo inspección estática.
- **Hallazgos vinculados:** `AUD-017`.
- **Próximos pasos:** Ninguno inmediato; evaluar mejoras de observabilidad en una futura fase de correcciones si pasa a producción.

---

### [B-PROD] Productos y categorías (Lote 2)

- **Estado:** `revisado`
- **Fecha:** 2026-12-04 · **Commit base:** `6d8a6ba`
- **Alcance inspeccionado:**
  - `backend/src/models/Product.js` (completo, L1–97) y `backend/src/models/Category.js` (completo, L1–28).
  - `backend/src/controllers/ProductController.js` (completo, L1–181) y `backend/src/controllers/CategoryController.js` (completo, L1–118).
  - `backend/src/routes/productRoutes.js` (completo, L1–20) y `backend/src/routes/categoryRoutes.js` (completo, L1–13).
- **Reglas y mecanismos verificados:**
  - `/api/products`: `GET /` y `GET /:id` son públicos; `POST /`, `PUT /:id` y `DELETE /:id` exigen `protect` + `authorizeRoles("manager", "admin")` `[VERIFICADO: backend/src/routes/productRoutes.js:8-18]`.
  - `/api/categories`: `GET /` es público; `POST /`, `PUT /:id` y `DELETE /:id` exigen `protect` + `authorizeRoles("manager", "admin")` `[VERIFICADO: backend/src/routes/categoryRoutes.js:8-11]`.
  - `Product` exige `barcode` (único), `name`, `description`, `price >= 0`, `stock >= 0` e `images` (al menos 1 objeto `{ url, public_id }`). Incluye 20 claves opcionales en `features` y borrado lógico (`isDeleted`, `deletedAt`) `[VERIFICADO: backend/src/models/Product.js:3-95]`.
  - `Category` exige `name` único y soporta borrado lógico; `createCategory` reactiva una categoría previamente borrada si coincide el nombre (regex case-insensitive escapada) `[VERIFICADO: backend/src/controllers/CategoryController.js:21-38]`.
- **Exclusiones / limitaciones:**
  - Solo inspección estática; no se ejecutaron endpoints ni se verificó la integración con Cloudinary (`public_id`) ni los datos almacenados en Atlas.
  - La correspondencia entre categorías del backend, `mockData.js` y `ProductForm.jsx` se contrastará en Lotes 4–6.
- **Hallazgos vinculados:** `AUD-018`, `AUD-019`, `AUD-020`, `AUD-021`, `AUD-021b` (incluidos en índice abajo).
- **Contrastación con informe previo (19/10):**
  - `E-8` (`Product.category` es `String` libre sin referencia `ObjectId` a `Category`) → **confirmado** (`AUD-021b` / `backend/src/models/Product.js:44-47`).
  - `E-14` (`getProducts` sin paginación ni filtros) → **confirmado** (`backend/src/controllers/ProductController.js:139`).
  - `E-18` (validación de imágenes en `createProduct` permite `string`, incompatible con el schema) → **confirmado** (`backend/src/controllers/ProductController.js:26-32` vs `backend/src/models/Product.js:71-83`).
- **Dudas / decisiones pendientes:**
  - ¿Las imágenes se gestionan externamente con Cloudinary (`public_id`) o con URLs manuales? (Relevante para `Product.js:78-81` y `ProductForm.jsx`).
  - ¿Se desea migrar `Product.category` a referencia `ObjectId` hacia `Category` y modelar `supplier`/`brand` como colecciones aparte (comentarios en `Product.js:37, 43`)?
- **Próximos pasos:** Verificar en Lote 3 cómo `inventoryService`, `orderService` y `saleService` consultan y descuentan `Product.stock`, y en Lote 5 cómo `ProductForm` y `CatalogPage` consumen `/api/products` y `/api/categories`.

---

### [B-CLI] Clientes (Lote 2)

- **Estado:** `revisado`
- **Fecha:** 2026-12-04 · **Commit base:** `6d8a6ba`
- **Alcance inspeccionado:**
  - `backend/src/models/Client.js` (completo, L1–63).
  - `backend/src/controllers/ClientController.js` (completo, L1–529).
  - `backend/src/routes/clientRoutes.js` (completo, L1–51).
- **Reglas y mecanismos verificados:**
  - Relación 1:1 con `User` (`user` único y obligatorio) y `nationalId` único (4–9 caracteres). Estados permitidos: `["active", "inactive", "blocked", "suspended"]` `[VERIFICADO: backend/src/models/Client.js:5-56]`.
  - Todas las rutas están protegidas con `protect`; `GET /` permite `employee`/`manager`/`admin`; `POST /`, `GET /:id` y `PUT /:id/profile` validan propiedad o rol en controlador; `PUT /:id/administrative`, `DELETE /:id` y cambios de estado (`activate`, `deactivate`, `suspend`) requieren `manager`/`admin` `[VERIFICADO: backend/src/routes/clientRoutes.js:7-49]`.
  - `updateClientProfile` y `updateClientAdministrativeData` aplican whitelist de campos y rechazan campos extra con `403` (`forbiddenFields`) `[VERIFICADO: backend/src/controllers/ClientController.js:132-146, 242-263]`.
- **Exclusiones / limitaciones:** Solo inspección estática; no se probó en ejecución.
- **Hallazgos vinculados:** `AUD-022`, `AUD-023`, `AUD-024`.
- **Dudas / decisiones pendientes:**
  - ¿`employee` y `manager` deben poder consultar `GET /api/clients/:id`, o solo `admin` y el cliente dueño? (`AUD-022`).
  - ¿El estado `"blocked"` del schema se usará desde un endpoint dedicado o se retirará? ¿Debe existir alta de cliente en mostrador sin que el propio cliente cree su cuenta? (`AUD-023`).
- **Próximos pasos:** Verificar en Lote 3 cómo `Order` y `Sale` validan `Client` (y su `status`/`isDeleted`).

---

### [B-EMP] Empleados (Lote 2)

- **Estado:** `revisado`
- **Fecha:** 2026-12-04 · **Commit base:** `6d8a6ba`
- **Alcance inspeccionado:**
  - `backend/src/models/Employee.js` (completo, L1–51).
  - `backend/src/controllers/EmployeeController.js` (completo, L1–303).
  - `backend/src/routes/employeeRoutes.js` (completo, L1–17).
- **Reglas y mecanismos verificados:**
  - Relación 1:1 con `User` (`user` único y obligatorio), `nationalId` único, `maritalStatus` en enum `["single", "married", "divorced", "widowed"]`, `status` en `["active", "inactive", "suspended"]` y borrado lógico `[VERIFICADO: backend/src/models/Employee.js:5-47]`.
  - **Sin middleware de autenticación ni autorización en ninguna de sus 8 rutas** (`protect` aparece comentado en `L4`) `[VERIFICADO: backend/src/routes/employeeRoutes.js:4-15]`.
- **Exclusiones / limitaciones:** Solo inspección estática; no se realizó ninguna petición contra `/api/employees`.
- **Hallazgos vinculados:** `AUD-025`, `AUD-026`, `AUD-027`, `AUD-028`.
- **Contrastación con informe previo (19/10):**
  - `E-1` (rutas de empleados completamente desprotegidas) → **confirmado** (`AUD-025`).
  - `E-17` (`user.role.includes("employee")` sobre un `String`) → **confirmado** (`AUD-026`).
- **Dudas / decisiones pendientes:**
  - ¿Qué roles deben poder listar `GET /api/employees` (por ejemplo, `SalesPage` lo consume para seleccionar vendedor en POS) y cuáles pueden crear/editar/suspender empleados? (`AUD-025`).
  - ¿Un `manager` o `admin` también puede tener legajo `Employee` para operar en el POS (`Sale.employee`)? (`AUD-026`).
- **Próximos pasos:** Contrastar en Lote 3 (`Sale`/`Order`) y Lote 5 (`SalesPage.jsx`) quién consulta `/api/employees` y qué requiere `saleService`/`orderService`.

---

### [B-CONT] Contacto (Lote 2)

- **Estado:** `revisado`
- **Fecha:** 2026-12-04 · **Commit base:** `6d8a6ba`
- **Alcance inspeccionado:**
  - `backend/src/controllers/contactController.js` (completo, L1–42).
  - `backend/src/routes/contactRoutes.js` (completo, L1–7).
- **Reglas y mecanismos verificados:**
  - `POST /api/contact/send` (público) valida presencia de `message` y variables `EMAIL_USER`/`EMAIL_PASS`, crea un transporte `nodemailer` (`service: "gmail"`) y envía correo desde `EMAIL_USER` hacia `EMAIL_USER` `[VERIFICADO: backend/src/controllers/contactController.js:3-38]`.
- **Exclusiones / limitaciones:** No se enviaron correos ni se verificaron credenciales SMTP.
- **Hallazgos vinculados:** `AUD-029`.
- **Próximos pasos:** Contrastar en Lote 5 (`ContactPage.jsx`) qué campos envía el formulario del frontend frente a `{ name, message }` que lee el backend.

---

### [B-ORD] Pedidos (Lote 3)

- **Estado:** `revisado`
- **Fecha:** 2026-12-04 · **Commit base:** `6d8a6ba`
- **Alcance inspeccionado:**
  - `backend/src/models/Order.js` (completo, L1–119).
  - `backend/src/controllers/OrderController.js` (completo, L1–49).
  - `backend/src/routes/orderRoutes.js` (completo, L1–18).
  - `backend/src/services/orderService.js` (completo, L1–257).
- **Reglas y mecanismos verificados:**
  - Rutas montadas bajo `/api/orders`: `POST /` (`protect`, `authorizeRoles("client")`) y `POST /:orderId/confirm` (`protect`, `authorizeRoles("manager", "admin")`) `[VERIFICADO: backend/src/routes/orderRoutes.js:13-16]`.
  - `createOrder` valida formato `ObjectId` de `client`, lista no vacía de `products` y `paymentMethod` en `["cash", "card", "transfer"]`; procesa productos con `inventoryService.processProducts` (captura snapshot de precios/descuentos sin descontar stock) y crea `Order` con `status: "pending"` y `payment.status: "pending"` `[VERIFICADO: backend/src/services/orderService.js:35-117]`.
  - `confirmOrder` abre una transacción MongoDB (`mongoose.startSession()`), exige `order.status === "pending"` y `order.payment.status === "paid"`, descuenta stock con `decreaseStock`, crea un documento `Sale` asociado (`order: order._id`) y actualiza el pedido a `status: "confirmed"` + `order.sale` `[VERIFICADO: backend/src/services/orderService.js:127-252]`.
- **Exclusiones / limitaciones:** Solo inspección estática; no se ejecutaron transacciones contra Atlas.
- **Hallazgos vinculados:** `AUD-030`, `AUD-031`, `AUD-032`, `AUD-033`, `AUD-034`, `AUD-035`, `AUD-036`.
- **Contrastación con informe previo (19/10):**
  - `E-7` (sin endpoints `GET` para pedidos) → **confirmado** (`AUD-030`).
  - `E-9` (`orderService` pasa `subtotal` y `totalDiscount` a `Sale.create` pero `Sale.js` no los define) → **confirmado** (`AUD-031`).
  - `E-20` (método `"online"` permitido en `Order.js:97` pero rechazado en `orderService.js:61` y ausente en `Sale.js:94`) → **confirmado** (`AUD-032`).
  - `E-21` (`confirmOrder` no registra movimientos en `CashRegister`) → **confirmado** (`AUD-033`).
- **Dudas de negocio pendientes:**
  - ¿Cómo se aprueba el pago de un pedido (`payment.status = "paid"`) — pasarela online (webhook) o aprobación manual de staff? (`AUD-034`).
  - ¿Los pedidos web confirmados deben registrarse en `CashRegister` (todos o solo los de efectivo) o van por contabilidad separada? (`AUD-033`).
  - ¿Qué descuentos (si alguno) pueden aplicar los clientes en pedidos web? (`AUD-035`).
- **Próximos pasos:** Verificar en Lotes 4–5 si el frontend consume `/api/orders` (hoy `CartPage` no tendría checkout conectado, a confirmar).

---

### [B-SAL] Ventas (Lote 3)

- **Estado:** `revisado`
- **Fecha:** 2026-12-04 · **Commit base:** `6d8a6ba`
- **Alcance inspeccionado:**
  - `backend/src/models/Sale.js` (completo, L1–116).
  - `backend/src/controllers/SaleController.js` (completo, L1–282).
  - `backend/src/routes/saleRoutes.js` (completo, L1–23).
  - `backend/src/services/saleService.js` (completo, L1–232).
- **Reglas y mecanismos verificados:**
  - Única ruta activa bajo `/api/sales`: `POST /` (`protect`, `authorizeRoles("employee", "manager", "admin")`) `[VERIFICADO: backend/src/routes/saleRoutes.js:8]`.
  - `createSale` exige una caja abierta (`CashRegister.findOne({ status: "open" })`) dentro de una transacción MongoDB, procesa productos con `inventoryService.processProducts`, verifica `totalPaid >= total`, calcula `change`, descuenta stock con `decreaseStock`, crea `Sale` (`order: null`, `status: "completed"`) y registra cada pago en `cashRegister.movements` como `type: "sale"` `[VERIFICADO: backend/src/services/saleService.js:27-228]`.
- **Exclusiones / limitaciones:** Solo inspección estática; no se ejecutó una venta real contra Atlas.
- **Hallazgos vinculados:** `AUD-030`, `AUD-037`, `AUD-038`, `AUD-039`, `AUD-040`.
- **Contrastación con informe previo (19/10):**
  - `E-5` (cálculo de vuelto con pagos combinados) → **confirmado** (`AUD-037`).
  - `E-6` (caja registra monto bruto en lugar del neto tras vuelto) → **confirmado** (`AUD-038`).
  - `E-7` (sin endpoints `GET` para ventas; rutas comentadas en `saleRoutes.js:12-23`) → **confirmado** (`AUD-030`).
  - `E-11` (~250 líneas comentadas en `SaleController.js:30-282`) → **confirmado** (`AUD-039`).
- **Dudas de negocio financieras pendientes (no proponer corrección sin definirlas):**
  - En pagos combinados (ej. tarjeta + efectivo), ¿cómo debe calcularse el vuelto y qué ocurre si el monto en tarjeta/transferencia supera el total? (`AUD-037`).
  - ¿El movimiento de efectivo en `CashRegister` debe registrar el neto ingresado (`cash - change`) o un movimiento separado de vuelto, y debe persistirse `change` en `Sale`? (`AUD-038`).
  - ¿Se requiere soporte para anulación/devolución de ventas (`status: "cancelled"`) con reposición de stock y ajuste de caja? (`AUD-040`).
- **Próximos pasos:** Contrastar en Lote 5 (`SalesPage.jsx`) el payload enviado a `POST /api/sales` y la réplica del cálculo de cambio en cliente.

---

### [B-CASH] Caja registradora (Lote 3)

- **Estado:** `revisado`
- **Fecha:** 2026-12-04 · **Commit base:** `6d8a6ba`
- **Alcance inspeccionado:**
  - `backend/src/models/CashRegister.js` (completo, L1–65).
  - `backend/src/controllers/CashRegisterController.js` (completo, L1–89).
  - `backend/src/routes/cashRegisterRoutes.js` (completo, L1–28).
  - `backend/src/services/cashRegisterService.js` (completo, L1–222).
- **Reglas y mecanismos verificados:**
  - Rutas bajo `/api/cash-registers`: `POST /open`, `POST /expense`, `POST /close` (`protect`, `authorizeRoles("manager", "admin")`); `GET /open` (`protect`, `authorizeRoles("employee", "manager", "admin")`) `[VERIFICADO: backend/src/routes/cashRegisterRoutes.js:14-27]`.
  - Solo puede existir una caja con `status: "open"` (verificado en aplicación; devuelve `409` si ya hay una abierta) `[VERIFICADO: backend/src/services/cashRegisterService.js:29-40]`.
  - `closeCashRegister` calcula `expectedAmount = openingAmount + sum(sale en cash) - sum(expense en cash)` (ignora `card` y `transfer`), computa `difference = closingAmount - expectedAmount` y marca `status = "closed"` `[VERIFICADO: backend/src/services/cashRegisterService.js:172-214]`.
- **Exclusiones / limitaciones:** Solo inspección estática; no se probó concurrencia ni ejecución real.
- **Hallazgos vinculados:** `AUD-038`, `AUD-041`, `AUD-042`.
- **Dudas de negocio pendientes:**
  - ¿El cierre de caja debe persistir `expectedAmount`, `difference` y el usuario responsable de apertura/gastos/cierre, y exponer consulta de cajas cerradas? (`AUD-041`).
  - ¿Un `employee` puede abrir/cerrar caja o solo `manager`/`admin` como está hoy?
- **Próximos pasos:** Verificar en Lotes 4–6 si existe alguna pantalla de gestión de caja en el frontend (hoy `features/` no muestra un módulo de caja, a confirmar).

---

### [B-INV] Inventario y cálculos (Lote 3)

- **Estado:** `revisado`
- **Fecha:** 2026-12-04 · **Commit base:** `6d8a6ba`
- **Alcance inspeccionado:**
  - `backend/src/services/inventoryService.js` (completo, L1–273).
  - `backend/src/services/calculationService.js` (completo, L1–129).
  - Búsqueda transversal de referencias a `calculationService` / `calculateSubtotal` / `calculateOrderTotals` en todo `backend/`.
- **Reglas y mecanismos verificados:**
  - `processProducts` valida cantidad entera `> 0`, descuento `>= 0` (`"fixed"` o `"percentage" <= 100`), consulta `Product` en BD, comprueba `productDB.stock >= qty`, trunca el descuento al subtotal del ítem para impedir subtotales negativos, acumula `subtotal`, `totalDiscount` y `total` redondeados a 2 decimales y genera snapshots `[VERIFICADO: backend/src/services/inventoryService.js:20-204]`.
  - `decreaseStock` exige `session` obligatoria y descuenta stock atómicamente con condición `{ _id: productId, stock: { $gte: quantity } }` (arroja `409` si falló por concurrencia) `[VERIFICADO: backend/src/services/inventoryService.js:211-268]`.
  - `calculationService.js` no es importado en ningún otro archivo del proyecto `[VERIFICADO: búsqueda recursiva]`.
- **Exclusiones / limitaciones:** Solo inspección estática.
- **Hallazgos vinculados:** `AUD-043`, `AUD-044`, `AUD-045`.
- **Contrastación con informe previo (19/10):**
  - `E-10` (`calculationService.js` sin uso / código muerto) → **confirmado** (`AUD-043`).
- **Próximos pasos:** Con el Lote 3 queda auditado el 100% del backend (`11/11` módulos); continuar con el frontend a partir del Lote 4.

---

### [F-CORE] Core y routing (Lote 4)

- **Estado:** `revisado`
- **Fecha:** 2026-12-04 · **Commit base:** `6d8a6ba`
- **Alcance inspeccionado:**
  - `client/index.html` (completo, L1–24), `client/vite.config.js` (completo, L1–8), `client/eslint.config.js` (completo, L1–29), `client/package.json` (completo, L1–29).
  - `client/src/main.jsx` (completo, L1–13), `client/src/config.js` (completo, L1–2), `client/src/App.jsx` (completo, L1–383).
  - Búsqueda transversal de importaciones de `mockData`, `formatters`, `productService` y `categoryService` en `client/`.
- **Reglas y mecanismos verificados:**
  - Punto de entrada confirmado: `client/index.html:17` monta `/src/main.jsx`, que envuelve `<App />` en `<BrowserRouter>` (sin `<StrictMode>`) `[VERIFICADO: client/index.html:17, client/src/main.jsx:8-12]`.
  - Variable de entorno frontend detectada: `VITE_API_URL` con fallback `http://${window.location.hostname}:5000/api` `[VERIFICADO: client/src/config.js:1]`.
  - Rutas declaradas en `App.jsx:285-363`: públicas (`/`, `/nosotros`, `/contacto`, `/productos`, `/productos/:id`, `/carrito`, `/iniciar-sesion`, `*`→`HomePage`) y protegidas por `ProtectedRoute` (`/createProduct`, `/productos/editar/:id`, `/ventas`).
  - `App.jsx:183-210` consulta `GET /api/categories` al montar y fusiona las categorías de BD con `staticCategoryDefinitions` de `mockData.js`.
- **Exclusiones / limitaciones:** Solo inspección estática; el uso real de la prop `products` vs `productService` dentro de `HomePage`, `CatalogPage` y `ProductDetailPage` se confirmará en el Lote 5.
- **Hallazgos vinculados:** `AUD-046`, `AUD-047`, `AUD-048`.
- **Contrastación con informe previo (19/10):**
  - `E-15` ("catálogo público usa datos mockeados en vez de API") → **parcialmente en duda / pendiente de cerrar en Lote 5**: `App.jsx` todavía pasa `featuredProducts` de `mockData.js`, pero `HomePage`, `CatalogPage` y `ProductDetailPage` importan `productService` (`[VERIFICADO: búsqueda de imports]`).
- **Próximos pasos:** Contrastar en Lote 5 si las props mock de `App.jsx` se ignoran o se usan como fallback.

---

### [F-AUTH] Autenticación cliente (Lote 4)

- **Estado:** `revisado`
- **Fecha:** 2026-12-04 · **Commit base:** `6d8a6ba`
- **Alcance inspeccionado:**
  - `client/auth/AuthContext.js` (completo, L1–4), `client/auth/AuthProvider.jsx` (completo tras `6d8a6ba`), `client/src/pages/LoginPage.jsx` (completo tras `6d8a6ba`), `client/src/features/users/admin/ProtectedRoute.jsx` (completo tras `6d8a6ba`).
- **Reglas y mecanismos verificados:**
  - Tras el commit `6d8a6ba` (probado manualmente por el usuario y validado con `npx eslint` con 0 errores), `AuthProvider` valida sesión vía `GET /api/users/check-session` con `credentials: "include"`, cierra sesión vía `POST /api/users/logout` y no guarda JWT en `localStorage` `[VERIFICADO: client/auth/AuthProvider.jsx]`.
  - `ProtectedRoute` espera mientras `loading === true` y redirige a `/iniciar-sesion` si `!isAuthenticated`, pero no valida roles `[VERIFICADO: client/src/features/users/admin/ProtectedRoute.jsx:4-14]`.
- **Exclusiones / limitaciones:** No hay pruebas automatizadas; solo verificación estática + prueba manual del usuario en desarrollo local.
- **Hallazgos vinculados:** `AUD-049` (`E-4` resuelto), `AUD-050` (`E-16` confirmado), `AUD-051`, `AUD-052`.
- **Contrastación con informe previo (19/10):**
  - `E-4` (JWT almacenado en `localStorage`) → **resuelto en commit `6d8a6ba`** (`AUD-049`).
  - `E-16` (`ProtectedRoute` solo verifica autenticación, no roles) → **confirmado** (`AUD-050`).
- **Próximos pasos:** Verificar en Lote 5 qué controles muestran/ocultan `ProductForm` y `SalesPage` según el rol del usuario.

---

### [F-LAYOUT] Layout — Header y Footer (Lote 4)

- **Estado:** `revisado`
- **Fecha:** 2026-12-04 · **Commit base:** `6d8a6ba`
- **Alcance inspeccionado:**
  - `client/src/layouts/Header.jsx` (completo, L1–493).
  - `client/src/layouts/Footer.jsx` (completo, L1–91).
- **Reglas y mecanismos verificados:**
  - `Header.jsx` muestra links públicos, dropdown de categorías dinámico, botón de carrito solo si `currentUser?.role === "client"` (`L264`), botón de login/logout y enlaces externos (Instagram, WhatsApp). Los enlaces a `/ventas` están comentados (`L240-248, 471-475`).
  - `Footer.jsx` renderiza enlaces de navegación con `<a href>` nativo y datos de contacto/redes.
- **Exclusiones / limitaciones:** No se inspeccionaron sus archivos CSS (`header.css`, `footer.css`), planificados para el Lote 6.
- **Hallazgos vinculados:** `AUD-053`, `AUD-054`.
- **Próximos pasos:** Contrastar los datos de contacto del `Footer` con `ContactPage.jsx` y `AboutPage.jsx` en el Lote 5.

---

### [F-UTIL] Utilidades y mockData (Lote 4)

- **Estado:** `revisado`
- **Fecha:** 2026-12-04 · **Commit base:** `6d8a6ba`
- **Alcance inspeccionado:**
  - `client/src/utils/formatters.js` (completo, L1–7).
  - `client/src/utils/mockData.js` (completo, L1–131).
- **Reglas y mecanismos verificados:**
  - `formatPrice` formatea en moneda `ARS` (`es-AR`, 0 decimales) sin validar `Number.isFinite(value)` `[VERIFICADO: client/src/utils/formatters.js:1-6]`.
  - `mockData.js` define 3 `categoryDefinitions` (`Living`, `Comedor`, `Dormitorio`) con `subcategories` y 6 `featuredProducts` con `imagenUrl` (string) y `subcategory` `[VERIFICADO: client/src/utils/mockData.js:1-130]`.
- **Exclusiones / limitaciones:** Solo inspección estática.
- **Hallazgos vinculados:** `AUD-055`.
- **Próximos pasos:** Contrastar en Lotes 5 y 6 (`E-19`, `E-22`) cómo interactúan `subcategory`, `imagenUrl` y las 5 categorías del seed del backend con el catálogo real.

---

### [F-PROD] Productos y catálogo (Lote 5)

- **Estado:** `revisado`
- **Fecha:** 2026-12-04 · **Commit base:** `6d8a6ba`
- **Alcance inspeccionado:**
  - `client/src/features/products/components/CatalogPage.jsx` (completo, L1–1036).
  - `client/src/features/products/components/ProductDetailPage.jsx` (completo, L1–399).
  - `client/src/features/products/components/ProductForm.jsx` (completo, L1–859).
  - `client/src/features/products/components/ProductGrid.jsx` (completo, L1–61), `ProductCard.jsx` (completo, L1–90), `CatalogCollectionHeader.jsx` (completo, L1–13), `CatalogPagination.jsx` (completo, L1–79), `CatalogSubCategoryFilters.jsx` (completo, L1–31).
  - `client/src/services/productService.js` (completo, L1–36).
- **Reglas y mecanismos verificados:**
  - `CatalogPage` y `ProductDetailPage` **sí consultan la API real** (`/api/products` y `/api/products/:id` vía `productService.js`), ignorando las props mock que pasa `App.jsx` `[VERIFICADO: CatalogPage.jsx:291, ProductDetailPage.jsx:74]`.
  - Integración externa verificada: **Cloudinary** (`cloud_name: dueakzjkm`, `upload_preset: muebleria_unsigned`) usada para subir imágenes de categorías (`CatalogPage.jsx:85-95`), imágenes de productos (`ProductForm.jsx:81-93`) y renderizado optimizado por `public_id` (`ProductDetailPage.jsx:49-60`).
  - `CatalogPage` incluye CRUD completo de categorías para `currentUser?.role === "admin"` mediante 3 modales (crear, editar, eliminar lógico) `[VERIFICADO: CatalogPage.jsx:428-1031]`.
  - `ProductDetailPage` muestra `brand`, `supplier`, `stock` y botones editar/eliminar solo para `admin`; muestra WhatsApp para no-admin y "Agregar al carrito" solo para `client` `[VERIFICADO: ProductDetailPage.jsx:247-333]`.
- **Exclusiones / limitaciones:** Solo inspección estática; no se ejecutaron subidas a Cloudinary ni operaciones CRUD de productos/categorías.
- **Hallazgos vinculados:** `AUD-056`, `AUD-057`, `AUD-058`, `AUD-059`.
- **Contrastación con informe previo (19/10):**
  - `E-15` ("catálogo público usa datos mockeados en vez de API") → **refutado** (`CatalogPage`, `ProductDetailPage` y `HomePage` consumen la API real; `mockData.featuredProducts` queda solo como prop muerta en `App.jsx`).
- **Próximos pasos:** Verificar en Lote 6 los estilos asociados (`catalog.css`, `detail.css`, `Product.css`, `admin.css`, `cardEspecial.css`).

---

### [F-CART] Carrito (Lote 5)

- **Estado:** `revisado`
- **Fecha:** 2026-12-04 · **Commit base:** `6d8a6ba`
- **Alcance inspeccionado:**
  - `client/src/context/CartContext.js` (completo, L1–4) y `client/src/context/CartProvider.jsx` (completo, L1–124).
  - `client/src/features/cart/CartPage.jsx` (completo, L1–58) y `client/src/features/cart/CartItem.jsx` (completo, L1–74).
- **Reglas y mecanismos verificados:**
  - Persistencia exclusivamente local en `localStorage` bajo la clave `"cart"` (`CartProvider.jsx:5-21`). Sin conexión a `/api/orders` ni flujo de checkout.
  - `CartPage.jsx:18-35` contiene 3 bloques `<span>` de texto `Lorem ipsum` en pantalla.
- **Exclusiones / limitaciones:** Solo inspección estática.
- **Hallazgos vinculados:** `AUD-060`.
- **Próximos pasos:** Contrastar en Lote 6 con `styles/components/cart.css` y documentar en `AI_CONTEXT.md` el estado real del flujo de compra web (WhatsApp + carrito local en prototipo, sin checkout conectado a `/api/orders`).

---

### [F-SALE] Ventas POS (Lote 5)

- **Estado:** `revisado`
- **Fecha:** 2026-12-04 · **Commit base:** `6d8a6ba`
- **Alcance inspeccionado:**
  - `client/src/features/sales/components/SalesPage.jsx` (completo, L1–331).
- **Reglas y mecanismos verificados:**
  - Consume `GET /api/products`, `GET /api/employees`, `GET /api/clients` y `POST /api/sales` con `credentials: "include"`, pero con URL hardcodeada `http://localhost:5000` `[VERIFICADO: SalesPage.jsx:30, 47, 59, 179]`.
  - Replica la fórmula defectuosa de cálculo de vuelto en pagos combinados (`L120-125`).
  - No existe ninguna pantalla en el frontend para gestionar `CashRegister` (abrir/cerrar caja o registrar gastos), pese a que `POST /api/sales` exige una caja abierta (`saleService.js:107-118`).
- **Exclusiones / limitaciones:** Solo inspección estática; `SalesPage.css` corresponde al Lote 6.
- **Hallazgos vinculados:** `AUD-061`, `AUD-062`.
- **Contrastación con informe previo (19/10):**
  - `E-13` (URLs `localhost:5000` hardcodeadas en `SalesPage.jsx`) → **confirmado** (`AUD-061`).
  - `E-5` (réplica de bug de vuelto en cliente) → **confirmado** (`AUD-061`).
- **Próximos pasos:** Verificar `SalesPage.css` en Lote 6.

---

### [F-CAT] Servicio de categorías (Lote 5)

- **Estado:** `revisado`
- **Fecha:** 2026-12-04 · **Commit base:** `6d8a6ba`
- **Alcance inspeccionado:**
  - `client/src/services/categoryService.js` (completo, L1–48).
- **Exclusiones / limitaciones:** Solo inspección estática.
- **Hallazgos vinculados:** `AUD-063`.

---

### [F-PAGES] Páginas públicas (Lote 5)

- **Estado:** `revisado`
- **Fecha:** 2026-12-04 · **Commit base:** `6d8a6ba`
- **Alcance inspeccionado:**
  - `client/src/pages/HomePage.jsx` (completo, L1–418).
  - `client/src/pages/AboutPage.jsx` (completo, L1–74).
  - `client/src/pages/ContactPage.jsx` (completo, L1–135).
- **Reglas y mecanismos verificados:**
  - `HomePage` consulta `getAllProducts()`, usa `Lenis` + `IntersectionObserver` + captura de rueda del mouse (`wheel`) para navegación por secciones en desktop, y renderiza su propio `<Footer variant="immersive" />`.
  - `ContactPage` envía `{ name, message }` a `POST ${API_BASE_URL}/contact/send` (coincide con `contactController.js:5`, cerrando la verificación de `AUD-029`) y ofrece enlace directo a WhatsApp.
- **Exclusiones / limitaciones:** Solo inspección estática.
- **Hallazgos vinculados:** `AUD-064`, `AUD-065`.
- **Contrastación con informe previo (19/10):**
  - `E-15` → **refutado** también en `HomePage` (`L86` llama `getAllProducts()`).
  - `E-22` (residuo `imagenUrl` vs `images[]`) → **parcialmente confirmado** (`HomePage.jsx:137` aún referencia `featuredProduct?.imagenUrl`, ausente en documentos de MongoDB).

---

### [F-HOME] Secciones del Home (Lote 5)

- **Estado:** `revisado`
- **Fecha:** 2026-12-04 · **Commit base:** `6d8a6ba`
- **Alcance inspeccionado:**
  - `client/src/components/home/HeroSection.jsx` (completo, L1–31), `FeaturedSection.jsx` (completo, L1–233), `CollectionsSection.jsx` (completo, L1–229), `ManifestoSection.jsx` (completo, L1–45).
- **Reglas y mecanismos verificados:**
  - `FeaturedSection` y `CollectionsSection` implementan carruseles apoyados en los atributos `data-bs-*` del bundle JS de Bootstrap 5.3.3 (CDN en `index.html`) más drag táctil/mouse que dispara `.click()` sobre los controles.
- **Exclusiones / limitaciones:** Solo inspección estática.
- **Hallazgos vinculados:** `AUD-066`.
- **Próximos pasos:** Completar el Lote 6 (CSS, carpetas vacías y matriz de integración cruzada front↔back).

---

### [F-STYLE] Estilos CSS (Lote 6)

- **Estado:** `revisado`
- **Fecha:** 2026-12-04 · **Commit base:** `6d8a6ba`
- **Alcance inspeccionado:**
  - Inventario completo de los 17 archivos CSS en `client/src/` (5813 líneas totales) y búsqueda transversal de todos los `import "*.css"` / `@import`.
  - Lectura directa de `client/src/App.css` (L1–184), `client/src/styles/variables.css` (L1–52) e inicio de `client/src/index.css` (L1–80).
- **Exclusiones / limitaciones:** No se auditó regla por regla el diseño visual responsive de los 14 CSS específicos de página/componente (`home.css`, `header.css`, `catalog.css`, etc.) por estar fuera del alcance funcional/arquitectónico.
- **Hallazgos vinculados:** `AUD-067`.

---

### [F-EMPTY] Carpetas vacías y verificación cruzada Front ↔ Back (Lote 6)

- **Estado:** `revisado`
- **Fecha:** 2026-12-04 · **Commit base:** `6d8a6ba`
- **Alcance inspeccionado:**
  - Inventario completo de los 14 `.gitkeep` en `client/src/` (10 directorios vacíos planificados + 4 `.gitkeep` residuales en carpetas que ya tienen código).
  - Cruce completo de los 42 endpoints del backend contra todos los `fetch`/servicios del frontend (`[VERIFICADO]`).
- **Matriz de cobertura Front ↔ Back (`[VERIFICADO]`):**
  - **Conectados (16 / 42 endpoints):** `/api/users` (`POST /login`, `POST /logout`, `GET /check-session`), `/api/products` (5/5 CRUD), `/api/categories` (4/4 CRUD), `/api/clients` (`GET /`), `/api/employees` (`GET /`), `/api/sales` (`POST /`), `/api/contact` (`POST /send`).
  - **Sin UI en el frontend (26 / 42 endpoints):** `/api/users` (5/8: `register`, `profile`, `update`, `delete`, `restore`), `/api/clients` (8/9), `/api/employees` (7/8), `/api/orders` (**0/2 conectados**), `/api/cash-registers` (**0/4 conectados**, aunque `POST /api/sales` exige una caja abierta).
- **Contrastación con informe previo (19/10):**
  - `E-19` (desalineación entre 5 categorías del seed/Home y 3 categorías de `mockData`/`ProductForm` fallback) → **confirmado** (`AUD-069`).
  - Balance final de los 23 ítems previos (`E-0`–`E-22`): **19 confirmados**, **1 parcialmente confirmado** (`E-22`), **2 refutados** (`E-0`, `E-15`), **1 resuelto** durante la preparación (`E-4`).
- **Exclusiones / limitaciones:** Solo inspección estática; no se ejecutaron pruebas end-to-end ni llamadas contra Atlas.
- **Hallazgos vinculados:** `AUD-068`, `AUD-069`.
- **Próximos pasos:** Esperar aprobación del usuario para pasar a la **Fase 2 — Documentación técnica y de contexto**.

---

## Índice único de hallazgos (Lote 1)

| ID | Título | Módulo | Severidad / Tipo | Estado | Certeza y evidencia |
|---|---|---|---|---|---|
| `AUD-001` | CORS permite cualquier origen con `credentials: true` sin filtrar por entorno (previo `E-3`) | `B-CFG` | Riesgo potencial de seguridad | Resuelto en Bloque P0 | `[VERIFICADO: backend/server.js:27-88]` — whitelist `CORS_ORIGINS` estricta en producción; fallback localhost/LAN solo en desarrollo |
| `AUD-002` | Formato de error inconsistente entre middleware central (`{ error }`) y controladores/auth (`{ message }`) | `B-CFG` | Inconsistencia de contrato | Resuelto en Bloque P1 | `[VERIFICADO: backend/server.js:171-174]`, `[VERIFICADO: CategoryController.js]`, `[VERIFICADO: contactController.js]` — devuelven `{ message, error: message }` |
| `AUD-003` | `backend/package.json` declara `"main": "index.js"` pero el entry point real es `server.js` | `B-CFG` | Mantenibilidad | Resuelto en Bloque P3 | `[VERIFICADO: backend/package.json:5]` |
| `AUD-004` | Sin validación al arranque de variables obligatorias (`DB_URI`, `JWT_SECRET`) ni listeners de reconexión Mongoose | `B-CFG` | Robustez operativa | Parcialmente resuelto en Bloque P4 (`validateRequiredEnv` fail-fast en `server.js`; listeners de reconexión opcionales) | `[VERIFICADO: backend/server.js:176-188]` |
| `AUD-005` | Ausencia de cabeceras de seguridad (`helmet`) y rate limiting en endpoints públicos (`/login`, `/register`, `/contact`) | `B-CFG` | Riesgo potencial de seguridad | Confirmado | `[VERIFICADO: backend/server.js:23-38]`, `[VERIFICADO: backend/package.json:14-23]` |
| `AUD-006` | `require("../controllers/userController")` con minúscula frente a `UserController.js` en disco (fallará en Linux/Docker) | `B-AUTH` | Bug de portabilidad | Resuelto en Bloque P0 | `[VERIFICADO: backend/src/routes/userRoutes.js:3]` |
| `AUD-007` | `protect` no consulta BD; usuarios desactivados/eliminados o con rol cambiado conservan acceso hasta expiración del JWT (1h) (previo `E-2`) | `B-AUTH` | Riesgo potencial de seguridad | Resuelto en Bloque P4 — `protect` valida `isDeleted: false, isActive: true` en BD y actualiza `req.user` | `[VERIFICADO: backend/src/middleware/authMiddleware.js:4-34]` |
| `AUD-008` | `email` sin `lowercase` en modelo/controlador; `loginUser` no valida presencia ni tipo de `email`/`password` antes de consultar | `B-AUTH` | Validación / Riesgo potencial | Resuelto en Bloque P4 | `[VERIFICADO: backend/src/models/User.js:12-20]`, `[VERIFICADO: backend/src/controllers/UserController.js]` |
| `AUD-009` | Sin política mínima de contraseña en registro/actualización; sin validación de `ObjectId` en `updateUser`/`softDeleteUser`/`restoreUser` (devuelve 500 ante ID inválido) | `B-AUTH` | Validación / Manejo de errores | Resuelto en Bloque P4 — mínimo 8 caracteres + `ObjectId.isValid` | `[VERIFICADO: backend/src/controllers/UserController.js]` |
| `AUD-010` | `PUT /:id` y `DELETE /:id` permiten a `manager` modificar o eliminar cuentas `admin`; `softDeleteUser` no actualiza `isActive` | `B-AUTH` | Autorización / Consistencia | Resuelto en Bloque P4 — jerarquía estricta (`roleHierarchy.js`), `isActive: false` en delete y bloqueo de auto-eliminación | `[VERIFICADO: backend/src/utils/roleHierarchy.js]`, `[VERIFICADO: backend/src/controllers/UserController.js]` |
| `AUD-011` | No existen endpoints para listar usuarios ni crear/promover roles `employee`, `manager` o `admin` | `B-AUTH` | Funcionalidad / Operación | Resuelto en Bloque P4 — agregados `GET /api/users`, `POST /api/users` y `PATCH /api/users/:id/role` | `[VERIFICADO: backend/src/routes/userRoutes.js]`, `[VERIFICADO: backend/src/controllers/UserController.js]` |
| `AUD-012` | `POST /api/users/logout` exige `protect`, impidiendo limpiar cookies expiradas o inválidas desde ese endpoint | `B-AUTH` | Bug funcional menor | Resuelto en Bloque P4 | `[VERIFICADO: backend/src/routes/userRoutes.js:10]` |
| `AUD-013` | Bloque de validación de regex de `email` duplicado idénticamente en `updateUser` (previo `E-12`) | `B-AUTH` | Calidad de código | Resuelto en Bloque P4 | `[VERIFICADO: backend/src/controllers/UserController.js]` |
| `AUD-014` | `UserController` no usa `next(error)` pese a declararlo en `registerUser`/`loginUser`; `softDeleteUser` y `restoreUser` silencian errores en `catch` | `B-AUTH` | Manejo de errores | Resuelto en Bloque P4 | `[VERIFICADO: backend/src/controllers/UserController.js]` |
| `AUD-015` | Payload del JWT (y respuesta de `/check-session`) no incluye `email`, a diferencia de la respuesta de `/login` | `B-AUTH` | Inconsistencia de datos | Resuelto en Bloque P4 | `[VERIFICADO: backend/src/controllers/UserController.js]`, `[VERIFICADO: backend/src/middleware/authMiddleware.js]` |
| `AUD-016` | Cookie `authToken` con `sameSite: "strict"` puede bloquearse si en producción frontend y backend operan en dominios distintos | `B-AUTH` | Riesgo de despliegue | Pendiente de confirmar (depende del despliegue) | `[VERIFICADO: backend/src/controllers/UserController.js:115, 150]`; impacto en despliegue `[INFERIDO]` |
| `AUD-017` | `loggerMiddleware` solo registra fecha local, método y URL en consola (sin status code, latencia ni formato estructurado) | `B-LOG` | Observabilidad | Confirmado | `[VERIFICADO: backend/src/middleware/loggerMiddleware.js:1-6]` |
| `AUD-018` | `getProductById` llama a `Product.findById({ _id, isDeleted: false })` en vez de `findOne`, ignorando `isDeleted: false` | `B-PROD` | Bug funcional | Resuelto en Bloque P1 | `[VERIFICADO: backend/src/controllers/ProductController.js:200-213]` — usa `ObjectId.isValid` + `Product.findOne({ _id, isDeleted: false })` |
| `AUD-019` | `require("../controllers/productController")` en minúscula frente a `ProductController.js` en disco (fallará en Linux/Docker) | `B-PROD` | Bug de portabilidad | Resuelto en Bloque P0 | `[VERIFICADO: backend/src/routes/productRoutes.js:3]` |
| `AUD-020` | `createProduct`/`updateProduct` pasan `req.body` sin whitelist (mass assignment); `updateProduct` no filtra `isDeleted: false` y usa `{ new: true }` deprecado (también en `deleteProduct` y `deleteCategory`) | `B-PROD` | Seguridad / Mantenibilidad | Resuelto (Bloques P0 y P1) | `[VERIFICADO: backend/src/controllers/ProductController.js:3-168]`, `[VERIFICADO: backend/src/controllers/CategoryController.js:99-112]` |
| `AUD-021` | Inconsistencias en `B-PROD`: `createProduct` acepta `typeof img === "string"` incompatible con schema (`E-18`) y devuelve clave `mensaje`; `getProducts` sin paginación (`E-14`); `CategoryController` sin validar tipo de `name`, `ObjectId` ni colisión `E11000` con categorías borradas en `updateCategory`; `deleteCategory` no filtra `isDeleted`; claves con tilde (`certificación`, `regulación`) en `Product.features` | `B-PROD` | Validación / Contrato / Calidad | Confirmado | `[VERIFICADO: backend/src/controllers/ProductController.js:26-32, 48, 139]`, `[VERIFICADO: backend/src/models/Product.js:67-68, 71-83]`, `[VERIFICADO: backend/src/controllers/CategoryController.js:17-24, 64-86, 99-103]` |
| `AUD-021b` | `Product.category` es `String` libre desconectado del modelo `Category` (previo `E-8`); renombrar o borrar una categoría no actualiza ni valida productos asociados | `B-PROD` | Integridad de datos | Resuelto en Bloque P3 — `Product.category` (`ObjectId` ref `Category`) y `Product.subcategory` (`ObjectId` hacia subdocumento `Category.subcategories[{ _id, name }]`); `Category` suma `shortDescription`; `updateCategory`/`deleteCategory` bloquean `409` ante borrado con productos activos; migración aplicada y verificada en Atlas (`4` categorías y `10/10` productos migrados, `0` sin coincidencia) y validada manualmente | `[VERIFICADO: backend/src/models/Product.js]`, `[VERIFICADO: backend/src/models/Category.js]`, `[VERIFICADO: backend/scripts/migrateProductCategories.js]` |
| `AUD-022` | `getClientById` solo autoriza a `admin` o al dueño, bloqueando (`403`) a `manager` y `employee` pese a que `GET /api/clients` sí los autoriza | `B-CLI` | Inconsistencia de autorización | Resuelto en Bloque P4 | `[VERIFICADO: backend/src/controllers/ClientController.js:419-424]` |
| `AUD-023` | `Client.status` incluye `"blocked"` sin endpoint para aplicarlo; `createClient` vincula siempre a `req.user.id` sin validar rol ni contemplar alta de cliente por staff | `B-CLI` | Funcionalidad / Consistencia | Confirmado | `[VERIFICADO: backend/src/models/Client.js:51-55]`, `[VERIFICADO: backend/src/routes/clientRoutes.js:15, 32-49]`, `[VERIFICADO: backend/src/controllers/ClientController.js:40]` |
| `AUD-024` | `Object.keys(req.body)` sin validar `req.body` en `updateClient*`; clave de respuesta inconsistente (`Cliente` en delete/status vs `client` en create/update/get); variables sin uso en `updateClientProfile:109` | `B-CLI` | Robustez / Contrato | Parcialmente resuelto en Bloque P4 (`req.body` protegido y vars sin uso eliminadas en `updateClientProfile`) | `[VERIFICADO: backend/src/controllers/ClientController.js]` |
| `AUD-025` | Las 8 rutas de `/api/employees` carecen de `protect` y `authorizeRoles` (`protect` está comentado en L4), exponiendo PII y operaciones ABM/estado al acceso público (previo `E-1`) | `B-EMP` | Riesgo crítico de seguridad | Resuelto en Bloque P0 | `[VERIFICADO: backend/src/routes/employeeRoutes.js:4-60]` — `GET /` (`employee`/`manager`/`admin`); resto (`manager`/`admin`) |
| `AUD-026` | `createEmployee` valida `user.role.includes("employee")` sobre un `String`, impidiendo crear fichas `Employee` para roles `manager`/`admin` (previo `E-17`) | `B-EMP` | Validación / Lógica de negocio | Resuelto en Bloque P4 — acepta `employee`/`manager`/`admin` aplicando jerarquía estricta | `[VERIFICADO: backend/src/controllers/EmployeeController.js]` |
| `AUD-027` | `createEmployee` no verifica `isActive: true, isDeleted: false` del `User` ni maneja `CastError` de `userId`; campo `notes` del modelo no se puede cargar ni editar desde el controlador | `B-EMP` | Validación / Completitud | Resuelto en Bloque P4 | `[VERIFICADO: backend/src/controllers/EmployeeController.js]` |
| `AUD-028` | `EmployeeController` mezcla claves `employee` y `empleado` en respuestas, no captura `CastError` en `updateEmployee` y conserva función `changeEmployeeStatus` comentada (L276–303) | `B-EMP` | Contrato / Deuda técnica | Resuelto en Bloque P4 | `[VERIFICADO: backend/src/controllers/EmployeeController.js]` |
| `AUD-029` | `POST /api/contact/send` es público sin rate-limit/anti-spam, sin validación de tipo/longitud ni sanitización de `name` en `subject`, y solo procesa `{ name, message }` (pendiente contrastar con `ContactPage.jsx` en Lote 5) | `B-CONT` | Seguridad / Validación | Confirmado | `[VERIFICADO: backend/src/routes/contactRoutes.js:5]`, `[VERIFICADO: backend/src/controllers/contactController.js:5-29]` |
| `AUD-030` | No existen endpoints `GET` para consultar pedidos ni ventas (ni actualización/cancelación de pedidos); en `saleRoutes.js` las rutas previas están comentadas (previo `E-7`) | `B-ORD`, `B-SAL` | Funcionalidad incompleta | Resuelto (Bloques P2 y P6 — agregados `GET /api/sales`, `GET /api/sales/:id`, `GET /api/orders`, `GET /api/orders/:orderId` y `PATCH /api/orders/:orderId/cancel`) | `[VERIFICADO: backend/src/routes/saleRoutes.js]`, `[VERIFICADO: backend/src/routes/orderRoutes.js]` |
| `AUD-031` | `orderService.confirmOrder` pasa `subtotal` y `totalDiscount` a `Sale.create`, pero `Sale.js` no define esos campos (descartados silenciosamente en modo strict) (previo `E-9`) | `B-ORD`, `B-SAL` | Inconsistencia de schema | Resuelto en Bloque P2 | `[VERIFICADO: backend/src/models/Sale.js:84-120]` — agregados `subtotal`, `totalDiscount` y `change` |
| `AUD-032` | Método de pago `"online"` permitido en `Order.js` pero rechazado en `orderService.createOrder` (`allowedPaymentMethods`) y ausente en `Sale.js` (previo `E-20`) | `B-ORD`, `B-SAL` | Inconsistencia de contrato | Resuelto en Bloque P6 — `"online"` alineado en `Order.js`, `orderService.js` y `Sale.js` | `[VERIFICADO: backend/src/models/Sale.js:106]`, `[VERIFICADO: backend/src/services/orderService.js]` |
| `AUD-033` | `orderService.confirmOrder` crea `Sale` y descuenta stock sin registrar ningún movimiento en `CashRegister` (previo `E-21`; requiere definir regla contable) | `B-ORD`, `B-CASH` | Lógica financiera | Resuelto en Bloque P2 — imputa a caja abierta cuando `payment.method === "cash"` | `[VERIFICADO: backend/src/services/orderService.js]` |
| `AUD-034` | Callejón sin salida en ciclo de vida de `Order`: `createOrder` siempre crea `payment.status: "pending"` y `confirmOrder` exige `"paid"`, pero no existe ningún endpoint ni servicio en el backend para marcar un pedido como `"paid"` | `B-ORD` | Flujo incompleto | Resuelto en Bloque P2 — agregado `PATCH /api/orders/:orderId/payment` (`manager`/`admin`) | `[VERIFICADO: backend/src/routes/orderRoutes.js]`, `[VERIFICADO: backend/src/services/orderService.js]` |
| `AUD-035` | `createOrder` acepta `client` y descuentos por ítem (`discount`/`discountType`) directo de `req.body` sin verificar propiedad (`req.user.id`), existencia de `Client` ni bloquear auto-descuentos hasta 100%; `confirmOrder` acepta `employeeId` del body sin verificar existencia/identidad del `Employee` | `B-ORD` | Riesgo crítico de seguridad / negocio | Resuelto en Bloque P0 | `[VERIFICADO: backend/src/controllers/OrderController.js:6-36]`, `[VERIFICADO: backend/src/services/orderService.js:37-105, 169-185]` — `client` derivado de `req.user.id`, descuentos forzados a `0`, `employeeId` verificado activo |
| `AUD-036` | Generación de `orderNumber`/`invoiceNumber` con `Date.now() + Math.random()*1000` sin manejo de colisión `E11000` (duplicada en `orderService` y `saleService`); 15 líneas de `console.log` comentadas en `orderService.js` | `B-ORD`, `B-SAL` | Robustez / Calidad | Confirmado | `[VERIFICADO: backend/src/services/orderService.js:3-19, 85-99]`, `[VERIFICADO: backend/src/services/saleService.js:6-8]` |
| `AUD-037` | Lógica de vuelto en pagos combinados toma solo el primer pago `cash` y exige `cashAmount > total`, devolviendo `change = 0` cuando efectivo + tarjeta/transferencia superan el total; tampoco contempla sobrepagos no en efectivo ni persiste `change` en `Sale` (previo `E-5`; requiere regla de negocio) | `B-SAL` | Lógica financiera | Resuelto en Bloque P2 — rechaza `nonCashPaid > total`, calcula `change = max(0, totalPaid - total)` y guarda `change` en `Sale` | `[VERIFICADO: backend/src/services/saleService.js]`, `[VERIFICADO: backend/src/models/Sale.js]`, `[VERIFICADO: client/src/features/sales/components/SalesPage.jsx]` |
| `AUD-038` | `createSale` registra en `CashRegister.movements` el `payment.amount` bruto sin restar el `change` entregado en efectivo; al cerrar caja (`closeCashRegister`), produce un faltante artificial equivalente al vuelto (previo `E-6`; requiere regla de negocio) | `B-SAL`, `B-CASH` | Lógica financiera | Resuelto en Bloque P2 — registra efectivo neto (`cash - change`) en `CashRegister.movements` | `[VERIFICADO: backend/src/services/saleService.js]` |
| `AUD-039` | ~250 líneas de implementación anterior comentadas en `SaleController.js` (previo `E-11`) | `B-SAL` | Deuda técnica | Resuelto en Bloque P3 | `[VERIFICADO: backend/src/controllers/SaleController.js:1-54]` |
| `AUD-040` | `createSale` no verifica existencia/estado de `Employee` ni `Client` ni relación con el usuario autenticado; permite pagos con `amount === 0`; `Sale.status` contempla `"cancelled"` sin endpoint de anulación | `B-SAL` | Validación / Funcionalidad | Parcialmente resuelto en Bloque P2 (verifica `Employee` activo, `Client` existente y exige `amount > 0`; anulación diferida por decisión de negocio) | `[VERIFICADO: backend/src/services/saleService.js]` |
| `AUD-041` | `CashRegister` sin índice único parcial para `status: "open"` (carrera en apertura), sin transacción/atomicidad en `addExpense`/`closeCashRegister`, sin trazabilidad de usuario responsable, sin persistir `expectedAmount`/`difference` ni consulta de historial de cajas | `B-CASH` | Concurrencia / Auditoría | Resuelto en Bloque P4 — índice único parcial `status: "open"`, `openedBy`/`closedBy`/`expectedAmount`/`difference`/`closedAt` y `GET /api/cash-registers` | `[VERIFICADO: backend/src/models/CashRegister.js]`, `[VERIFICADO: backend/src/services/cashRegisterService.js]`, `[VERIFICADO: backend/src/routes/cashRegisterRoutes.js]` |
| `AUD-042` | `addExpense` llama `reference.trim()` sin validar tipo `string` (500 si `null`/número); `openCashRegister`/`closeCashRegister` aceptan `""` o `null` como `0` por `Number("") === 0` | `B-CASH` | Validación | Resuelto en Bloque P2 | `[VERIFICADO: backend/src/services/cashRegisterService.js]` |
| `AUD-043` | `calculationService.js` (129 líneas) no es importado ni usado en ningún módulo; `inventoryService.js` duplica la lógica de cálculo (previo `E-10`) | `B-INV` | Código muerto | Resuelto en Bloque P3 — archivo eliminado | `[VERIFICADO: backend/src/services/calculationService.js eliminado]` |
| `AUD-044` | `processProducts` y `decreaseStock` no filtran `isDeleted: false` (permiten operar con productos borrados) ni validan `ObjectId`; ítems repetidos con el mismo `product` ID validan stock por separado en `processProducts` (permite crear `Order` por encima del stock real); `decreaseStock` usa `{ new: true }` deprecado | `B-INV` | Integridad / Validación | Resuelto en Bloque P1 | `[VERIFICADO: backend/src/services/inventoryService.js:32-160, 244-275]` |
| `AUD-045` | `saleService` compara `totalPaid < total` sin redondear `totalPaid` (riesgo de error de coma flotante en pagos con decimales) | `B-INV`, `B-SAL` | Precisión numérica | Resuelto en Bloque P2 | `[VERIFICADO: backend/src/services/saleService.js]` |
| `AUD-046` | `client/index.html` carga Bootstrap 5.3.3 (CSS y JS) desde CDN externo (no declarado en `package.json`) y define `lang="en"` pese a que el contenido está en español | `F-CORE` | Dependencia externa / Accesibilidad | Confirmado | `[VERIFICADO: client/index.html:2, 7-12, 18-22]` |
| `AUD-047` | Variable de entorno frontend `VITE_API_URL` con fallback `http://${window.location.hostname}:5000/api` (no documentada previamente) | `F-CORE` | Configuración | Confirmado | `[VERIFICADO: client/src/config.js:1]` |
| `AUD-048` | `App.jsx` mantiene imports sin uso (`BrowserRouter`, `CartContext`, named `{ React }`), pasa `featuredProducts` mock como prop mientras los hijos importan `productService`, y la ruta `*` renderiza `HomePage` sin `products` ni vista 404 | `F-CORE` | Deuda técnica / Enrutamiento | Parcialmente resuelto en Bloque P3 (imports y props `featuredProducts` eliminados; vista 404 opcional pendiente) | `[VERIFICADO: client/src/App.jsx]` |
| `AUD-049` | Almacenamiento de JWT en `localStorage` (previo `E-4`) resuelto al migrar `AuthProvider` a cookies HTTP-only (`/check-session`, `/logout`) | `F-AUTH` | Seguridad (resuelto) | Resuelto en `6d8a6ba` | `[VERIFICADO: client/auth/AuthProvider.jsx:1-84]` |
| `AUD-050` | `ProtectedRoute` solo valida `isAuthenticated` (y `loading`), sin comprobar roles (`admin`/`manager`/`employee`), permitiendo a un `client` entrar a `/createProduct`, `/productos/editar/:id` y `/ventas` en el cliente (previo `E-16`) | `F-AUTH` | Autorización UI | Resuelto en Bloque P0 | `[VERIFICADO: client/src/features/users/admin/ProtectedRoute.jsx:5-25]`, `[VERIFICADO: client/src/App.jsx:303-337]` |
| `AUD-051` | `client/auth/` reside fuera de `client/src/` mientras `client/src/features/auth/` está vacío; no existe ruta ni pantalla de registro de clientes (`POST /api/users/register` sin UI) | `F-AUTH` | Estructura / Funcionalidad | Parcialmente resuelto en Bloque P5-B (`RegisterPage.jsx` en `/registrarse` conectado a `POST /api/users/register`; `client/auth/` sigue fuera de `src/`) | `[VERIFICADO: client/src/pages/RegisterPage.jsx]`, `[VERIFICADO: client/src/App.jsx]` |
| `AUD-052` | `LoginPage` solo lee `errorData.message` (ignora `{ error }` del middleware central); ruta `/iniciar-sesion` no espera `loading` de `AuthProvider` antes de evaluar redirección | `F-AUTH` | Manejo de errores / UX | Resuelto (Bloques P1 y P3) | `[VERIFICADO: client/src/pages/LoginPage.jsx:35-42]`, `[VERIFICADO: client/src/App.jsx]` |
| `AUD-053` | En `Header.jsx`, links a `/ventas` comentados (sin navegación al POS), carrito oculto para visitantes y ausente en menú móvil, doble navegación al cerrar sesión en desktop (`L298-299`), menú móvil no se cierra al hacer logout (`L480`), y estado/funciones sin uso (`headerHeight`, `scheduleProductsMenuClose`, `openProductsMenu`) | `F-LAYOUT` | UX / Navegación / Calidad | Parcialmente resuelto (Bloques P2 y P3: `/ventas`, logout y variables/efecto ESLint resueltos; decisión sobre carrito móvil pendiente) | `[VERIFICADO: client/src/layouts/Header.jsx]` |
| `AUD-054` | `Footer.jsx` usa `<a href>` (provoca recarga completa de la SPA) y muestra ubicaciones contradictorias ("La Rioja, Argentina" y prefijo WhatsApp `380` vs "Dirección: Av. San Juan 2847, CABA") | `F-LAYOUT` | Navegación / Contenido | Confirmado | `[VERIFICADO: client/src/layouts/Footer.jsx:10, 44, 68-72, 78, 85]` |
| `AUD-055` | `App.jsx` depende de `mockData.js` para inyectar `subcategories` y `shortDescription` sobre categorías de BD (campos inexistentes en `Category.js`/`Product.js`), dejando sin subcategorías a `Outdoor` y `Sofás` del seed; `formatPrice` no valida `NaN`/`undefined` | `F-UTIL`, `F-CORE` | Acoplamiento / Robustez | Parcialmente resuelto en Bloque P3 (`mockData.js` eliminado y `collectionCategories` removido de `HomePage.jsx`, arrancando en `[]` con `shortDescription`/`subcategories` reales desde BD; `formatPrice` pendiente) | `[VERIFICADO: client/src/App.jsx]`, `[VERIFICADO: client/src/pages/HomePage.jsx]`, `[VERIFICADO: client/src/features/products/components/ProductForm.jsx]` |
| `AUD-056` | Integración directa con **Cloudinary** (`cloud_name: dueakzjkm`, `upload_preset: muebleria_unsigned`) hardcodeada en 3 componentes sin variables de entorno ni borrado de imágenes huérfanas; `CatalogPage` no valida tipo MIME `image/*` antes de subir | `F-PROD` | Configuración / Integración externa | Parcialmente resuelto en Bloque P3 (`VITE_CLOUDINARY_*` centralizado en `config.js` y validación MIME en `CatalogPage`; borrado de huérfanas requiere backend firmado) | `[VERIFICADO: client/src/config.js]`, `[VERIFICADO: client/src/features/products/components/CatalogPage.jsx]`, `[VERIFICADO: client/src/features/products/components/ProductForm.jsx]`, `[VERIFICADO: client/src/features/products/components/ProductDetailPage.jsx]` |
| `AUD-057` | Bugs en `ProductForm.jsx`: `brand`/`supplier` sin inputs y no cargados en edición; `price`/`stock === 0` se convierten en `""` y fallan validación requerida (`!formData[field]`); imposible vaciar todas las `features` en edición; dropzone solo drag-and-drop (inusable en móvil); `setError` llamado con 2 args (`L226`) | `F-PROD` | Bugs funcionales / UX | Resuelto en Bloque P1 | `[VERIFICADO: client/src/features/products/components/ProductForm.jsx]` |
| `AUD-058` | `CatalogPage` invoca `onCategoryAdded`/`Updated`/`Deleted`, pero `App.jsx` no los pasa (la barra de categorías y el `Header` no reflejan cambios hasta F5); `CatalogSubCategoryFilters.jsx` es código huérfano y `CatalogPage` no filtra por subcategoría; múltiples `console.log` de debug y 1036 líneas con estilos inline | `F-PROD`, `F-CORE` | Bug funcional / Deuda técnica | Parcialmente resuelto (Bloques P1 y P3: sincronización `CatalogPage` ↔ `App`, actualización inmediata en memoria por `category._id` al renombrar, filtrado por subcategoría y eliminación de `CatalogSubCategoryFilters.jsx` resueltos; refactor visual/logs de `CatalogPage` pendiente) | `[VERIFICADO: client/src/features/products/components/CatalogPage.jsx]`, `[VERIFICADO: client/src/App.jsx]` |
| `AUD-059` | `ProductCard` y `FeaturedSection` referencian `/placeholder.jpg` inexistente en `client/public/`; `ProductDetailPage` y `ProductCard` duplican `formatPrice`; `ProductDetailPage` asume `public_id` Cloudinary sin fallback a `url` y solo lee `data.message` al borrar; `productService` ignora `{ error }`; `CatalogPagination` tiene `useEffect` y prop `productsSectionRef` sin uso | `F-PROD` | Calidad / Manejo de errores | Parcialmente resuelto (Bloques P1 y P3: `{ message }`/`{ error }` y fallback a `url` en Cloudinary resueltos; `/placeholder.jpg` y `formatPrice` duplicado pendientes) | `[VERIFICADO: client/src/config.js]`, `[VERIFICADO: client/src/features/products/components/ProductDetailPage.jsx]` |
| `AUD-060` | Carrito en estado prototipo: `CartPage.jsx` renderiza 3 párrafos de `Lorem ipsum`, carece de checkout/conexión a `/api/orders` y de botón vaciar; `CartItem.jsx:34` accede a `item.images[0].url` sin guarda (crash si falta imagen); `CartProvider` agrega con `quantity: 1` sin validar `stock > 0` ni revalida precios/stock contra la API | `F-CART` | Funcionalidad incompleta / Robustez | Resuelto en Bloque P2 — `Lorem ipsum` eliminado, checkout conectado a `POST /api/orders` + WhatsApp, vaciar carrito, guarda de imagen y validación `stock > 0` | `[VERIFICADO: client/src/features/cart/CartPage.jsx]`, `[VERIFICADO: client/src/features/cart/CartItem.jsx]`, `[VERIFICADO: client/src/context/CartProvider.jsx]` |
| `AUD-061` | `SalesPage.jsx` hardcodea `http://localhost:5000` en 4 `fetch` ignorando `API_BASE_URL` (previo `E-13`) y replica el bug de cálculo de vuelto con pagos combinados (previo `E-5`) | `F-SALE` | Configuración / Lógica financiera | Resuelto (Bloques P1 y P2) | `[VERIFICADO: client/src/features/sales/components/SalesPage.jsx]` |
| `AUD-062` | `SalesPage.jsx` no chequea `res.ok` al cargar productos/empleados/clientes (crash con `TypeError` ante `401`/`403`), lee `err.message` al confirmar venta ignorando `{ error }` del middleware central (oculta mensajes como "No hay una caja abierta"), no limita `updateQuantity` contra `stock`, usa `alert()`, y no existe UI de gestión de `CashRegister` en el frontend | `F-SALE` | Robustez / Funcionalidad incompleta | Resuelto (Bloques P1 y P2) — integrado panel de `CashRegister` en `/ventas` | `[VERIFICADO: client/src/features/sales/components/SalesPage.jsx]`, `[VERIFICADO: client/src/services/cashRegisterService.js]` |
| `AUD-063` | `categoryService.handleResponse` llama `response.json()` sin protegerse ante respuestas vacías o no-JSON | `F-CAT` | Robustez menor | Resuelto en Bloque P1 | `[VERIFICADO: client/src/services/categoryService.js:4-20]` |
| `AUD-064` | `HomePage.jsx` usa URL externa de Canva para el hero (`wrfefas.my.canva.site`), referencia `featuredProduct?.imagenUrl` inexistente en productos reales de MongoDB (residuo `E-22`), y compara `product.category === category.name` de forma case-sensitive | `F-PAGES` | Dependencia externa / Inconsistencia | Parcialmente resuelto en Bloque P3 (`images?.[0]?.url` y comparación case-insensitive corregidos; imagen hero Canva opcional pendiente) | `[VERIFICADO: client/src/pages/HomePage.jsx:117-140]` |
| `AUD-065` | `AboutPage.jsx` importa `Footer` sin uso; `ContactPage.jsx` coincide con el backend (`{ name, message }`, cerrando `AUD-029`), pero no solicita email ni teléfono del remitente para poder responderle por correo | `F-PAGES` | UX / Calidad | Confirmado | `[VERIFICADO: client/src/pages/AboutPage.jsx:2]`, `[VERIFICADO: client/src/pages/ContactPage.jsx:8-11, 85-106]` |
| `AUD-066` | `HeroSection.jsx` usa `<a href="/productos">` (recarga completa SPA); `FeaturedSection` y `CollectionsSection` dependen del JS de Bootstrap por CDN (`data-bs-*`); `isNewCategory` en `CollectionsSection` nunca recibe `createdAt` real de BD porque `App.jsx` no lo copia al fusionar categorías | `F-HOME`, `F-CORE` | Dependencia externa / Bug menor | Parcialmente resuelto en Bloque P1 (`createdAt` copiado en `App.jsx`; `<a href>` y CDN pendientes) | `[VERIFICADO: client/src/App.jsx:206]` |
| `AUD-067` | `client/src/App.css` (184 líneas de plantilla Vite) no se importa en ningún archivo; `variables.css` duplica `:root` y `body` sobrescribiéndolos; todos los CSS son globales y conviven con Bootstrap 5.3.3 por CDN | `F-STYLE` | Código muerto / Mantenibilidad CSS | Parcialmente resuelto en Bloque P3 (`client/src/App.css` eliminado; CSS global y `variables.css` documentados) | `[VERIFICADO: client/src/App.css eliminado]` |
| `AUD-068` | 10 directorios vacíos planificados con `.gitkeep` en `client/src/` (`assets`, `components/common`, `components/ui`, `features/auth/{components,hooks}`, `features/dashboard/components`, `features/inventory`, `features/stock`, `features/users/{clients,employee}`) sin implementación | `F-EMPTY` | Estructura / Alcance real | Parcialmente resuelto (Bloques P5-A y P5-B: implementados `features/dashboard/components` y `features/users/clients`; quedan 8 directorios vacíos) | `[VERIFICADO: client/src/features/dashboard/components/StaffPanelPage.jsx]`, `[VERIFICADO: client/src/features/users/clients/ClientAccountPage.jsx]` |
| `AUD-069` | Desalineación estructural Front↔Back: 26/42 endpoints del backend carecen de UI (incluyendo 0/2 de `/api/orders` y 0/4 de `/api/cash-registers` necesarios para operar `/ventas`); seed/Home usan 5 categorías mientras `mockData`/`ProductForm` fallback usan 3 (previo `E-19`) | `F-EMPTY`, `F-CORE` | Integración / Completitud | Resuelto en lo operativo (Bloques P2, P3, P5-A, P5-B y P5-C: `46/52` endpoints conectados — quedan solo 6 endpoints auxiliares de detalle individual / `profile` / `restore`) | `[VERIFICADO: client/src/features/dashboard/components/StaffPanelPage.jsx]`, `[VERIFICADO: client/src/features/users/clients/ClientAccountPage.jsx]` |
| `AUD-070` | Comentario estilo JS (`//carrito nuevo a revisar`) en `client/src/styles/header.css:762` provoca error de sintaxis en `lightningcss` y rompe `npm run build` (`vite build`) | `F-STYLE` | Bug de build | Resuelto en Bloque P0 | `[VERIFICADO: client/src/styles/header.css:762]`, `[VERIFICADO: npm run build en client/ → OK]` |

---

## Historial de avance

| Fecha | Lote / Evento | Acción |
|---|---|---|
| 2026-12-04 | Pre-Fase 1 | Limpieza de historial Git (`backend/.env` y `backend/node_modules`) verificada en las 4 ramas remotas (`Changes`, `main`, `dev`, `features/front`). |
| 2026-12-04 | Pre-Fase 1 | Corrección aprobada del Login (I.1) en 4 archivos del frontend; prueba manual OK por el usuario y `npx eslint` sin errores ni warnings. |
| 2026-12-04 | Lote 1 | Auditoría completada de `B-CFG`, `B-AUTH` y `B-LOG`; creación inicial de `docs/audit/AUDIT_LOG.md`. |
| 2026-12-04 | Pre-Lote 2 | Commit `6d8a6ba` con el fix del Login (4 archivos del frontend) y eliminación autorizada de `.chenille_tmp_backup`. |
| 2026-12-04 | Lote 2 | Auditoría completada de `B-PROD`, `B-CLI`, `B-EMP` y `B-CONT` (14 archivos); actualización de `docs/audit/AUDIT_LOG.md` (7/23 módulos). |
| 2026-12-04 | Lote 3 | Auditoría completada de `B-ORD`, `B-SAL`, `B-CASH` y `B-INV` (14 archivos — 100% del backend cubierto); actualización de `docs/audit/AUDIT_LOG.md` (11/23 módulos). |
| 2026-12-04 | Lote 4 | Auditoría completada de `F-CORE`, `F-AUTH`, `F-LAYOUT` y `F-UTIL`; actualización de `docs/audit/AUDIT_LOG.md` (15/23 módulos). |
| 2026-12-04 | Lote 5 | Auditoría completada de `F-PROD`, `F-CART`, `F-SALE`, `F-CAT`, `F-PAGES` y `F-HOME` (19 archivos); actualización de `docs/audit/AUDIT_LOG.md` (21/23 módulos). |
| 2026-12-04 | Lote 6 | Auditoría completada de `F-STYLE`, `F-EMPTY` y matriz cruzada Front↔Back; cierre de Fase 1 en `docs/audit/AUDIT_LOG.md` (**23/23 módulos revisados**, 70 hallazgos `AUD-001`–`AUD-069` + `AUD-021b`). |
| 2026-12-04 | Fases 2–4 | Creados `docs/AI_CONTEXT.md`, `AGENTS.md` y `docs/AI_HANDOFF.md`; actualizado `README_FRONTEND.md` y eliminado `client/README.md`. Commiteado en `c74f3da`. |
| 2026-12-04 | Bloque P0 | Remediados `AUD-001`, `AUD-006`, `AUD-019`, `AUD-020` (`ProductController`), `AUD-025`, `AUD-035`, `AUD-050` y `AUD-070` (`header.css:762`). Verificados `node --check`, carga de módulos con casing exacto, `npx eslint` y `npm run build` en `client/`. Commiteado en `3390ddc`. |
| 2026-12-06 | Bloque P1 | Remediados `AUD-002`, `AUD-018`, `AUD-020` (cierre en `CategoryController`), `AUD-044`, `AUD-057`, `AUD-063` y avance parcial de `AUD-052`, `AUD-058`, `AUD-059`, `AUD-061`, `AUD-062` y `AUD-066`. Commiteado en `7f52885`. |
| 2026-12-08 | Bloque P2 | Remediados `AUD-031`, `AUD-033`, `AUD-034`, `AUD-037`, `AUD-038`, `AUD-042`, `AUD-045`, `AUD-060`, cierre de `AUD-061`/`AUD-062`, aislamiento CSS de `/ventas` (`SalesPage.css`) y avance parcial de `AUD-030`, `AUD-040`, `AUD-053` y `AUD-069`. Commiteado en `9fae801`. |
| 2026-12-10 | Bloque P3 | Migración completa de `Product.category` (`ObjectId` ref `Category`) y `Product.subcategory` (`ObjectId` hacia subdocumentos `Category.subcategories[{ _id, name }]`), `Category.shortDescription`, bloqueo `409` en categoría/subcategoría con productos activos y migración aplicada + verificada en Atlas (`AUD-021b`); eliminación de `mockData.js` y `collectionCategories` arrancando en `[]` (`AUD-055`); filtrado por categoría/subcategoría por `_id`, filas editables en modales y sincronización inmediata en memoria (`AUD-058`); eliminación de código muerto (`calculationService.js`, `App.css`, `CatalogSubCategoryFilters.jsx`, comentarios en `SaleController`/`saleRoutes`); Cloudinary con `VITE_CLOUDINARY_*` (`AUD-056`); 20 tests unitarios en `backend/test/` (`npm test`, 20/20 OK) y pruebas manuales OK del usuario. Commiteado en `a30d9d1`, `6ab0a88` y `1fe358a`. |
| 2026-12-10 | Bloque P4 | Endurecimiento backend validado manualmente: jerarquía estricta `admin > manager > employee > client` (`roleHierarchy.js`) en `UserController` y `EmployeeController` (`AUD-010`, `AUD-026`), revocación inmediata en `protect` (`AUD-007`), `User` `email` lowercase + min 8 chars + `GET/POST /api/users` + `PATCH /:id/role` + logout sin `protect` (`AUD-008`–`AUD-015`), `ClientController.getClientById` para staff (`AUD-022`), `Employee` para todo el staff + `notes` (`AUD-026`–`AUD-028`), fail-fast env en `server.js` (`AUD-004`), índice único parcial + trazabilidad + `GET /api/cash-registers` (`AUD-041`), y 30 tests unitarios OK (`npm test`). Commiteado en `26cde42`. |
| 2026-12-10 | Bloque P5-A | Implementado Panel de Gestión Staff `/gestion` (`StaffPanelPage.jsx` + `StaffPanelPage.css` con prefijo aislado `panel-*`) para `manager`/`admin` con 3 solapas (Pedidos web con aprobación/rechazo de pago y confirmación seleccionando empleado activo, Historial de Ventas con KPIs e Historial de Cajas con arqueo y movimientos desplegables), servicios `orderService.js`, `saleService.js` y `getCashRegisters()` en `cashRegisterService.js`, ruta protegida en `App.jsx` y botón **Gestión** en `Header.jsx` (`AUD-068`, `AUD-069` parcial — `26/51` endpoints conectados). Verificados `npx eslint`, `npm run build` (`vite build`) y pruebas manuales OK del usuario. Commiteado en `01f6a29`. |
| 2026-12-10 | Bloque P5-B | Implementado Portal de Cliente: `GET /api/clients/me` + tests en backend (`31/31` OK), `clientService.js`, `RegisterPage.jsx` (`/registrarse` con auto-login), `ClientAccountPage.jsx` + `ClientAccountPage.css` (`/mi-cuenta` con perfil `Client` y "Mis pedidos"), botón **Mi cuenta** en `Header.jsx`, enlace de registro en `LoginPage.jsx` y guía de perfil/pedidos en `CartPage.jsx` (`AUD-051`, `AUD-068`, `AUD-069` parcial — `30/52` endpoints conectados). Verificados `npm test`, `npx eslint`, `npm run build` y pruebas manuales OK del usuario. Commiteado en `fa3241a`. |
| 2026-12-10 | Bloque P5-C | Implementado ABM Staff en `/gestion`: servicios `userService.js`, `employeeService.js` y extensión de `clientService.js`; solapas modulares `UsersManagementTab.jsx`, `EmployeesManagementTab.jsx` y `ClientsManagementTab.jsx` integradas en `StaffPanelPage.jsx` + `StaffPanelPage.css` respetando jerarquía RBAC (`46/52` endpoints conectados, `AUD-069`). Verificados `npx eslint`, `npm run build` (`vite build`) y pruebas manuales OK del usuario. Commiteado en `0c8398d`. |
| 2026-12-14 | Bloque P6 | Implementados pagos web seguros (`AUD-030`, `AUD-032` cerrados): Mercado Pago Checkout Pro con `fetch`/`node:crypto` nativos (`/api/payments/mercadopago/{preference,webhook,sync/:orderId}` con firma HMAC-SHA256 fail-closed, anti-replay, re-consulta API, validación de moneda/monto e índice único parcial en `Order.payment.providerPaymentId`), datos bancarios por `.env` (`GET /api/payments/bank-info`), comprobantes de transferencia con validación estricta de URL Cloudinary (`POST /api/orders/:orderId/transfer-receipt`), cancelación (`PATCH /api/orders/:orderId/cancel`), límite de pedidos pendientes por cliente (`429`), `TransferReceiptPanel.jsx`, aviso sutil > 24 hs en `/carrito` y `/mi-cuenta` y controles de revisión/sync/cancelación en `/gestion`. Verificados `npm test` (`39/39`), `npx eslint` y `npm run build` (pendiente prueba manual en vivo con Sandbox de Mercado Pago / Atlas). |
