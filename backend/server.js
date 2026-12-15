require("dotenv").config();
const express = require("express");
const cors = require("cors");

const connectDB = require("./src/config/db");

const userRouter = require("./src/routes/userRoutes");
const productRouter = require("./src/routes/productRoutes");
const clientRouter = require("./src/routes/clientRoutes");
const categoryRouter = require("./src/routes/categoryRoutes");
const contactRouter = require("./src/routes/contactRoutes");

const orderRouter = require("./src/routes/orderRoutes");
const saleRouter = require("./src/routes/saleRoutes");
const employeeRouter = require("./src/routes/employeeRoutes");
const cashRegisterRouter = require("./src/routes/cashRegisterRoutes");
const paymentRouter = require("./src/routes/paymentRoutes");

const loggerMiddleware = require("./src/middleware/loggerMiddleware");
const cookieParser = require("cookie-parser");

const puerto = process.env.PORT || 5000;

const app = express();

app.use(cookieParser());

const allowedCorsOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

const isDevelopmentLocalOrigin = (origin) => {
  try {
    const { protocol, hostname } = new URL(origin);
    if (protocol !== "http:" && protocol !== "https:") {
      return false;
    }

    if (
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname === "[::1]" ||
      hostname === "::1"
    ) {
      return true;
    }

    return (
      /^192\.168\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
      /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
      /^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(hostname)
    );
  } catch {
    return false;
  }
};

app.use(
  cors({
    origin: (origin, callback) => {
      // Permitir peticiones sin cabecera Origin (same-origin, Postman, curl)
      if (!origin) {
        return callback(null, true);
      }

      const normalizedOrigin = origin.replace(/\/+$/, "");

      if (allowedCorsOrigins.length > 0) {
        if (allowedCorsOrigins.includes(normalizedOrigin)) {
          return callback(null, true);
        }
        const error = new Error("Origen no permitido por CORS.");
        error.status = 403;
        return callback(error);
      }

      if (
        process.env.NODE_ENV !== "production" &&
        isDevelopmentLocalOrigin(normalizedOrigin)
      ) {
        return callback(null, true);
      }

      const error = new Error("Origen no permitido por CORS.");
      error.status = 403;
      return callback(error);
    },
    credentials: true,
  }),
);

app.use(express.json());
app.use(loggerMiddleware);

const seedCategories = async () => {
  try {
    const Category = require("./src/models/Category");

    const count = await Category.countDocuments();

    if (count === 0) {
      console.log("🌱 Sembrando categorías por defecto...");

      const defaultCategories = [
        {
          name: "Outdoor",
          image:
            "https://images.unsplash.com/photo-1540932239986-30128078f3c5?auto=format&fit=crop&w=800&q=80",
        },
        {
          name: "Living",
          image:
            "https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=800&q=80",
        },
        {
          name: "Sofás",
          image:
            "https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&w=800&q=80",
        },
        {
          name: "Comedor",
          image:
            "https://images.unsplash.com/photo-1577140917170-285929fb55b7?auto=format&fit=crop&w=800&q=80",
        },
        {
          name: "Dormitorio",
          image:
            "https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=800&q=80",
        },
      ];

      await Category.insertMany(defaultCategories);

      console.log("Categorías sembradas correctamente.");
    }
  } catch (error) {
    console.error("Error al sembrar categorías:", error.message);
    throw error;
  }
};

app.use("/api/users", userRouter);
app.use("/api/products", productRouter);
app.use("/api/clients", clientRouter);
app.use("/api/categories", categoryRouter);
app.use("/api/contact", contactRouter);

app.use("/api/orders", orderRouter);
app.use("/api/sales", saleRouter);
app.use("/api/employees", employeeRouter);
app.use("/api/cash-registers", cashRegisterRouter);
app.use("/api/payments", paymentRouter);

// Manejo centralizado para rutas inexistentes.
app.use((req, res, next) => {
  const error = new Error(`Ruta no encontrada: ${req.originalUrl}`);
  error.status = 404;
  next(error);
});

// "Middleware" de manejo de errores.
app.use((err, req, res, next) => {
  const statusCode = err.status || 500;
  const message = err.message || "Error de servidor.";

  console.error({
    statusCode,
    message,
    stack: err.stack,
  });

  res.status(statusCode).json({
    message,
    error: message,
  });
});

const validateRequiredEnv = () => {
  const requiredVars = ["DB_URI", "JWT_SECRET"];
  const missing = requiredVars.filter(
    (name) => !process.env[name] || String(process.env[name]).trim() === "",
  );

  if (missing.length > 0) {
    throw new Error(
      `Faltan variables de entorno obligatorias: ${missing.join(", ")}`,
    );
  }
};

const startServer = async () => {
  try {
    validateRequiredEnv();
    await connectDB();
    await seedCategories();

    app.listen(puerto, () => {
      console.log(`El servidor está corriendo en el puerto ${puerto}`);
    });
  } catch (error) {
    console.error("Error al iniciar el servidor:", error);
    process.exit(1);
  }
};

startServer();
