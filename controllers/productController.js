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

    const product = await Product.findOne({ slug, accepted: true }).lean();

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

exports.createAIProductCtrl = async (req, res) => {
  const { productName, price, discountPrice, galleryMeta } = req.body;
  const user = req.id; // wla req.user._id 3la hssab auth middleware dyalk

  // Njibo mainImage o galleryImages mn form-data
  const mainImageFile =
    req.files && req.files["mainImage"] ? req.files["mainImage"][0] : null;

  const galleryImageFiles =
    req.files && req.files["galleryImages"] ? req.files["galleryImages"] : [];

  try {
    // Verification (T9der tzid admin check hna ila bghiti)
    if (!productName || !price || !mainImageFile) {
      return res.status(400).json({
        error: "Product name, price, and main image are required!",
      });
    }

    // Njibo akher products bash ndiro lhom Internal Linking f l-description (SEO Strategy)
    const recentProducts = await Product.find()
      .sort({ createdAt: -1 })
      .limit(5);
    const internalLinks = recentProducts.map((prod) => {
      return `https://www.clayoria.com/product/${prod.slug}`;
    });

    const linksPrompt =
      internalLinks.length > 0
        ? `\n- INTERNAL LINKS: You MUST naturally integrate 1 or 2 of the following links into the product description text to cross-sell other items:\n  ${internalLinks.join(
            "\n  "
          )}`
        : "";

    const systemPrompt = `
    You are an expert eCommerce copywriter and SEO specialist for "ClayOria", a premium B2C boutique selling authentic handmade Moroccan pottery and artisanal home decor. 
    Your task is to write highly converting, beautifully structured, and descriptive product details based on the provided product name and context.

    CONTENT & SEO REQUIREMENTS:
    - Title Correction: Correct any spelling or grammatical errors in the product name naturally. Use this for the title and slug.
    - Focus Keyword Integration: You MUST naturally weave the exact phrase "Authentic Handmade Moroccan Pottery" into the description, along with LSI keywords related to the specific product (e.g., Safi ceramics, terracotta, living room decor, wabi-sabi style).
    - Tone & Audience: Write specifically for the retail consumer (homeowners, interior design lovers, gift shoppers). STRICTLY AVOID B2B terminology like "wholesale", "bulk", "export", or "commercial accounts".
    - HTML Description: Write a rich, persuasive, and detailed product description in valid HTML. 
      * Start with a captivating introductory paragraph (using <p>) that helps the customer visualize the piece in their home.
      * Use <h2> for main sections (e.g., "Why You'll Love It", "Styling Tips", "The Artisan Touch"). DO NOT use <h1> tags.
      * Use an elegant <ul>/<li> list for "Key Features" or "Product Specifications".
      * Use a <table> for "Dimensions & Care Instructions" (e.g., Material, Dimensions, Cleaning, Durability).
      * Use <strong> to highlight important benefits and features.
    - Short Description: Write a catchy 1-2 sentence summary (plain text, no HTML) that will appear right under the product price. This must drive immediate "add-to-cart" clicks.
    - Brand Voice: Emphasize ClayOria's Safi handcrafted heritage, sustainable raw clay materials, and the unique fact that because it is handmade, no two pieces are exactly alike.
    ${linksPrompt}
    
    You MUST return ONLY a valid JSON object. Ensure all HTML inside the "description" value is properly string-escaped (e.g., escape double quotes inside HTML tags like <table class=\\"details\\">) to prevent JSON parsing errors. Use the following strict structure:
    {
      "title": "Corrected and elegant product title",
      "slug": "url-friendly-slug-for-the-title",
      "description": "The full HTML formatted product description here",
      "shortDescription": "Catchy 1-2 sentence short description (max 150 chars)",
      "metaTitle": "SEO optimized meta title (max 60 chars)",
      "metaDescription": "SEO optimized meta description (max 160 chars)",
      "category": "Suggested Category (e.g., Tableware, Sculptural Vases, Home Decor)",
      "tags": ["tag1", "tag2", "tag3", "tag4"]
    }
  `;

    const apiKey = process.env.GROQ_API_KEY;
    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages: [
            { role: "system", content: systemPrompt },
            {
              role: "user",
              content: `The product name provided by the user is: "${productName}"`,
            },
          ],
          response_format: { type: "json_object" },
          temperature: 0.7,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Groq API Error:", data);
      return res.status(response.status).json({
        message: "Error from Groq API",
        error: data.error?.message || "Unknown error",
      });
    }

    const responseText = data.choices[0].message.content;
    const aiData = JSON.parse(responseText);

    // Parsing Gallery Meta
    let parsedGalleryMeta = [];
    if (galleryMeta) {
      try {
        parsedGalleryMeta = JSON.parse(galleryMeta);
      } catch (err) {
        console.error("Error parsing galleryMeta:", err);
      }
    }

    // Upload Main Image to Cloudinary
    const uploadedMainImage = await cloudinaryUploadImage(mainImageFile.path);

    // Upload Gallery Images to Cloudinary
    let uploadedGallery = [];
    if (galleryImageFiles.length > 0) {
      const uploadPromises = galleryImageFiles.map((file) =>
        cloudinaryUploadImage(file.path)
      );
      const results = await Promise.all(uploadPromises);

      uploadedGallery = results.map((result, i) => ({
        url: result.secure_url,
        publicId: result.public_id,
        alt: parsedGalleryMeta[i]?.alt || aiData.title,
      }));
    }

    // Create the Product in MongoDB
    const newProduct = await Product.create({
      title: aiData.title || productName,
      slug: aiData.slug,
      description: aiData.description,
      shortDescription: aiData.shortDescription,
      price: Number(price),
      discountPrice: discountPrice ? Number(discountPrice) : undefined,
      category: aiData.category,
      tags: aiData.tags,
      metaTitle: aiData.metaTitle,
      metaDescription: aiData.metaDescription,
      user: user,
      mainImage: {
        url: uploadedMainImage.secure_url,
        publicId: uploadedMainImage.public_id,
      },
      gallery: uploadedGallery,
      accepted: false, // Wla true 3la hssab l-logic dyalk
    });

    res.status(201).json({
      message: "AI Product generated and saved successfully for Clayoria",
      product: newProduct,
    });
  } catch (error) {
    console.error("Error creating AI product:", error);
    res.status(500).json({
      message: "Error creating AI product",
      error: error.message || error,
    });
  }
};
