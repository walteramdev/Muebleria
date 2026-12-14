import { useMemo, useState } from "react";
import {
  updateClientAdministrative,
  changeClientStatus,
  deleteClient,
} from "../../../services/clientService";

const STATUS_LABELS = {
  active: "Activo",
  inactive: "Inactivo",
  suspended: "Suspendido",
  blocked: "Bloqueado",
};

const EMPTY_FORM = {
  nationalId: "",
  firstName: "",
  lastName: "",
  phone: "",
  address: "",
  notes: "",
};

const ClientsManagementTab = ({ clients, onRefresh, onFeedback }) => {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(EMPTY_FORM);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const filteredClients = useMemo(() => {
    const query = search.trim().toLowerCase();
    return clients.filter((client) => {
      if (statusFilter !== "all" && client.status !== statusFilter) {
        return false;
      }
      if (!query) return true;
      const haystack = [
        client.firstName,
        client.lastName,
        client.nationalId,
        client.phone,
        client.address,
        client.user?.username,
        client.user?.email,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [clients, statusFilter, search]);

  const startEdit = (client) => {
    setConfirmDeleteId(null);
    setEditingId(client._id);
    setEditForm({
      nationalId: client.nationalId || "",
      firstName: client.firstName || "",
      lastName: client.lastName || "",
      phone: client.phone || "",
      address: client.address || "",
      notes: client.notes || "",
    });
  };

  const handleEditSubmit = async (event, clientId) => {
    event.preventDefault();
    onFeedback(null);

    const nationalId = editForm.nationalId.trim();
    if (nationalId.length < 4 || nationalId.length > 9) {
      onFeedback({
        type: "error",
        text: "El DNI debe tener entre 4 y 9 caracteres.",
      });
      return;
    }

    try {
      setBusyId(clientId);
      const res = await updateClientAdministrative(clientId, {
        nationalId,
        firstName: editForm.firstName.trim(),
        lastName: editForm.lastName.trim(),
        phone: editForm.phone.trim(),
        address: editForm.address.trim(),
        notes: editForm.notes.trim(),
      });
      onFeedback({
        type: "success",
        text: res.message || "Datos del cliente actualizados con éxito.",
      });
      setEditingId(null);
      await onRefresh();
    } catch (err) {
      onFeedback({
        type: "error",
        text: err.message || "No se pudieron actualizar los datos del cliente.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleStatusChange = async (clientId, action) => {
    onFeedback(null);
    try {
      setBusyId(`${action}-${clientId}`);
      const res = await changeClientStatus(clientId, action);
      onFeedback({
        type: "success",
        text: res.message || "Estado del cliente actualizado.",
      });
      await onRefresh();
    } catch (err) {
      onFeedback({
        type: "error",
        text: err.message || "No se pudo cambiar el estado del cliente.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (clientId) => {
    onFeedback(null);
    try {
      setBusyId(`delete-${clientId}`);
      const res = await deleteClient(clientId);
      onFeedback({
        type: "success",
        text: res.message || "Cliente eliminado con éxito.",
      });
      setConfirmDeleteId(null);
      await onRefresh();
    } catch (err) {
      onFeedback({
        type: "error",
        text: err.message || "No se pudo eliminar el cliente.",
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
          placeholder="Buscar por nombre, DNI, teléfono o correo..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="panel-filter-row">
        {[
          { key: "all", label: "Todos" },
          { key: "active", label: "Activos" },
          { key: "inactive", label: "Inactivos" },
          { key: "suspended", label: "Suspendidos" },
          { key: "blocked", label: "Bloqueados" },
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

      {filteredClients.length === 0 ? (
        <p className="panel-empty">No se encontraron clientes con ese filtro.</p>
      ) : (
        <div className="panel-cards">
          {filteredClients.map((client) => {
            const isEditing = editingId === client._id;

            return (
              <article key={client._id} className="panel-card">
                <div className="panel-card__top">
                  <div>
                    <h3>
                      {client.firstName} {client.lastName}
                    </h3>
                    <small>
                      DNI {client.nationalId} · Usuario:{" "}
                      {client.user?.username || "—"} (
                      {client.user?.email || "—"})
                    </small>
                  </div>
                  <div className="panel-badges">
                    <span
                      className={`panel-badge ${
                        client.status === "active"
                          ? "panel-badge--confirmed"
                          : client.status === "inactive"
                            ? "panel-badge--pending"
                            : "panel-badge--cancelled"
                      }`}
                    >
                      {STATUS_LABELS[client.status] || client.status}
                    </span>
                  </div>
                </div>

                {!isEditing ? (
                  <>
                    <div className="panel-meta">
                      <span>
                        <strong>Teléfono:</strong> {client.phone}
                      </span>
                      <span>
                        <strong>Dirección:</strong> {client.address}
                      </span>
                    </div>

                    {client.notes && (
                      <p className="panel-note">
                        <strong>Notas:</strong> {client.notes}
                      </p>
                    )}

                    <div className="panel-card__footer">
                      <div className="panel-actions">
                        {client.status !== "active" && (
                          <button
                            type="button"
                            className="panel-btn panel-btn--success"
                            onClick={() =>
                              handleStatusChange(client._id, "activate")
                            }
                            disabled={busyId === `activate-${client._id}`}
                          >
                            Activar
                          </button>
                        )}
                        {client.status !== "inactive" && (
                          <button
                            type="button"
                            className="panel-btn panel-btn--secondary"
                            onClick={() =>
                              handleStatusChange(client._id, "deactivate")
                            }
                            disabled={busyId === `deactivate-${client._id}`}
                          >
                            Desactivar
                          </button>
                        )}
                        {client.status !== "suspended" && (
                          <button
                            type="button"
                            className="panel-btn panel-btn--warning"
                            onClick={() =>
                              handleStatusChange(client._id, "suspend")
                            }
                            disabled={busyId === `suspend-${client._id}`}
                          >
                            Suspender
                          </button>
                        )}
                      </div>

                      <div className="panel-actions">
                        <button
                          type="button"
                          className="panel-btn panel-btn--secondary"
                          onClick={() => startEdit(client)}
                        >
                          Editar
                        </button>
                        {confirmDeleteId === client._id ? (
                          <>
                            <button
                              type="button"
                              className="panel-btn panel-btn--danger-solid"
                              onClick={() => handleDelete(client._id)}
                              disabled={busyId === `delete-${client._id}`}
                            >
                              {busyId === `delete-${client._id}`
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
                            onClick={() => setConfirmDeleteId(client._id)}
                          >
                            Eliminar
                          </button>
                        )}
                      </div>
                    </div>
                  </>
                ) : (
                  <form
                    className="panel-inline-edit"
                    onSubmit={(e) => handleEditSubmit(e, client._id)}
                  >
                    <div className="panel-form-grid">
                      <label className="panel-field">
                        <span>DNI (4–9 caracteres) *</span>
                        <input
                          type="text"
                          value={editForm.nationalId}
                          onChange={(e) =>
                            setEditForm((prev) => ({
                              ...prev,
                              nationalId: e.target.value,
                            }))
                          }
                          minLength={4}
                          maxLength={9}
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
                          maxLength={20}
                          required
                        />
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
                          minLength={2}
                          maxLength={50}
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
                          minLength={2}
                          maxLength={50}
                          required
                        />
                      </label>
                      <label className="panel-field panel-field--full">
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
                          maxLength={200}
                          required
                        />
                      </label>
                      <label className="panel-field panel-field--full">
                        <span>Notas administrativas</span>
                        <textarea
                          rows={2}
                          value={editForm.notes}
                          onChange={(e) =>
                            setEditForm((prev) => ({
                              ...prev,
                              notes: e.target.value,
                            }))
                          }
                          maxLength={500}
                        />
                      </label>
                    </div>
                    <div className="panel-actions">
                      <button
                        type="submit"
                        className="panel-btn panel-btn--success"
                        disabled={busyId === client._id}
                      >
                        {busyId === client._id ? "Guardando..." : "Guardar cambios"}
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

export default ClientsManagementTab;
