import React, { useContext, useEffect, useState } from "react";
import { API_BASE_URL } from "../../../config";
import { AuthContext } from "../../../../auth/AuthContext";
import {
  getOpenCashRegister,
  openCashRegister,
  addCashExpense,
  closeCashRegister,
} from "../../../services/cashRegisterService";
import "../styles/SalesPage.css";

const parseJsonSafe = async (response) => {
  try {
    return await response.json();
  } catch {
    return null;
  }
};

const computeExpectedCash = (cashRegister) => {
  if (!cashRegister) return 0;
  let expected = Number(cashRegister.openingAmount || 0);
  for (const mov of cashRegister.movements || []) {
    if (mov.method !== "cash") continue;
    const amount = Number(mov.amount || 0);
    if (mov.type === "sale") expected += amount;
    if (mov.type === "expense") expected -= amount;
  }
  return Number(expected.toFixed(2));
};

const SalesPage = () => {
  const { user } = useContext(AuthContext);
  const canManageCashRegister = ["manager", "admin"].includes(user?.role);

  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const [cashRegister, setCashRegister] = useState(null);
  const [cashLoading, setCashLoading] = useState(true);
  const [cashActionLoading, setCashActionLoading] = useState(false);
  const [cashFeedback, setCashFeedback] = useState(null);
  const [openingAmount, setOpeningAmount] = useState("");
  const [closingAmount, setClosingAmount] = useState("");
  const [lastCloseSummary, setLastCloseSummary] = useState(null);
  const [expenseForm, setExpenseForm] = useState({
    amount: "",
    method: "cash",
    reference: "",
  });

  const [employees, setEmployees] = useState([]);
  const [clients, setClients] = useState([]);

  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [selectedClient, setSelectedClient] = useState("");

  const [payments, setPayments] = useState([{ method: "cash", amount: "" }]);

  // ==============================
  // FETCH INICIAL
  // ==============================

  useEffect(() => {
    fetchProducts();
    fetchEmployees();
    fetchClients();
    fetchCashRegister();
  }, []);

  const fetchCashRegister = async () => {
    try {
      setCashLoading(true);
      const data = await getOpenCashRegister();
      setCashRegister(data.cashRegister || null);
    } catch (error) {
      console.error("Error al consultar la caja abierta:", error);
      setCashFeedback({
        type: "error",
        text: error.message || "Error al consultar la caja.",
      });
    } finally {
      setCashLoading(false);
    }
  };

  const handleOpenCashRegister = async (e) => {
    e.preventDefault();
    setCashFeedback(null);
    setLastCloseSummary(null);

    if (openingAmount === "" || Number(openingAmount) < 0) {
      setCashFeedback({
        type: "error",
        text: "Ingresá un monto inicial válido mayor o igual a 0.",
      });
      return;
    }

    try {
      setCashActionLoading(true);
      const data = await openCashRegister(Number(openingAmount));
      setCashRegister(data.cashRegister || null);
      setOpeningAmount("");
      setCashFeedback({
        type: "success",
        text: data.message || "Caja abierta correctamente.",
      });
    } catch (error) {
      setCashFeedback({
        type: "error",
        text: error.message || "No se pudo abrir la caja.",
      });
    } finally {
      setCashActionLoading(false);
    }
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    setCashFeedback(null);

    if (expenseForm.amount === "" || Number(expenseForm.amount) <= 0) {
      setCashFeedback({
        type: "error",
        text: "El monto del gasto debe ser mayor a 0.",
      });
      return;
    }

    try {
      setCashActionLoading(true);
      const data = await addCashExpense({
        amount: Number(expenseForm.amount),
        method: expenseForm.method,
        reference: expenseForm.reference,
      });
      setCashRegister(data.cashRegister || null);
      setExpenseForm({ amount: "", method: "cash", reference: "" });
      setCashFeedback({
        type: "success",
        text: data.message || "Gasto registrado correctamente.",
      });
    } catch (error) {
      setCashFeedback({
        type: "error",
        text: error.message || "No se pudo registrar el gasto.",
      });
    } finally {
      setCashActionLoading(false);
    }
  };

  const handleCloseCashRegister = async (e) => {
    e.preventDefault();
    setCashFeedback(null);

    if (closingAmount === "" || Number(closingAmount) < 0) {
      setCashFeedback({
        type: "error",
        text: "Ingresá el efectivo contado al cierre (mayor o igual a 0).",
      });
      return;
    }

    try {
      setCashActionLoading(true);
      const data = await closeCashRegister(Number(closingAmount));
      setCashRegister(null);
      setClosingAmount("");
      setLastCloseSummary({
        expectedAmount: data.expectedAmount,
        closingAmount: data.cashRegister?.closingAmount,
        difference: data.difference,
      });
      setCashFeedback({
        type: "success",
        text: data.message || "Caja cerrada correctamente.",
      });
    } catch (error) {
      setCashFeedback({
        type: "error",
        text: error.message || "No se pudo cerrar la caja.",
      });
    } finally {
      setCashActionLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/products`, {
        credentials: "include",
      });
      const data = await parseJsonSafe(res);

      if (!res.ok) {
        throw new Error(
          data?.message || data?.error || "No se pudieron cargar los productos.",
        );
      }

      const list = Array.isArray(data?.products) ? data.products : [];
      const filtered = list.filter((item) => !item.isDeleted && item.stock > 0);

      setProducts(filtered);
    } catch (error) {
      console.error("Error al cargar productos:", error);
      setLoadError(error.message || "Error al cargar productos.");
    }
  };

  const fetchEmployees = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/employees`, {
        credentials: "include",
      });
      const data = await parseJsonSafe(res);

      if (!res.ok) {
        throw new Error(
          data?.message || data?.error || "No se pudieron cargar los empleados.",
        );
      }

      setEmployees(Array.isArray(data?.employees) ? data.employees : []);
    } catch (error) {
      console.error("Error al cargar empleados:", error);
      setLoadError((prev) => prev || error.message || "Error al cargar empleados.");
    }
  };

  const fetchClients = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/clients`, {
        credentials: "include",
      });
      const data = await parseJsonSafe(res);

      if (!res.ok) {
        throw new Error(
          data?.message || data?.error || "No se pudieron cargar los clientes.",
        );
      }

      setClients(Array.isArray(data?.clients) ? data.clients : []);
    } catch (error) {
      console.error("Error al cargar clientes:", error);
      setLoadError((prev) => prev || error.message || "Error al cargar clientes.");
    }
  };

  // ==============================
  // FILTRO PRODUCTOS
  // ==============================

  const filteredProducts = products.filter((item) =>
    item.name.toLowerCase().includes(search.toLowerCase()),
  );

  // ==============================
  // CARRITO
  // ==============================

  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item._id === product._id);

      if (existing) {
        if (existing.quantity + 1 > product.stock) return prev;

        return prev.map((item) =>
          item._id === product._id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }

      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const removeFromCart = (id) => {
    setCart((prev) => prev.filter((item) => item._id !== id));
  };

  const updateQuantity = (id, qty) => {
    const quantity = Math.floor(Number(qty));
    if (!Number.isFinite(quantity) || quantity <= 0) return;

    setCart((prev) =>
      prev.map((item) => {
        if (item._id !== id) return item;
        const maxStock = Number(item.stock);
        const clampedQuantity =
          Number.isFinite(maxStock) && maxStock > 0
            ? Math.min(quantity, maxStock)
            : quantity;
        return { ...item, quantity: clampedQuantity };
      }),
    );
  };

  const total = Number(
    cart.reduce((acc, item) => acc + item.price * item.quantity, 0).toFixed(2),
  );

  // ==============================
  // PAGOS
  // ==============================

  const totalPaid = Number(
    payments
      .reduce((acc, p) => acc + Number(p.amount || 0), 0)
      .toFixed(2),
  );

  const nonCashPaid = Number(
    payments
      .filter((p) => p.method !== "cash")
      .reduce((acc, p) => acc + Number(p.amount || 0), 0)
      .toFixed(2),
  );

  const hasNonCashOverpayment = nonCashPaid > total;

  const change =
    !hasNonCashOverpayment && totalPaid > total
      ? Number((totalPaid - total).toFixed(2))
      : 0;

  const addPayment = () => {
    setPayments([...payments, { method: "cash", amount: "" }]);
  };

  const updatePayment = (index, field, value) => {
    const updated = [...payments];
    updated[index][field] = value;
    setPayments(updated);
  };

  const removePayment = (index) => {
    if (payments.length === 1) return;
    const updated = payments.filter((_, i) => i !== index);
    setPayments(updated);
  };

  // ==============================
  // CONFIRMAR VENTA
  // ==============================

  const handleConfirmSale = async () => {
    setFeedback(null);

    try {
      if (!cashRegister) {
        setFeedback({
          type: "error",
          text: "No hay una caja abierta. Debe abrir una caja antes de realizar una venta.",
        });
        return;
      }

      if (cart.length === 0) {
        setFeedback({ type: "error", text: "No hay productos en la venta." });
        return;
      }

      if (!selectedEmployee) {
        setFeedback({ type: "error", text: "Debes seleccionar un empleado." });
        return;
      }

      const hasInvalidPayment = payments.some(
        (p) => p.amount === "" || !Number.isFinite(Number(p.amount)) || Number(p.amount) <= 0,
      );

      if (hasInvalidPayment) {
        setFeedback({
          type: "error",
          text: "Todos los montos de pago deben ser mayores a 0.",
        });
        return;
      }

      if (hasNonCashOverpayment) {
        setFeedback({
          type: "error",
          text: "Los pagos con tarjeta o transferencia no pueden superar el total de la venta.",
        });
        return;
      }

      if (totalPaid < total) {
        setFeedback({
          type: "error",
          text: "El monto pagado es insuficiente.",
        });
        return;
      }

      setLoading(true);

      const body = {
        employee: selectedEmployee,
        client: selectedClient || null,
        products: cart.map((item) => ({
          product: item._id,
          quantity: item.quantity,
        })),
        payments: payments.map((p) => ({
          method: p.method,
          amount: Number(p.amount),
        })),
      };

      const response = await fetch(`${API_BASE_URL}/sales`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      });

      const responseData = await parseJsonSafe(response);

      if (!response.ok) {
        throw new Error(
          responseData?.message ||
            responseData?.error ||
            `Error ${response.status}: No se pudo registrar la venta.`,
        );
      }

      const invoiceLabel = responseData?.sale?.invoiceNumber
        ? ` (${responseData.sale.invoiceNumber})`
        : "";
      const returnedChange = Number(responseData?.change ?? 0);

      setFeedback({
        type: "success",
        text: `Venta realizada con éxito${invoiceLabel}. Vuelto: $${returnedChange}`,
      });

      // Reset
      setCart([]);
      setPayments([{ method: "cash", amount: "" }]);
      setSelectedClient("");
      fetchProducts();
      fetchCashRegister();
    } catch (error) {
      console.error(error);
      setFeedback({
        type: "error",
        text: error.message || "Error al realizar la venta.",
      });
    } finally {
      setLoading(false);
    }
  };

  // ==============================
  // UI
  // ==============================

  const expectedCash = computeExpectedCash(cashRegister);

  return (
    <div className="sales-container">
      <section className="cash-register-panel">
        <div className="cash-register-header">
          <div>
            <h3>Estado de Caja</h3>
            {cashLoading ? (
              <p>Consultando estado de caja...</p>
            ) : cashRegister ? (
              <p>
                <span className="cash-badge cash-badge--open">Abierta</span>{" "}
                Inicio: <strong>${cashRegister.openingAmount}</strong> ·
                Efectivo esperado: <strong>${expectedCash}</strong> ·
                Movimientos: <strong>{cashRegister.movements?.length || 0}</strong>
              </p>
            ) : (
              <p>
                <span className="cash-badge cash-badge--closed">Cerrada</span>{" "}
                {canManageCashRegister
                  ? "Abrí una caja para habilitar las ventas."
                  : "Un manager o admin debe abrir una caja para registrar ventas."}
              </p>
            )}
          </div>
        </div>

        {cashFeedback && (
          <div
            role={cashFeedback.type === "error" ? "alert" : "status"}
            className={`sales-banner sales-banner--${cashFeedback.type}`}
          >
            {cashFeedback.text}
          </div>
        )}

        {lastCloseSummary && !cashRegister && (
          <div className="cash-close-summary">
            <strong>Último arqueo:</strong> Esperado: $
            {lastCloseSummary.expectedAmount} · Contado: $
            {lastCloseSummary.closingAmount} · Diferencia: $
            {lastCloseSummary.difference}
          </div>
        )}

        {!cashLoading && canManageCashRegister && !cashRegister && (
          <form className="cash-form-inline" onSubmit={handleOpenCashRegister}>
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="Monto inicial de caja ($)"
              value={openingAmount}
              onChange={(e) => setOpeningAmount(e.target.value)}
            />
            <button type="submit" disabled={cashActionLoading}>
              {cashActionLoading ? "Abriendo..." : "Abrir caja"}
            </button>
          </form>
        )}

        {!cashLoading && canManageCashRegister && cashRegister && (
          <div className="cash-actions-grid">
            <form className="cash-form-inline" onSubmit={handleAddExpense}>
              <input
                type="number"
                min="0.01"
                step="0.01"
                placeholder="Monto gasto ($)"
                value={expenseForm.amount}
                onChange={(e) =>
                  setExpenseForm((prev) => ({
                    ...prev,
                    amount: e.target.value,
                  }))
                }
              />
              <select
                value={expenseForm.method}
                onChange={(e) =>
                  setExpenseForm((prev) => ({
                    ...prev,
                    method: e.target.value,
                  }))
                }
              >
                <option value="cash">Efectivo</option>
                <option value="card">Tarjeta</option>
                <option value="transfer">Transferencia</option>
              </select>
              <input
                type="text"
                placeholder="Detalle / referencia"
                value={expenseForm.reference}
                onChange={(e) =>
                  setExpenseForm((prev) => ({
                    ...prev,
                    reference: e.target.value,
                  }))
                }
              />
              <button type="submit" disabled={cashActionLoading}>
                Registrar gasto
              </button>
            </form>

            <form className="cash-form-inline" onSubmit={handleCloseCashRegister}>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="Efectivo contado al cierre ($)"
                value={closingAmount}
                onChange={(e) => setClosingAmount(e.target.value)}
              />
              <button
                type="submit"
                className="btn-danger-outline"
                disabled={cashActionLoading}
              >
                Cerrar caja
              </button>
            </form>
          </div>
        )}
      </section>

      {loadError && (
        <div
          role="alert"
          style={{
            marginBottom: "16px",
            padding: "12px 16px",
            background: "rgba(201, 93, 78, 0.12)",
            borderLeft: "4px solid #C95D4E",
            color: "#C95D4E",
            borderRadius: "4px",
          }}
        >
          {loadError}
        </div>
      )}

      <div className="sales-search-bar">
        <input
          type="text"
          placeholder="Buscar producto..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="sales-content">
        <div className="sales-products-list">
          {filteredProducts.length === 0 ? (
            <p className="sales-empty-msg">
              No hay productos disponibles con stock.
            </p>
          ) : (
            filteredProducts.map((product) => (
              <div
                key={product._id}
                className="sales-product-item"
                onClick={() => addToCart(product)}
              >
                <h4>{product.name}</h4>
                <p className="sales-product-price">${product.price}</p>
                <small>Stock: {product.stock}</small>
              </div>
            ))
          )}
        </div>

        <aside className="sales-cart-panel">
          <h3>Venta</h3>

          {/* Empleado */}
          <div className="sales-field">
            <label htmlFor="sales-employee">Empleado:</label>
            <select
              id="sales-employee"
              value={selectedEmployee}
              onChange={(e) => setSelectedEmployee(e.target.value)}
            >
              <option value="">Seleccionar empleado</option>
              {employees.map((emp) => (
                <option key={emp._id} value={emp._id}>
                  {emp.firstName} {emp.lastName}
                </option>
              ))}
            </select>
          </div>

          {/* Cliente */}
          <div className="sales-field">
            <label htmlFor="sales-client">Cliente:</label>
            <select
              id="sales-client"
              value={selectedClient}
              onChange={(e) => setSelectedClient(e.target.value)}
            >
              <option value="">Consumidor final</option>
              {clients.map((cli) => (
                <option key={cli._id} value={cli._id}>
                  {cli.firstName} {cli.lastName}
                </option>
              ))}
            </select>
          </div>

          {/* Productos */}
          <div className="sales-cart-items">
            {cart.length === 0 ? (
              <p className="sales-empty-msg">
                Hacé clic en un producto para sumarlo a la venta.
              </p>
            ) : (
              cart.map((item) => (
                <div key={item._id} className="sales-cart-item">
                  <span className="sales-cart-item__name">{item.name}</span>

                  <input
                    type="number"
                    min="1"
                    max={item.stock}
                    value={item.quantity}
                    onChange={(e) => updateQuantity(item._id, e.target.value)}
                  />

                  <span className="sales-cart-item__subtotal">
                    ${item.price * item.quantity}
                  </span>

                  <button
                    type="button"
                    className="sales-icon-btn"
                    onClick={() => removeFromCart(item._id)}
                    aria-label={`Quitar ${item.name}`}
                  >
                    ✕
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="sales-total-highlight">
            <span>Total</span>
            <strong>${total}</strong>
          </div>

          {/* PAGOS */}
          <div className="sales-payments-section">
            <h4>Pagos</h4>

            {payments.map((p, index) => (
              <div key={index} className="sales-payment-row">
                <select
                  value={p.method}
                  onChange={(e) =>
                    updatePayment(index, "method", e.target.value)
                  }
                >
                  <option value="cash">Efectivo</option>
                  <option value="card">Tarjeta</option>
                  <option value="transfer">Transferencia</option>
                </select>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="Monto"
                  value={p.amount}
                  onChange={(e) =>
                    updatePayment(index, "amount", e.target.value)
                  }
                />

                <button
                  type="button"
                  className="sales-icon-btn"
                  onClick={() => removePayment(index)}
                  disabled={payments.length === 1}
                  aria-label="Eliminar método de pago"
                >
                  ✕
                </button>
              </div>
            ))}

            <button
              type="button"
              className="sales-add-payment-btn"
              onClick={addPayment}
            >
              + Agregar pago
            </button>
          </div>

          <div className="sales-summary-totals">
            <div>
              <span>Total pagado:</span>
              <strong>${totalPaid}</strong>
            </div>
            <div>
              <span>Vuelto:</span>
              <strong>${change}</strong>
            </div>
          </div>

          {hasNonCashOverpayment && (
            <p className="sales-banner sales-banner--error">
              Los pagos con tarjeta o transferencia superan el total de la venta.
            </p>
          )}

          {feedback && (
            <div
              role={feedback.type === "error" ? "alert" : "status"}
              className={`sales-banner sales-banner--${feedback.type}`}
            >
              {feedback.text}
            </div>
          )}

          <button
            type="button"
            className="btn-confirm"
            onClick={handleConfirmSale}
            disabled={loading || !cashRegister || hasNonCashOverpayment}
          >
            {loading
              ? "Procesando..."
              : !cashRegister
                ? "Caja cerrada"
                : "Confirmar Venta"}
          </button>
        </aside>
      </div>
    </div>
  );
};

export default SalesPage;
