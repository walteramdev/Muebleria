const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      trim: true,
      unique: true,
      required: true,
      index: true,
    },

    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Client",
      required: true,
      index: true,
    },

    sale: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Sale",
      default: null,
      index: true,
    },

    products: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },

        name: {
          type: String,
          required: true,
        },
        brand: { type: String, default: "" },
        quantity: {
          type: Number,
          required: true,
          min: 1,
        },
        price: {
          type: Number,
          required: true,
          min: 0,
        },
        discount: {
          type: Number,
          default: 0,
          min: 0,
        },
        discountType: {
          type: String,
          enum: ["percentage", "fixed"],
          default: "fixed",
        },
        subtotal: {
          type: Number,
          required: true,
          min: 0,
        },
      },
    ],

    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },

    totalDiscount: {
      type: Number,
      default: 0,
      min: 0,
    },

    total: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "preparing",
        "ready",
        "cancelled",
        "delivered",
      ],
      default: "pending",
      index: true,
    },
    payment: {
      method: {
        type: String,
        enum: ["cash", "card", "transfer", "online"],
        required: true,
      },

      status: {
        type: String,
        enum: ["pending", "paid", "failed", "refunded"],
        default: "pending",
      },

      amount: {
        type: Number,
        default: 0,
        min: 0,
      },

      provider: {
        type: String,
        enum: ["mercadopago", "bank_transfer", "cash_local", null],
        default: null,
      },

      preferenceId: {
        type: String,
        trim: true,
        default: null,
      },

      providerPaymentId: {
        type: String,
        trim: true,
        default: null,
      },

      providerStatus: {
        type: String,
        trim: true,
        default: null,
      },

      paidAt: {
        type: Date,
        default: null,
      },

      needsReview: {
        type: Boolean,
        default: false,
      },

      receiptUrl: {
        type: String,
        trim: true,
        default: null,
      },

      receiptPublicId: {
        type: String,
        trim: true,
        default: null,
      },

      receiptReference: {
        type: String,
        trim: true,
        maxlength: [
          120,
          "La referencia del comprobante no puede superar los 120 caracteres.",
        ],
        default: null,
      },

      receiptUploadedAt: {
        type: Date,
        default: null,
      },
    },
  },
  {
    timestamps: true,
  },
);

orderSchema.index(
  { "payment.providerPaymentId": 1 },
  {
    unique: true,
    partialFilterExpression: {
      "payment.providerPaymentId": { $type: "string" },
    },
  },
);

module.exports = mongoose.model("Order", orderSchema);
