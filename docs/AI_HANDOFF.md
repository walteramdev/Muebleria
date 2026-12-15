# AI Handoff e Informe Final de Auditoría — Proyecto Chenille (`Muebleria`)

- **Fecha de cierre documental:** 2026-12-04
- **Rama activa:** `Changes`
- **Commit base verificado:** `6d8a6ba` (`fix(auth): align frontend login/session flow with HTTP-only cookie`)
- **Documentación relacionada:**
  - [AGENTS.md](../AGENTS.md) — Reglas permanentes para agentes de IA (carga nativa en Antigravity)
  - [docs/AI_CONTEXT.md](./AI_CONTEXT.md) — Arquitectura real, modelos, 42 endpoints, servicios externos y variables por nombre
  - [docs/audit/AUDIT_LOG.md](./audit/AUDIT_LOG.md) — Registro trazable de los 23 módulos y 70 hallazgos (`AUD-001`–`AUD-069` + `AUD-021b`)
  - [README_FRONTEND.md](../README_FRONTEND.md) — Estado y mapa real del frontend

> **Aclaración de alcance:** La auditoría estática de los 23 módulos y la documentación técnica fueron creadas, **pero "documentación creada" no equivale a "sistema validado en ejecución"**. No existen pruebas automatizadas ni se ejecutaron flujos contra MongoDB Atlas (salvo la prueba manual del Login realizada por Walter).

---

## 1. Archivos creados, modificados y eliminados (con motivo)

### Documentación (sin commitear en working tree al cierre)

| Acción | Archivo | Motivo |
|---|---|---|
| Creado | `docs/audit/AUDIT_LOG.md` | Fuente de verdad del avance por lotes y los 70 hallazgos trazables (`AUD-001`–`AUD-069` + `AUD-021b`). |
| Creado | `docs/AI_CONTEXT.md` | Contexto técnico principal del sistema: arquitectura real, stack, modelos, 42 endpoints, integraciones, variables por nombre y testing. |
| Creado | `AGENTS.md` | Reglas permanentes breves (`5.5 KB`) para agentes de IA, descubiertas nativamente por Antigravity. |
| Creado | `docs/AI_HANDOFF.md` | Este informe final y punto de retomada para futuros agentes y para Walter. |
| Modificado | `README_FRONTEND.md` | Actualizado al estado real del código (rutas de archivos, API real en catálogo/home/detalle, cookie auth, Cloudinary, Bootstrap CDN), conservando decisiones históricas y evitando duplicar `AI_CONTEXT.md`. |
| Eliminado | `client/README.md` | Plantilla genérica de Vite sin valor para el proyecto (eliminación autorizada para Fase 2). |

### Acciones previas a la Fase 1 (ya aplicadas con autorización explícita)

- **Limpieza de historial Git (publicada en `origin`):** se removieron `backend/.env` y `backend/node_modules` de las 4 ramas (`Changes`, `main`, `dev`, `features/front`) mediante `git filter-branch` y `git push --force-with-lease`. La carpeta de respaldo `.chenille_tmp_backup` fue eliminada tras la verificación.
- **Corrección del Login (`6d8a6ba`, en `Changes`, pendiente de `git push`):** alineados `client/auth/AuthProvider.jsx`, `client/src/pages/LoginPage.jsx`, `client/src/App.jsx` y `client/src/features/users/admin/ProtectedRoute.jsx` con la cookie HTTP-only del backend (`/login` → `data.user`, `/check-session`, `/logout`).

---

## 2. Módulos inspeccionados y alcance real

Se completó la inspección estática de los **23 / 23 módulos** definidos en el plan (6 lotes):

