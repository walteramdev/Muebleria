import { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CartContext } from "../../context/CartContext";
import { AuthContext } from "../../../auth/AuthContext";
import { API_BASE_URL } from "../../config";
import { getMyClientProfile } from "../../services/clientService";
import { formatPrice } from "../../utils/formatters";
import CartItem from "./CartItem";
import "../../styles/components/cart.css";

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
  const [orderError, setOrderError] = useState(null);
  const [createdOrder, setCreatedOrder] = useState(null);
  const [clientProfileState, setClientProfileState] = useState({
    checked: false,
    profile: null,
  });

  const canCreateWebOrder = isAuthenticated && user?.role === "client";

  useEffect(() => {
    if (!canCreateWebOrder) {
      return;
    }

    let isMounted = true;

    const loadProfile = async () => {
      try {
        const profile = await getMyClientProfile();
        if (isMounted) {
          setClientProfileState({ checked: true, profile });
        }
      } catch {
        if (isMounted) {
          setClientProfileState({ checked: true, profile: null });
        }
      }
    };

    loadProfile();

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

  const generateWhatsAppUrl = () => {
    const lines = cartItems.map(
      (item) =>
        `- ${item.name} x${item.quantity} (${formatPrice(Number(item.price || 0) * item.quantity)})`,
    );
    const text = `¡Hola! Quisiera consultar por los siguientes productos de mi carrito:\n${lines.join("\n")}\n\nTotal estimado: ${formatPrice(totalPrice)}`;
    return `https://wa.me/5493804660709?text=${encodeURIComponent(text)}`;
  };

  const handleCheckout = async () => {
    setOrderError(null);
    setCreatedOrder(null);

    if (cartItems.length === 0) return;

    try {
      setSubmitting(true);
      const response = await fetch(`${API_BASE_URL}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          paymentMethod,
          products: cartItems.map((item) => ({
            product: item._id,
            quantity: item.quantity,
          })),
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.message ||
            data?.error ||
            "No se pudo registrar el pedido. Intentá nuevamente.",
        );
      }

      setCreatedOrder(data?.order || { orderNumber: "Generado" });
      clearCart();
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

      {createdOrder && (
        <div
          role="status"
          style={{
            marginTop: "20px",
            padding: "16px 20px",
            borderRadius: "12px",
            background: "rgba(46, 125, 50, 0.12)",
            borderLeft: "4px solid #2e7d32",
            color: "#1b5e20",
          }}
        >
          <strong>¡Pedido registrado con éxito!</strong> Número de pedido:{" "}
          <code>{createdOrder.orderNumber}</code>. Estado del pago:{" "}
          <strong>{createdOrder.payment?.status || "pending"}</strong>.{" "}
          <Link
            to="/mi-cuenta?tab=pedidos"
            style={{ color: "#1b5e20", fontWeight: 700, textDecoration: "underline" }}
          >
            Ver mis pedidos
          </Link>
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
                  <option value="card">Tarjeta</option>
                  <option value="cash">Efectivo en local</option>
                </select>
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
                  disabled={submitting}
                >
                  {submitting ? "Registrando pedido..." : "Confirmar pedido"}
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
