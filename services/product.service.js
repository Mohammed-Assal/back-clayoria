const { Product } = require("../models/Product");

const createProduct = async ({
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
  mainImage,
  gallery,
  user,
}) => {
  const product = await Product.create({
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
    mainImage,
    gallery,
    user,
  });

  await product.save();
  return product;
};

module.exports = {
  createProduct,
};
