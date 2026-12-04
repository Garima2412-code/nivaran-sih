
require("dotenv").config({ path: require("path").join(__dirname, "../.env") });

const mongoose = require("mongoose");
const User = require("../models/User");

const createAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected");

    const email = "admin@jansahayai.com";

    const existingAdmin = await User.findOne({ email });

    if (existingAdmin) {
      console.log("Admin account already exists. No changes made.");
      return;
    }

    await User.create({
      name: "JanSahayAI Admin",
      email,
      password: "ChangeThisPassword123!",
      role: "admin",
    });

    console.log("Admin account created successfully.");
    console.log("Email:", email);
    console.log("Change the temporary password after first login.");
  } catch (error) {
    console.error("Admin creation failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

createAdmin();
