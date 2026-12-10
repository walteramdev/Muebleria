const Client = require("../models/Client");
const User = require("../models/User");
const { STAFF_ROLES } = require("../utils/roleHierarchy");

const createClient = async (req, res, next) => {
  try {
    const { nationalId, firstName, lastName, phone, address, notes } = req.body;

    // 1. Normalizar y validar los datos recibidos
    const normalizedData = {
      nationalId: typeof nationalId === "string" ? nationalId.trim() : "",
      firstName: typeof firstName === "string" ? firstName.trim() : "",
      lastName: typeof lastName === "string" ? lastName.trim() : "",
      phone: typeof phone === "string" ? phone.trim() : "",
      address: typeof address === "string" ? address.trim() : "",
      notes: typeof notes === "string" ? notes.trim() : "",
    };

    const {
      nationalId: normalizedNationalId,
      firstName: normalizedFirstName,
      lastName: normalizedLastName,
      phone: normalizedPhone,
      address: normalizedAddress,
      notes: normalizedNotes,
    } = normalizedData;

    if (
      !normalizedNationalId ||
      !normalizedFirstName ||
      !normalizedLastName ||
      !normalizedPhone ||
      !normalizedAddress
    ) {
      return res.status(400).json({
        message: "Todos los campos obligatorios deben completarse.",
      });
    }

    // 2. Obtener el ID del usuario autenticado
    const userId = req.user.id;

    // 3. Verificar que el usuario exista y esté habilitado
    const user = await User.findOne({
      _id: userId,
      isDeleted: false,
      isActive: true,
    });

    if (!user) {
      return res.status(404).json({
        message: "Usuario no encontrado o no disponible.",
      });
    }

    // 4. Comprobar si el usuario ya tiene un perfil de cliente
    const existingClient = await Client.findOne({
      user: userId,
    });

    if (existingClient) {
      return res.status(400).json({
        message: "Este usuario ya tiene un perfil de cliente.",
      });
    }

    // 5. Crear el perfil de cliente
    const client = await Client.create({
      user: userId,
      nationalId: normalizedNationalId,
      firstName: normalizedFirstName,
      lastName: normalizedLastName,
      phone: normalizedPhone,
      address: normalizedAddress,
      notes: normalizedNotes,
    });

    // 6. Responder con el cliente creado
    return res.status(201).json({
      message: "Cliente creado con éxito.",
      client,
    });
  } catch (error) {
    // Error por índice único duplicado
    if (error.code === 11000) {
      return res.status(409).json({
        message: "El documento o el usuario ya tienen un registro asociado.",
      });
    }

    // Error de validación de Mongoose
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map(
        (validationError) => validationError.message,
      );

      return res.status(400).json({
        message: messages.join(", "),
      });
    }

    return next(error);
  }
};

const updateClientProfile = async (req, res, next) => {
  try {
    const idClient = req.params.id;
    const body = req.body && typeof req.body === "object" ? req.body : {};

    // 1. Buscar el cliente
    const client = await Client.findOne({
      _id: idClient,
      isDeleted: false,
    });

    if (!client) {
      return res.status(404).json({
        message: "Cliente no encontrado.",
      });
    }

    // 2. Verificar que el perfil pertenezca al usuario autenticado
    if (client.user.toString() !== req.user.id) {
      return res.status(403).json({
        message: "No autorizado para modificar este perfil.",
      });
    }

    // 3. Definir los campos que puede modificar el cliente
    const allowedFields = ["firstName", "lastName", "phone", "address"];

    // 4. Detectar campos no permitidos
    const receivedFields = Object.keys(body);

    const forbiddenFields = receivedFields.filter(
      (field) => !allowedFields.includes(field),
    );

    if (forbiddenFields.length > 0) {
      return res.status(403).json({
        message: "No está autorizado para modificar uno o más campos.",
        forbiddenFields,
      });
    }

    // 5. Preparar los datos de actualización
    const updateData = {};

    for (const field of allowedFields) {
      const value = req.body[field];

      if (value !== undefined) {
        if (typeof value !== "string") {
          return res.status(400).json({
            message: `El campo ${field} debe ser una cadena de texto.`,
          });
        }

        updateData[field] = value.trim();
      }
    }

    // 4. Comprobar que exista al menos un campo para actualizar
    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        message: "Debe proporcionar al menos un campo para actualizar.",
      });
    }

    // 5. Validar que los campos enviados no estén vacíos
    for (const [field, value] of Object.entries(updateData)) {
      if (!value) {
        return res.status(400).json({
          message: `El campo ${field} no puede estar vacío.`,
        });
      }
    }

    // 6. Actualizar el perfil
    const updatedClient = await Client.findOneAndUpdate(
      {
        _id: idClient,
        user: req.user.id,
        isDeleted: false,
      },
      updateData,
      {
        returnDocument: "after",
        runValidators: true,
      },
    );

    if (!updatedClient) {
      return res.status(404).json({
        message: "Cliente no encontrado para actualizar.",
      });
    }

    // 7. Responder
    return res.status(200).json({
      message: "Perfil de cliente actualizado con éxito.",
      client: updatedClient,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map(
        (validationError) => validationError.message,
      );

      return res.status(400).json({
        message: messages.join(", "),
      });
    }

    if (error.name === "CastError") {
      return res.status(400).json({
        message: "ID de cliente inválido.",
      });
    }

    console.error("Error al actualizar el perfil del cliente:", error.message);

    return next(error);
  }
};

