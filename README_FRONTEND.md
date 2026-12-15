# Frontend Handoff — Chenille (`Muebleria`)

- **Última actualización:** 2026-12-04 (commit base `6d8a6ba`, rama `Changes`)
- **Contexto completo del sistema (backend, API, modelos, variables):** [docs/AI_CONTEXT.md](./docs/AI_CONTEXT.md)
- **Registro de auditoría y hallazgos detallados:** [docs/audit/AUDIT_LOG.md](./docs/audit/AUDIT_LOG.md)

> Este archivo conserva el propósito original de handoff del frontend, actualizado al estado real verificado del código en `client/`.

---

## Estado actual real del frontend `[VERIFICADO]`

Lo que el frontend **sí tiene conectado al backend hoy**:
- **Home (`/`):** consulta `GET /api/products` (`HomePage.jsx:86`) y `GET /api/categories` (`App.jsx:186`); usa `Lenis` para scroll suave en desktop y carruseles Bootstrap 5.3.3 por CDN (`FeaturedSection`, `CollectionsSection`).
- **Catálogo (`/productos`):** consulta `GET /api/products` y `GET /api/categories`, muestra `shortDescription` de cada categoría, filtra por `category._id` y por subcategoría (`?categoria=...&subcategoria=...`), pagina de a 6 piezas en cliente y ofrece modales CRUD de categorías (`name`, `shortDescription`, `subcategories`, `image`) con sincronización inmediata en memoria sin F5 para `role === "admin"`.
- **Detalle de producto (`/productos/:id`):** consulta `GET /api/products/:id`, optimiza imágenes desde Cloudinary por `public_id`, permite consultas por WhatsApp, agregar al carrito (solo `role === "client"`) y editar/eliminar (`DELETE /api/products/:id`, solo `role === "admin"`).
- **Alta y edición de productos (`/createProduct`, `/productos/editar/:id`):** `ProductForm.jsx` conectado a `POST/PUT /api/products` con carga drag-and-drop a Cloudinary.
- **Autenticación y Portal de Cliente (`/iniciar-sesion`, `/registrarse`, `/mi-cuenta`):** `AuthProvider.jsx` alineado con cookies HTTP-only (`POST /api/users/login`, `GET /api/users/check-session`, `POST /api/users/logout` con `credentials: "include"`). `RegisterPage.jsx` conecta `POST /api/users/register` con auto-login y redirección a `/mi-cuenta`. `ClientAccountPage.jsx` (`role === "client"`, accesible desde **Mi cuenta** en `Header`) conecta `GET /api/clients/me`, `POST /api/clients`, `PUT /api/clients/:id/profile`, `GET /api/orders`, `PATCH /api/orders/:orderId/cancel`, `POST /api/orders/:orderId/transfer-receipt` y Mercado Pago Checkout Pro (`preference`/`sync`), más aviso sutil in-app para pedidos impagos > 24 hs.
- **Contacto (`/contacto`):** `ContactPage.jsx` conectado a `POST /api/contact/send` (`{ name, message }`) + enlace directo a WhatsApp.
- **POS de ventas y Caja (`/ventas`):** `SalesPage.jsx` (accesible desde `Header` para `employee`/`manager`/`admin`) conectado a `GET /api/products`, `GET /api/employees`, `GET /api/clients`, `POST /api/sales` y los endpoints operativos de `/api/cash-registers` vía `cashRegisterService.js` (panel integrado de apertura, gastos y cierre con arqueo para `manager`/`admin`, fórmula de vuelto alineada con backend y tope de cantidad contra stock).
- **Panel de Gestión Staff (`/gestion`):** `StaffPanelPage.jsx` (accesible desde `Header` para `manager`/`admin`) con 6 solapas: **Pedidos web** (`GET/PATCH payment/POST confirm/PATCH cancel /api/orders`, sincronización MP, visor de comprobantes de transferencia y alertas `needsReview`), **Ventas** (`GET /api/sales` con KPIs), **Cajas** (`GET /api/cash-registers` con arqueo y movimientos), **Usuarios** (`GET/POST/PUT/PATCH role/DELETE /api/users` respetando jerarquía RBAC), **Empleados** (`GET/POST/PUT/estados/DELETE /api/employees`) y **Clientes** (`GET/PUT administrative/estados/DELETE /api/clients`).
- **Carrito y checkout (`/carrito`):** `CartPage.jsx` conectado a `GET /api/clients/me`, `GET /api/payments/bank-info`, `POST /api/orders`, `POST /api/payments/mercadopago/preference` (redirección segura a Checkout Pro) y `TransferReceiptPanel.jsx` (datos bancarios copiables, carga de comprobante de transferencia a Cloudinary y WhatsApp), con aviso sutil de pedidos impagos > 24 hs; `CartProvider` valida `stock > 0` y `CartItem` protege imágenes faltantes.

