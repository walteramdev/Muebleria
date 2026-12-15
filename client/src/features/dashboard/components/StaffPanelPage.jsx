import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { AuthContext } from "../../../../auth/AuthContext";
import { formatPrice } from "../../../utils/formatters";
import {
  getOrders,
  updateOrderPayment,
  confirmOrder,
  cancelOrder,
} from "../../../services/orderService";
import { syncMercadoPagoPayment } from "../../../services/paymentService";
import { getSales } from "../../../services/saleService";
import { getCashRegisters } from "../../../services/cashRegisterService";
import { getUsers } from "../../../services/userService";
import { getEmployees } from "../../../services/employeeService";
import { getClients } from "../../../services/clientService";
import UsersManagementTab from "./UsersManagementTab";
import EmployeesManagementTab from "./EmployeesManagementTab";
import ClientsManagementTab from "./ClientsManagementTab";
import "./StaffPanelPage.css";

const PAYMENT_METHOD_LABELS = {
  cash: "Efectivo",
  card: "Tarjeta",
  transfer: "Transferencia",
  online: "Online",
};

const ORDER_STATUS_LABELS = {
  pending: "Pendiente",
  confirmed: "Confirmado",
  preparing: "En preparación",
  ready: "Listo",
  delivered: "Entregado",
  cancelled: "Cancelado",
};

const PAYMENT_STATUS_LABELS = {
  pending: "Pago pendiente",
  paid: "Pago aprobado",
  failed: "Pago fallido",
  refunded: "Reembolsado",
};

const formatMoney = (value) => {
  const num = Number(value);
  return Number.isFinite(num) ? formatPrice(num) : "$0";
};

const formatDateTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("es-AR", {
    dateStyle: "short",
    timeStyle: "short",
  });
};

const formatPerson = (person, fallback = "—") => {
  if (!person) return fallback;
  const fullName = [person.firstName, person.lastName].filter(Boolean).join(" ");
  if (fullName) {
    return person.nationalId ? `${fullName} (DNI ${person.nationalId})` : fullName;
  }
  return person.username || person.email || fallback;
};

