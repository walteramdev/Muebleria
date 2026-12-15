import { useContext, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AuthContext } from "../../../../auth/AuthContext";
import {
  getMyClientProfile,
  createMyClientProfile,
  updateMyClientProfile,
} from "../../../services/clientService";
import { getOrders, cancelOrder } from "../../../services/orderService";
import {
  getBankInfo,
  createMercadoPagoPreference,
  syncMercadoPagoPayment,
} from "../../../services/paymentService";
import { formatPrice } from "../../../utils/formatters";
import TransferReceiptPanel from "../../cart/TransferReceiptPanel";
import "./ClientAccountPage.css";

const STALE_PENDING_HOURS = 24;
const STALE_PENDING_MS = STALE_PENDING_HOURS * 60 * 60 * 1000;

const CLIENT_STATUS_LABELS = {
  active: "Activo",
  inactive: "Inactivo",
  suspended: "Suspendido",
  blocked: "Bloqueado",
};

const ORDER_STATUS_LABELS = {
  pending: "Pendiente",
  confirmed: "Confirmado",
  preparing: "En preparación",
  ready: "Listo para retirar/enviar",
  delivered: "Entregado",
  cancelled: "Cancelado",
};

const PAYMENT_STATUS_LABELS = {
  pending: "Pago pendiente",
  paid: "Pagado",
  failed: "Pago rechazado",
  refunded: "Reembolsado",
};

const PAYMENT_METHOD_LABELS = {
  cash: "Efectivo en local",
  card: "Tarjeta / Mercado Pago",
  transfer: "Transferencia bancaria",
  online: "Pago online",
};

