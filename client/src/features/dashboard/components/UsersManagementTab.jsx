import { useMemo, useState } from "react";
import {
  createUser,
  updateUser,
  updateUserRole,
  deleteUser,
} from "../../../services/userService";

const ROLE_LABELS = {
  client: "Cliente",
  employee: "Empleado",
  manager: "Manager",
  admin: "Admin",
};

const canManageRole = (actorRole, targetRole) => {
  if (actorRole === "admin") return true;
  if (actorRole === "manager") {
    return targetRole === "client" || targetRole === "employee";
  }
  return false;
};

const formatDateShort = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("es-AR");
};

const EMPTY_CREATE_FORM = {
  username: "",
  email: "",
  password: "",
  role: "employee",
};

const UsersManagementTab = ({ users, currentUser, onRefresh, onFeedback }) => {
  const isAdmin = currentUser?.role === "admin";
  const assignableRoles = isAdmin
    ? ["client", "employee", "manager", "admin"]
    : ["client", "employee"];

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createForm, setCreateForm] = useState(EMPTY_CREATE_FORM);

  const [editingUserId, setEditingUserId] = useState(null);
  const [editForm, setEditForm] = useState({
    username: "",
    email: "",
    password: "",
  });

  const [roleDraftByUser, setRoleDraftByUser] = useState({});
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return users.filter((item) => {
      if (roleFilter !== "all" && item.role !== roleFilter) return false;
      if (!query) return true;
      return (
        String(item.username || "")
          .toLowerCase()
          .includes(query) ||
        String(item.email || "")
          .toLowerCase()
          .includes(query)
      );
    });
  }, [users, roleFilter, search]);

  const handleCreateSubmit = async (event) => {
    event.preventDefault();
    onFeedback(null);

    if (createForm.password.trim().length < 8) {
      onFeedback({
        type: "error",
        text: "La contraseña debe tener al menos 8 caracteres.",
      });
      return;
    }

    try {
      setBusyId("create");
      const res = await createUser({
        username: createForm.username.trim(),
        email: createForm.email.trim(),
        password: createForm.password,
        role: createForm.role,
      });
      onFeedback({
        type: "success",
        text: res.message || "Usuario creado correctamente.",
      });
      setCreateForm(EMPTY_CREATE_FORM);
      setShowCreateForm(false);
      await onRefresh();
    } catch (err) {
      onFeedback({
        type: "error",
        text: err.message || "No se pudo crear el usuario.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const startEdit = (item) => {
    setConfirmDeleteId(null);
    setEditingUserId(item._id);
    setEditForm({
      username: item.username || "",
      email: item.email || "",
      password: "",
    });
  };

  const handleEditSubmit = async (event, userId) => {
    event.preventDefault();
    onFeedback(null);

    const payload = {
      username: editForm.username.trim(),
      email: editForm.email.trim(),
    };

    if (editForm.password.trim() !== "") {
      if (editForm.password.trim().length < 8) {
        onFeedback({
          type: "error",
          text: "La nueva contraseña debe tener al menos 8 caracteres.",
        });
        return;
      }
      payload.password = editForm.password;
    }

    try {
      setBusyId(userId);
      await updateUser(userId, payload);
      onFeedback({
        type: "success",
        text: "Datos de usuario actualizados correctamente.",
      });
      setEditingUserId(null);
      await onRefresh();
    } catch (err) {
      onFeedback({
        type: "error",
        text: err.message || "No se pudo actualizar el usuario.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleRoleChange = async (item) => {
    const nextRole = roleDraftByUser[item._id] ?? item.role;
    if (nextRole === item.role) return;

    onFeedback(null);
    try {
      setBusyId(`role-${item._id}`);
      const res = await updateUserRole(item._id, nextRole);
      onFeedback({
        type: "success",
        text: res.message || "Rol actualizado correctamente.",
      });
      setRoleDraftByUser((prev) => {
        const copy = { ...prev };
        delete copy[item._id];
        return copy;
      });
      await onRefresh();
    } catch (err) {
      onFeedback({
        type: "error",
        text: err.message || "No se pudo cambiar el rol.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (userId) => {
    onFeedback(null);
    try {
      setBusyId(`delete-${userId}`);
      const res = await deleteUser(userId);
      onFeedback({
        type: "success",
        text: res.message || "Usuario eliminado correctamente.",
      });
      setConfirmDeleteId(null);
      await onRefresh();
    } catch (err) {
      onFeedback({
        type: "error",
        text: err.message || "No se pudo eliminar el usuario.",
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="panel-section">
      <div className="panel-toolbar">
        <input
          type="search"
          className="panel-search"
          placeholder="Buscar por usuario o correo..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button
          type="button"
          className="panel-btn panel-btn--primary"
          onClick={() => setShowCreateForm((prev) => !prev)}
        >
          {showCreateForm ? "Cerrar formulario" : "+ Nuevo usuario"}
        </button>
      </div>

      <div className="panel-filter-row">
        {[
          { key: "all", label: "Todos" },
          ...assignableRoles.map((role) => ({
            key: role,
            label: ROLE_LABELS[role] || role,
          })),
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            className={`panel-chip ${roleFilter === item.key ? "is-active" : ""}`}
            onClick={() => setRoleFilter(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {showCreateForm && (
        <form className="panel-form-card" onSubmit={handleCreateSubmit}>
          <h3>Crear nueva cuenta de usuario</h3>
          <p className="panel-form-hint">
            {isAdmin
              ? "Como admin podés crear cuentas de cualquier rol."
              : "Como manager podés crear cuentas con rol Cliente o Empleado."}
          </p>
          <div className="panel-form-grid">
            <label className="panel-field">
              <span>Nombre de usuario *</span>
              <input
                type="text"
                value={createForm.username}
                onChange={(e) =>
                  setCreateForm((prev) => ({ ...prev, username: e.target.value }))
                }
                placeholder="Ej: lucas_ventas"
                required
              />
            </label>
            <label className="panel-field">
              <span>Correo electrónico *</span>
              <input
                type="email"
                value={createForm.email}
                onChange={(e) =>
                  setCreateForm((prev) => ({ ...prev, email: e.target.value }))
                }
                placeholder="usuario@chenille.com"
                required
              />
            </label>
            <label className="panel-field">
              <span>Contraseña (mín. 8 caracteres) *</span>
              <input
                type="password"
                value={createForm.password}
                onChange={(e) =>
                  setCreateForm((prev) => ({ ...prev, password: e.target.value }))
                }
                minLength={8}
                required
              />
            </label>
            <label className="panel-field">
              <span>Rol *</span>
              <select
                value={createForm.role}
                onChange={(e) =>
                  setCreateForm((prev) => ({ ...prev, role: e.target.value }))
                }
              >
                {assignableRoles.map((role) => (
                  <option key={role} value={role}>
                    {ROLE_LABELS[role] || role}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="panel-actions">
            <button
              type="submit"
              className="panel-btn panel-btn--success"
              disabled={busyId === "create"}
            >
              {busyId === "create" ? "Creando..." : "Crear usuario"}
            </button>
            <button
              type="button"
              className="panel-btn panel-btn--secondary"
              onClick={() => setShowCreateForm(false)}
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {filteredUsers.length === 0 ? (
        <p className="panel-empty">No se encontraron usuarios con ese filtro.</p>
      ) : (
        <div className="panel-cards">
          {filteredUsers.map((item) => {
            const isSelf = String(item._id) === String(currentUser?.id);
            const canManage = canManageRole(currentUser?.role, item.role);
            const isEditing = editingUserId === item._id;
            const roleDraft = roleDraftByUser[item._id] ?? item.role;

            return (
              <article key={item._id} className="panel-card">
                <div className="panel-card__top">
                  <div>
                    <h3>
                      {item.username}{" "}
                      {isSelf && (
                        <span className="panel-tag panel-tag--muted">
                          Tu cuenta
                        </span>
                      )}
                    </h3>
                    <small>
                      {item.email} · Alta: {formatDateShort(item.createdAt)}
                    </small>
                  </div>
                  <div className="panel-badges">
                    <span className={`panel-badge panel-badge--role-${item.role}`}>
                      {ROLE_LABELS[item.role] || item.role}
                    </span>
                    <span
                      className={`panel-badge ${
                        item.isActive
                          ? "panel-badge--confirmed"
                          : "panel-badge--cancelled"
                      }`}
                    >
                      {item.isActive ? "Activo" : "Inactivo"}
                    </span>
                  </div>
                </div>

                {isEditing ? (
                  <form
                    className="panel-inline-edit"
                    onSubmit={(e) => handleEditSubmit(e, item._id)}
                  >
                    <div className="panel-form-grid">
                      <label className="panel-field">
                        <span>Usuario *</span>
                        <input
                          type="text"
                          value={editForm.username}
                          onChange={(e) =>
                            setEditForm((prev) => ({
                              ...prev,
                              username: e.target.value,
                            }))
                          }
                          required
                        />
                      </label>
                      <label className="panel-field">
                        <span>Correo *</span>
                        <input
                          type="email"
                          value={editForm.email}
                          onChange={(e) =>
                            setEditForm((prev) => ({
                              ...prev,
                              email: e.target.value,
                            }))
                          }
                          required
                        />
                      </label>
                      <label className="panel-field">
                        <span>Nueva contraseña (opcional, mín. 8)</span>
                        <input
                          type="password"
                          value={editForm.password}
                          onChange={(e) =>
                            setEditForm((prev) => ({
                              ...prev,
                              password: e.target.value,
                            }))
                          }
                          placeholder="Dejar vacío para mantener"
                          minLength={8}
                        />
                      </label>
                    </div>
                    <div className="panel-actions">
                      <button
                        type="submit"
                        className="panel-btn panel-btn--success"
                        disabled={busyId === item._id}
                      >
                        {busyId === item._id ? "Guardando..." : "Guardar cambios"}
                      </button>
                      <button
                        type="button"
                        className="panel-btn panel-btn--secondary"
                        onClick={() => setEditingUserId(null)}
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="panel-card__footer">
                    <div className="panel-actions">
                      {isAdmin && !isSelf && (
                        <div className="panel-confirm-group">
                          <select
                            aria-label={`Rol de ${item.username}`}
                            value={roleDraft}
                            onChange={(e) =>
                              setRoleDraftByUser((prev) => ({
                                ...prev,
                                [item._id]: e.target.value,
                              }))
                            }
                            disabled={busyId === `role-${item._id}`}
                          >
                            {assignableRoles.map((role) => (
                              <option key={role} value={role}>
                                {ROLE_LABELS[role] || role}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            className="panel-btn panel-btn--secondary"
                            onClick={() => handleRoleChange(item)}
                            disabled={
                              roleDraft === item.role ||
                              busyId === `role-${item._id}`
                            }
                          >
                            {busyId === `role-${item._id}`
                              ? "Aplicando..."
                              : "Cambiar rol"}
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="panel-actions">
                      {canManage && (
                        <button
                          type="button"
                          className="panel-btn panel-btn--secondary"
                          onClick={() => startEdit(item)}
                        >
                          Editar
                        </button>
                      )}

                      {canManage && !isSelf && (
                        confirmDeleteId === item._id ? (
                          <>
                            <button
                              type="button"
                              className="panel-btn panel-btn--danger-solid"
                              onClick={() => handleDelete(item._id)}
                              disabled={busyId === `delete-${item._id}`}
                            >
                              {busyId === `delete-${item._id}`
                                ? "Eliminando..."
                                : "Confirmar baja"}
                            </button>
                            <button
                              type="button"
                              className="panel-btn panel-btn--secondary"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancelar
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="panel-btn panel-btn--danger"
                            onClick={() => setConfirmDeleteId(item._id)}
                          >
                            Eliminar
                          </button>
                        )
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default UsersManagementTab;
