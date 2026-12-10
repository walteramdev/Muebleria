const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
  try {
    const token =
      req.cookies?.authToken ||
      req.header("Authorization")?.replace("Bearer ", "");

    if (!token) {
      return res.status(401).json({ message: "No estás autenticado" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const activeUser = await User.findOne({
      _id: decoded.id,
      isDeleted: false,
      isActive: true,
    }).select("username email role");

    if (!activeUser) {
      return res
        .status(401)
        .json({ message: "Sesión inválida o usuario desactivado" });
    }

    req.user = {
      id: String(activeUser._id),
      username: activeUser.username,
      email: activeUser.email,
      role: activeUser.role,
    };

    next();
  } catch (error) {
    res.status(401).json({ message: "Token inválido o expirado" });
  }
};

// Exporto como objeto para la desestructuracion en el Router
module.exports = { protect };
