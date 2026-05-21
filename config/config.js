const mongoose = require("mongoose");

require("dotenv").config();
//mongodb://localhost:27017
const dbURI = "mongodb+srv://Calyoria:ClayOria123@clayoria.o0bbhdg.mongodb.net/?appName=Clayoria";

const connectDB = async () => {
  try {
    await mongoose.connect(dbURI);
    console.log("MongoDB connected successfully");
  } catch (error) {
    console.error("MongoDB connection error:", error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
