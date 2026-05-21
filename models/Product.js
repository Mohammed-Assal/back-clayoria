const mongoose = require("mongoose");

// Product schema
const ProductSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 200,
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    shortDescription: {
      type: String,
      required: false,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
    },
    discountPrice: {
      type: Number,
      required: false,
    },
    sku: {
      type: String,
      required: false,
      trim: true,
    },
    stock: {
      type: String,
      enum: ["in_stock", "out_of_stock"],
      default: "in_stock",
    },
    category: {
      type: String,
      required: false,
      trim: true,
    },
    tags: {
      type: [String],
      default: [],
    },
    brand: {
      type: String,
      required: false,
      trim: true,
    },
    metaTitle: {
      type: String,
      required: false,
      trim: true,
    },
    metaDescription: {
      type: String,
      required: false,
      trim: true,
    },
    user: {
      type: mongoose.Types.ObjectId,
      required: true,
      ref: "User",
    },
    mainImage: {
      type: Object,
      default: { url: "", publicId: null },
    },
    gallery: {
      type: [Object],
      default: [],
    },
    accepted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Product model
const Product = mongoose.model("Product", ProductSchema);

module.exports = {
  Product,
};
