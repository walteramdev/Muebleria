const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const {
  VALID_ROLES,
  canManageTargetRole,
  canAssignRole,
} = require("../utils/roleHierarchy");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const validatePasswordStrength = (password) => {
  if (typeof password !== "string" || password.trim().length < MIN_PASSWORD_LENGTH) {
    return `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`;
  }
  return null;
};

const registerUser = async (req, res, next) => {
  try {
    const { username, email, password } = req.body || {};

    if (
      username === undefined ||
      email === undefined ||
      password === undefined
    ) {
      return res.status(400).json({
        message: "Todos los campos son obligatorios",
      });
    }

    if (
      typeof username !== "string" ||
      username.trim() === "" ||
      typeof email !== "string" ||
      email.trim() === "" ||
      typeof password !== "string" ||
      password.trim() === ""
    ) {
      return res.status(400).json({
        message: "Los campos no pueden estar vacíos",
      });
    }

    const passwordError = validatePasswordStrength(password);
    if (passwordError) {
      return res.status(400).json({ message: passwordError });
    }

    const normalizedUsername = username.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({
        message: "Email inválido",
      });
    }

    const existUser = await User.findOne({
      $or: [
        { email: { $regex: new RegExp(`^${escapeRegex(normalizedEmail)}$`, "i") } },
        { username: normalizedUsername },
      ],
    });

    if (existUser) {
      return res.status(409).json({
        message: "El email o nombre de usuario ya está en uso.",
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      username: normalizedUsername,
      email: normalizedEmail,
      password: hashedPassword,
      role: "client",
    });

    const savedUser = await newUser.save();

    res.status(201).json({
      _id: savedUser._id,
      username: savedUser.username,
      email: savedUser.email,
      role: savedUser.role,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "El email o nombre de usuario ya está en uso.",
      });
    }
    next(error);
  }
};

const createUserByStaff = async (req, res, next) => {
  try {
    const { username, email, password, role = "employee" } = req.body || {};

    if (
      typeof username !== "string" ||
      username.trim() === "" ||
      typeof email !== "string" ||
      email.trim() === "" ||
      typeof password !== "string" ||
      password.trim() === ""
    ) {
      return res.status(400).json({
        message: "username, email y password son obligatorios.",
      });
    }

    if (!VALID_ROLES.includes(role)) {
      return res.status(400).json({
        message: `Rol inválido. Roles permitidos: ${VALID_ROLES.join(", ")}.`,
      });
    }

    if (!canAssignRole(req.user.role, role)) {
      return res.status(403).json({
        message: `No tenés permisos para crear usuarios con rol "${role}".`,
      });
    }

    const passwordError = validatePasswordStrength(password);
    if (passwordError) {
      return res.status(400).json({ message: passwordError });
    }

    const normalizedUsername = username.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({ message: "Email inválido" });
    }

    const existUser = await User.findOne({
      $or: [
        { email: { $regex: new RegExp(`^${escapeRegex(normalizedEmail)}$`, "i") } },
        { username: normalizedUsername },
      ],
    });

    if (existUser) {
      return res.status(409).json({
        message: "El email o nombre de usuario ya está en uso.",
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const savedUser = await User.create({
      username: normalizedUsername,
      email: normalizedEmail,
      password: hashedPassword,
      role,
    });

    return res.status(201).json({
      message: "Usuario creado correctamente.",
      user: {
        id: savedUser._id,
        username: savedUser.username,
        email: savedUser.email,
        role: savedUser.role,
        isActive: savedUser.isActive,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "El email o nombre de usuario ya está en uso.",
      });
    }
    next(error);
  }
};

const getUsers = async (req, res, next) => {
  try {
    const filter = { isDeleted: false };
    if (req.user.role === "manager") {
      filter.role = { $in: ["client", "employee"] };
    }

    const users = await User.find(filter)
      .select("-password")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      message: "Usuarios recuperados con éxito.",
      users,
    });
  } catch (error) {
    next(error);
  }
};

const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (
      typeof email !== "string" ||
      email.trim() === "" ||
      typeof password !== "string" ||
      password === ""
    ) {
      return res.status(400).json({
        message: "Email y contraseña son obligatorios.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: { $regex: new RegExp(`^${escapeRegex(normalizedEmail)}$`, "i") },
      isDeleted: false,
      isActive: true,
    }).select("+password");

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(400).json({ message: "Credenciales inválidas." });
    }

    const token = jwt.sign(
      {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1h" },
    );

    res
      .status(200)
      .cookie("authToken", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 3600000,
      })
      .json({
        message: "Login Exitoso",
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          role: user.role,
        },
      });
  } catch (error) {
    next(error);
  }
};

const getUserProfile = async (req, res) => {
  res.json({
    message: `Bienvenido al perfil, ${req.user.username}`,
    user: req.user,
  });
};

