const { Product } = require("../models/Product");
const User = require("../models/User");
const Staff = require("../models/Staff");
const ProductService = require("../services/product.service");
const { cloudinaryUploadImage } = require("../utils/cloudinary");

/** --------------------------------------------------
 * @desc    Create new product
 * @route   /api/product/addproduct
 * @method  POST
 * @access  Private (staff / admin)
 -------------------------------------------------- **/
exports.createProductCtrl = async (req, res) => {
  const {
    title,
    slug,
    price,
    discountPrice,
    sku,
    stock,
    category,
    tags,
    brand,
    shortDescription,
    metaTitle,
    metaDescription,
    description,
  } = req.body;
  console.log(req.body);

  const user = req.id;
  const files = req.files;

  try {
    let staff = await User.findById(user);
    if (!staff) {
      return res
        .status(403)
        .json({ message: "Access denied. Staff or admin only." });
    }

    if (!title || !price || !description || !files?.mainImage) {
      return res.status(400).json({
        message: "title, price, description and main image are required",
      });
    }

    // Upload main image
    const mainImageUpload = await cloudinaryUploadImage(
      files.mainImage[0].path
    );

    // Upload gallery images
    let galleryImages = [];
    if (files.gallery && files.gallery.length > 0) {
      for (const img of files.gallery) {
        const uploaded = await cloudinaryUploadImage(img.path);
        galleryImages.push({
          url: uploaded.secure_url,
          publicId: uploaded.public_id,
        });
      }
    }

    const newProduct = await ProductService.createProduct({
      title,
      slug,
      price,
      discountPrice,
      sku,
      stock,
      category,
      tags,
      brand,
      shortDescription,
      metaTitle,
      metaDescription,
      description,
      user,
      mainImage: {
        url: mainImageUpload.secure_url,
        publicId: mainImageUpload.public_id,
      },
      gallery: galleryImages,
    });

    res.status(201).json({ product: newProduct });
  } catch (error) {
    console.error("Error creating product:", error);
    res.status(500).json({ message: "Error creating product", error });
  }
};

/* ================= GET ALL ACCEPTED PRODUCTS ================= */
exports.getAllProductsCtrl = async (req, res) => {
  try {
    const products = await Product.find({ accepted: true })
      .sort({ createdAt: -1 })
      .lean();

    if (!products.length) {
      return res.status(404).json({ message: "No products found" });
    }

    res.status(200).json(products);
  } catch (error) {
    console.error("Error fetching products:", error);
    res.status(500).json({ message: "Error fetching products", error });
  }
};

/* ================= GET SINGLE PRODUCT ================= */
exports.getSingleProductCtrl = async (req, res) => {
  try {
    const { slug } = req.params;

    if (!slug) {
      return res.status(400).json({ message: "Product slug is required" });
    }

    const product = await Product.findOne({ slug , accepted: true  }).lean();

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.status(200).json(product);
  } catch (error) {
    console.error("Error fetching product:", error);
    res.status(500).json({ message: "Internal Server Error", error });
  }
};

/* ================= GET PRODUCTS (ADMIN LIST) ================= */
exports.getProductsCtrl = async (req, res) => {
  try {
    const products = await Product.find()
      .select("title mainImage accepted")
      .lean();

    if (!products.length) {
      return res.status(404).json({ message: "No products found" });
    }

    res.status(200).json(products);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/* ================= SITEMAP ================= */
exports.getProductSitemapCtrl = async (req, res) => {
  try {
    const products = await Product.find().select("slug").lean();

    if (!products.length) {
      return res.status(404).json({ message: "No products found" });
    }

    res.status(200).json(products);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/* ================= LAST PRODUCTS ================= */
exports.getLastProductsCtrl = async (req, res) => {
  try {
    const products = await Product.find({ accepted: true })
      .select("title mainImage shortDescription price")
      .sort({ _id: -1 })
      .limit(3)
      .lean();

    if (!products.length) {
      return res.status(404).json({ message: "No products found" });
    }

    res.status(200).json(products);
  } catch (error) {
    console.error("Error fetching last products:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

/* ================= REJECT PRODUCT ================= */
exports.rejectProductCtrl = async (req, res) => {
  try {
    const { id } = req.body;

    const deletedProduct = await Product.findOneAndDelete({ _id: id });

    if (!deletedProduct) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.status(200).json({
      message: "Product deleted successfully",
      deletedProduct,
    });
  } catch (error) {
    res.status(500).json({ message: "Error deleting product", error });
  }
};

/* ================= ACCEPT PRODUCT ================= */
exports.acceptProductCtrl = async (req, res) => {
  try {
    const { id } = req.body;

    const updatedProduct = await Product.findOneAndUpdate(
      { _id: id },
      { accepted: true },
      { new: true }
    );

    if (!updatedProduct) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.status(200).json({
      message: "Product accepted successfully",
      updatedProduct,
    });
  } catch (error) {
    res.status(500).json({ message: "Error accepting product", error });
  }
};