const StaffPanelPage = () => {
  const { user } = useContext(AuthContext);

  const [activeTab, setActiveTab] = useState("orders");
  const [orderFilter, setOrderFilter] = useState("all");

  const [orders, setOrders] = useState([]);
  const [sales, setSales] = useState([]);
  const [cashRegisters, setCashRegisters] = useState([]);
  const [allEmployees, setAllEmployees] = useState([]);
  const [users, setUsers] = useState([]);
  const [clients, setClients] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [busyOrderId, setBusyOrderId] = useState(null);
  const [confirmCancelOrderId, setConfirmCancelOrderId] = useState(null);
  const [selectedEmployeeByOrder, setSelectedEmployeeByOrder] = useState({});

  const fetchAllPanelData = useCallback(async () => {
    const [ordersRes, salesRes, cashRes, empRes, usersRes, clientsRes] =
      await Promise.all([
        getOrders(),
        getSales(),
        getCashRegisters(),
        getEmployees(),
        getUsers(),
        getClients(),
      ]);

    return {
      orders: Array.isArray(ordersRes?.orders) ? ordersRes.orders : [],
      sales: Array.isArray(salesRes?.sales) ? salesRes.sales : [],
      cashRegisters: Array.isArray(cashRes?.cashRegisters)
        ? cashRes.cashRegisters
        : [],
      employees: Array.isArray(empRes?.employees) ? empRes.employees : [],
      users: Array.isArray(usersRes?.users) ? usersRes.users : [],
      clients: Array.isArray(clientsRes?.clients) ? clientsRes.clients : [],
    };
  }, []);

  const refreshData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchAllPanelData();
      setOrders(data.orders);
      setSales(data.sales);
      setCashRegisters(data.cashRegisters);
      setAllEmployees(data.employees);
      setUsers(data.users);
      setClients(data.clients);
    } catch (err) {
      setError(err.message || "Error al cargar los datos del panel.");
    } finally {
      setLoading(false);
    }
  }, [fetchAllPanelData]);

  useEffect(() => {
    let isMounted = true;

    const loadInitial = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await fetchAllPanelData();
        if (!isMounted) return;
        setOrders(data.orders);
        setSales(data.sales);
        setCashRegisters(data.cashRegisters);
        setAllEmployees(data.employees);
        setUsers(data.users);
        setClients(data.clients);
      } catch (err) {
        if (!isMounted) return;
        setError(err.message || "Error al cargar los datos del panel.");
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadInitial();

    return () => {
      isMounted = false;
    };
  }, [fetchAllPanelData]);

  const employees = useMemo(
    () => allEmployees.filter((emp) => emp.status === "active"),
    [allEmployees],
  );

  const defaultEmployeeId = useMemo(() => {
    if (!employees.length) return "";
    const own = employees.find(
      (emp) => String(emp.user?._id || emp.user) === String(user?.id),
    );
    return own?._id || employees[0]?._id || "";
  }, [employees, user?.id]);

  const filteredOrders = useMemo(() => {
    if (orderFilter === "all") return orders;
    return orders.filter((order) => order.status === orderFilter);
  }, [orders, orderFilter]);

  const salesStats = useMemo(() => {
    const totalRevenue = sales.reduce(
      (acc, sale) => acc + Number(sale.total || 0),
      0,
    );
    const webSales = sales.filter((s) => Boolean(s.order)).length;
    const posSales = sales.length - webSales;
    return { totalRevenue, webSales, posSales };
  }, [sales]);

  const handlePaymentUpdate = async (orderId, status) => {
    setFeedback(null);
    setBusyOrderId(orderId);
    try {
      const res = await updateOrderPayment(orderId, status);
      setFeedback({
        type: "success",
        text: res.message || "Estado de pago actualizado.",
      });
      await refreshData();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.message || "No se pudo actualizar el estado de pago.",
      });
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleConfirmOrder = async (order) => {
    setFeedback(null);
    const chosenEmployee =
      selectedEmployeeByOrder[order._id] ?? defaultEmployeeId;

    if (!chosenEmployee) {
      setFeedback({
        type: "error",
        text: "Debés seleccionar un empleado activo para confirmar el pedido.",
      });
      return;
    }

    setBusyOrderId(order._id);
    try {
      const res = await confirmOrder(order._id, chosenEmployee);
      const invoice = res?.sale?.invoiceNumber
        ? ` Factura: ${res.sale.invoiceNumber}.`
        : "";
      setFeedback({
        type: "success",
        text: `${res.message || "Pedido confirmado."}${invoice}`,
      });
      await refreshData();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.message || "No se pudo confirmar el pedido.",
      });
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleSyncOrderPayment = async (orderId) => {
    setFeedback(null);
    setBusyOrderId(orderId);
    try {
      const res = await syncMercadoPagoPayment(orderId);
      setFeedback({
        type: "success",
        text: res.message || "Estado sincronizado con Mercado Pago.",
      });
      await refreshData();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.message || "No se pudo sincronizar con Mercado Pago.",
      });
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleCancelOrder = async (orderId) => {
    setFeedback(null);
    setBusyOrderId(orderId);
    try {
      const res = await cancelOrder(orderId);
      setFeedback({
        type: "success",
        text: res.message || "Pedido cancelado correctamente.",
      });
      setConfirmCancelOrderId(null);
      await refreshData();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.message || "No se pudo cancelar el pedido.",
      });
    } finally {
      setBusyOrderId(null);
    }
  };

  return (
    <main className="panel-container">
      <header className="panel-header">
        <div>
          <h1>Panel de Gestión</h1>
          <p className="panel-subtitle">
            Administrá pedidos web, ventas, cajas, usuarios, empleados y
            clientes.
          </p>
        </div>
        <button
          type="button"
          className="panel-refresh-btn"
          onClick={refreshData}
          disabled={loading}
        >
          {loading ? "Actualizando..." : "Actualizar"}
        </button>
      </header>

      <nav className="panel-tabs" aria-label="Secciones de gestión">
        <button
          type="button"
          className={`panel-tab ${activeTab === "orders" ? "is-active" : ""}`}
          onClick={() => {
            setActiveTab("orders");
            setFeedback(null);
          }}
        >
          Pedidos web ({orders.length})
        </button>
        <button
          type="button"
          className={`panel-tab ${activeTab === "sales" ? "is-active" : ""}`}
          onClick={() => {
            setActiveTab("sales");
            setFeedback(null);
          }}
        >
          Ventas ({sales.length})
        </button>
        <button
          type="button"
          className={`panel-tab ${activeTab === "cash" ? "is-active" : ""}`}
          onClick={() => {
            setActiveTab("cash");
            setFeedback(null);
          }}
        >
          Cajas ({cashRegisters.length})
        </button>
        <button
          type="button"
          className={`panel-tab ${activeTab === "users" ? "is-active" : ""}`}
          onClick={() => {
            setActiveTab("users");
            setFeedback(null);
          }}
        >
          Usuarios ({users.length})
        </button>
        <button
          type="button"
          className={`panel-tab ${activeTab === "employees" ? "is-active" : ""}`}
          onClick={() => {
            setActiveTab("employees");
            setFeedback(null);
          }}
        >
          Empleados ({allEmployees.length})
        </button>
        <button
          type="button"
          className={`panel-tab ${activeTab === "clients" ? "is-active" : ""}`}
          onClick={() => {
            setActiveTab("clients");
            setFeedback(null);
          }}
        >
          Clientes ({clients.length})
        </button>
      </nav>

      {error && (
        <div role="alert" className="panel-banner panel-banner--error">
          {error}
        </div>
      )}

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`panel-banner panel-banner--${feedback.type}`}
        >
          {feedback.text}
        </div>
      )}

      {loading ? (
        <p className="panel-empty">Cargando información...</p>
      ) : activeTab === "orders" ? (
        <section className="panel-section">
          <div className="panel-filter-row">
            {[
              { key: "all", label: "Todos" },
              { key: "pending", label: "Pendientes" },
              { key: "confirmed", label: "Confirmados" },
              { key: "cancelled", label: "Cancelados" },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                className={`panel-chip ${orderFilter === item.key ? "is-active" : ""}`}
                onClick={() => setOrderFilter(item.key)}
              >
                {item.label}
              </button>
            ))}
          </div>

          {filteredOrders.length === 0 ? (
            <p className="panel-empty">
              No hay pedidos registrados para el filtro seleccionado.
            </p>
          ) : (
            <div className="panel-cards">
              {filteredOrders.map((order) => {
                const isPending = order.status === "pending";
                const paymentStatus = order.payment?.status || "pending";
                const isPaid = paymentStatus === "paid";
                const isBusy = busyOrderId === order._id;
                const chosenEmployee =
                  selectedEmployeeByOrder[order._id] ?? defaultEmployeeId;

                return (
                  <article key={order._id} className="panel-card">
                    <div className="panel-card__top">
                      <div>
                        <h3>{order.orderNumber}</h3>
                        <small>{formatDateTime(order.createdAt)}</small>
                      </div>
                      <div className="panel-badges">
                        <span
                          className={`panel-badge panel-badge--${order.status}`}
                        >
                          {ORDER_STATUS_LABELS[order.status] || order.status}
                        </span>
                        <span
                          className={`panel-badge panel-badge--pay-${paymentStatus}`}
                        >
                          {PAYMENT_STATUS_LABELS[paymentStatus] || paymentStatus}
                        </span>
                      </div>
                    </div>

                    <div className="panel-meta">
                      <span>
                        <strong>Cliente:</strong>{" "}
                        {formatPerson(order.client, "Sin datos")}
                      </span>
                      <span>
                        <strong>Método de pago:</strong>{" "}
                        {PAYMENT_METHOD_LABELS[order.payment?.method] ||
                          order.payment?.method ||
                          "—"}
                      </span>
                      {order.sale?.invoiceNumber && (
                        <span>
                          <strong>Factura:</strong> {order.sale.invoiceNumber}
                        </span>
                      )}
                      {order.payment?.providerPaymentId && (
                        <span>
                          <strong>ID Pago MP:</strong>{" "}
                          <code>{order.payment.providerPaymentId}</code>
                          {order.payment?.providerStatus
                            ? ` (${order.payment.providerStatus})`
                            : ""}
                        </span>
                      )}
                    </div>

                    {order.payment?.needsReview && (
                      <div className="panel-banner panel-banner--error" role="alert">
                        <strong>Atención: revisión manual requerida.</strong>{" "}
                        {order.payment.providerStatus === "approved_after_cancel"
                          ? "Se acreditó un pago de Mercado Pago sobre un pedido que ya estaba cancelado. Revisar reembolso o reactivación."
                          : "Hubo una discrepancia o reembolso informado por la pasarela de pago."}
                      </div>
                    )}

                    {(order.payment?.receiptUrl ||
                      order.payment?.receiptReference) && (
                      <div className="panel-note">
                        <strong>Comprobante de transferencia:</strong>{" "}
                        {order.payment.receiptReference && (
                          <span>
                            Ref. <code>{order.payment.receiptReference}</code> ·{" "}
                          </span>
                        )}
                        {order.payment.receiptUploadedAt && (
                          <span>
                            Enviado {formatDateTime(order.payment.receiptUploadedAt)}{" "}
                          </span>
                        )}
                        {order.payment.receiptUrl && (
                          <a
                            href={order.payment.receiptUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              fontWeight: 700,
                              color: "#2d2a26",
                              textDecoration: "underline",
                            }}
                          >
                            Ver imagen del comprobante
                          </a>
                        )}
                      </div>
                    )}

                    <ul className="panel-items-list">
                      {(order.products || []).map((item, idx) => (
                        <li key={`${order._id}-item-${idx}`}>
                          <span>
                            {item.name} × {item.quantity}
                          </span>
                          <strong>{formatMoney(item.subtotal)}</strong>
                        </li>
                      ))}
                    </ul>

                    <div className="panel-card__footer">
                      <div className="panel-total">
                        Total: <strong>{formatMoney(order.total)}</strong>
                      </div>

                      {isPending && (
                        <div className="panel-actions">
                          {!isPaid &&
                            ["card", "online"].includes(order.payment?.method) && (
                              <button
                                type="button"
                                className="panel-btn panel-btn--secondary"
                                disabled={isBusy}
                                onClick={() => handleSyncOrderPayment(order._id)}
                              >
                                {isBusy ? "Verificando..." : "Sincronizar MP"}
                              </button>
                            )}

                          {!isPaid && (
                            <button
                              type="button"
                              className="panel-btn panel-btn--success"
                              disabled={isBusy}
                              onClick={() =>
                                handlePaymentUpdate(order._id, "paid")
                              }
                            >
                              {isBusy ? "Procesando..." : "Aprobar pago"}
                            </button>
                          )}

                          {paymentStatus !== "failed" && (
                            <button
                              type="button"
                              className="panel-btn panel-btn--danger"
                              disabled={isBusy}
                              onClick={() =>
                                handlePaymentUpdate(order._id, "failed")
                              }
                            >
                              Marcar fallido
                            </button>
                          )}

                          {isPaid && (
                            <div className="panel-confirm-group">
                              <select
                                aria-label="Empleado responsable"
                                value={chosenEmployee}
                                onChange={(e) =>
                                  setSelectedEmployeeByOrder((prev) => ({
                                    ...prev,
                                    [order._id]: e.target.value,
                                  }))
                                }
                              >
                                <option value="">Seleccionar empleado</option>
                                {employees.map((emp) => (
                                  <option key={emp._id} value={emp._id}>
                                    {emp.firstName} {emp.lastName}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                className="panel-btn panel-btn--primary"
                                disabled={isBusy || !chosenEmployee}
                                onClick={() => handleConfirmOrder(order)}
                              >
                                {isBusy ? "Confirmando..." : "Confirmar pedido"}
                              </button>
                            </div>
                          )}

                          {confirmCancelOrderId === order._id ? (
                            <>
                              <button
                                type="button"
                                className="panel-btn panel-btn--danger-solid"
                                disabled={isBusy}
                                onClick={() => handleCancelOrder(order._id)}
                              >
                                Confirmar cancelación
                              </button>
                              <button
                                type="button"
                                className="panel-btn panel-btn--secondary"
                                onClick={() => setConfirmCancelOrderId(null)}
                              >
                                Volver
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              className="panel-btn panel-btn--warning"
                              disabled={isBusy}
                              onClick={() => setConfirmCancelOrderId(order._id)}
                            >
                              Cancelar pedido
                            </button>
                          )}
                        </div>
                      )}

                      {order.status === "cancelled" && isPaid && (
                        <div className="panel-actions">
                          <button
                            type="button"
                            className="panel-btn panel-btn--danger"
                            disabled={isBusy}
                            onClick={() =>
                              handlePaymentUpdate(order._id, "refunded")
                            }
                          >
                            Marcar reembolsado
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ) : activeTab === "sales" ? (
        <section className="panel-section">
          <div className="panel-kpi-grid">
            <div className="panel-kpi">
              <span>Ventas totales</span>
              <strong>{sales.length}</strong>
            </div>
            <div className="panel-kpi">
              <span>Facturación acumulada</span>
              <strong>{formatMoney(salesStats.totalRevenue)}</strong>
            </div>
            <div className="panel-kpi">
              <span>POS / Web</span>
              <strong>
                {salesStats.posSales} / {salesStats.webSales}
              </strong>
            </div>
          </div>

          {sales.length === 0 ? (
            <p className="panel-empty">Todavía no hay ventas registradas.</p>
          ) : (
            <div className="panel-cards">
              {sales.map((sale) => (
                <article key={sale._id} className="panel-card">
                  <div className="panel-card__top">
                    <div>
                      <h3>{sale.invoiceNumber}</h3>
                      <small>{formatDateTime(sale.createdAt)}</small>
                    </div>
                    <div className="panel-badges">
                      <span className="panel-badge panel-badge--confirmed">
                        {sale.order
                          ? `Web · ${sale.order.orderNumber || "Pedido"}`
                          : "POS Mostrador"}
                      </span>
                    </div>
                  </div>

                  <div className="panel-meta">
                    <span>
                      <strong>Vendedor:</strong>{" "}
                      {formatPerson(sale.employee, "—")}
                    </span>
                    <span>
                      <strong>Cliente:</strong>{" "}
                      {formatPerson(sale.client, "Consumidor final")}
                    </span>
                  </div>

                  <ul className="panel-items-list">
                    {(sale.products || []).map((item, idx) => (
                      <li key={`${sale._id}-prod-${idx}`}>
                        <span>
                          {item.name} × {item.quantity}
                        </span>
                        <strong>{formatMoney(item.subtotal)}</strong>
                      </li>
                    ))}
                  </ul>

                  <div className="panel-card__footer">
                    <div className="panel-payments-tags">
                      {(sale.payments || []).map((p, idx) => (
                        <span key={`${sale._id}-pay-${idx}`} className="panel-tag">
                          {PAYMENT_METHOD_LABELS[p.method] || p.method}:{" "}
                          {formatMoney(p.amount)}
                        </span>
                      ))}
                      {Number(sale.change || 0) > 0 && (
                        <span className="panel-tag panel-tag--muted">
                          Vuelto: {formatMoney(sale.change)}
                        </span>
                      )}
                    </div>
                    <div className="panel-total">
                      Total: <strong>{formatMoney(sale.total)}</strong>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : activeTab === "cash" ? (
        <section className="panel-section">
          {cashRegisters.length === 0 ? (
            <p className="panel-empty">No hay cajas registradas todavía.</p>
          ) : (
            <div className="panel-cards">
              {cashRegisters.map((cash) => {
                const isOpen = cash.status === "open";
                const diff =
                  cash.difference !== null && cash.difference !== undefined
                    ? Number(cash.difference)
                    : null;

                return (
                  <article key={cash._id} className="panel-card">
                    <div className="panel-card__top">
                      <div>
                        <h3>
                          Caja del {formatDateTime(cash.createdAt || cash.date)}
                        </h3>
                        <small>
                          Abrió: {formatPerson(cash.openedBy, "Sin registrar")}
                          {cash.closedAt
                            ? ` · Cerró: ${formatPerson(cash.closedBy, "Sin registrar")} (${formatDateTime(cash.closedAt)})`
                            : ""}
                        </small>
                      </div>
                      <span
                        className={`panel-badge ${
                          isOpen
                            ? "panel-badge--pay-paid"
                            : "panel-badge--confirmed"
                        }`}
                      >
                        {isOpen ? "Abierta" : "Cerrada"}
                      </span>
                    </div>

                    <div className="panel-cash-numbers">
                      <div>
                        <span>Apertura</span>
                        <strong>{formatMoney(cash.openingAmount)}</strong>
                      </div>
                      <div>
                        <span>Esperado (efectivo)</span>
                        <strong>
                          {cash.expectedAmount !== null &&
                          cash.expectedAmount !== undefined
                            ? formatMoney(cash.expectedAmount)
                            : "—"}
                        </strong>
                      </div>
                      <div>
                        <span>Contado al cierre</span>
                        <strong>
                          {cash.closingAmount !== null &&
                          cash.closingAmount !== undefined
                            ? formatMoney(cash.closingAmount)
                            : "—"}
                        </strong>
                      </div>
                      <div>
                        <span>Diferencia</span>
                        <strong
                          className={
                            diff === null
                              ? ""
                              : diff < 0
                                ? "panel-diff--negative"
                                : "panel-diff--ok"
                          }
                        >
                          {diff === null ? "—" : formatMoney(diff)}
                        </strong>
                      </div>
                    </div>

                    <details className="panel-movements">
                      <summary>
                        Ver movimientos ({(cash.movements || []).length})
                      </summary>
                      {(cash.movements || []).length === 0 ? (
                        <p className="panel-empty">Sin movimientos.</p>
                      ) : (
                        <ul className="panel-items-list">
                          {cash.movements.map((mov, idx) => (
                            <li key={`${cash._id}-mov-${idx}`}>
                              <span>
                                <strong>
                                  {mov.type === "sale" ? "Venta" : "Gasto"}
                                </strong>{" "}
                                · {PAYMENT_METHOD_LABELS[mov.method] || mov.method}
                                {mov.reference ? ` · ${mov.reference}` : ""}
                              </span>
                              <strong
                                className={
                                  mov.type === "expense"
                                    ? "panel-diff--negative"
                                    : "panel-diff--ok"
                                }
                              >
                                {mov.type === "expense" ? "-" : "+"}
                                {formatMoney(mov.amount)}
                              </strong>
                            </li>
                          ))}
                        </ul>
                      )}
                    </details>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ) : activeTab === "users" ? (
        <UsersManagementTab
          users={users}
          currentUser={user}
          onRefresh={refreshData}
          onFeedback={setFeedback}
        />
      ) : activeTab === "employees" ? (
        <EmployeesManagementTab
          employees={allEmployees}
          users={users}
          currentUser={user}
          onRefresh={refreshData}
          onFeedback={setFeedback}
        />
      ) : (
        <ClientsManagementTab
          clients={clients}
          onRefresh={refreshData}
          onFeedback={setFeedback}
        />
      )}
    </main>
  );
};

export default StaffPanelPage;
