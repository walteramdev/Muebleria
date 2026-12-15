import { useState } from "react";
import { uploadTransferReceiptImage } from "../../services/paymentService";
import { submitTransferReceipt } from "../../services/orderService";
import { formatPrice } from "../../utils/formatters";

const TransferReceiptPanel = ({ order, bankInfo, onReceiptSubmitted }) => {
  const [receiptReference, setReceiptReference] = useState(
    order?.payment?.receiptReference || "",
  );
  const [selectedFile, setSelectedFile] = useState(null);
  const [copiedField, setCopiedField] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const whatsappNumber = bankInfo?.whatsappNumber || "5493804660709";
  const whatsappText = `¡Hola! Realicé el pedido ${order.orderNumber} por ${formatPrice(order.total)} con transferencia bancaria. Adjunto mi comprobante de pago.`;
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappText)}`;

  const handleCopy = async (field, value) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Fallback silencioso si el navegador bloquea clipboard
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const trimmedRef = receiptReference.trim();
    if (!trimmedRef && !selectedFile) {
      setError(
        "Ingresá el número de operación/titular o adjuntá una imagen del comprobante.",
      );
      return;
    }

    try {
      setSubmitting(true);
      let uploadedUrl = "";
      let uploadedPublicId = "";

      if (selectedFile) {
        const uploaded = await uploadTransferReceiptImage(selectedFile);
        uploadedUrl = uploaded.url;
        uploadedPublicId = uploaded.publicId;
      }

      const res = await submitTransferReceipt(order._id, {
        receiptReference: trimmedRef,
        receiptUrl: uploadedUrl,
        receiptPublicId: uploadedPublicId,
      });

      setSelectedFile(null);
      setSuccess(
        res.message ||
          "Comprobante enviado correctamente. Quedará en revisión.",
      );
      if (onReceiptSubmitted) {
        onReceiptSubmitted(res.order);
      }
    } catch (err) {
      setError(err.message || "No se pudo enviar el comprobante.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        marginTop: "14px",
        padding: "16px",
        borderRadius: "12px",
        background: "#fffaf4",
        border: "1px solid rgba(217, 179, 130, 0.55)",
        color: "#2c241e",
      }}
    >
      <h4 style={{ margin: "0 0 8px", fontSize: "1rem" }}>
        Datos para transferencia bancaria
      </h4>

      {bankInfo?.configured ? (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
            gap: "8px 14px",
            fontSize: "0.9rem",
            marginBottom: "14px",
          }}
        >
          {bankInfo.bankName && (
            <div>
              <strong>Banco:</strong> {bankInfo.bankName}
            </div>
          )}
          {bankInfo.accountHolder && (
            <div>
              <strong>Titular:</strong> {bankInfo.accountHolder}
            </div>
          )}
          {bankInfo.cuit && (
            <div>
              <strong>CUIT/CUIL:</strong> {bankInfo.cuit}
            </div>
          )}
          {bankInfo.alias && (
            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              <span>
                <strong>Alias:</strong> <code>{bankInfo.alias}</code>
              </span>
              <button
                type="button"
                onClick={() => handleCopy("alias", bankInfo.alias)}
                style={{
                  padding: "2px 8px",
                  borderRadius: "6px",
                  border: "1px solid rgba(140, 109, 79, 0.45)",
                  background: "#fff",
                  fontSize: "0.78rem",
                  cursor: "pointer",
                }}
              >
                {copiedField === "alias" ? "¡Copiado!" : "Copiar"}
              </button>
            </div>
          )}
          {bankInfo.cbu && (
            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              <span>
                <strong>CBU/CVU:</strong> <code>{bankInfo.cbu}</code>
              </span>
              <button
                type="button"
                onClick={() => handleCopy("cbu", bankInfo.cbu)}
                style={{
                  padding: "2px 8px",
                  borderRadius: "6px",
                  border: "1px solid rgba(140, 109, 79, 0.45)",
                  background: "#fff",
                  fontSize: "0.78rem",
                  cursor: "pointer",
                }}
              >
                {copiedField === "cbu" ? "¡Copiado!" : "Copiar"}
              </button>
            </div>
          )}
        </div>
      ) : (
        <p style={{ margin: "0 0 12px", fontSize: "0.9rem", color: "#6b5b4e" }}>
          Solicitá el Alias/CBU actualizado por WhatsApp indicando el número de
          pedido <code>{order.orderNumber}</code>.
        </p>
      )}

      {order?.payment?.receiptUploadedAt && (
        <p
          style={{
            margin: "0 0 12px",
            fontSize: "0.86rem",
            padding: "8px 10px",
            borderRadius: "8px",
            background: "rgba(46, 125, 50, 0.1)",
            color: "#1b5e20",
          }}
        >
          Ya registraste un comprobante para este pedido (en revisión por el
          local). Podés actualizarlo si lo necesitás.
        </p>
      )}

      {error && (
        <div
          role="alert"
          style={{
            marginBottom: "10px",
            padding: "8px 10px",
            borderRadius: "8px",
            background: "rgba(201, 93, 78, 0.12)",
            borderLeft: "4px solid #c95d4e",
            color: "#9e3528",
            fontSize: "0.88rem",
          }}
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          style={{
            marginBottom: "10px",
            padding: "8px 10px",
            borderRadius: "8px",
            background: "rgba(46, 125, 50, 0.12)",
            borderLeft: "4px solid #2e7d32",
            color: "#1b5e20",
            fontSize: "0.88rem",
          }}
        >
          {success}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        style={{ display: "flex", flexDirection: "column", gap: "10px" }}
      >
        <label style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "0.88rem" }}>
          <span>Número de operación / titular de cuenta (opcional si subís imagen)</span>
          <input
            type="text"
            value={receiptReference}
            onChange={(e) => setReceiptReference(e.target.value)}
            placeholder="Ej: OP 00458219 - Juan Pérez"
            maxLength={120}
            style={{
              padding: "8px 10px",
              borderRadius: "8px",
              border: "1px solid rgba(140, 109, 79, 0.45)",
              background: "#fff",
            }}
          />
        </label>

        <label style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "0.88rem" }}>
          <span>Imagen del comprobante (JPG/PNG/WEBP, máx. 5 MB)</span>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
          />
        </label>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "4px" }}>
          <button
            type="submit"
            className="btn-primary"
            disabled={submitting}
            style={{ padding: "8px 16px", fontSize: "0.88rem" }}
          >
            {submitting ? "Enviando comprobante..." : "Enviar comprobante"}
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary"
            style={{ padding: "8px 16px", fontSize: "0.88rem", textAlign: "center" }}
          >
            Enviar por WhatsApp
          </a>
        </div>
      </form>
    </div>
  );
};

export default TransferReceiptPanel;