- **Backend (11 / 11 módulos — Lotes 1 a 3):** `B-CFG`, `B-AUTH`, `B-LOG`, `B-PROD`, `B-CLI`, `B-EMP`, `B-CONT`, `B-ORD`, `B-SAL`, `B-CASH`, `B-INV` (todos los archivos fuente de `backend/server.js` y `backend/src/` leídos completos).
- **Frontend (12 / 12 módulos — Lotes 4 a 6):** `F-CORE`, `F-AUTH`, `F-LAYOUT`, `F-UTIL`, `F-PROD`, `F-CART`, `F-SALE`, `F-CAT`, `F-PAGES`, `F-HOME` (todos los `.js`/`.jsx` leídos completos), `F-STYLE` (inventario completo de 17 CSS + lectura directa de `App.css`, `variables.css` e inicio de `index.css`) y `F-EMPTY` (inventario de 14 `.gitkeep` + matriz de integración Front↔Back de los 42 endpoints).

---

## 3. Áreas parciales, excluidas o sin validar en ejecución

Aunque los 23 módulos constan como `revisado` a nivel de inspección estática:
- **Validación en ejecución (`[PENDIENTE DE CONFIRMAR]`):** no se levantó el backend ni se probaron en vivo CRUD de productos/categorías, transacciones de `saleService`/`orderService` sobre MongoDB Atlas, arqueo de `cashRegisterService`, envíos SMTP de Gmail ni subidas a Cloudinary.
- **Estilos visuales/responsive (`F-STYLE`):** no se auditaron regla por regla los 14 CSS específicos de página/componente (`home.css`, `header.css`, `catalog.css`, etc.) por quedar fuera del alcance funcional/arquitectónico.
- **Secretos y datos reales en Atlas:** `backend/.env` nunca fue abierto ni leído; tampoco se inspeccionaron colecciones reales en MongoDB Atlas.

---

## 4. Resumen de hallazgos (confirmados, no confirmados y pendientes)

El detalle completo con rutas y líneas vive en [docs/audit/AUDIT_LOG.md](./audit/AUDIT_LOG.md).

### Contrastación contra el informe previo (19/10 — 23 ítems `E-0` a `E-22`)
- **19 confirmados:** `E-1`–`E-3`, `E-5`–`E-14`, `E-16`–`E-21`.
- **1 parcialmente confirmado:** `E-22` (residuo `imagenUrl` en `HomePage.jsx:137` y `mockData.js`).
- **2 refutados:** `E-0` (el login ya no devolvía `token` en JSON; `UserController.js:118-126`) y `E-15` (`HomePage`, `CatalogPage` y `ProductDetailPage` sí consumen `/api/products` real).
- **1 resuelto en preparación:** `E-4` (JWT en `localStorage` eliminado en `6d8a6ba`).

### Hallazgos prioritarios confirmados (selección)

