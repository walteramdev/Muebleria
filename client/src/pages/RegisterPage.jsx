import { useState } from "react";
import { Link } from "react-router-dom";
import { registerUser, loginUser } from "../services/clientService";

const REGISTER_HERO_IMAGE =
  "https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?auto=compress&cs=tinysrgb&w=1600";

function RegisterPage({ onRegisterSuccess }) {
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [createdWithoutLogin, setCreatedWithoutLogin] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    setCreatedWithoutLogin(false);

    const username = formData.username.trim();
    const email = formData.email.trim();
    const { password, confirmPassword } = formData;

    if (!username || !email || !password) {
      setError("Completá todos los campos obligatorios.");
      return;
    }

    if (password.trim().length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    try {
      setLoading(true);
      await registerUser({ username, email, password });

      try {
        const loginData = await loginUser({ email, password });
        if (loginData?.user && onRegisterSuccess) {
          onRegisterSuccess(loginData.user);
          return;
        }
      } catch {
        // Si el auto-login falla por red, la cuenta ya quedó creada
      }

      setCreatedWithoutLogin(true);
    } catch (err) {
      setError(err.message || "No se pudo crear la cuenta.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="info-page info-page--contact" style={{ paddingBottom: 0 }}>
      <section className="editorial-page-hero editorial-page-hero--contact">
        <div className="editorial-page-hero__media">
          <img src={REGISTER_HERO_IMAGE} alt="Interior elegante" />
        </div>
        <div className="editorial-page-hero__overlay editorial-page-hero__overlay--soft" />
        <div
          className="editorial-page-hero__content"
          style={{
            justifyContent: "center",
            alignItems: "center",
            maxWidth: "none",
            width: "100%",
            margin: "0 auto",
          }}
        >
          <form
            className="contact-hero-form"
            onSubmit={handleSubmit}
            style={{ width: "min(100%, 440px)", margin: 0 }}
          >
            <p
              className="contact-hero-form__eyebrow"
              style={{ textAlign: "center", marginBottom: "14px" }}
            >
              Crear cuenta de cliente
            </p>

            {error && (
              <div
                role="alert"
                style={{
                  marginBottom: "14px",
                  padding: "10px 12px",
                  borderRadius: "8px",
                  background: "rgba(201, 93, 78, 0.18)",
                  borderLeft: "4px solid #e57368",
                  color: "#fff4f2",
                  fontSize: "0.9rem",
                }}
              >
                {error}
              </div>
            )}

            {createdWithoutLogin && (
              <div
                role="status"
                style={{
                  marginBottom: "14px",
                  padding: "10px 12px",
                  borderRadius: "8px",
                  background: "rgba(46, 125, 50, 0.25)",
                  borderLeft: "4px solid #81c784",
                  color: "#f1fff2",
                  fontSize: "0.9rem",
                }}
              >
                ¡Cuenta creada con éxito!{" "}
                <Link
                  to="/iniciar-sesion"
                  style={{ color: "#fff8f2", textDecoration: "underline" }}
                >
                  Iniciá sesión acá
                </Link>
                .
              </div>
            )}

            <label className="contact-hero-form__field">
              <span>Nombre de usuario</span>
              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleChange}
                placeholder="Ej: sofia_gomez"
                autoComplete="username"
                required
              />
            </label>

            <label className="contact-hero-form__field">
              <span>Correo electrónico</span>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="tuemail@ejemplo.com"
                autoComplete="email"
                required
              />
            </label>

            <label className="contact-hero-form__field">
              <span>Contraseña (mínimo 8 caracteres)</span>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Mínimo 8 caracteres"
                autoComplete="new-password"
                minLength={8}
                required
              />
            </label>

            <label className="contact-hero-form__field">
              <span>Repetir contraseña</span>
              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Repetí tu contraseña"
                autoComplete="new-password"
                minLength={8}
                required
              />
            </label>

            <button
              type="submit"
              className="btn-primary contact-hero-form__submit"
              disabled={loading}
              style={{ marginTop: "10px" }}
            >
              {loading ? "Creando cuenta..." : "Crear cuenta"}
            </button>

            <p
              style={{
                marginTop: "16px",
                marginBottom: 0,
                textAlign: "center",
                fontSize: "0.9rem",
                color: "rgba(255, 248, 242, 0.85)",
              }}
            >
              ¿Ya tenés cuenta?{" "}
              <Link
                to="/iniciar-sesion"
                style={{
                  color: "#fff8f2",
                  fontWeight: 600,
                  textDecoration: "underline",
                }}
              >
                Iniciar sesión
              </Link>
            </p>
          </form>
        </div>
      </section>
    </main>
  );
}

export default RegisterPage;
