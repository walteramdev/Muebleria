# AGENTS.md — Instrucciones para Agentes de IA (Proyecto Chenille)

- **Repositorio:** `Muebleria` (e-commerce + POS de la mueblería Chenille, stack MERN)
- **Última revisión:** 2026-12-04 (commit base `6d8a6ba`, rama `Changes`)

---

## 1. Lectura obligatoria antes de trabajar

Antes de proponer o aplicar cambios, leé la documentación pertinente del repositorio:

1. [docs/AI_CONTEXT.md](./docs/AI_CONTEXT.md) — Arquitectura real, modelos, 42 endpoints, integraciones externas, variables de entorno por nombre y reglas observables.
2. [docs/audit/AUDIT_LOG.md](./docs/audit/AUDIT_LOG.md) — Registro trazable de la auditoría técnica (`AUD-001` a `AUD-069` + `AUD-021b`) y dudas de negocio pendientes.
3. [README_FRONTEND.md](./README_FRONTEND.md) — Rutas, estructura real y estado del frontend en `client/`.
4. [docs/AI_HANDOFF.md](./docs/AI_HANDOFF.md) — Estado actual verificable, problemas conocidos, decisiones pendientes y hoja de ruta recomendada.

**No asumas que la documentación está actualizada:** inspeccioná siempre el código fuente real antes de afirmar cómo funciona un módulo.

---

## 2. Resumen del stack y comandos declarados

No existe `package.json` en la raíz; `backend/` y `client/` se gestionan por separado.

- **Backend (`backend/package.json`):** Node.js, Express `^5.2.1` (instalado `5.2.1`), Mongoose `^9.3.3` (instalado `9.10.1`), `jsonwebtoken`, `bcrypt`, `cookie-parser`, `cors`, `dotenv`, `nodemailer`. Punto de entrada real: `backend/server.js`.
  - `npm run dev` → `nodemon server.js`
  - `npm start` → `node server.js`
  - `npm test` → `node --test test/**/*.test.js` (suite unitaria en `backend/test/`, sin escribir en Atlas)
- **Frontend (`client/package.json`):** React `^19.2.4`, `react-router-dom ^7.13.2`, `lenis`, Vite `^8.0.10`, ESLint `^9.39.4` + Bootstrap 5.3.3 por CDN en `client/index.html` y Cloudinary directo desde el cliente.
  - `npm run dev` → `vite`
  - `npm run build` → `vite build`
  - `npm run lint` → `eslint .`
  - `npm run preview` → `vite preview`
- **Pruebas automatizadas:** `backend/test/` cuenta con 30 tests unitarios con `node --test` (mocks en memoria, sin tocar Atlas); `client/` no tiene suite automatizada. Nunca afirmes que un test pasó o que una funcionalidad funciona en ejecución si no lo verificaste mediante una ejecución autorizada.

---

## 3. Reglas obligatorias de trabajo

1. **Inspeccionar antes de asumir:** verificá archivos, rutas, firmas y contratos reales en el código antes de diseñar o responder.
2. **Planificar cambios significativos:** identificá el alcance exacto (archivos afectados, dependencias, riesgos) y presentá un plan al usuario antes de editar código funcional.
3. **Precisión y trazabilidad:** no inventes funcionalidades, versiones reales, resultados de pruebas ni decisiones de negocio. En informes o documentación técnica, distinguí entre `[VERIFICADO: ruta:línea]`, `[INFERIDO]` y `[PENDIENTE DE CONFIRMAR]`.
4. **Transparencia de verificación:** al finalizar cualquier tarea, informá explícitamente qué verificaste, cómo lo verificaste y qué quedó sin verificar.
5. **No corregir fuera de alcance:** si detectás bugs o deuda técnica ajenos a la tarea actual, registralos e informalos sin modificar código no autorizado.
6. **Mantener la documentación viva:** cuando un cambio autorizado modifique arquitectura, rutas, contratos, variables de entorno o estado conocido, evaluá y actualizá `docs/AI_CONTEXT.md`, `README_FRONTEND.md`, `docs/audit/AUDIT_LOG.md` o `docs/AI_HANDOFF.md` según corresponda.
7. **Reglas financieras y de negocio:** no cambies lógica de precios, descuentos, vuelto, caja o permisos basándote en suposiciones; si la regla esperada está pendiente, consultá primero al desarrollador (Walter).

---

## 4. Seguridad, secretos y aprobaciones requeridas

1. **Secretos estrictamente prohibidos:** nunca abras, imprimas ni transcribas `backend/.env`, credenciales, tokens, contraseñas ni claves privadas. Podés documentar únicamente los nombres de variables de entorno referenciadas en código.
2. **Acciones que requieren autorización explícita previa (presentando comando exacto, propósito y entorno objetivo):**
   - Operaciones destructivas (borrado de archivos/datos, reescritura de historial Git, `git push --force`).
   - Operaciones que modifiquen el repositorio Git (`git commit`, `git push`, cambio de rama, `merge`/`rebase`).
   - Migraciones, scripts o pruebas que escriban en **MongoDB Atlas** (base de datos de desarrollo configurada en `DB_URI`).
   - Instalación, eliminación o actualización de dependencias (`npm install`/`update`) o herramientas del sistema.
   - Cambios en configuración funcional, despliegue o servicios externos (Atlas, Gmail SMTP, Cloudinary).
3. **Respetar límites y puntos de parada:** si una instrucción entra en conflicto con las restricciones de seguridad o excede el alcance aprobado, detenete, explicá el motivo y pedí confirmación en lugar de improvisar.

---

## 5. Soporte en Antigravity y alcance de este archivo

- **Carga nativa verificada:** Antigravity descubre y aplica automáticamente `AGENTS.md` en la raíz del workspace como regla siempre activa (`always_on`, límite `24 KB` por archivo), por lo que no se requieren archivos duplicados (`GEMINI.md` ni `.agent/rules/`).
- **Límite de seguridad:** `AGENTS.md` es una guía de comportamiento para el modelo y **NO constituye una barrera técnica de permisos**. Los controles técnicos deben mantenerse activos en la configuración de permisos de Antigravity (aprobación de comandos, escritura de archivos y acceso a red/secretos).
