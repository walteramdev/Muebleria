import { useState } from "react";
import { formatPrice } from "../../utils/formatters";

const CartItem = ({
  item,
  increaseQuantity,
  decreaseQuantity,
  updateQuantity,
  removeItemFromCart,
}) => {
  const [draftValue, setDraftValue] = useState(null);
  const inputValue = draftValue !== null ? draftValue : item.quantity;

  const firstImage = Array.isArray(item.images) ? item.images[0] : null;
  const imageUrl =
    typeof firstImage === "string" ? firstImage : firstImage?.url || "";

  const confirmQuantity = () => {
    let value = Math.floor(Number(inputValue));

    if (!Number.isFinite(value) || value <= 0) {
      value = 1;
    }

    const maxStock = Number(item.stock);
    if (Number.isFinite(maxStock) && maxStock > 0 && value > maxStock) {
      value = maxStock;
    }

    updateQuantity(item._id, value);
    setDraftValue(null);
  };

  return (
    <article className="cart-item">
      <div className="cart-item-image">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={item.name}
            className="cart-item__image"
          />
        ) : (
          <div
            className="cart-item__image"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "rgba(217, 179, 130, 0.2)",
              color: "var(--color-ink-soft)",
              fontSize: "0.85rem",
            }}
          >
            Sin imagen
          </div>
        )}
      </div>

      <div className="cart-item__content">
        <h2>{item.name}</h2>
        <p className="cart-item__material">
          Precio unitario: {formatPrice(Number(item.price || 0))} · Stock:{" "}
          {item.stock ?? 0}
        </p>
        <strong>
          Subtotal: {formatPrice(Number(item.price || 0) * item.quantity)}
        </strong>
      </div>

      <div className="cart-item__controls">
        <div className="quantity-control">
          <button
            type="button"
            onClick={() => decreaseQuantity(item._id)}
            aria-label={`Disminuir cantidad de ${item.name}`}
          >
            -
          </button>

          <input
            type="number"
            min="1"
            max={item.stock || undefined}
            value={inputValue}
            onChange={(e) => setDraftValue(e.target.value)}
            onBlur={confirmQuantity}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                confirmQuantity();
              }
            }}
            style={{ width: "52px", textAlign: "center", border: "none", background: "transparent" }}
          />

          <button
            type="button"
            onClick={() => increaseQuantity(item._id)}
            aria-label={`Aumentar cantidad de ${item.name}`}
          >
            +
          </button>
        </div>

        <button
          type="button"
          className="remove-link"
          onClick={() => removeItemFromCart(item._id)}
        >
          Eliminar
        </button>
      </div>
    </article>
  );
};

export default CartItem;
