const mongoose = require("mongoose");
const Employee = require("../models/Employee");
const User = require("../models/User");
const { STAFF_ROLES, canManageTargetRole } = require("../utils/roleHierarchy");

const loadManagedEmployee = async (idEmployee, actorRole) => {
  if (!mongoose.Types.ObjectId.isValid(idEmployee)) {
    const error = new Error("ID de empleado inválido.");
    error.status = 400;
    throw error;
  }

  const employee = await Employee.findOne({
    _id: idEmployee,
    isDeleted: false,
  }).populate("user", "username email role isActive");

  if (!employee) {
    const error = new Error("Empleado no encontrado.");
    error.status = 404;
    throw error;
  }

  const targetRole = employee.user?.role || "employee";
  if (!canManageTargetRole(actorRole, targetRole)) {
    const error = new Error(
      `No tenés permisos para gestionar el legajo de un usuario con rol "${targetRole}".`,
    );
    error.status = 403;
    throw error;
  }

  return employee;
};

const createEmployee = async (req, res, next) => {
  try {
    const {
      userId,
      nationalId,
      firstName,
      lastName,
      phone,
      address,
      maritalStatus,
      notes,
    } = req.body || {};

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return res
        .status(400)
        .json({ message: "El userId es obligatorio y debe ser un ObjectId válido." });
    }

    const user = await User.findOne({
      _id: userId,
      isDeleted: false,
      isActive: true,
    });

    if (!user) {
      return res
        .status(404)
        .json({ message: "Usuario no encontrado o inactivo." });
    }

    if (!STAFF_ROLES.includes(user.role)) {
      return res.status(403).json({
        message:
          "El usuario no pertenece al personal interno (employee, manager o admin).",
      });
    }

    if (!canManageTargetRole(req.user.role, user.role)) {
      return res.status(403).json({
        message: `No tenés permisos para crear el legajo de un usuario con rol "${user.role}".`,
      });
    }

    const existingEmployee = await Employee.findOne({ user: userId });

    if (existingEmployee) {
      return res
        .status(400)
        .json({ message: "Este usuario ya está asociado a un empleado." });
    }

    const employee = await Employee.create({
      user: userId,
      nationalId,
      firstName,
      lastName,
      phone,
      address,
      maritalStatus,
      ...(notes !== undefined ? { notes } : {}),
    });

    res.status(201).json({ message: "Empleado creado con éxito.", employee });
  } catch (error) {
    if (error.code === 11000) {
      return res
        .status(409)
        .json({ message: "El número de documento ya está en uso." });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    next(error);
  }
};

const updateEmployee = async (req, res, next) => {
  try {
    const idEmployee = req.params.id;
    await loadManagedEmployee(idEmployee, req.user.role);

    const {
      nationalId,
      firstName,
      lastName,
      phone,
      address,
      maritalStatus,
      notes,
    } = req.body || {};

    const updateData = {};
    if (nationalId !== undefined) updateData.nationalId = nationalId;
    if (firstName !== undefined) updateData.firstName = firstName;
    if (lastName !== undefined) updateData.lastName = lastName;
    if (phone !== undefined) updateData.phone = phone;
    if (address !== undefined) updateData.address = address;
    if (maritalStatus !== undefined) updateData.maritalStatus = maritalStatus;
    if (notes !== undefined) updateData.notes = notes;

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        message: "No se proporcionaron campos válidos para actualizar.",
      });
    }

    const updatedEmployee = await Employee.findOneAndUpdate(
      { _id: idEmployee, isDeleted: false },
      updateData,
      { returnDocument: "after", runValidators: true },
    ).populate("user", "username email role");

    res.status(200).json({
      message: "Empleado actualizado con éxito.",
      employee: updatedEmployee,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res
        .status(409)
        .json({ message: "El número de documento ya está en uso." });
    }

    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ message: messages.join(", ") });
    }

    if (error.name === "CastError") {
      return res.status(400).json({ message: "ID de empleado inválido." });
    }

    next(error);
  }
};

const deleteEmployee = async (req, res, next) => {
  try {
    const idEmployee = req.params.id;
    await loadManagedEmployee(idEmployee, req.user.role);

    const deletedEmployee = await Employee.findOneAndUpdate(
      { _id: idEmployee, isDeleted: false },
      { isDeleted: true, deletedAt: new Date() },
      { returnDocument: "after" },
    );

    res.status(200).json({
      message: "Empleado eliminado con éxito.",
      employee: deletedEmployee,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ message: "ID de empleado inválido." });
    }
    next(error);
  }
};

const getEmployees = async (req, res, next) => {
  try {
    const employees = await Employee.find({ isDeleted: false }).populate(
      "user",
      "username email role",
    );

    res
      .status(200)
      .json({ message: "Empleados recuperados con éxito.", employees });
  } catch (error) {
    next(error);
  }
};

const getEmployeeById = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "ID de empleado inválido." });
    }

    const employee = await Employee.findOne({
      _id: req.params.id,
      isDeleted: false,
    }).populate("user", "username email role");

    if (!employee) {
      const error = new Error("Empleado no encontrado.");
      error.status = 404;
      return next(error);
    }

    res
      .status(200)
      .json({ message: "Empleado recuperado con éxito.", employee });
  } catch (error) {
    if (error.name === "CastError") {
      error.status = 400;
    }
    next(error);
  }
};

const updateEmployeeStatus = (targetStatus, verbLabel) => async (req, res, next) => {
  try {
    const idEmployee = req.params.id;
    const employee = await loadManagedEmployee(idEmployee, req.user.role);

    if (employee.status === targetStatus) {
      const error = new Error(`El empleado ya está ${verbLabel}.`);
      error.status = 400;
      return next(error);
    }

    const updatedEmployee = await Employee.findOneAndUpdate(
      { _id: idEmployee, isDeleted: false },
      { status: targetStatus, statusChangedAt: new Date() },
      { returnDocument: "after" },
    );

    res.status(200).json({
      message: `Empleado ${verbLabel} con éxito.`,
      employee: updatedEmployee,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ message: "ID de empleado inválido." });
    }
    next(error);
  }
};

const activateEmployee = updateEmployeeStatus("active", "activado");
const deactivateEmployee = updateEmployeeStatus("inactive", "desactivado");
const suspendEmployee = updateEmployeeStatus("suspended", "suspendido");

module.exports = {
  createEmployee,
  updateEmployee,
  deleteEmployee,
  getEmployees,
  getEmployeeById,
  activateEmployee,
  deactivateEmployee,
  suspendEmployee,
};
