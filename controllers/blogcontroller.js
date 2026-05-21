const { Blog } = require("../models/Blog");
const Blogger = require("../models/User");
const Staff = require("../models/Staff");
const BlogService = require("../services/blog.service");
const { cloudinaryUploadImage } = require("../utils/cloudinary");

/** --------------------------------------------------
 *   @desc  create new blog
 *   @route /api/blog
 *   @method post
 *   @access private (only logged user)
 
  --------------------------------------------------  **/
exports.createblogCtrl = async (req, res) => {
  const {
    postTitle,
    content,
    category,
    slug,
    tags,
    metaTitle,
    metaDescription,
    featuredImageAlt,
    galleryMeta,
  } = req.body;

  const user = req.id;

  const featuredImageFile =
    req.files && req.files["featuredImage"]
      ? req.files["featuredImage"][0]
      : null;
  const galleryImageFiles =
    req.files && req.files["galleryImages"] ? req.files["galleryImages"] : [];

  try {
    let blogger = await Staff.findById(user);
    if (!blogger) {
      blogger = await Blogger.findById(user);
      if (!blogger) {
        return res
          .status(403)
          .json({ message: "Access denied. Staff or admin only." });
      }
    }

    if (!postTitle || !content || !featuredImageFile) {
      return res.status(400).json({
        error: "postTitle, content, and featured image are required!",
      });
    }

    let parsedGalleryMeta = [];
    if (galleryMeta) {
      try {
        parsedGalleryMeta = JSON.parse(galleryMeta);
      } catch (err) {
        console.error("Error parsing galleryMeta:", err);
      }
    }

    const uploadedImage = await cloudinaryUploadImage(featuredImageFile.path);

    let uploadedGallery = [];
    if (galleryImageFiles.length > 0) {
      const uploadPromises = galleryImageFiles.map((file) =>
        cloudinaryUploadImage(file.path)
      );
      const results = await Promise.all(uploadPromises);

      uploadedGallery = results.map((result, i) => ({
        url: result.secure_url,
        publicId: result.public_id,
        alt: parsedGalleryMeta[i]?.alt || "",
        index: parsedGalleryMeta[i]?.index
          ? Number(parsedGalleryMeta[i].index)
          : null,
      }));
    }

    const newBlog = await BlogService.createBlog({
      title: postTitle,
      slug,
      category,
      tags,
      metaTitle,
      metaDescription,
      featuredImageAlt,
      user,
      image: {
        url: uploadedImage.secure_url,
        publicId: uploadedImage.public_id,
      },
      galleryImages: uploadedGallery,
      content,
    });

    res.status(201).json({ blog: newBlog });
  } catch (error) {
    console.error("Error creating blog:", error);
    res.status(500).json({ message: "Error creating blog", error });
  }
};
exports.getallBlogsCtrl = async (req, res) => {
  try {
    // ✅ ADDED (pagination)
    const page = parseInt(req.query.page) || 1;
    const limit = 20;
    const skip = (page - 1) * limit;

    const blogs = await Blog.find({ accepted: true })
      .sort({ createdAt: -1 })
      .skip(skip) // ✅ ADDED
      .limit(limit) // ✅ ADDED
      .lean();

    if (!blogs || blogs.length === 0) {
      return res.status(200).json([]); // ✅ CHANGED (important for infinite scroll)
    }

    const formattedBlogs = blogs.map((blog) => ({
      _id: blog._id,
      postTitle: blog.title,
      slug: blog.slug,
      category: blog.category,
      publishedAt: blog.publishedAt,
      featuredImageAlt: blog.featuredImageAlt || blog.title,
      image: blog.image,
      createdAt: blog.createdAt,
    }));

    res.status(200).json(formattedBlogs);
  } catch (error) {
    console.error("Error fetching blogs:", error);
    res.status(500).json({ message: "Error fetching blogs", error });
  }
};

exports.updateblogCTRL = async (req, res) => {
  try {
    const { id } = req.params;
    const { slug, metaTitle, metaDescription } = req.body;

    const updatedBlog = await Blog.findByIdAndUpdate(
      id,
      {
        slug,
        metaTitle,
        metaDescription,
      },
      { new: true, runValidators: true }
    );

    if (!updatedBlog) {
      return res
        .status(404)
        .json({ success: false, message: "Blog not found" });
    }

    res.status(200).json({ success: true, blog: updatedBlog });
  } catch (error) {
    console.error("Error updating blog SEO:", error);
    res
      .status(500)
      .json({ success: false, message: "Error updating blog", error });
  }
};