| Categoría | IDs clave | Resumen con evidencia |
|---|---|---|
| **Seguridad crítica** | `AUD-025`, `AUD-035` | Las 8 rutas de `/api/employees` carecen de `protect`/`authorizeRoles` (`employeeRoutes.js:4-15`). `POST /api/orders` acepta `client` y descuentos hasta 100% desde `req.body` sin validar propiedad ni bloquear auto-descuentos (`OrderController.js:8-14`, `inventoryService.js:34-39, 148-164`). |
| **Seguridad alta / config** | `AUD-001`, `AUD-007`, `AUD-010`, `AUD-020`, `AUD-050` | CORS abierto con `credentials: true` (`server.js:27-35`); `protect` stateless sin consulta a BD (`authMiddleware.js:3-20`); `manager` puede editar/borrar `admin` (`userRoutes.js:15-16`); mass assignment en `ProductController.js:44, 79-85`; `ProtectedRoute.jsx` no valida roles. |
| **Flujos bloqueados / incompletos** | `AUD-030`, `AUD-034`, `AUD-060`, `AUD-062`, `AUD-069` | Sin endpoints `GET` en `/api/orders` y `/api/sales`; no existe mecanismo para marcar `Order.payment.status = "paid"` (impide confirmar pedidos); `CartPage.jsx` tiene `Lorem ipsum` y carece de checkout; no existe UI de `CashRegister` (requerida para `POST /api/sales`); `26/42` endpoints sin UI. |
| **Lógica financiera (pendiente regla)** | `AUD-033`, `AUD-037`, `AUD-038`, `AUD-061` | Vuelto mal calculado en pagos combinados (`saleService.js:149-160` y `SalesPage.jsx:120-125`); caja registra monto bruto sin restar vuelto (`saleService.js:199-206`); `confirmOrder` no registra movimiento en caja (`orderService.js:187-240`). |
| **Bugs funcionales y portabilidad** | `AUD-006`, `AUD-018`, `AUD-019`, `AUD-044`, `AUD-057`, `AUD-058` | `require` con minúsculas en `userRoutes.js:3` y `productRoutes.js:3` (rompe en Linux/Docker); `getProductById` usa `findById({...})` ignorando `isDeleted: false` (`ProductController.js:150-153`); `inventoryService` no filtra `isDeleted: false` ni consolida ítems repetidos; `ProductForm` falla con `price`/`stock === 0` y no edita `brand`/`supplier`; `CatalogPage` no refresca categorías en `App`/`Header` hasta F5. |
| **Contratos e integraciones** | `AUD-002`, `AUD-021b`, `AUD-031`, `AUD-056`, `AUD-061`, `AUD-062` | Errores mezclados `{ error }` vs `{ message }` (en `SalesPage.jsx:188` oculta mensajes como *"No hay una caja abierta"*); `Product.category` es `String` libre; `Sale.js` omite `subtotal`/`totalDiscount`; Cloudinary hardcodeado (`dueakzjkm`/`muebleria_unsigned`); `SalesPage.jsx` hardcodea `http://localhost:5000`. |

---

## 5. Inconsistencias detectadas entre código y documentación previa

- `README_FRONTEND.md` estaba desactualizado respecto a rutas de archivos, consumo real de API en Home/Catálogo/Detalle, estado del carrito (`localStorage`), autenticación, POS y categorías (**corregido en Fase 2**).
- `backend/package.json:5` declara `"main": "index.js"` pero el entry point real es `server.js` (`AUD-003`).
- El informe previo del 19/10 omitió la integración con **Cloudinary**, **Bootstrap 5.3.3 por CDN** y `VITE_API_URL`, y afirmó erróneamente `E-0` y `E-15` (**contrastado y corregido en `AUDIT_LOG.md` y `AI_CONTEXT.md`**).
- `Footer.jsx` mezcla ubicación en La Rioja (y WhatsApp prefijo `380`) con una dirección de CABA (`Av. San Juan 2847`, `AUD-054`).

---

## 6. Limitaciones de herramientas y del entorno

- **`git filter-repo` no instalado:** la reescritura de historial se ejecutó con `git filter-branch`.
- **Push interactivo en consola en segundo plano:** el `git push` requirió ejecución en la terminal interactiva del usuario por autenticación de GitHub/GCM.
- **Sin suite de pruebas ni entorno CI:** no se dispone de base de datos de test aislada ni tests automatizados; las verificaciones fueron estáticas salvo la prueba manual de Login y `npx eslint`.

---

## 7. Estado de Git verificado (al 2026-12-04)

- **Rama actual:** `Changes` en commit `6d8a6ba`, **1 commit por delante** de `origin/Changes` (`3a05aaa`, pendiente de `git push`).
- **Ramas locales y remotas limpias (`0` commits con `backend/.env` ni `backend/node_modules`):**
  - `Changes` (`6d8a6ba` local / `3a05aaa` en `origin/Changes`)
  - `main` (`8d36489`, sincronizada con `origin/main`)
  - `dev` (`321b427`, sincronizada con `origin/dev`)
  - `features/front` (`003b13e`, sincronizada con `origin/features/front`)
- **Working tree actual (solo cambios documentales de Fases 1–4, sin commitear):**
  - `M README_FRONTEND.md`, `D client/README.md`, `?? AGENTS.md`, `?? docs/` (`docs/audit/AUDIT_LOG.md`, `docs/AI_CONTEXT.md`, `docs/AI_HANDOFF.md`).

