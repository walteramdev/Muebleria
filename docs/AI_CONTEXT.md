# Contexto Técnico — Proyecto Chenille (`Muebleria`)

- **Última revisión:** 2026-12-04
- **Rama y commit base verificados:** `Changes` · `6d8a6ba`
- **Fuente de hallazgos y estado de auditoría:** [docs/audit/AUDIT_LOG.md](./audit/AUDIT_LOG.md)
- **Detalle específico del frontend:** [README_FRONTEND.md](../README_FRONTEND.md)

> Este documento describe el **estado real del código** (no el estado deseado). Cada afirmación técnica relevante lleva su etiqueta de certeza (`[VERIFICADO: ruta:línea]`, `[INFERIDO]` o `[PENDIENTE DE CONFIRMAR]`).

---

## 1. Visión general del proyecto

**Chenille** es una aplicación MERN para una mueblería con dos canales planificados:

1. **Tienda web (e-commerce):** Home inmersivo, catálogo público conectado a `/api/products` y `/api/categories`, ficha de detalle, consultas por WhatsApp/formulario de contacto, carrito conectado a `POST /api/orders` + consulta por WhatsApp y gestión de productos/categorías para `admin`/`manager` `[VERIFICADO: client/src/App.jsx, client/src/features/products/components/CatalogPage.jsx, client/src/features/cart/CartPage.jsx]`.
2. **Punto de venta presencial (POS):** Vista `/ventas` (`SalesPage.jsx`, accesible desde `Header` para `employee`/`manager`/`admin`) conectada a `POST /api/sales` y con panel integrado de gestión de `CashRegister` (abrir, registrar gastos y cerrar caja con arqueo para `manager`/`admin`) `[VERIFICADO: client/src/features/sales/components/SalesPage.jsx, client/src/services/cashRegisterService.js, client/src/layouts/Header.jsx]`.

---

## 2. Estructura real del repositorio

No existe `package.json` en la raíz; `backend/` y `client/` se gestionan de forma independiente `[VERIFICADO]`.

- `backend/` — API REST Express + Mongoose:
  - Punto de entrada real: `backend/server.js` `[VERIFICADO: backend/package.json:8-9]` *(nota: `package.json:5` declara `"main": "index.js"`, archivo inexistente — `AUD-003`)*.
  - Capas bajo `backend/src/`: `config/` (1), `models/` (8), `controllers/` (10), `routes/` (10), `services/` (6), `middleware/` (3), `utils/` (1) `[VERIFICADO]`.
- `client/` — SPA React + Vite:
  - Punto de entrada: `client/index.html:17` → `client/src/main.jsx` → `client/src/App.jsx` `[VERIFICADO]`.
  - Autenticación cliente ubicada **fuera de `src/`**: `client/auth/AuthContext.js` y `client/auth/AuthProvider.jsx` `[VERIFICADO]`.
  - Bajo `client/src/`: `components/home/`, `context/`, `features/` (`cart`, `dashboard`, `products`, `sales`, `users/admin`, `users/clients`), `layouts/`, `pages/`, `services/`, `styles/`, `utils/`.
  - **8 directorios vacíos planificados (`.gitkeep`) sin implementar:** `assets`, `components/common`, `components/ui`, `features/auth/{components,hooks}`, `features/inventory`, `features/stock`, `features/users/employee` `[VERIFICADO: AUD-068]`.
- `docs/` — Documentación de auditoría y contexto técnico (`docs/audit/AUDIT_LOG.md`, `docs/AI_CONTEXT.md`).

---

## 3. Stack y versiones (declarado vs. instalado)