exports.getSingleBlogCtrl = async (req, res) => {
  try {
    const { slug } = req.params;

    if (!slug) {
      return res.status(400).json({ message: "Blog slug is required" });
    }

    const blog = await Blog.findOne({ slug, accepted: true })
      .select(
        "title content slug metaTitle category metaDescription featuredImageAlt publishedAt image galleryImages createdAt"
      )
      .lean();

    if (!blog) {
      return res.status(404).json({ message: "Blog not found" });
    }

    // Format blog object for frontend
    const formattedBlog = {
      _id: blog._id,
      postTitle: blog.title,
      slug: blog.slug,
      category: blog.category,
      metaTitle: blog.metaTitle || blog.title,
      metaDescription: blog.metaDescription || blog.content?.substring(0, 150),
      featuredImageAlt: blog.featuredImageAlt || blog.title,
      image: blog.image,
      publishedAt: blog.publishedAt,
      galleryImages: blog.galleryImages || [],
      content: blog.content || "",
      createdAt: blog.createdAt,
    };

    res.status(200).json(formattedBlog);
  } catch (error) {
    console.error("Error fetching blog:", error);
    res.status(500).json({ message: "Internal Server Error", error });
  }
};

exports.getblogsCtrl = async (req, res) => {
  try {
    const blogs = await Blog.find()
      .sort({ createdAt: -1 })
      .select(
        "title image accepted publishedAt createdAt metaDescription metaTitle slug"
      )
      .lean();

    if (!blogs || !blogs.length) {
      return res.status(404).json({ message: "No blogs found" });
    }

    res.status(200).json(blogs);
  } catch (error) {
    console.error("Error in getblogsCtrl:", error);
    res.status(500).json({ error: error.message });
  }
};

exports.getblogsitemapCtrl = async (req, res) => {
  try {
    const blogs = await Blog.find().select("slug").lean();

    if (!blogs.length) {
      return res.status(404).json({ message: "No blogs found" });
    }

    res.status(200).json(blogs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getlastBlogsCtrl = async (req, res) => {
  try {
    const blogs = await Blog.find({ accepted: true })
      .select("title image description")
      .sort({ _id: -1 })
      .limit(3)
      .lean();

    if (!blogs.length) {
      return res.status(404).json({ message: "No blogs found" });
    }

    res.status(200).json(blogs);
  } catch (error) {
    console.error("Error fetching last blogs:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

exports.getfalseBlogsCtrl = async (req, res) => {
  try {
    const blogs = await Blog.find({ accepted: false }).exec();

    if (blogs.length === 0) {
      return res.status(404).json({ message: "No blogs found" });
    }

    res.status(200).json(blogs);
  } catch (error) {
    console.error("Error retrieving blogs:", error);
    res
      .status(500)
      .json({ message: "Error retrieving blogs", error: error.message });
  }
};

exports.rejectblogCtrl = async (req, res) => {
  try {
    const user = req.id;
    const { id } = req.body;

    if (!id || !user) {
      return res.status(400).json({ message: "ID and user are required." });
    }

    const deletedblog = await Blog.findOneAndDelete({
      _id: id,
    });

    if (!deletedblog) {
      return res
        .status(404)
        .json({ message: "booking not found or not authorized to delete." });
    }

    res
      .status(200)
      .json({ message: "Booking deleted successfully!", deletedblog });
  } catch (error) {
    res.status(500).json({ message: "Error deleting booking", error });
  }
};

exports.acceptblogCtrl = async (req, res) => {
  try {
    const user = req.id;
    const { id } = req.body;

    if (!id || !user) {
      return res.status(400).json({ message: "ID and user are required." });
    }

    const updatedBooking = await Blog.findOneAndUpdate(
      { _id: id },
      { accepted: true, publishedAt: new Date() },
      { new: true }
    );

    if (!updatedBooking) {
      return res
        .status(404)
        .json({ message: "Booking not found or not authorized to accept." });
    }

    res
      .status(200)
      .json({ message: "Booking accepted successfully!", updatedBooking });
  } catch (error) {
    res.status(500).json({ message: "Error accepting booking", error });
  }
};