const updateClientAdministrativeData = async (req, res, next) => {
  try {
    const idClient = req.params.id;

    // 1. Verificar permisos administrativos
    if (!["manager", "admin"].includes(req.user.role)) {
      return res.status(403).json({
        message:
          "No tiene permisos para modificar los datos administrativos del cliente.",
      });
    }

    // 2. Definir los campos permitidos
    const allowedFields = [
      "nationalId",
      "firstName",
      "lastName",
      "phone",
      "address",
      "notes",
    ];

    // 3. Detectar campos no autorizados
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const receivedFields = Object.keys(body);

    const forbiddenFields = receivedFields.filter(
      (field) => !allowedFields.includes(field),
    );

    if (forbiddenFields.length > 0) {
      return res.status(403).json({
        message: "No está autorizado para modificar uno o más campos.",
        forbiddenFields,
      });
    }

    // 4. Comprobar que se haya enviado información
    if (receivedFields.length === 0) {
      return res.status(400).json({
        message: "Debe proporcionar al menos un campo para actualizar.",
      });
    }

    // 5. Preparar y normalizar los datos
    const updateData = {};

    for (const field of allowedFields) {
      const value = req.body[field];

      if (value !== undefined) {
        if (typeof value !== "string") {
          return res.status(400).json({
            message: `El campo ${field} debe ser una cadena de texto.`,
          });
        }

        updateData[field] = value.trim();
      }
    }

    // 6. Validar los campos obligatorios
    const requiredFields = [
      "nationalId",
      "firstName",
      "lastName",
      "phone",
      "address",
    ];

    for (const field of requiredFields) {
      if (updateData[field] !== undefined && !updateData[field]) {
        return res.status(400).json({
          message: `El campo ${field} no puede estar vacío.`,
        });
      }
    }

    // 7. Buscar y actualizar el cliente
    const updatedClient = await Client.findOneAndUpdate(
      {
        _id: idClient,
        isDeleted: false,
      },
      updateData,
      {
        returnDocument: "after",
        runValidators: true,
      },
    );

    if (!updatedClient) {
      return res.status(404).json({
        message: "Cliente no encontrado o eliminado.",
      });
    }

    // 8. Responder
    return res.status(200).json({
      message: "Datos administrativos del cliente actualizados con éxito.",
      client: updatedClient,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "El número de documento ya está en uso.",
      });
    }

    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map(
        (validationError) => validationError.message,
      );

      return res.status(400).json({
        message: messages.join(", "),
      });
    }

    if (error.name === "CastError") {
      return res.status(400).json({
        message: "ID de cliente inválido.",
      });
    }

    console.error(
      "Error al actualizar los datos administrativos del cliente:",
      error.message,
    );

    return next(error);
  }
};

const deleteClient = async (req, res, next) => {
  try {
    const idClient = req.params.id;
    const deletedClient = await Client.findOneAndUpdate(
      { _id: idClient, isDeleted: false },
      { isDeleted: true, deletedAt: new Date() },
      { returnDocument: "after" },
    );
    if (!deletedClient) {
      const error = new Error("Cliente no encontrado o ya eliminado.");
      error.status = 404;
      return next(error);
    }

    res.status(200).json({
      message: "Cliente eliminado con éxito",
      Cliente: deletedClient,
    });
  } catch (error) {
    console.error("Error al eliminar el Cliente:", error.message);

    if (error.name === "CastError") {
      return res.status(400).json({ message: "ID de Cliente inválido." });
    }
    next(error);
  }
};

