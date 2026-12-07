# Frontend Handoff — Chenille (`Muebleria`)

- **Última actualización:** 2026-12-04 (commit base `6d8a6ba`, rama `Changes`)
- **Contexto completo del sistema (backend, API, modelos, variables):** [docs/AI_CONTEXT.md](./docs/AI_CONTEXT.md)
- **Registro de auditoría y hallazgos detallados:** [docs/audit/AUDIT_LOG.md](./docs/audit/AUDIT_LOG.md)

> Este archivo conserva el propósito original de handoff del frontend, actualizado al estado real verificado del código en `client/`.

---

## Estado actual real del frontend `[VERIFICADO]`

Lo que el frontend **sí tiene conectado al backend hoy**:
- **Home (`/`):** consulta `GET /api/products` (`HomePage.jsx:86`) y `GET /api/categories` (`App.jsx:186`); usa `Lenis` para scroll suave en desktop y carruseles Bootstrap 5.3.3 por CDN (`FeaturedSection`, `CollectionsSection`).
- **Catálogo (`/productos`):** consulta `GET /api/products` y `GET /api/categories` (`CatalogPage.jsx:291, 306`), pagina de a 6 piezas en cliente y ofrece modales CRUD de categorías para `role === "admin"`.
- **Detalle de producto (`/productos/:id`):** consulta `GET /api/products/:id`, optimiza imágenes desde Cloudinary por `public_id`, permite consultas por WhatsApp, agregar al carrito (solo `role === "client"`) y editar/eliminar (`DELETE /api/products/:id`, solo `role === "admin"`).
- **Alta y edición de productos (`/createProduct`, `/productos/editar/:id`):** `ProductForm.jsx` conectado a `POST/PUT /api/products` con carga drag-and-drop a Cloudinary.
- **Autenticación (`/iniciar-sesion`):** `AuthProvider.jsx` alineado con cookies HTTP-only (`POST /api/users/login`, `GET /api/users/check-session`, `POST /api/users/logout` con `credentials: "include"`). No almacena JWT en `localStorage` desde `6d8a6ba`.
- **Contacto (`/contacto`):** `ContactPage.jsx` conectado a `POST /api/contact/send` (`{ name, message }`) + enlace directo a WhatsApp.
- **POS de ventas (`/ventas`):** `SalesPage.jsx` conectado a `GET /api/products`, `GET /api/employees`, `GET /api/clients` y `POST /api/sales` vía `API_BASE_URL`, con manejo de errores inline y tope de cantidad contra stock *(nota: link en `Header` actualmente comentado — `AUD-053`; fórmula de vuelto en pagos combinados y UI de caja pendientes para Bloque P2)*.

Lo que **sigue incompleto o en estado prototipo**:
- **Carrito (`/carrito`):** persiste solo en `localStorage` (`CartProvider.jsx`), muestra texto placeholder `Lorem ipsum` (`CartPage.jsx:18-35`) y **no tiene checkout ni conexión a `/api/orders`** (`AUD-060`).
- **Gestión de caja (`CashRegister`):** no existe ninguna pantalla para abrir/cerrar caja o cargar gastos, aunque `POST /api/sales` exige una caja abierta (`AUD-062`, `AUD-069`).
- **Registro de clientes / perfiles / empleados / historial de pedidos y ventas:** sin pantallas implementadas (`26 / 42` endpoints del backend sin UI).
- **Subcategorías y datos mock residuales:** `App.jsx` sigue importando `mockData.js` para inyectar `subcategories`/`shortDescription` sobre categorías de BD (y pasa `featuredProducts` como prop que los hijos ignoran — `AUD-048`, `AUD-055`). `CatalogSubCategoryFilters.jsx` está sin usar (`AUD-058`).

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
| `/createProduct` | `ProductForm` | `ProtectedRoute` (`manager`, `admin`) |
| `/productos/editar/:id` | `ProductForm` | `ProtectedRoute` (`manager`, `admin`) |
| `/ventas` | `SalesPage` | `ProtectedRoute` (`employee`, `manager`, `admin`) |
| `*` | `HomePage` | Fallback sin página 404 |

---

## Mapa real de archivos clave (`client/`) `[VERIFICADO]`

- `client/index.html` — Monta `/src/main.jsx` y carga Bootstrap 5.3.3 (CSS/JS) vía CDN jsDelivr.
- `client/src/main.jsx` — Envuelve `<App />` en `<BrowserRouter>` e importa CSS base.
- `client/src/config.js` — Define `API_BASE_URL` (`VITE_API_URL` o `http://${window.location.hostname}:5000/api`).
- `client/src/App.jsx` — Define `AuthProvider`, `CartProvider`, rutas, navegación y carga inicial de categorías.
- `client/auth/AuthContext.js` y `client/auth/AuthProvider.jsx` — Contexto de sesión (ubicado fuera de `src/`).
- `client/src/context/CartContext.js` y `client/src/context/CartProvider.jsx` — Estado del carrito con persistencia en `localStorage`.
- `client/src/layouts/Header.jsx` y `client/src/layouts/Footer.jsx` — Navegación principal, dropdown de categorías y pie de página.
- `client/src/pages/` — `HomePage.jsx`, `AboutPage.jsx`, `ContactPage.jsx`, `LoginPage.jsx`.
- `client/src/components/home/` — `HeroSection.jsx`, `CollectionsSection.jsx`, `FeaturedSection.jsx`, `ManifestoSection.jsx`.
- `client/src/features/products/components/` — `CatalogPage.jsx`, `ProductDetailPage.jsx`, `ProductForm.jsx`, `ProductGrid.jsx`, `ProductCard.jsx`, `CatalogCollectionHeader.jsx`, `CatalogPagination.jsx`, `CatalogSubCategoryFilters.jsx` *(sin uso)*.
- `client/src/features/cart/` — `CartPage.jsx`, `CartItem.jsx`.
- `client/src/features/sales/components/SalesPage.jsx` — Interfaz POS.
- `client/src/features/users/admin/ProtectedRoute.jsx` — Guardia de ruta autenticada.
- `client/src/services/` — `productService.js`, `categoryService.js`.
- `client/src/utils/` — `formatters.js` (precios `ARS`), `mockData.js` (definiciones estáticas de categorías y datos mock heredados).
- `client/src/styles/` — Hojas CSS globales por vista/componente (`App.css` en `src/` es residuo de Vite sin importar — `AUD-067`).

---

## Estructura real de producto (backend ↔ frontend) `[VERIFICADO]`

A diferencia del mock inicial, los productos reales de `/api/products` siguen `backend/src/models/Product.js`:
- Identificador: `_id`, `barcode` (único)
- Básicos: `name`, `shortDescription`, `description`, `price` (Number), `stock` (Number), `brand`, `supplier`, `category` (String)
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