const formatDateTime = (dateValue) => {
  if (!dateValue) return "—";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const EMPTY_FORM = {
  nationalId: "",
  firstName: "",
  lastName: "",
  phone: "",
  address: "",
  notes: "",
};

const extractOrdersList = (ordersData) =>
  Array.isArray(ordersData?.orders)
    ? ordersData.orders
    : Array.isArray(ordersData)
      ? ordersData
      : [];

const ClientAccountPage = () => {
  const { user } = useContext(AuthContext);
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = searchParams.get("tab") === "pedidos" ? "orders" : "profile";
  const [activeTab, setActiveTab] = useState(initialTab);

  const [clientProfile, setClientProfile] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [orders, setOrders] = useState([]);
  const [bankInfo, setBankInfo] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshingOrders, setRefreshingOrders] = useState(false);
  const [busyOrderId, setBusyOrderId] = useState(null);
  const [openTransferOrderId, setOpenTransferOrderId] = useState(null);
  const [confirmCancelOrderId, setConfirmCancelOrderId] = useState(null);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [paymentReturnNotice, setPaymentReturnNotice] = useState(null);

  useEffect(() => {
    let isMounted = true;
    const returnStatus = searchParams.get("payment_return");
    const returnOrderId = searchParams.get("orderId");

    const loadAccountData = async () => {
      try {
        setLoading(true);
        setError(null);

        if (returnStatus && returnOrderId) {
          try {
            const syncRes = await syncMercadoPagoPayment(returnOrderId);
            if (isMounted) {
              const verifiedStatus = syncRes?.order?.payment?.status;
              if (verifiedStatus === "paid") {
                setPaymentReturnNotice({
                  type: "success",
                  text: "Pago verificado con Mercado Pago. Tu pedido quedó abonado y en espera de confirmación del local.",
                });
              } else if (verifiedStatus === "failed") {
                setPaymentReturnNotice({
                  type: "error",
                  text: "Mercado Pago informó que el pago fue rechazado o cancelado. Podés reintentarlo desde el pedido.",
                });
              } else {
                setPaymentReturnNotice({
                  type: "warning",
                  text: "Recibimos tu regreso desde Mercado Pago. Si el pago está en proceso, se actualizará automáticamente al acreditarse.",
                });
              }
            }
          } catch {
            if (isMounted) {
              setPaymentReturnNotice({
                type: "warning",
                text: "Volviste de Mercado Pago. Podés usar 'Verificar pago' en tu pedido para consultar el estado acreditado.",
              });
            }
          }
        }

        const [profile, ordersData, info] = await Promise.all([
          getMyClientProfile(),
          getOrders(),
          getBankInfo().catch(() => null),
        ]);

        if (!isMounted) return;

        setClientProfile(profile);
        setOrders(extractOrdersList(ordersData));
        setBankInfo(info);

        if (profile) {
          setFormData({
            nationalId: profile.nationalId || "",
            firstName: profile.firstName || "",
            lastName: profile.lastName || "",
            phone: profile.phone || "",
            address: profile.address || "",
            notes: profile.notes || "",
          });
        } else {
          setFormData(EMPTY_FORM);
        }

        if (returnStatus) {
          setActiveTab("orders");
          setSearchParams({ tab: "pedidos" }, { replace: true });
        }
      } catch (err) {
        if (!isMounted) return;
        setError(err.message || "No se pudieron cargar los datos de tu cuenta.");
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadAccountData();

    return () => {
      isMounted = false;
    };
    // Solo se ejecuta al montar la página para cargar datos y verificar retorno de pasarela
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stalePendingOrders = useMemo(() => {
    const now = Date.now();
    return orders.filter((order) => {
      if (order.status !== "pending" || order.payment?.status === "paid") {
        return false;
      }
      const createdMs = new Date(order.createdAt).getTime();
      return Number.isFinite(createdMs) && now - createdMs >= STALE_PENDING_MS;
    });
  }, [orders]);

  const handleSelectTab = (tab) => {
    setActiveTab(tab);
    setError(null);
    setSuccessMessage(null);
    if (tab === "orders") {
      setSearchParams({ tab: "pedidos" });
    } else {
      setSearchParams({});
    }
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    setSuccessMessage(null);

    const payload = {
      nationalId: formData.nationalId.trim(),
      firstName: formData.firstName.trim(),
      lastName: formData.lastName.trim(),
      phone: formData.phone.trim(),
      address: formData.address.trim(),
      notes: formData.notes.trim(),
    };

    if (
      !payload.firstName ||
      !payload.lastName ||
      !payload.phone ||
      !payload.address ||
      (!clientProfile && !payload.nationalId)
    ) {
      setError("Completá todos los campos obligatorios del perfil.");
      return;
    }

    if (
      !clientProfile &&
      (payload.nationalId.length < 4 || payload.nationalId.length > 9)
    ) {
      setError("El documento debe tener entre 4 y 9 caracteres.");
      return;
    }

    try {
      setSaving(true);

      if (!clientProfile) {
        const result = await createMyClientProfile(payload);
        const created = result?.client || null;
        setClientProfile(created);
        if (created) {
          setFormData({
            nationalId: created.nationalId || "",
            firstName: created.firstName || "",
            lastName: created.lastName || "",
            phone: created.phone || "",
            address: created.address || "",
            notes: created.notes || "",
          });
        }
        setSuccessMessage(
          "¡Perfil de cliente creado! Ya podés confirmar pedidos desde tu carrito.",
        );
      } else {
        const result = await updateMyClientProfile(clientProfile._id, {
          firstName: payload.firstName,
          lastName: payload.lastName,
          phone: payload.phone,
          address: payload.address,
        });
        const updated = result?.client || null;
        if (updated) {
          setClientProfile(updated);
          setFormData({
            nationalId: updated.nationalId || "",
            firstName: updated.firstName || "",
            lastName: updated.lastName || "",
            phone: updated.phone || "",
            address: updated.address || "",
            notes: updated.notes || "",
          });
        }
        setSuccessMessage("Datos de perfil actualizados con éxito.");
      }
    } catch (err) {
      setError(err.message || "No se pudo guardar el perfil de cliente.");
    } finally {
      setSaving(false);
    }
  };

  const handleRefreshOrders = async () => {
    try {
      setRefreshingOrders(true);
      setError(null);
      const ordersData = await getOrders();
      setOrders(extractOrdersList(ordersData));
    } catch (err) {
      setError(err.message || "No se pudieron actualizar tus pedidos.");
    } finally {
      setRefreshingOrders(false);
    }
  };

  const handlePayWithMercadoPago = async (orderId) => {
    setError(null);
    setSuccessMessage(null);
    setBusyOrderId(`mp-${orderId}`);
    try {
      const pref = await createMercadoPagoPreference(orderId);
      if (!pref?.initPoint) {
        throw new Error("No se pudo obtener el enlace de Mercado Pago.");
      }
      window.location.assign(pref.initPoint);
    } catch (err) {
      setError(err.message || "No se pudo iniciar el pago con Mercado Pago.");
      setBusyOrderId(null);
    }
  };

  const handleSyncPayment = async (orderId) => {
    setError(null);
    setSuccessMessage(null);
    setBusyOrderId(`sync-${orderId}`);
    try {
      const res = await syncMercadoPagoPayment(orderId);
      setSuccessMessage(
        res.message || "Estado verificado con Mercado Pago.",
      );
      await handleRefreshOrders();
    } catch (err) {
      setError(err.message || "No se pudo verificar el estado del pago.");
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleCancelOrder = async (orderId) => {
    setError(null);
    setSuccessMessage(null);
    setBusyOrderId(`cancel-${orderId}`);
    try {
      const res = await cancelOrder(orderId);
      setSuccessMessage(res.message || "Pedido cancelado correctamente.");
      setConfirmCancelOrderId(null);
      setOpenTransferOrderId((prev) => (prev === orderId ? null : prev));
      await handleRefreshOrders();
    } catch (err) {
      setError(err.message || "No se pudo cancelar el pedido.");
    } finally {
      setBusyOrderId(null);
    }
  };

  return (
    <main className="account-page">
      <div className="account-container">
        <header className="account-header">
          <div>
            <p className="account-eyebrow">Portal de Cliente</p>
            <h1 className="account-title">Mi cuenta</h1>
            <p className="account-subtitle">
              Administrá tus datos de envío y seguí el estado de tus pedidos web.
            </p>
          </div>
          <div className="account-user-pill">
            <strong>{user?.username || "Cliente"}</strong>
            <span>{user?.email || ""}</span>
          </div>
        </header>

        <nav className="account-tabs" aria-label="Secciones de mi cuenta">
          <button
            type="button"
            className={`account-tab ${activeTab === "profile" ? "is-active" : ""}`}
            onClick={() => handleSelectTab("profile")}
          >
            Mi perfil
            {!loading && !clientProfile && (
              <span className="account-tab-dot" title="Perfil pendiente" />
            )}
          </button>
          <button
            type="button"
            className={`account-tab ${activeTab === "orders" ? "is-active" : ""}`}
            onClick={() => handleSelectTab("orders")}
          >
            Mis pedidos
            <span className="account-tab-count">{orders.length}</span>
          </button>
        </nav>

        {!loading && stalePendingOrders.length > 0 && (
          <div className="account-alert account-alert--warning" role="status">
            <span>
              Tenés{" "}
              <strong>
                {stalePendingOrders.length === 1
                  ? "1 pedido pendiente de pago"
                  : `${stalePendingOrders.length} pedidos pendientes de pago`}
              </strong>{" "}
              desde hace más de {STALE_PENDING_HOURS} hs. Podés completar el
              pago o cancelarlo si ya no lo necesitás.
            </span>
            {activeTab !== "orders" && (
              <button
                type="button"
                className="account-btn account-btn--ghost"
                onClick={() => handleSelectTab("orders")}
              >
                Ver mis pedidos
              </button>
            )}
          </div>
        )}

        {paymentReturnNotice && (
          <div
            className={`account-alert account-alert--${paymentReturnNotice.type}`}
            role="status"
          >
            <span>{paymentReturnNotice.text}</span>
          </div>
        )}

        {error && (
          <div className="account-alert account-alert--error" role="alert">
            {error}
          </div>
        )}

        {successMessage && (
          <div className="account-alert account-alert--success" role="status">
            <span>{successMessage}</span>
            <Link to="/carrito" className="account-alert-link">
              Ir al carrito
            </Link>
          </div>
        )}

        {loading ? (
          <section className="account-card account-loading">
            Cargando información de tu cuenta...
          </section>
        ) : activeTab === "profile" ? (
          <section className="account-card">
            <div className="account-card-head">
              <div>
                <h2 className="account-card-title">
                  {clientProfile
                    ? "Datos de cliente y envío"
                    : "Completá tu perfil de cliente"}
                </h2>
                <p className="account-card-desc">
                  {clientProfile
                    ? "Mantené tu teléfono y dirección actualizados para coordinar tus entregas."
                    : "Necesitamos tus datos básicos de contacto y envío una sola vez para habilitar los pedidos web."}
                </p>
              </div>
              <span
                className={`account-badge account-badge--${
                  clientProfile ? clientProfile.status || "active" : "pending"
                }`}
              >
                {clientProfile
                  ? CLIENT_STATUS_LABELS[clientProfile.status] ||
                    clientProfile.status
                  : "Pendiente"}
              </span>
            </div>

            {clientProfile && clientProfile.status !== "active" && (
              <div className="account-alert account-alert--warning" role="status">
                Tu perfil figura como{" "}
                <strong>
                  {CLIENT_STATUS_LABELS[clientProfile.status] ||
                    clientProfile.status}
                </strong>
                . Contactá al local si necesitás reactivarlo para realizar pedidos.
              </div>
            )}

            <form className="account-form" onSubmit={handleProfileSubmit}>
              <div className="account-form-grid">
                <label className="account-field">
                  <span>DNI / Documento *</span>
                  <input
                    type="text"
                    name="nationalId"
                    value={formData.nationalId}
                    onChange={handleChange}
                    placeholder="Ej: 38123456"
                    minLength={4}
                    maxLength={9}
                    disabled={Boolean(clientProfile)}
                    required
                  />
                  {clientProfile && (
                    <small className="account-field-help">
                      El documento queda fijo tras el alta; para corregirlo
                      contactá al local.
                    </small>
                  )}
                </label>

                <label className="account-field">
                  <span>Teléfono *</span>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="Ej: 3804660709"
                    maxLength={20}
                    required
                  />
                </label>

                <label className="account-field">
                  <span>Nombre *</span>
                  <input
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                    placeholder="Tu nombre"
                    minLength={2}
                    maxLength={50}
                    required
                  />
                </label>

                <label className="account-field">
                  <span>Apellido *</span>
                  <input
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                    placeholder="Tu apellido"
                    minLength={2}
                    maxLength={50}
                    required
                  />
                </label>

                <label className="account-field account-field--full">
                  <span>Dirección de entrega *</span>
                  <input
                    type="text"
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    placeholder="Calle, número, piso/depto, localidad"
                    maxLength={200}
                    required
                  />
                </label>

                {!clientProfile && (
                  <label className="account-field account-field--full">
                    <span>Notas o referencias de entrega (opcional)</span>
                    <textarea
                      name="notes"
                      value={formData.notes}
                      onChange={handleChange}
                      placeholder="Horario preferido, entre calles, etc."
                      maxLength={500}
                      rows={3}
                    />
                  </label>
                )}
              </div>

              <div className="account-form-actions">
                <button
                  type="submit"
                  className="account-btn account-btn--primary"
                  disabled={saving}
                >
                  {saving
                    ? "Guardando..."
                    : clientProfile
                      ? "Guardar cambios"
                      : "Crear perfil de cliente"}
                </button>
                <Link to="/productos" className="account-btn account-btn--ghost">
                  Explorar catálogo
                </Link>
              </div>
            </form>
          </section>
        ) : (
          <section className="account-orders-section">
            <div className="account-orders-toolbar">
              <p className="account-orders-summary">
                {orders.length === 1
                  ? "Tenés 1 pedido registrado."
                  : `Tenés ${orders.length} pedidos registrados.`}
              </p>
              <button
                type="button"
                className="account-btn account-btn--ghost"
                onClick={handleRefreshOrders}
                disabled={refreshingOrders}
              >
                {refreshingOrders ? "Actualizando..." : "Actualizar"}
              </button>
            </div>

            {orders.length === 0 ? (
              <div className="account-card account-empty">
                <h2>Todavía no realizaste pedidos web</h2>
                <p>
                  {clientProfile
                    ? "Cuando confirmes un pedido desde el carrito, vas a poder seguir su estado acá."
                    : "Completá primero tu perfil de cliente y luego confirmá tu pedido desde el carrito."}
                </p>
                <div className="account-empty-actions">
                  {!clientProfile && (
                    <button
                      type="button"
                      className="account-btn account-btn--primary"
                      onClick={() => handleSelectTab("profile")}
                    >
                      Completar perfil
                    </button>
                  )}
                  <Link
                    to="/productos"
                    className={`account-btn ${
                      clientProfile
                        ? "account-btn--primary"
                        : "account-btn--ghost"
                    }`}
                  >
                    Ver catálogo
                  </Link>
                </div>
              </div>
            ) : (
              <div className="account-orders-list">
                {orders.map((order) => {
                  const isPending = order.status === "pending";
                  const paymentStatus = order.payment?.status || "pending";
                  const isPaid = paymentStatus === "paid";
                  const isMpMethod = ["card", "online"].includes(
                    order.payment?.method,
                  );
                  const isTransfer = order.payment?.method === "transfer";
                  const hasReceiptInReview =
                    isTransfer &&
                    !isPaid &&
                    Boolean(order.payment?.receiptUploadedAt);

                  return (
                    <article key={order._id} className="account-order-card">
                      <div className="account-order-head">
                        <div>
                          <span className="account-order-code">
                            {order.orderNumber}
                          </span>
                          <span className="account-order-date">
                            {formatDateTime(order.createdAt)}
                          </span>
                        </div>
                        <div className="account-order-badges">
                          <span
                            className={`account-badge account-badge--order-${order.status}`}
                          >
                            {ORDER_STATUS_LABELS[order.status] || order.status}
                          </span>
                          <span
                            className={`account-badge account-badge--pay-${paymentStatus}`}
                          >
                            {hasReceiptInReview
                              ? "Comprobante en revisión"
                              : PAYMENT_STATUS_LABELS[paymentStatus] ||
                                paymentStatus}
                          </span>
                        </div>
                      </div>

                      <ul className="account-order-items">
                        {(order.products || []).map((item, index) => (
                          <li
                            key={`${order._id}-${item.product || index}`}
                            className="account-order-item"
                          >
                            <span className="account-order-item-name">
                              {item.name} <strong>×{item.quantity}</strong>
                            </span>
                            <span className="account-order-item-price">
                              {formatPrice(item.subtotal)}
                            </span>
                          </li>
                        ))}
                      </ul>

                      <div className="account-order-foot">
                        <div className="account-order-meta">
                          <span>
                            Medio de pago:{" "}
                            <strong>
                              {PAYMENT_METHOD_LABELS[order.payment?.method] ||
                                order.payment?.method ||
                                "—"}
                            </strong>
                          </span>
                          {order.payment?.providerPaymentId && (
                            <span>
                              ID Pago MP:{" "}
                              <code>{order.payment.providerPaymentId}</code>
                            </span>
                          )}
                          {order.sale?.invoiceNumber && (
                            <span>
                              Comprobante:{" "}
                              <code>{order.sale.invoiceNumber}</code>
                            </span>
                          )}
                        </div>
                        <div className="account-order-total">
                          Total: <strong>{formatPrice(order.total)}</strong>
                        </div>
                      </div>

                      {isPending && !isPaid && (
                        <div className="account-order-actions">
                          {isMpMethod && (
                            <>
                              <button
                                type="button"
                                className="account-btn account-btn--primary"
                                onClick={() => handlePayWithMercadoPago(order._id)}
                                disabled={busyOrderId === `mp-${order._id}`}
                              >
                                {busyOrderId === `mp-${order._id}`
                                  ? "Abriendo Mercado Pago..."
                                  : paymentStatus === "failed"
                                    ? "Reintentar pago con Mercado Pago"
                                    : "Pagar con Mercado Pago"}
                              </button>
                              <button
                                type="button"
                                className="account-btn account-btn--ghost"
                                onClick={() => handleSyncPayment(order._id)}
                                disabled={busyOrderId === `sync-${order._id}`}
                              >
                                {busyOrderId === `sync-${order._id}`
                                  ? "Verificando..."
                                  : "Verificar pago"}
                              </button>
                            </>
                          )}

                          {isTransfer && (
                            <button
                              type="button"
                              className="account-btn account-btn--primary"
                              onClick={() =>
                                setOpenTransferOrderId((prev) =>
                                  prev === order._id ? null : order._id,
                                )
                              }
                            >
                              {openTransferOrderId === order._id
                                ? "Ocultar transferencia"
                                : hasReceiptInReview
                                  ? "Ver datos / actualizar comprobante"
                                  : "Ver datos bancarios y cargar comprobante"}
                            </button>
                          )}

                          {confirmCancelOrderId === order._id ? (
                            <>
                              <button
                                type="button"
                                className="account-btn account-btn--danger"
                                onClick={() => handleCancelOrder(order._id)}
                                disabled={busyOrderId === `cancel-${order._id}`}
                              >
                                {busyOrderId === `cancel-${order._id}`
                                  ? "Cancelando..."
                                  : "Confirmar cancelación"}
                              </button>
                              <button
                                type="button"
                                className="account-btn account-btn--ghost"
                                onClick={() => setConfirmCancelOrderId(null)}
                              >
                                Volver
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              className="account-btn account-btn--danger-outline"
                              onClick={() => setConfirmCancelOrderId(order._id)}
                            >
                              Cancelar pedido
                            </button>
                          )}
                        </div>
                      )}

                      {isPending &&
                        !isPaid &&
                        isTransfer &&
                        openTransferOrderId === order._id && (
                          <TransferReceiptPanel
                            order={order}
                            bankInfo={bankInfo}
                            onReceiptSubmitted={() => handleRefreshOrders()}
                          />
                        )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
};

export default ClientAccountPage;
