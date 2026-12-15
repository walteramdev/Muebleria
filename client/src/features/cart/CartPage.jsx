import { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CartContext } from "../../context/CartContext";
import { AuthContext } from "../../../auth/AuthContext";
import { getMyClientProfile } from "../../services/clientService";
import { createOrder, getOrders } from "../../services/orderService";
import {
  getBankInfo,
  createMercadoPagoPreference,
} from "../../services/paymentService";
import { formatPrice } from "../../utils/formatters";
import CartItem from "./CartItem";
import TransferReceiptPanel from "./TransferReceiptPanel";
import "../../styles/components/cart.css";

const STALE_PENDING_HOURS = 24;
const STALE_PENDING_MS = STALE_PENDING_HOURS * 60 * 60 * 1000;

const CartPage = () => {
  const {
    cartItems,
    increaseQuantity,
    decreaseQuantity,
    updateQuantity,
    removeItemFromCart,
    clearCart,
    totalPrice,
    totalItems,
  } = useContext(CartContext);
  const { user, isAuthenticated } = useContext(AuthContext);

  const [paymentMethod, setPaymentMethod] = useState("transfer");
  const [submitting, setSubmitting] = useState(false);
  const [redirectingMp, setRedirectingMp] = useState(false);
  const [orderError, setOrderError] = useState(null);
  const [mpError, setMpError] = useState(null);
  const [createdOrder, setCreatedOrder] = useState(null);
  const [bankInfo, setBankInfo] = useState(null);
  const [stalePendingCount, setStalePendingCount] = useState(0);
  const [clientProfileState, setClientProfileState] = useState({
    checked: false,
    profile: null,
  });

  const canCreateWebOrder = isAuthenticated && user?.role === "client";

  useEffect(() => {
    let isMounted = true;

    const loadCartContext = async () => {
      try {
        const info = await getBankInfo().catch(() => null);
        if (isMounted) setBankInfo(info);

        if (!canCreateWebOrder) return;

        const [profile, ordersRes] = await Promise.all([
          getMyClientProfile().catch(() => null),
          getOrders().catch(() => null),
        ]);

        if (!isMounted) return;

        setClientProfileState({ checked: true, profile });

        const list = Array.isArray(ordersRes?.orders) ? ordersRes.orders : [];
        const now = Date.now();
        const staleCount = list.filter((ord) => {
          if (ord.status !== "pending" || ord.payment?.status === "paid") {
            return false;
          }
          const createdMs = new Date(ord.createdAt).getTime();
          return Number.isFinite(createdMs) && now - createdMs >= STALE_PENDING_MS;
        }).length;
        setStalePendingCount(staleCount);
      } catch {
        if (isMounted && canCreateWebOrder) {
          setClientProfileState({ checked: true, profile: null });
        }
      }
    };

    loadCartContext();

    return () => {
      isMounted = false;
    };
  }, [canCreateWebOrder]);

  const hasMissingProfile =
    canCreateWebOrder &&
    clientProfileState.checked &&
    !clientProfileState.profile;
  const hasInactiveProfile =
    canCreateWebOrder &&
    clientProfileState.checked &&
    clientProfileState.profile &&
    clientProfileState.profile.status !== "active";

  const whatsappNumber = bankInfo?.whatsappNumber || "5493804660709";

  const generateWhatsAppUrl = () => {
    const lines = cartItems.map(
      (item) =>
        `- ${item.name} x${item.quantity} (${formatPrice(Number(item.price || 0) * item.quantity)})`,
    );
    const text = `¡Hola! Quisiera consultar por los siguientes productos de mi carrito:\n${lines.join("\n")}\n\nTotal estimado: ${formatPrice(totalPrice)}`;
    return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`;
  };

  const launchMercadoPagoCheckout = async (orderId) => {
    setMpError(null);
    setRedirectingMp(true);
    try {
      const pref = await createMercadoPagoPreference(orderId);
      if (!pref?.initPoint) {
        throw new Error("No se recibió el enlace de pago de Mercado Pago.");
      }
      window.location.assign(pref.initPoint);
    } catch (err) {
      setMpError(
        err.message ||
          "No se pudo abrir Mercado Pago. Podés reintentar desde acá o desde Mis pedidos.",
      );
      setRedirectingMp(false);
    }
  };

  const handleCheckout = async () => {
    setOrderError(null);
    setMpError(null);
    setCreatedOrder(null);

    if (cartItems.length === 0) return;

    try {
      setSubmitting(true);
      const data = await createOrder({
        paymentMethod,
        products: cartItems.map((item) => ({
          product: item._id,
          quantity: item.quantity,
        })),
      });

      const order = data?.order || { orderNumber: "Generado" };
      setCreatedOrder(order);
      clearCart();

      if (paymentMethod === "card" && order._id) {
        await launchMercadoPagoCheckout(order._id);
      }
    } catch (error) {
      setOrderError(error.message || "Error al confirmar el pedido.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main
      className="container"
      style={{ paddingTop: "7rem", paddingBottom: "4rem", maxWidth: "1140px" }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <h1 style={{ fontFamily: "var(--font-display)", margin: 0 }}>
          Tu carrito
        </h1>
        {cartItems.length > 0 && (
          <button
            type="button"
            className="remove-link"
            onClick={clearCart}
            style={{ border: "none" }}
          >
            Vaciar carrito
          </button>
        )}
      </div>

      {canCreateWebOrder && stalePendingCount > 0 && !createdOrder && (
        <div
          role="status"
          style={{
            marginTop: "16px",
            padding: "12px 16px",
            borderRadius: "10px",
            background: "rgba(217, 119, 6, 0.12)",
            borderLeft: "4px solid #d97706",
            color: "#92400e",
            fontSize: "0.92rem",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            flexWrap: "wrap",
          }}
        >
          <span>
            Tenés{" "}
            <strong>
              {stalePendingCount === 1
                ? "1 pedido pendiente de pago"
                : `${stalePendingCount} pedidos pendientes de pago`}
            </strong>{" "}
            desde hace más de {STALE_PENDING_HOURS} hs. Podés completar el pago
            o cancelarlo cuando quieras.
          </span>
          <Link
            to="/mi-cuenta?tab=pedidos"
            style={{ color: "#92400e", fontWeight: 700, textDecoration: "underline" }}
          >
            Ver mis pedidos
          </Link>
        </div>
      )}

      {createdOrder && (
        <div
          role="status"
          style={{
            marginTop: "20px",
            padding: "18px 20px",
            borderRadius: "12px",
            background: "rgba(46, 125, 50, 0.1)",
            borderLeft: "4px solid #2e7d32",
            color: "#1b5e20",
          }}
        >
          <p style={{ margin: "0 0 8px" }}>
            <strong>¡Pedido registrado con éxito!</strong> Número de pedido:{" "}
            <code>{createdOrder.orderNumber}</code> · Total:{" "}
            <strong>{formatPrice(createdOrder.total)}</strong>.{" "}
            <Link
              to="/mi-cuenta?tab=pedidos"
              style={{
                color: "#1b5e20",
                fontWeight: 700,
                textDecoration: "underline",
              }}
            >
              Ver mis pedidos
            </Link>
          </p>

          {createdOrder.payment?.method === "card" && (
            <div style={{ marginTop: "10px" }}>
              {redirectingMp && (
                <p style={{ margin: 0 }}>
                  Redirigiendo de forma segura a Mercado Pago Checkout Pro...
                </p>
              )}
              {mpError && (
                <div
                  role="alert"
                  style={{
                    marginTop: "8px",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    background: "rgba(201, 93, 78, 0.12)",
                    borderLeft: "4px solid #c95d4e",
                    color: "#9e3528",
                  }}
                >
                  <p style={{ margin: "0 0 8px" }}>{mpError}</p>
                  {createdOrder._id && (
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => launchMercadoPagoCheckout(createdOrder._id)}
                      disabled={redirectingMp}
                      style={{ padding: "8px 16px", fontSize: "0.88rem" }}
                    >
                      Reintentar pago con Mercado Pago
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {createdOrder.payment?.method === "transfer" && createdOrder._id && (
            <TransferReceiptPanel
              order={createdOrder}
              bankInfo={bankInfo}
              onReceiptSubmitted={(updated) => {
                if (updated) setCreatedOrder(updated);
              }}
            />
          )}

          {createdOrder.payment?.method === "cash" && (
            <p style={{ margin: "8px 0 0", color: "#2c241e", fontSize: "0.93rem" }}>
              Presentá tu número de pedido <code>{createdOrder.orderNumber}</code>{" "}
              en nuestro local para abonar en efectivo y retirar/coordinar la
              entrega.
            </p>
          )}
        </div>
      )}

      {cartItems.length === 0 ? (
        <section className="cart-empty" style={{ marginTop: "24px" }}>
          <h2>Tu carrito está vacío</h2>
          <p>Explorá nuestro catálogo para sumar muebles a tu selección.</p>
          <Link to="/productos" className="btn-primary">
            Ver catálogo
          </Link>
        </section>
      ) : (
        <div className="cart-layout">
          <section className="cart-list">
            {cartItems.map((item) => (
              <CartItem
                key={item._id}
                item={item}
                increaseQuantity={increaseQuantity}
                decreaseQuantity={decreaseQuantity}
                updateQuantity={updateQuantity}
                removeItemFromCart={removeItemFromCart}
              />
            ))}
          </section>

          <aside className="cart-summary">
            <h2>Resumen</h2>
            <p>
              Cantidad de piezas: <strong>{totalItems}</strong>
            </p>
            <p className="cart-summary__total">{formatPrice(totalPrice)}</p>

            {canCreateWebOrder && (
              <div style={{ marginBottom: "14px" }}>
                <label
                  htmlFor="cart-payment-method"
                  style={{ display: "block", marginBottom: "6px", fontWeight: 600 }}
                >
                  Método de pago
                </label>
                <select
                  id="cart-payment-method"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px",
                    borderRadius: "10px",
                    border: "1px solid rgba(217, 179, 130, 0.6)",
                  }}
                >
                  <option value="transfer">Transferencia bancaria</option>
                  <option value="card">Tarjeta / Mercado Pago (Checkout Pro)</option>
                  <option value="cash">Efectivo en local</option>
                </select>
                <small
                  style={{
                    display: "block",
                    marginTop: "6px",
                    color: "#6b5b4e",
                    fontSize: "0.82rem",
                  }}
                >
                  {paymentMethod === "card"
                    ? "Te redirigimos al sitio seguro de Mercado Pago (no guardamos datos de tu tarjeta)."
                    : paymentMethod === "transfer"
                      ? "Al confirmar verás los datos bancarios y podrás adjuntar tu comprobante."
                      : "Confirmá el pedido y aboná en efectivo directamente en el local."}
                </small>
              </div>
            )}

            {orderError && (
              <div
                role="alert"
                style={{
                  marginBottom: "12px",
                  padding: "10px 12px",
                  borderRadius: "8px",
                  background: "rgba(201, 93, 78, 0.12)",
                  borderLeft: "4px solid #c95d4e",
                  color: "#c95d4e",
                  fontSize: "0.9rem",
                }}
              >
                {orderError}
              </div>
            )}

            <div className="cart-summary__actions">
              {hasMissingProfile ? (
                <>
                  <p
                    style={{
                      margin: 0,
                      fontSize: "0.9rem",
                      color: "#92400e",
                      background: "rgba(217, 119, 6, 0.12)",
                      padding: "10px 12px",
                      borderRadius: "8px",
                    }}
                  >
                    Antes de confirmar tu primer pedido necesitás completar tus
                    datos de cliente y envío.
                  </p>
                  <Link
                    to="/mi-cuenta"
                    className="btn-primary"
                    style={{ textAlign: "center" }}
                  >
                    Completar mi perfil
                  </Link>
                </>
              ) : hasInactiveProfile ? (
                <p
                  style={{
                    margin: 0,
                    fontSize: "0.9rem",
                    color: "#9e3528",
                    background: "rgba(201, 93, 78, 0.12)",
                    padding: "10px 12px",
                    borderRadius: "8px",
                  }}
                >
                  Tu perfil de cliente no está activo actualmente. Consultá por
                  WhatsApp para reactivarlo.
                </p>
              ) : canCreateWebOrder ? (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={handleCheckout}
                  disabled={submitting || redirectingMp}
                >
                  {submitting
                    ? "Registrando pedido..."
                    : redirectingMp
                      ? "Abriendo Mercado Pago..."
                      : paymentMethod === "card"
                        ? "Pagar con Mercado Pago"
                        : "Confirmar pedido"}
                </button>
              ) : !isAuthenticated ? (
                <Link
                  to="/iniciar-sesion"
                  className="btn-primary"
                  style={{ textAlign: "center" }}
                >
                  Iniciá sesión para confirmar pedido
                </Link>
              ) : (
                <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--color-ink-soft)" }}>
                  Los pedidos web están habilitados para cuentas de cliente.
                </p>
              )}

              <a
                href={generateWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary"
                style={{ textAlign: "center" }}
              >
                Consultar por WhatsApp
              </a>
            </div>
          </aside>
        </div>
      )}
    </main>
  );
};

export default CartPage;