const getClients = async (req, res, next) => {
  try {
    const clients = await Client.find({ isDeleted: false }).populate(
      "user",
      "username email",
    );

    res
      .status(200)
      .json({ message: "Clientes recuperados con exito.", clients });
  } catch (error) {
    console.error("Error al obtener Clientes:", error.message);
    next(error);
  }
};

const getMyClientProfile = async (req, res, next) => {
  try {
    const client = await Client.findOne({
      user: req.user.id,
      isDeleted: false,
    });

    return res.status(200).json({
      message: client
        ? "Perfil de cliente recuperado con éxito."
        : "El usuario aún no tiene perfil de cliente.",
      client: client || null,
    });
  } catch (error) {
    console.error("Error al obtener el perfil del cliente:", error.message);
    return next(error);
  }
};

const getClientById = async (req, res, next) => {
  try {
    const client = await Client.findOne({
      _id: req.params.id,
      isDeleted: false,
    });

    if (!client) {
      const error = new Error("Cliente no encontrado.");
      error.status = 404;
      return next(error);
    }

    const isStaff = STAFF_ROLES.includes(req.user.role);
    if (!isStaff && client.user.toString() !== req.user.id) {
      return res.status(403).json({ message: "No autorizado" });
    }

    res.status(200).json({ message: "Cliente recuperado con éxito.", client });
  } catch (error) {
    console.error("Error al obtener el cliente por ID:", error.message);

    if (error.name === "CastError") {
      error.status = 400;
    }

    next(error);
  }
};

const activateClient = async (req, res, next) => {
  try {
    const idClient = req.params.id;
    const activatedClient = await Client.findOneAndUpdate(
      { _id: idClient, isDeleted: false, status: { $ne: "active" } },
      { status: "active", statusChangedAt: new Date() },
      { returnDocument: "after" },
    );
    if (!activatedClient) {
      const error = new Error("Cliente no encontrado o ya activado.");
      error.status = 404;
      return next(error);
    }

    res.status(200).json({
      message: "Cliente activado con éxito",
      Cliente: activatedClient,
    });
  } catch (error) {
    console.error("Error al activar el cliente:", error.message);

    if (error.name === "CastError") {
      return res.status(400).json({ message: "ID de cliente inválido." });
    }
    next(error);
  }
};

const deactivateClient = async (req, res, next) => {
  try {
    const idClient = req.params.id;
    const deactivatedClient = await Client.findOneAndUpdate(
      { _id: idClient, isDeleted: false, status: { $ne: "inactive" } },
      { status: "inactive", statusChangedAt: new Date() },
      { returnDocument: "after" },
    );
    if (!deactivatedClient) {
      const error = new Error("Cliente no encontrado o ya desactivado.");
      error.status = 404;
      return next(error);
    }

    res.status(200).json({
      message: "Cliente desactivado con éxito",
      Cliente: deactivatedClient,
    });
  } catch (error) {
    console.error("Error al desactivar el cliente:", error.message);

    if (error.name === "CastError") {
      return res.status(400).json({ message: "ID de cliente inválido." });
    }
    next(error);
  }
};

const suspendClient = async (req, res, next) => {
  try {
    const idClient = req.params.id;
    const suspendedClient = await Client.findOneAndUpdate(
      { _id: idClient, isDeleted: false, status: { $ne: "suspended" } },
      { status: "suspended", statusChangedAt: new Date() },
      { returnDocument: "after" },
    );
    if (!suspendedClient) {
      const error = new Error("Cliente no encontrado o ya suspendido.");
      error.status = 404;
      return next(error);
    }

    res.status(200).json({
      message: "Cliente suspendido con éxito",
      Cliente: suspendedClient,
    });
  } catch (error) {
    console.error("Error al suspender el cliente:", error.message);

    if (error.name === "CastError") {
      return res.status(400).json({ message: "ID de cliente inválido." });
    }
    next(error);
  }
};

module.exports = {
  createClient,
  updateClientProfile,
  updateClientAdministrativeData,
  deleteClient,
  getClients,
  getMyClientProfile,
  getClientById,
  activateClient,
  deactivateClient,
  suspendClient,
};