| Componente | Paquete | Declarado (`package.json`) | Instalado (`node_modules/*/package.json`) | Evidencia |
|---|---|---|---|---|
| Runtime | Node.js | sin `engines` declarado | `v24.21.0` (entorno local) | `[VERIFICADO: node --version]` |
| Backend HTTP | `express` | `^5.2.1` | `5.2.1` | `[VERIFICADO: backend/package.json:19]` |
| ODM | `mongoose` | `^9.3.3` | `9.10.1` | `[VERIFICADO: backend/package.json:21]` |
| Auth / Crypto | `jsonwebtoken` / `bcrypt` | `^9.0.3` / `^6.0.0` | `9.0.3` / `6.0.0` | `[VERIFICADO: backend/package.json:15, 20]` |
| Otros backend | `cookie-parser`, `cors`, `dotenv`, `nodemailer`, `nodemon` (dev) | `^1.4.7`, `^2.8.6`, `^17.4.0`, `^9.0.1`, `^3.1.14` | ver `backend/package-lock.json` | `[VERIFICADO: backend/package.json:16-25]` |
| Frontend UI | `react` / `react-dom` | `^19.2.4` / `^19.2.4` | `19.2.4` / `19.2.4` | `[VERIFICADO: client/package.json:14-15]` |
| Routing SPA | `react-router-dom` | `^7.13.2` | `7.18.4` | `[VERIFICADO: client/package.json:16]` |
| Scroll suave | `lenis` | `^1.3.23` | ver `client/package-lock.json` | `[VERIFICADO: client/package.json:13]` |
| Bundler / Lint | `vite`, `eslint` | `^8.0.10`, `^9.39.4` | `vite 8.3.5` | `[VERIFICADO: client/package.json:23, 27]` |
| CDN externo | Bootstrap 5.3.3 (CSS + JS) | no en `package.json` | cargado desde `cdn.jsdelivr.net` | `[VERIFICADO: client/index.html:7-12, 18-22]` |

---

## 4. Servicios externos y variables de entorno

### Servicios externos identificados

1. **MongoDB Atlas (datos de desarrollo):** conexión vía `mongoose.connect(process.env.DB_URI)` `[VERIFICADO: backend/src/config/db.js:5]`; entorno Atlas confirmado por el usuario (requiere Replica Set para transacciones multi-documento usadas en `orderService` y `saleService`, lo cual Atlas soporta por defecto `[INFERIDO]`).
2. **Gmail / SMTP (`nodemailer`):** usado en `POST /api/contact/send` con `service: "gmail"` `[VERIFICADO: backend/src/controllers/contactController.js:16-22]`.
3. **Cloudinary:** integración directa desde el frontend con `cloud_name: dueakzjkm` y `upload_preset: muebleria_unsigned` hardcodeados para subir imágenes de productos/categorías y servir miniaturas optimizadas `[VERIFICADO: CatalogPage.jsx:85-95, ProductForm.jsx:81-93, ProductDetailPage.jsx:49-60]`.
4. **CDN jsDelivr (Bootstrap 5.3.3):** estilos base y JS de carruseles (`data-bs-*` en `FeaturedSection` y `CollectionsSection`) `[VERIFICADO: client/index.html:7-22]`.
5. **Recursos externos de imágenes:** Unsplash y Pexels para fondos/seed, más una URL externa de Canva en el hero (`HomePage.jsx:29`, `AUD-064`) `[VERIFICADO]`.

### Variables de entorno (solo nombres y propósito — nunca valores)