const logoutUser = (req, res) => {
  res
    .clearCookie("authToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    })
    .status(200)
    .json({ message: "Logout exitoso" });
};

const checkSession = (req, res) => {
  res.json({
    user: req.user,
  });
};

const updateUser = async (req, res, next) => {
  try {
    const userId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: "ID de usuario inválido." });
    }

    const targetUser = await User.findOne({ _id: userId, isDeleted: false });
    if (!targetUser) {
      return res.status(404).json({ message: "Usuario no encontrado" });
    }

    if (!canManageTargetRole(req.user.role, targetUser.role)) {
      return res.status(403).json({
        message: `No tenés permisos para modificar a un usuario con rol "${targetUser.role}".`,
      });
    }

    const body = req.body || {};
    const allowedFields = ["username", "email", "password"];
    const updates = {};

    for (const key of allowedFields) {
      if (body[key] !== undefined) {
        if (typeof body[key] !== "string" || body[key].trim() === "") {
          return res.status(400).json({
            message: `${key} no puede estar vacío`,
          });
        }
        updates[key] = body[key];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: "No se proporcionaron campos válidos para actualizar.",
      });
    }

    if (updates.username) {
      updates.username = updates.username.trim();
    }

    if (updates.email) {
      updates.email = updates.email.trim().toLowerCase();
      if (!EMAIL_REGEX.test(updates.email)) {
        return res.status(400).json({ message: "Email inválido" });
      }
    }

    if (updates.password) {
      const passwordError = validatePasswordStrength(updates.password);
      if (passwordError) {
        return res.status(400).json({ message: passwordError });
      }
      updates.password = await bcrypt.hash(updates.password, 10);
    }

    const updatedUser = await User.findOneAndUpdate(
      { _id: userId, isDeleted: false },
      updates,
      { returnDocument: "after" },
    ).select("-password");

    if (!updatedUser) {
      return res.status(404).json({ message: "Usuario no encontrado" });
    }

    res.json(updatedUser);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "El email o nombre de usuario ya está en uso.",
      });
    }
    next(error);
  }
};

const updateUserRole = async (req, res, next) => {
  try {
    const userId = req.params.id;
    const { role } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: "ID de usuario inválido." });
    }

    if (!VALID_ROLES.includes(role)) {
      return res.status(400).json({
        message: `Rol inválido. Roles permitidos: ${VALID_ROLES.join(", ")}.`,
      });
    }

    if (String(req.user.id) === String(userId)) {
      return res.status(400).json({
        message: "No podés cambiar tu propio rol.",
      });
    }

    const updatedUser = await User.findOneAndUpdate(
      { _id: userId, isDeleted: false },
      { role },
      { returnDocument: "after" },
    ).select("-password");

    if (!updatedUser) {
      return res.status(404).json({ message: "Usuario no encontrado" });
    }

    return res.status(200).json({
      message: "Rol actualizado correctamente.",
      user: updatedUser,
    });
  } catch (error) {
    next(error);
  }
};

const softDeleteUser = async (req, res, next) => {
  try {
    const userId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: "ID de usuario inválido." });
    }

    if (String(req.user.id) === String(userId)) {
      return res.status(400).json({
        message: "No podés eliminar tu propia cuenta.",
      });
    }

    const targetUser = await User.findOne({ _id: userId, isDeleted: false });
    if (!targetUser) {
      return res.status(404).json({ message: "Usuario no encontrado" });
    }

    if (!canManageTargetRole(req.user.role, targetUser.role)) {
      return res.status(403).json({
        message: `No tenés permisos para eliminar a un usuario con rol "${targetUser.role}".`,
      });
    }

    await User.findByIdAndUpdate(
      userId,
      {
        isDeleted: true,
        isActive: false,
        deletedAt: new Date(),
      },
      { returnDocument: "after" },
    );

    res.json({ message: "Usuario eliminado correctamente" });
  } catch (error) {
    next(error);
  }
};

const restoreUser = async (req, res, next) => {
  try {
    const userId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: "ID de usuario inválido." });
    }

    const restoredUser = await User.findOneAndUpdate(
      { _id: userId, isDeleted: true },
      {
        isDeleted: false,
        isActive: true,
        deletedAt: null,
      },
      { returnDocument: "after" },
    ).select("-password");

    if (!restoredUser) {
      return res
        .status(404)
        .json({ message: "Usuario no encontrado o no está eliminado" });
    }

    res.json({ message: "Usuario restaurado correctamente", user: restoredUser });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerUser,
  createUserByStaff,
  getUsers,
  loginUser,
  updateUser,
  updateUserRole,
  softDeleteUser,
  restoreUser,
  getUserProfile,
  logoutUser,
  checkSession,
};
