
require("dotenv").config({ path: require("path").join(__dirname, "../.env") });

const mongoose = require("mongoose");
const Department = require("../models/Department");

const createDepartment = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected");

    const department = await Department.findOneAndUpdate(
      { name: "Electricity Board" },
      {
        name: "Electricity Board",
        category: "Electricity / Power Supply",
        slaHours: 48,
        contactEmail: "power@city.gov.in",
      },
      { upsert: true, new: true, runValidators: true }
    );

    console.log("Department created/updated successfully:");
    console.log(department);
  } catch (error) {
    console.error("Department setup failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

createDepartment();