| Ubicación | Variable | Uso verificado en código |
|---|---|---|
| `backend/.env` (ignorado por Git) | `PORT` | Puerto HTTP de Express (default `5000`) `[VERIFICADO: backend/server.js:21]` |
| `backend/.env` | `DB_URI` | URI de conexión a MongoDB `[VERIFICADO: backend/src/config/db.js:5]` |
| `backend/.env` | `JWT_SECRET` | Secreto de firma/verificación de JWT `[VERIFICADO: UserController.js:107, authMiddleware.js:13]` |
| `backend/.env` | `NODE_ENV` | Activa `secure: true` en cookie `authToken` y modo estricto de CORS cuando es `"production"` `[VERIFICADO: UserController.js:114, 149, backend/server.js:76]` |
| `backend/.env` | `CORS_ORIGINS` | Lista opcional de orígenes CORS permitidos separados por coma (obligatoria en producción; en desarrollo sin definir permite `localhost` y LAN privada) `[VERIFICADO: backend/server.js:27-88]` |
| `backend/.env` | `EMAIL_USER` | Cuenta Gmail remitente y destinataria del formulario de contacto `[VERIFICADO: contactController.js:11, 19, 25-26]` |
| `backend/.env` | `EMAIL_PASS` | Contraseña/App Password de Gmail para Nodemailer `[VERIFICADO: contactController.js:11, 20]` |
| `backend/.env` | `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`, `MP_USE_SANDBOX`, `MP_ALLOW_UNSIGNED_WEBHOOKS` | Integración Mercado Pago Checkout Pro, verificación HMAC-SHA256 de webhooks y modo sandbox `[VERIFICADO: paymentService.js]` |
| `backend/.env` | `BACKEND_PUBLIC_URL`, `FRONTEND_URL` | URLs públicas para `notification_url` y `back_urls` de Mercado Pago `[VERIFICADO: paymentService.js]` |
| `backend/.env` | `BANK_NAME`, `BANK_ACCOUNT_HOLDER`, `BANK_ALIAS`, `BANK_CBU`, `BANK_CUIT`, `WHATSAPP_NUMBER` | Datos públicos no sensibles de transferencia bancaria y WhatsApp expuestos en `GET /api/payments/bank-info` `[VERIFICADO: paymentService.js]` |
| `backend/.env` | `MAX_PENDING_ORDERS_PER_CLIENT`, `CLOUDINARY_CLOUD_NAME` | Límite de pedidos `pending` simultáneos por cliente (default `5`) y cloud autorizado para URLs de comprobantes `[VERIFICADO: orderService.js]` |
| Frontend (Vite) | `VITE_API_URL` | Base URL de la API (fallback: `http://${window.location.hostname}:5000/api`) `[VERIFICADO: client/src/config.js:1-2]` |
| Frontend (Vite) | `VITE_CLOUDINARY_CLOUD_NAME` | Nombre de cuenta Cloudinary para uploads y URLs optimizadas (fallback actual para dev local) `[VERIFICADO: client/src/config.js:4-5]` |
| Frontend (Vite) | `VITE_CLOUDINARY_UPLOAD_PRESET` | Preset unsigned de Cloudinary (fallback actual para dev local) `[VERIFICADO: client/src/config.js:7-8]` |

---

## 5. Modelo de datos y relaciones (`backend/src/models/`)

| Modelo | Campos clave | Relaciones | Soft Delete |
|---|---|---|---|
| `User` | `username` (unique), `email` (unique, `lowercase: true`), `password` (`select: false`), `role` (`client`/`employee`/`manager`/`admin`), `isActive` | Raíz 1:1 de `Client` y `Employee` | Sí (`isDeleted`, `deletedAt`) `[VERIFICADO: User.js:3-40]` |
| `Client` | `user` (ref `User`, unique), `nationalId` (unique, 4–9), `firstName`, `lastName`, `phone`, `address`, `notes`, `status` (`active`/`inactive`/`blocked`/`suspended`) | `→ User`, `← Order`, `← Sale` | Sí `[VERIFICADO: Client.js:3-61]` |
| `Employee` | `user` (ref `User`, unique), `nationalId` (unique), `firstName`, `lastName`, `phone`, `address`, `notes`, `maritalStatus`, `status` (`active`/`inactive`/`suspended`) | `→ User`, `← Sale` | Sí `[VERIFICADO: Employee.js:3-49]` |
| `Category` | `name` (unique), `shortDescription`, `subcategories[{ _id, name }]`, `image` | Referenciada por `Product.category` y `Product.subcategory` (`ObjectId`) | Sí `[VERIFICADO: Category.js:3-45]` |
| `Product` | `barcode` (unique), `name`, `shortDescription`, `description`, `price`, `stock`, `brand`, `supplier`, `category` (`ObjectId` ref `Category`), `subcategory` (`ObjectId` subdocumento de `Category.subcategories`), `features` (20 claves opcionales, 2 con tilde), `images[]` (`{ url, public_id }`, mínimo 1) | `→ Category`, `← Order.products[]`, `← Sale.products[]` | Sí `[VERIFICADO: Product.js:3-102]` *(script de migración en `backend/scripts/migrateProductCategories.js`)* |
| `Order` | `orderNumber` (unique), `client` (ref `Client`), `sale` (ref `Sale`?), `products[]` (snapshot), `subtotal`, `totalDiscount`, `total`, `status` (`pending`/`confirmed`/`preparing`/`ready`/`cancelled`/`delivered`), `payment` (`method`, `status`, `amount`, `provider`, `preferenceId`, `providerPaymentId` índice único parcial, `providerStatus`, `paidAt`, `needsReview`, `receiptUrl`/`receiptPublicId`/`receiptReference`/`receiptUploadedAt`) | `→ Client`, `→ Sale`, `→ Product` | No `[VERIFICADO: Order.js:3-185]` |
| `Sale` | `invoiceNumber` (unique), `client` (ref `Client`?), `employee` (ref `Employee`), `order` (ref `Order`?), `products[]` (snapshot), `subtotal`, `totalDiscount`, `total`, `payments[]` (`cash`/`card`/`transfer`/`online`), `change`, `status` (`completed`/`cancelled`) | `→ Client`, `→ Employee`, `→ Order`, `→ Product` | No `[VERIFICADO: Sale.js:3-134]` |
| `CashRegister` | `date`, `openingAmount`, `closingAmount`, `expectedAmount`, `difference`, `openedBy`, `closedBy`, `closedAt`, `status` (`open`/`closed`, índice único parcial para `"open"`), `movements[]` (`type: sale|expense`, `amount`, `method`, `reference`, `createdAt`) | `→ User` (`openedBy`/`closedBy`), vinculada a ventas por `reference: invoiceNumber` | No `[VERIFICADO: CashRegister.js:3-99]` |

