import { useMemo, useState } from "react";
import {
  createEmployee,
  updateEmployee,
  changeEmployeeStatus,
  deleteEmployee,
} from "../../../services/employeeService";

const STATUS_LABELS = {
  active: "Activo",
  inactive: "Inactivo",
  suspended: "Suspendido",
};

const MARITAL_LABELS = {
  single: "Soltero/a",
  married: "Casado/a",
  divorced: "Divorciado/a",
  widowed: "Viudo/a",
};

const ROLE_LABELS = {
  employee: "Empleado",
  manager: "Manager",
  admin: "Admin",
};

const STAFF_ROLES = ["employee", "manager", "admin"];

const canManageRole = (actorRole, targetRole) => {
  if (actorRole === "admin") return true;
  if (actorRole === "manager") {
    return targetRole === "client" || targetRole === "employee";
  }
  return false;
};

const EMPTY_FORM = {
  userId: "",
  nationalId: "",
  firstName: "",
  lastName: "",
  phone: "",
  address: "",
  maritalStatus: "single",
  notes: "",
};

const EmployeesManagementTab = ({
  employees,
  users,
  currentUser,
  onRefresh,
  onFeedback,
}) => {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createForm, setCreateForm] = useState(EMPTY_FORM);

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(EMPTY_FORM);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const linkedUserIds = useMemo(
    () =>
      new Set(
        employees
          .map((emp) => String(emp.user?._id || emp.user || ""))
          .filter(Boolean),
      ),
    [employees],
  );

  const eligibleUsers = useMemo(
    () =>
      users.filter(
        (u) =>
          u.isActive !== false &&
          STAFF_ROLES.includes(u.role) &&
          canManageRole(currentUser?.role, u.role) &&
          !linkedUserIds.has(String(u._id)),
      ),
    [users, currentUser?.role, linkedUserIds],
  );

  const filteredEmployees = useMemo(() => {
    const query = search.trim().toLowerCase();
    return employees.filter((emp) => {
      if (statusFilter !== "all" && emp.status !== statusFilter) return false;
      if (!query) return true;
      const haystack = [
        emp.firstName,
        emp.lastName,
        emp.nationalId,
        emp.phone,
        emp.user?.username,
        emp.user?.email,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [employees, statusFilter, search]);

  const handleCreateSubmit = async (event) => {
    event.preventDefault();
    onFeedback(null);

    if (!createForm.userId) {
      onFeedback({
        type: "error",
        text: "Seleccioná un usuario interno para asociar el legajo.",
      });
      return;
    }

    try {
      setBusyId("create");
      const res = await createEmployee({
        userId: createForm.userId,
        nationalId: createForm.nationalId.trim(),
        firstName: createForm.firstName.trim(),
        lastName: createForm.lastName.trim(),
        phone: createForm.phone.trim(),
        address: createForm.address.trim(),
        maritalStatus: createForm.maritalStatus,
        notes: createForm.notes.trim(),
      });
      onFeedback({
        type: "success",
        text: res.message || "Legajo de empleado creado con éxito.",
      });
      setCreateForm(EMPTY_FORM);
      setShowCreateForm(false);
      await onRefresh();
    } catch (err) {
      onFeedback({
        type: "error",
        text: err.message || "No se pudo crear el legajo de empleado.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const startEdit = (emp) => {
    setConfirmDeleteId(null);
    setEditingId(emp._id);
    setEditForm({
      userId: emp.user?._id || emp.user || "",
      nationalId: emp.nationalId || "",
      firstName: emp.firstName || "",
      lastName: emp.lastName || "",
      phone: emp.phone || "",
      address: emp.address || "",
      maritalStatus: emp.maritalStatus || "single",
      notes: emp.notes || "",
    });
  };

  const handleEditSubmit = async (event, employeeId) => {
    event.preventDefault();
    onFeedback(null);

    try {
      setBusyId(employeeId);
      const res = await updateEmployee(employeeId, {
        nationalId: editForm.nationalId.trim(),
        firstName: editForm.firstName.trim(),
        lastName: editForm.lastName.trim(),
        phone: editForm.phone.trim(),
        address: editForm.address.trim(),
        maritalStatus: editForm.maritalStatus,
        notes: editForm.notes.trim(),
      });
      onFeedback({
        type: "success",
        text: res.message || "Legajo actualizado con éxito.",
      });
      setEditingId(null);
      await onRefresh();
    } catch (err) {
      onFeedback({
        type: "error",
        text: err.message || "No se pudo actualizar el empleado.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleStatusChange = async (employeeId, action) => {
    onFeedback(null);
    try {
      setBusyId(`${action}-${employeeId}`);
      const res = await changeEmployeeStatus(employeeId, action);
      onFeedback({
        type: "success",
        text: res.message || "Estado actualizado.",
      });
      await onRefresh();
    } catch (err) {
      onFeedback({
        type: "error",
        text: err.message || "No se pudo cambiar el estado del empleado.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (employeeId) => {
    onFeedback(null);
    try {
      setBusyId(`delete-${employeeId}`);
      const res = await deleteEmployee(employeeId);
      onFeedback({
        type: "success",
        text: res.message || "Empleado eliminado con éxito.",
      });
      setConfirmDeleteId(null);
      await onRefresh();
    } catch (err) {
      onFeedback({
        type: "error",
        text: err.message || "No se pudo eliminar el empleado.",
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
          placeholder="Buscar por nombre, DNI, usuario o correo..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button
          type="button"
          className="panel-btn panel-btn--primary"
          onClick={() => setShowCreateForm((prev) => !prev)}
        >
          {showCreateForm ? "Cerrar formulario" : "+ Nuevo legajo"}
        </button>
      </div>

      <div className="panel-filter-row">
        {[
          { key: "all", label: "Todos" },
          { key: "active", label: "Activos" },
          { key: "inactive", label: "Inactivos" },
          { key: "suspended", label: "Suspendidos" },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            className={`panel-chip ${statusFilter === item.key ? "is-active" : ""}`}
            onClick={() => setStatusFilter(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {showCreateForm && (
        <form className="panel-form-card" onSubmit={handleCreateSubmit}>
          <h3>Crear legajo de empleado</h3>
          {eligibleUsers.length === 0 ? (
            <p className="panel-form-hint">
              No hay usuarios internos disponibles sin legajo (según tu nivel de
              permisos). Creá primero un usuario en la solapa{" "}
              <strong>Usuarios</strong>.
            </p>
          ) : (
            <>
              <div className="panel-form-grid">
                <label className="panel-field panel-field--full">
                  <span>Usuario vinculado *</span>
                  <select
                    value={createForm.userId}
                    onChange={(e) =>
                      setCreateForm((prev) => ({
                        ...prev,
                        userId: e.target.value,
                      }))
                    }
                    required
                  >
                    <option value="">Seleccionar usuario interno...</option>
                    {eligibleUsers.map((u) => (
                      <option key={u._id} value={u._id}>
                        {u.username} ({u.email}) — {ROLE_LABELS[u.role] || u.role}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="panel-field">
                  <span>DNI / Documento *</span>
                  <input
                    type="text"
                    value={createForm.nationalId}
                    onChange={(e) =>
                      setCreateForm((prev) => ({
                        ...prev,
                        nationalId: e.target.value,
                      }))
                    }
                    required
                  />
                </label>

                <label className="panel-field">
                  <span>Estado civil *</span>
                  <select
                    value={createForm.maritalStatus}
                    onChange={(e) =>
                      setCreateForm((prev) => ({
                        ...prev,
                        maritalStatus: e.target.value,
                      }))
                    }
                  >
                    {Object.entries(MARITAL_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="panel-field">
                  <span>Nombre *</span>
                  <input
                    type="text"
                    value={createForm.firstName}
                    onChange={(e) =>
                      setCreateForm((prev) => ({
                        ...prev,
                        firstName: e.target.value,
                      }))
                    }
                    required
                  />
                </label>

                <label className="panel-field">
                  <span>Apellido *</span>
                  <input
                    type="text"
                    value={createForm.lastName}
                    onChange={(e) =>
                      setCreateForm((prev) => ({
                        ...prev,
                        lastName: e.target.value,
                      }))
                    }
                    required
                  />
                </label>

                <label className="panel-field">
                  <span>Teléfono *</span>
                  <input
                    type="tel"
                    value={createForm.phone}
                    onChange={(e) =>
                      setCreateForm((prev) => ({
                        ...prev,
                        phone: e.target.value,
                      }))
                    }
                    required
                  />
                </label>

                <label className="panel-field">
                  <span>Dirección *</span>
                  <input
                    type="text"
                    value={createForm.address}
                    onChange={(e) =>
                      setCreateForm((prev) => ({
                        ...prev,
                        address: e.target.value,
                      }))
                    }
                    required
                  />
                </label>

                <label className="panel-field panel-field--full">
                  <span>Notas (opcional)</span>
                  <textarea
                    rows={2}
                    value={createForm.notes}
                    onChange={(e) =>
                      setCreateForm((prev) => ({
                        ...prev,
                        notes: e.target.value,
                      }))
                    }
                    placeholder="Turno, sucursal, observaciones internas..."
                  />
                </label>
              </div>

              <div className="panel-actions">
                <button
                  type="submit"
                  className="panel-btn panel-btn--success"
                  disabled={busyId === "create"}
                >
                  {busyId === "create" ? "Creando..." : "Crear legajo"}
                </button>
                <button
                  type="button"
                  className="panel-btn panel-btn--secondary"
                  onClick={() => setShowCreateForm(false)}
                >
                  Cancelar
                </button>
              </div>
            </>
          )}
        </form>
      )}

      {filteredEmployees.length === 0 ? (
        <p className="panel-empty">No se encontraron empleados con ese filtro.</p>
      ) : (
        <div className="panel-cards">
          {filteredEmployees.map((emp) => {
            const targetRole = emp.user?.role || "employee";
            const canManage = canManageRole(currentUser?.role, targetRole);
            const isEditing = editingId === emp._id;

            return (
              <article key={emp._id} className="panel-card">
                <div className="panel-card__top">
                  <div>
                    <h3>
                      {emp.firstName} {emp.lastName}
                    </h3>
                    <small>
                      DNI {emp.nationalId} · Usuario:{" "}
                      {emp.user?.username || "—"} ({emp.user?.email || "—"})
                    </small>
                  </div>
                  <div className="panel-badges">
                    <span className={`panel-badge panel-badge--role-${targetRole}`}>
                      {ROLE_LABELS[targetRole] || targetRole}
                    </span>
                    <span
                      className={`panel-badge ${
                        emp.status === "active"
                          ? "panel-badge--confirmed"
                          : emp.status === "inactive"
                            ? "panel-badge--pending"
                            : "panel-badge--cancelled"
                      }`}
                    >
                      {STATUS_LABELS[emp.status] || emp.status}
                    </span>
                  </div>
                </div>

                {!isEditing ? (
                  <>
                    <div className="panel-meta">
                      <span>
                        <strong>Teléfono:</strong> {emp.phone}
                      </span>
                      <span>
                        <strong>Dirección:</strong> {emp.address}
                      </span>
                      <span>
                        <strong>Estado civil:</strong>{" "}
                        {MARITAL_LABELS[emp.maritalStatus] || emp.maritalStatus}
                      </span>
                    </div>

                    {emp.notes && (
                      <p className="panel-note">
                        <strong>Notas:</strong> {emp.notes}
                      </p>
                    )}

                    <div className="panel-card__footer">
                      {!canManage ? (
                        <span className="panel-tag panel-tag--muted">
                          Legajo de rol {ROLE_LABELS[targetRole] || targetRole}{" "}
                          (solo administrable por admin)
                        </span>
                      ) : (
                        <>
                          <div className="panel-actions">
                            {emp.status !== "active" && (
                              <button
                                type="button"
                                className="panel-btn panel-btn--success"
                                onClick={() =>
                                  handleStatusChange(emp._id, "activate")
                                }
                                disabled={busyId === `activate-${emp._id}`}
                              >
                                Activar
                              </button>
                            )}
                            {emp.status !== "inactive" && (
                              <button
                                type="button"
                                className="panel-btn panel-btn--secondary"
                                onClick={() =>
                                  handleStatusChange(emp._id, "deactivate")
                                }
                                disabled={busyId === `deactivate-${emp._id}`}
                              >
                                Desactivar
                              </button>
                            )}
                            {emp.status !== "suspended" && (
                              <button
                                type="button"
                                className="panel-btn panel-btn--warning"
                                onClick={() =>
                                  handleStatusChange(emp._id, "suspend")
                                }
                                disabled={busyId === `suspend-${emp._id}`}
                              >
                                Suspender
                              </button>
                            )}
                          </div>

                          <div className="panel-actions">
                            <button
                              type="button"
                              className="panel-btn panel-btn--secondary"
                              onClick={() => startEdit(emp)}
                            >
                              Editar
                            </button>
                            {confirmDeleteId === emp._id ? (
                              <>
                                <button
                                  type="button"
                                  className="panel-btn panel-btn--danger-solid"
                                  onClick={() => handleDelete(emp._id)}
                                  disabled={busyId === `delete-${emp._id}`}
                                >
                                  {busyId === `delete-${emp._id}`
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
                                onClick={() => setConfirmDeleteId(emp._id)}
                              >
                                Eliminar
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  </>
                ) : (
                  <form
                    className="panel-inline-edit"
                    onSubmit={(e) => handleEditSubmit(e, emp._id)}
                  >
                    <div className="panel-form-grid">
                      <label className="panel-field">
                        <span>DNI *</span>
                        <input
                          type="text"
                          value={editForm.nationalId}
                          onChange={(e) =>
                            setEditForm((prev) => ({
                              ...prev,
                              nationalId: e.target.value,
                            }))
                          }
                          required
                        />
                      </label>
                      <label className="panel-field">
                        <span>Estado civil *</span>
                        <select
                          value={editForm.maritalStatus}
                          onChange={(e) =>
                            setEditForm((prev) => ({
                              ...prev,
                              maritalStatus: e.target.value,
                            }))
                          }
                        >
                          {Object.entries(MARITAL_LABELS).map(([key, label]) => (
                            <option key={key} value={key}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="panel-field">
                        <span>Nombre *</span>
                        <input
                          type="text"
                          value={editForm.firstName}
                          onChange={(e) =>
                            setEditForm((prev) => ({
                              ...prev,
                              firstName: e.target.value,
                            }))
                          }
                          required
                        />
                      </label>
                      <label className="panel-field">
                        <span>Apellido *</span>
                        <input
                          type="text"
                          value={editForm.lastName}
                          onChange={(e) =>
                            setEditForm((prev) => ({
                              ...prev,
                              lastName: e.target.value,
                            }))
                          }
                          required
                        />
                      </label>
                      <label className="panel-field">
                        <span>Teléfono *</span>
                        <input
                          type="tel"
                          value={editForm.phone}
                          onChange={(e) =>
                            setEditForm((prev) => ({
                              ...prev,
                              phone: e.target.value,
                            }))
                          }
                          required
                        />
                      </label>
                      <label className="panel-field">
                        <span>Dirección *</span>
                        <input
                          type="text"
                          value={editForm.address}
                          onChange={(e) =>
                            setEditForm((prev) => ({
                              ...prev,
                              address: e.target.value,
                            }))
                          }
                          required
                        />
                      </label>
                      <label className="panel-field panel-field--full">
                        <span>Notas</span>
                        <textarea
                          rows={2}
                          value={editForm.notes}
                          onChange={(e) =>
                            setEditForm((prev) => ({
                              ...prev,
                              notes: e.target.value,
                            }))
                          }
                        />
                      </label>
                    </div>
                    <div className="panel-actions">
                      <button
                        type="submit"
                        className="panel-btn panel-btn--success"
                        disabled={busyId === emp._id}
                      >
                        {busyId === emp._id ? "Guardando..." : "Guardar cambios"}
                      </button>
                      <button
                        type="button"
                        className="panel-btn panel-btn--secondary"
                        onClick={() => setEditingId(null)}
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default EmployeesManagementTab;