Lo que **sigue incompleto o en estado prototipo**:
- **Endpoints auxiliares sin vista dedicada (`6 / 58` sin UI; `51 / 58` conectados en UI + `1` webhook servidor-a-servidor):** `GET /api/users/profile`, `PATCH /api/users/:id/restore` (papelera de usuarios), `GET /api/clients/:id`, `GET /api/employees/:id`, `GET /api/orders/:orderId` y `GET /api/sales/:id` (las listas ya muestran la información completa en `/gestion` y `/mi-cuenta`).
- **Datos mock eliminados:** `mockData.js` fue eliminado; `App.jsx`, `HomePage.jsx` y `ProductForm.jsx` arrancan en `[]` y consumen exclusivamente categorías reales de BD.

---

## Rutas reales del frontend (`client/src/App.jsx:285-363`) `[VERIFICADO]`

| Ruta | Componente | Protección en cliente |
|---|---|---|
| `/` | `HomePage` | Pública |
| `/productos` (`?categoria=...`) | `CatalogRoute` → `CatalogPage` | Pública |
| `/productos/:id` | `ProductDetailRoute` → `ProductDetailPage` | Pública |
| `/nosotros` | `AboutPage` | Pública |
| `/contacto` | `ContactPage` | Pública |
| `/carrito` | `CartPage` | Pública *(icono visible solo para `client` en `Header`)* |
| `/iniciar-sesion` | `LoginPage` | Redirige a `/` si `user` existe |
| `/registrarse` | `RegisterPage` | Redirige a `/` si `user` existe |
| `/mi-cuenta` | `ClientAccountPage` | `ProtectedRoute` (`client`) |
| `/createProduct` | `ProductForm` | `ProtectedRoute` (`manager`, `admin`) |
| `/productos/editar/:id` | `ProductForm` | `ProtectedRoute` (`manager`, `admin`) |
| `/ventas` | `SalesPage` | `ProtectedRoute` (`employee`, `manager`, `admin`) |
| `/gestion` | `StaffPanelPage` | `ProtectedRoute` (`manager`, `admin`) |
| `*` | `HomePage` | Fallback sin página 404 |

---

## Mapa real de archivos clave (`client/`) `[VERIFICADO]`