**Seed automático al iniciar el backend:** `backend/server.js:40-85` inserta 5 categorías (`Outdoor`, `Living`, `Sofás`, `Comedor`, `Dormitorio`) si `Category.countDocuments() === 0` `[VERIFICADO]`.

---

## 6. Referencia de API y cobertura real en Frontend (58 endpoints)

**Autenticación:** `protect` (`backend/src/middleware/authMiddleware.js:4-34`) verifica el JWT desde cookie `authToken` o header `Authorization: Bearer ...` y valida en MongoDB que el usuario siga activo y no borrado (revocación inmediata, `AUD-007` resuelto), hidratando `req.user` con `{ id, username, email, role }`. `authorizeRoles(...roles)` valida el rol y `backend/src/utils/roleHierarchy.js` aplica jerarquía estricta (`admin > manager > employee > client`).
**Formato de error:** unificado en Bloque P1 — el middleware central (`server.js:171`), `CategoryController` y `contactController` responden `{ message, error: message }` para compatibilidad con todos los consumidores (`AUD-002` resuelto).

| Recurso | Método y ruta | Protección | Consumido por Frontend | Notas clave |
|---|---|---|---|---|
| **Users** | `POST /api/users/register` | Pública | **Sí (`RegisterPage.jsx`)** | Fuerza `role: "client"`, `email` en minúsculas y contraseña mínima de 8 caracteres |
| | `POST /api/users/login` | Pública | Sí (`LoginPage.jsx`) | Emite cookie HTTP-only `authToken` + `{ message, user }` (incluye `email` en JWT) |
| | `POST /api/users/logout` | Pública | Sí (`AuthProvider.jsx`) | Limpia cookie incluso si el token expiró (`AUD-012` resuelto) |
| | `GET /api/users/check-session` | `protect` | Sí (`AuthProvider.jsx`) | Devuelve `{ user: req.user }` con `email` y rol frescos de BD (`AUD-007`, `AUD-015`) |
| | `GET /api/users/profile` | `protect` | No | Devuelve `req.user` |
| | `GET /api/users` | `protect`, `manager`/`admin` | **Sí (`UsersManagementTab.jsx`)** | `admin` ve todos; `manager` solo `client`/`employee` (`AUD-011`) |
| | `POST /api/users` | `protect`, `manager`/`admin` | **Sí (`UsersManagementTab.jsx`)** | Alta controlada por jerarquía (`manager` solo `client`/`employee`; `admin` todos — `AUD-011`) |
| | `PUT /api/users/:id` | `protect`, `manager`/`admin` | **Sí (`UsersManagementTab.jsx`)** | Jerarquía estricta (`manager` no edita `manager`/`admin` — `AUD-010`) |
| | `PATCH /api/users/:id/role` | `protect`, `admin` | **Sí (`UsersManagementTab.jsx`)** | Cambio de rol (impide auto-cambio — `AUD-011`) |
| | `DELETE /api/users/:id` | `protect`, `manager`/`admin` | **Sí (`UsersManagementTab.jsx`)** | Soft delete + `isActive: false`, jerarquía estricta e impide auto-eliminación (`AUD-010`) |
| | `PATCH /api/users/:id/restore` | `protect`, `admin` | No | Restaura soft delete + `isActive: true` |
| **Products** | `GET /api/products` | Pública | Sí (`HomePage`, `CatalogPage`, `SalesPage`) | Sin paginación (`AUD-021`) |
| | `GET /api/products/:id` | Pública | Sí (`ProductDetailPage`, `ProductForm`) | Valida `ObjectId` y filtra `isDeleted: false` (`AUD-018` resuelto) |
| | `POST /api/products` | `protect`, `manager`/`admin` | Sí (`ProductForm.jsx`) | Whitelist de campos del schema (`AUD-020` resuelto) |
| | `PUT /api/products/:id` | `protect`, `manager`/`admin` | Sí (`ProductForm.jsx`) | Whitelist de campos, filtra `isDeleted: false` (`AUD-020` resuelto) |
| | `DELETE /api/products/:id` | `protect`, `manager`/`admin` | Sí (`ProductDetailPage.jsx`) | Soft delete |
| **Categories** | `GET /api/categories` | Pública | Sí (`App`, `CatalogPage`, `ProductForm`) | Filtra `isDeleted: { $ne: true }` |
| | `POST /api/categories` | `protect`, `manager`/`admin` | Sí (`CatalogPage.jsx`) | Reactiva si existía soft-deleted |
| | `PUT /api/categories/:id` | `protect`, `manager`/`admin` | Sí (`CatalogPage.jsx`) | No actualiza `Product.category` (`AUD-021b`) |
| | `DELETE /api/categories/:id` | `protect`, `manager`/`admin` | Sí (`CatalogPage.jsx`) | Soft delete |
| **Clients** | `GET /api/clients` | `protect`, `employee`/`manager`/`admin` | Sí (`SalesPage.jsx`) | Populate `user` (`username`, `email`) |
| | `GET /api/clients/me` | `protect` | **Sí (`ClientAccountPage.jsx`, `CartPage.jsx`)** | Devuelve `{ message, client: client \|\| null }` del usuario autenticado |
| | `GET /api/clients/:id` | `protect` | No | Autoriza `employee`/`manager`/`admin` o dueño (`AUD-022` resuelto) |
| | `POST /api/clients` | `protect` | **Sí (`ClientAccountPage.jsx`)** | Vincula a `req.user.id` |
| | `PUT /api/clients/:id/profile` | `protect` | **Sí (`ClientAccountPage.jsx`)** | Solo dueño; rechaza campos extra con 403 |
| | `PUT /api/clients/:id/administrative` | `protect`, `manager`/`admin` | **Sí (`ClientsManagementTab.jsx`)** | Whitelist incluye `nationalId`, `notes` |
| | `DELETE /api/clients/:id` | `protect`, `manager`/`admin` | **Sí (`ClientsManagementTab.jsx`)** | Soft delete |
| | `PUT /api/clients/:id/{activate,deactivate,suspend}` | `protect`, `manager`/`admin` | **Sí (`ClientsManagementTab.jsx`)** | 3 endpoints; falta `"blocked"` (`AUD-023`) |
| **Employees** | `GET /` | `protect`, `employee`/`manager`/`admin` | Sí (`SalesPage.jsx`, `StaffPanelPage.jsx`) | Protegida en Bloque P0 (`AUD-025` resuelto) |
| | `GET /:id` | `protect`, `manager`/`admin` | No | Protegida en Bloque P0 (`AUD-025` resuelto) |
| | `POST /`, `PUT /:id`, `DELETE /:id`, `PUT /:id/{activate,deactivate,suspend}` | `protect`, `manager`/`admin` | **Sí (`EmployeesManagementTab.jsx`)** | Protegidas en Bloque P0 y jerarquía RBAC P4 (`AUD-025`, `AUD-026`) |
| **Orders** | `GET /api/orders` | `protect`, `client`/`manager`/`admin` | **Sí (`StaffPanelPage.jsx`, `ClientAccountPage.jsx`)** | `manager`/`admin` ven todos; `client` solo los propios (`AUD-030` parcial) |
| | `GET /api/orders/:orderId` | `protect`, `client`/`manager`/`admin` | No *(helper listo en `orderService.js`)* | Valida propiedad si es `client` |
| | `POST /api/orders` | `protect`, `client` | **Sí (`CartPage.jsx`)** | No descuenta stock; deriva `client` desde `req.user.id` (activo) y bloquea descuentos del body (`AUD-035`, `AUD-060`) |
| | `PATCH /api/orders/:orderId/payment` | `protect`, `manager`/`admin` | **Sí (`StaffPanelPage.jsx`)** | Aprobación/actualización manual de `payment.status` (`paid`/`failed`/`refunded`, `AUD-034`) |
| | `POST /api/orders/:orderId/confirm` | `protect`, `manager`/`admin` | **Sí (`StaffPanelPage.jsx`)** | Transacción: verifica `Employee` activo, exige `payment.status === "paid"`, e imputa a caja abierta si `payment.method === "cash"` (`AUD-033`) |
| | `POST /api/orders/:orderId/transfer-receipt` | `protect`, `client` | **Sí (`TransferReceiptPanel.jsx`)** | Adjunta referencia y/o comprobante Cloudinary validado estrictamente; nunca marca `paid` automáticamente |
| | `PATCH /api/orders/:orderId/cancel` | `protect`, `client`/`manager`/`admin` | **Sí (`ClientAccountPage.jsx`, `StaffPanelPage.jsx`)** | Cancela pedidos pendientes (impide al cliente cancelar si ya está `paid`) |
| **Payments** | `GET /api/payments/bank-info` | Pública | **Sí (`CartPage.jsx`, `ClientAccountPage.jsx`)** | Datos públicos de transferencia desde `.env` |
| | `POST /api/payments/mercadopago/preference` | `protect`, `client` | **Sí (`CartPage.jsx`, `ClientAccountPage.jsx`)** | Genera preferencia Checkout Pro solo desde montos en BD |
| | `POST /api/payments/mercadopago/webhook` | Pública (HMAC fail-closed) | Servidor-a-servidor (Mercado Pago) | Valida firma `x-signature` + anti-replay + re-consulta API MP + idempotencia |
| | `POST /api/payments/mercadopago/sync/:orderId` | `protect`, `client`/`manager`/`admin` | **Sí (`ClientAccountPage.jsx`, `StaffPanelPage.jsx`)** | Verificación servidor-a-servidor por `external_reference` contra API MP |
| **Sales** | `GET /api/sales` | `protect`, `employee`/`manager`/`admin` | **Sí (`StaffPanelPage.jsx`)** | Listado poblado (`AUD-030` parcial) |
| | `GET /api/sales/:id` | `protect`, `employee`/`manager`/`admin` | No *(helper listo en `saleService.js`)* | Detalle poblado (`AUD-030` parcial) |
| | `POST /api/sales` | `protect`, `employee`/`manager`/`admin` | Sí (`SalesPage.jsx`) | Transacción: exige caja abierta, valida `nonCashPaid <= total`, calcula `change`, descuenta stock, guarda `Sale` y registra efectivo neto en caja (`AUD-037`, `AUD-038`) |
| **CashRegister** | `GET /api/cash-registers` | `protect`, `manager`/`admin` | **Sí (`StaffPanelPage.jsx`)** | Historial completo de cajas con `openedBy`/`closedBy` (`AUD-041`) |
| | `POST /api/cash-registers/open` | `protect`, `manager`/`admin` | **Sí (`SalesPage.jsx`)** | 409 si ya hay una caja abierta (protegido por índice único parcial) |
| | `GET /api/cash-registers/open` | `protect`, `employee`/`manager`/`admin` | **Sí (`SalesPage.jsx`)** | Devuelve caja abierta o `null` |
| | `POST /api/cash-registers/expense` | `protect`, `manager`/`admin` | **Sí (`SalesPage.jsx`)** | Registra movimiento `type: "expense"` |
| | `POST /api/cash-registers/close` | `protect`, `manager`/`admin` | **Sí (`SalesPage.jsx`)** | Calcula `expectedAmount` (solo `cash`) y `difference` |
| **Contact** | `POST /api/contact/send` | Pública | Sí (`ContactPage.jsx`) | Recibe `{ name, message }` y envía email vía Gmail (`AUD-029`, `AUD-065`) |