---

## 8. Pruebas existentes y pruebas no ejecutadas

- **Pruebas automatizadas existentes:** ninguna (`0%` en backend y frontend; `backend/package.json:7` solo tiene un placeholder `exit 1`).
- **Ejecutado y verificado en este ciclo:**
  - Prueba manual del Login (`6d8a6ba`) realizada por Walter en local → OK.
  - `npx eslint auth/AuthProvider.jsx src/pages/LoginPage.jsx src/App.jsx src/features/users/admin/ProtectedRoute.jsx` en `client/` → `0` errores, `0` warnings (`exit code 0`).
- **NO ejecutado:** `npm run lint` completo en `client/`, `npm run build`, arranque de `backend/server.js`, peticiones HTTP a endpoints ni pruebas contra MongoDB Atlas.

---

## 9. Cómo revisar y verificar esta documentación

1. Revisar `git status` y `git diff README_FRONTEND.md` para confirmar que solo se tocaron archivos documentales y se eliminó `client/README.md`.
2. Abrir una conversación nueva en Antigravity y confirmar que carga `AGENTS.md` automáticamente como regla activa.
3. Validar al azar 3–5 referencias `[VERIFICADO: ruta:línea]` en `docs/AI_CONTEXT.md` y `docs/audit/AUDIT_LOG.md` contra los archivos fuente.
4. Confirmar que no aparece ningún secreto ni valor de `.env` en `AGENTS.md`, `README_FRONTEND.md` ni `docs/`.
5. Cuando decidas publicarlo, commitear la documentación y hacer `git push origin Changes` (que también subirá `6d8a6ba`).

---

## 10. Qué falta para considerar validado el sistema completo

- Resolver las decisiones de negocio y despliegue (sección 11).
- Ejecutar una fase separada de planificación y corrección de hallazgos críticos.
- Incorporar una suite mínima de pruebas automatizadas (al menos servicios financieros/inventario y seguridad de rutas) sobre una base de datos de test separada o en memoria.
- Validar en ejecución los flujos end-to-end (e-commerce + POS + caja + correo + Cloudinary).

---

## 11. Decisiones pendientes del usuario (para resolver cuando sea oportuno)

1. **Seguridad y permisos:**
   - Qué roles pueden acceder a `/api/employees` (`GET` vs ABM/estados — `AUD-025`).
   - Si `manager` puede editar/eliminar `admin` (`AUD-010`), si `manager`/`employee` pueden consultar `GET /api/clients/:id` (`AUD-022`), y si `manager`/`admin` pueden tener legajo `Employee` (`AUD-026`).
   - Si se requiere revocación inmediata de JWT (consulta a BD en `protect`, `AUD-007`) y cómo se gestionará el alta de cuentas `employee`/`manager`/`admin` (`AUD-011`).
2. **Reglas financieras y de negocio:**
   - Fórmula esperada de vuelto en pagos combinados y manejo de sobrepagos (`AUD-037`).
   - Registro neto vs. movimiento separado de vuelto en `CashRegister` y si `confirmOrder` debe imputar a caja (`AUD-033`, `AUD-038`).
   - Cómo se aprobarán los pagos de pedidos web (`payment.status = "paid"`, `AUD-034`), si el canal web tendrá checkout real hacia `/api/orders` o solo WhatsApp, y política de descuentos (`AUD-035`).
   - Si se necesita anulación de ventas (`AUD-040`) y migración de `Product.category` a `ObjectId` (`AUD-021b`).
3. **Despliegue y repositorio:**
   - Si producción usará mismo dominio o dominios separados (impacta CORS `AUD-001` y cookie `sameSite: "strict"` `AUD-016`).
   - Si se conservan o eliminan las ramas locales auxiliares `dev` y `features/front`, y cuándo commitear y pushear `Changes`.
   - Confirmar datos reales de dirección en `Footer.jsx` (`La Rioja` vs `CABA`, `AUD-054`).

