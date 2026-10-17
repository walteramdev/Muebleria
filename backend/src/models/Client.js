const mongoose = require("mongoose");

const clientSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    nationalId: {
      type: String, //chequear
      trim: true,
      required: true,
      unique: true,
      minlength: [4, "El número de documento es demasiado corto"],
      maxlength: [9, "El número de documento es demasiado largo"],
    },
    firstName: {
      type: String,
      trim: true,
      required: true,
      minlength: [2, "El nombre es demasiado corto"],
      maxlength: [50, "El nombre es demasiado largo"],
    },
    lastName: {
      type: String,
      trim: true,
      required: true,
      minlength: [2, "El nombre es demasiado corto"],
      maxlength: [50, "El nombre es demasiado largo"],
    },
    phone: {
      type: String,
      trim: true,
      required: true,
      maxlength: [20, "El teléfono es demasiado largo"],
    }, //match: [/^\+?[0-9]{7,15}$/, "Teléfono inválido"]
    address: {
      type: String,
      trim: true,
      required: true,
      maxlength: [200, "La dirección es demasiado larga"],
    }, //se puede agregar street, city, state postalCode, country
    notes: {
      type: String,
      trim: true,
      maxlength: [500, "Las notas no pueden superar los 500 caracteres"],
    },
    status: {
      type: String,
      enum: ["active", "inactive", "blocked", "suspended"],
      default: "active",
    },
    statusChangedAt: { type: Date, default: Date.now },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Client", clientSchema);