- `client/index.html` — Monta `/src/main.jsx` y carga Bootstrap 5.3.3 (CSS/JS) vía CDN jsDelivr.
- `client/src/main.jsx` — Envuelve `<App />` en `<BrowserRouter>` e importa CSS base.
- `client/src/config.js` — Define `API_BASE_URL` (`VITE_API_URL`) y configuración centralizada de Cloudinary (`VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET`, `getCloudinaryImageUrl`).
- `client/src/App.jsx` — Define `AuthProvider`, `CartProvider`, rutas, navegación y carga inicial de categorías.
- `client/auth/AuthContext.js` y `client/auth/AuthProvider.jsx` — Contexto de sesión (ubicado fuera de `src/`).
- `client/src/context/CartContext.js` y `client/src/context/CartProvider.jsx` — Estado del carrito con persistencia en `localStorage`.
- `client/src/layouts/Header.jsx` y `client/src/layouts/Footer.jsx` — Navegación principal, dropdown de categorías y pie de página.
- `client/src/pages/` — `HomePage.jsx`, `AboutPage.jsx`, `ContactPage.jsx`, `LoginPage.jsx`, `RegisterPage.jsx`.
- `client/src/components/home/` — `HeroSection.jsx`, `CollectionsSection.jsx`, `FeaturedSection.jsx`, `ManifestoSection.jsx`.
- `client/src/features/products/components/` — `CatalogPage.jsx`, `ProductDetailPage.jsx`, `ProductForm.jsx`, `ProductGrid.jsx`, `ProductCard.jsx`, `CatalogCollectionHeader.jsx`, `CatalogPagination.jsx`.
- `client/src/features/cart/` — `CartPage.jsx`, `CartItem.jsx`, `TransferReceiptPanel.jsx`.
- `client/src/features/sales/components/SalesPage.jsx` — Interfaz POS.
- `client/src/features/dashboard/components/` — `StaffPanelPage.jsx`, `UsersManagementTab.jsx`, `EmployeesManagementTab.jsx`, `ClientsManagementTab.jsx` (`/gestion`).
- `client/src/features/users/clients/ClientAccountPage.jsx` — Portal de cliente (`/mi-cuenta`: perfil de envío y seguimiento de pedidos).
- `client/src/features/users/admin/ProtectedRoute.jsx` — Guardia de ruta autenticada.
- `client/src/services/` — `productService.js`, `categoryService.js`, `cashRegisterService.js`, `orderService.js`, `saleService.js`, `clientService.js`, `userService.js`, `employeeService.js`, `paymentService.js`.
- `client/src/utils/` — `formatters.js` (precios `ARS`), `categoryHelpers.js` (lectura segura de `category` poblado/`ObjectId`).
- `client/src/styles/` — Hojas CSS globales por vista/componente (`App.css` de plantilla Vite eliminado en Bloque P3).

---

## Estructura real de producto (backend ↔ frontend) `[VERIFICADO]`

A diferencia del mock inicial, los productos reales de `/api/products` siguen `backend/src/models/Product.js`:
- Identificador: `_id`, `barcode` (único)
- Básicos: `name`, `shortDescription`, `description`, `price` (Number), `stock` (Number), `brand`, `supplier`, `category` (`ObjectId` ref `Category`, poblado en `GET` con `{ _id, name, image, shortDescription, subcategories: [{ _id, name }] }`), `subcategory` (`ObjectId` ref al subdocumento de `category.subcategories`)
- Especificaciones: `features` (objeto con hasta 20 claves opcionales; ver `ProductForm.jsx:8-29`)
- Multimedia: `images: [{ url, public_id }]` (subidas a Cloudinary `dueakzjkm` / `muebleria_unsigned`)
- Soft delete y timestamps: `isDeleted`, `deletedAt`, `createdAt`, `updatedAt`

---

## Decisiones históricas conservadas

- Se removieron anteriormente archivos de prueba descartados (`PruebaPage.jsx`, `asdasdasdasd.jsx`); no deben reactivarse.
- El formato de precio (`ARS`, sin decimales) se realiza en el frontend (`formatPrice`), manteniendo `price` numérico desde el backend.
- Las categorías se sincronizan desde `/api/categories` (el seed del backend crea 5: `Outdoor`, `Living`, `Sofás`, `Comedor`, `Dormitorio`); al modificar categorías o la estructura de `Product`, mantener alineados `App.jsx`, `CatalogPage.jsx`, `ProductForm.jsx` y `backend/src/models/Product.js`.

---

## Comandos declarados (`client/package.json`) `[VERIFICADO]`

Dentro de `client/`:
```bash
npm run dev      # servidor de desarrollo Vite
npm run build    # build de producción en client/dist/
npm run lint     # eslint .
npm run preview  # previsualización del build
```
*(No hay script ni framework de tests configurado actualmente).*