---

## 12. Hoja de ruta recomendada para una futura fase separada de correcciones (sin implementar)

Para abordar la remediación en un proceso separado y autorizado, se sugiere priorizar por riesgo y dependencia:

1. **Bloque P0 — Seguridad inmediata y portabilidad (✅ implementado en rama `Changes`, pendiente validación en ejecución contra Atlas):** protegidas las 8 rutas de `/api/employees` (`AUD-025`), cerrados auto-descuentos/suplantación de `client` y validado `Employee` activo en `/api/orders` (`AUD-035`), corregidos `require` con minúsculas (`AUD-006`, `AUD-019`), restringido CORS vía `CORS_ORIGINS` (`AUD-001`), aplicada whitelist y `isDeleted: false` en `ProductController` (`AUD-020`), validados roles en `ProtectedRoute`/`App` (`AUD-050`) y corregido comentario CSS inválido en `header.css:762` (`AUD-070`) dejando `npm run build` en verde.
2. **Bloque P1 — Bugs funcionales y contrato de errores (✅ implementado en rama `Changes`, pendiente validación en ejecución contra Atlas):** unificado formato de error `{ message, error }` en backend y lectura segura en cliente (`AUD-002`, `AUD-052`/`AUD-059` parcial, `AUD-063`), corregido `getProductById` (`AUD-018`) e `inventoryService` (`AUD-044`), cerrado `{ returnDocument: "after" }` en `CategoryController` (`AUD-020`), corregido `SalesPage.jsx` (`API_BASE_URL`, `res.ok`, límite contra stock y feedback inline, `AUD-061`/`AUD-062` parcial), corregido `ProductForm.jsx` (`brand`/`supplier`, `price`/`stock >= 0`, vaciado de `features`, file input móvil, `AUD-057`) y sincronizadas categorías `CatalogPage` ↔ `App` (`AUD-058` parcial, `createdAt` en `AUD-066`).
3. **Bloque P2 — Lógica financiera y completitud de flujos (✅ implementado en rama `Changes`):** vuelto en pagos combinados con rechazo de sobrepago no-efectivo y registro de efectivo neto en caja (`AUD-037`, `AUD-038`, `AUD-045`), campos `subtotal`/`totalDiscount`/`change` en `Sale.js` (`AUD-031`), validaciones estrictas en `cashRegisterService`/`saleService` (`AUD-040` parcial, `AUD-042`), endpoints `GET` de `Order`/`Sale` (`AUD-030` parcial), `PATCH /api/orders/:orderId/payment` e imputación a caja en efectivo al confirmar (`AUD-033`, `AUD-034`), panel integrado de `CashRegister` en `/ventas` con CSS aislado y enlace en `Header` (`AUD-053` parcial, `AUD-061`, `AUD-062`, `AUD-069` parcial), y limpieza + checkout conectado a `/api/orders` + WhatsApp en `CartPage` (`AUD-060`).
4. **Bloque P3 — Normalización, limpieza y pruebas (✅ completado en rama `Changes`, migración aplicada en Atlas y validado manualmente):** migración de `Product.category` (`ObjectId` ref `Category`) y `Product.subcategory` (`ObjectId` hacia subdocumentos `Category.subcategories[{ _id, name }]`), `Category.shortDescription`, bloqueo `409` al eliminar categorías o subcategorías con productos activos (`AUD-021b`); eliminación de `mockData.js` y `collectionCategories` arrancando en `[]` con reporte visible de errores (`AUD-055`); filtrado por categoría y subcategoría por `_id`, filas editables en modales y sincronización inmediata en memoria en `CatalogPage` (`AUD-058`); eliminación de código muerto (`calculationService.js`, `App.css`, `CatalogSubCategoryFilters.jsx`, bloques comentados en `SaleController.js`/`saleRoutes.js`); `"main": "server.js"` (`AUD-003`); Cloudinary por variables `VITE_CLOUDINARY_*` en `config.js` (`AUD-056`); y suite unitaria inicial en `backend/test/`.
5. **Bloque P4 — Endurecimiento Backend (✅ completado en rama `Changes` y validado manualmente):** jerarquía RBAC estricta `admin > manager > employee > client` (`roleHierarchy.js`) en `UserController` y `EmployeeController` (`AUD-010`, `AUD-026`), revocación inmediata en `protect` con consulta a BD (`AUD-007`), `User` (`email` lowercase, min 8 chars, `GET/POST /api/users`, `PATCH /:id/role`, logout sin `protect`, `AUD-008`–`AUD-015`), `getClientById` para staff (`AUD-022`), `Employee` para todo el staff + `notes` (`AUD-026`–`AUD-028`), fail-fast env en `server.js` (`AUD-004`), índice único parcial + trazabilidad + `GET /api/cash-registers` (`AUD-041`) y 30 tests unitarios OK (`npm test`, commiteado en `26cde42`).
6. **Bloque P5-A — Panel Staff de Pedidos, Ventas y Cajas (✅ completado en rama `Changes`, commiteado en `01f6a29` y validado manualmente):** servicios `orderService.js`, `saleService.js` y `getCashRegisters()` en `cashRegisterService.js`, pantalla `StaffPanelPage.jsx` + `StaffPanelPage.css` (CSS aislado `panel-*`) en `/gestion` bajo `ProtectedRoute` (`manager`, `admin`) y acceso **Gestión** en `Header.jsx` (desktop + móvil), conectando `26/51` endpoints del backend (`AUD-068` y `AUD-069` parcial). Verificados `npx eslint` y `npm run build` (`vite build`).
7. **Bloque P5-B — Portal de Cliente (✅ completado en rama `Changes`, commiteado en `fa3241a` y validado manualmente):** endpoint `GET /api/clients/me` (+ tests en `backend/test/rbacAndUsers.test.js`, `31/31` OK), `clientService.js`, `RegisterPage.jsx` (`/registrarse` con auto-login), `ClientAccountPage.jsx` + `ClientAccountPage.css` (`/mi-cuenta` con perfil `Client` y "Mis pedidos"), botón **Mi cuenta** en `Header.jsx`, enlace en `LoginPage.jsx` y guía de perfil/pedidos en `CartPage.jsx` (`AUD-051`, `AUD-068`, `AUD-069` parcial — `30/52` endpoints conectados).
8. **Bloque P5-C — ABM Staff en `/gestion` (✅ completado en rama `Changes`, commiteado en `0c8398d` y validado manualmente):** servicios `userService.js`, `employeeService.js` y extensión de `clientService.js`; solapas modulares `UsersManagementTab.jsx`, `EmployeesManagementTab.jsx` y `ClientsManagementTab.jsx` integradas en `StaffPanelPage.jsx` + `StaffPanelPage.css` respetando jerarquía RBAC (`46/52` endpoints conectados, `AUD-069`). Verificados `npx eslint` y `npm run build` (`vite build`).
9. **Bloque P6 — Pagos Web Seguros (implementado y commiteado en rama `Changes`, pendiente prueba manual en vivo con Sandbox de Mercado Pago / Atlas):** Mercado Pago Checkout Pro (`/api/payments/mercadopago/{preference,webhook,sync/:orderId}` con verificación HMAC-SHA256 fail-closed, anti-replay, re-consulta API, validación monto/moneda e idempotencia), datos bancarios vía `.env` (`GET /api/payments/bank-info`), comprobantes de transferencia (`POST /api/orders/:orderId/transfer-receipt`), cancelación (`PATCH /api/orders/:orderId/cancel`), límite anti-abuso de pedidos pendientes (`429`), `TransferReceiptPanel.jsx`, aviso sutil > 24 hs en `/carrito` y `/mi-cuenta`, y revisión/sync/cancelación en `/gestion` (`AUD-030`, `AUD-032` cerrados; `39/39` tests OK, ESLint y `vite build` OK).