---

## 7. Reglas de negocio observables y aspectos pendientes de decisión

### Implementadas y verificadas en código
- **Borrado lógico:** `User`, `Product`, `Category`, `Client` y `Employee` usan `isDeleted` + `deletedAt` `[VERIFICADO]`.
- **Snapshot inmutable en ventas/pedidos:** `Order.products[]` y `Sale.products[]` guardan copia de `name`, `brand`, `price`, `discount`, `discountType`, `subtotal` al momento de la operación (`inventoryService.processProducts`) `[VERIFICADO: inventoryService.js:178-187]`.
- **Descuento de stock atómico:** `inventoryService.decreaseStock` exige `session` transaccional y condición `stock: { $gte: quantity }` (`409` en caso de conflicto) `[VERIFICADO: inventoryService.js:211-268]`.
- **Caja única abierta y requisito para POS:** `saleService.createSale` falla con `400` si no hay una `CashRegister` con `status: "open"` `[VERIFICADO: saleService.js:107-118]`.

- **Vuelto y caja en POS (`AUD-037`, `AUD-038`):** los pagos no-efectivo (`card` + `transfer`) no pueden superar `total`; `change = max(0, totalPaid - total)` se descuenta del efectivo antes de imputar `CashRegister.movements` (efectivo neto) y se persiste en `Sale.change` `[VERIFICADO: saleService.js, Sale.js]`.
- **Pedidos web y caja (`AUD-033`, `AUD-034`):** `PATCH /api/orders/:orderId/payment` permite a `manager`/`admin` aprobar pagos; `confirmOrder` exige caja abierta e imputa el movimiento en `CashRegister` solo cuando `payment.method === "cash"` `[VERIFICADO: orderService.js]`.

### Aspectos financieros / de negocio `[PENDIENTE DE CONFIRMAR]` (definidos para resolver más adelante)
- Jerarquía de permisos (`manager` sobre `admin` en `AUD-010`; `employee`/`manager` en `GET /api/clients/:id` en `AUD-022`).
- Topología de despliegue (mismo dominio vs. dominios separados para cookie `sameSite: "strict"` `AUD-016` y lista final de `CORS_ORIGINS`).
- Eventual anulación de ventas (`AUD-040`) y migración de `Product.category` a `ObjectId` (`AUD-021b`).

---

## 8. Comandos verificados y estado de pruebas

### Scripts declarados en manifiestos `[VERIFICADO]`

| Directorio | Comando | Definición en `package.json` | Estado de verificación |
|---|---|---|---|
| `backend/` | `npm run dev` | `nodemon server.js` | Declarado (`backend/package.json:8`); no ejecutado por el agente |
| `backend/` | `npm start` | `node server.js` | Declarado (`backend/package.json:9`); no ejecutado por el agente |
| `backend/` | `npm test` | `node --test test/**/*.test.js` | Verificado en Bloque P6 (`39/39` tests unitarios en 11 suites, `0` fallos, sin conexión a Atlas) |
| `client/` | `npm run dev` | `vite` | Declarado (`client/package.json:7`); no ejecutado por el agente |
| `client/` | `npm run build` | `vite build` | Verificado en Bloque P0 tras corregir `AUD-070` (`exit 0`, `built in 184ms`) |
| `client/` | `npm run lint` | `eslint .` | Declarado (`client/package.json:9`); se ejecutó `npx eslint` sobre los 4 archivos de auth modificados en `6d8a6ba` (0 errores, 0 warnings) |
| `client/` | `npm run preview` | `vite preview` | Declarado (`client/package.json:10`); no ejecutado por el agente |

### Estado de pruebas automatizadas `[VERIFICADO]`
- **Backend (`backend/test/`):** 39 tests unitarios en 11 suites ejecutados con `node --test` (`inventoryService`, `saleService`, `orderService`, `paymentService`, `cashRegisterService`, `authorizeRoles`, `roleHierarchy`, `protect`, `UserController`, `EmployeeController`, `ClientController`, `CategoryController`/`ProductController`), sin dependencias externas ni escritura en MongoDB Atlas.
- **Frontend (`client/`):** sin suite de tests automatizados; verificado mediante `npx eslint` y `npm run build` (`vite build`).
- **Pendiente de cobertura end-to-end:** pruebas de integración HTTP reales contra una base de datos de test aislada (MongoDB en memoria o cluster de pruebas).
