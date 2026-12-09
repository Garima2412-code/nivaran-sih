require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("./db");

const User = require("../models/User");
const Department = require("../models/Department");
const Grievance = require("../models/Grievance");
const generateGrievanceId = require("../services/generateGrievanceId");

const DEFAULT_DEPARTMENTS = [
  {
    name: "Municipal Corporation",
    category: "Waste Management",
    slaHours: 72,
    contactEmail: "waste@city.gov.in",
  },
  {
    name: "Water Supply Board",
    category: "Water Supply",
    slaHours: 48,
    contactEmail: "water@city.gov.in",
  },
  {
    name: "Roads & Infrastructure",
    category: "Roads",
    slaHours: 96,
    contactEmail: "roads@city.gov.in",
  },
  {
    name: "Electricity Board",
    category: "Electricity / Power Supply",
    slaHours: 48,
    contactEmail: "power@city.gov.in",
  },
  {
    name: "Street Lighting Division",
    category: "Street Lighting",
    slaHours: 72,
    contactEmail: "lighting@city.gov.in",
  },
];

const ensureUser = async ({ name, email, password, role, department = null }) => {
  const existing = await User.findOne({ email });
  if (existing) {
    return { user: existing, created: false };
  }
  const user = await User.create({ name, email, password, role, department });
  return { user, created: true };
};

const seedData = async () => {
  try {
    await connectDB();

    // --- Departments (idempotent, preserves existing data & ObjectIds) ---
    const deptByCategory = new Map();
    let createdDepts = 0;

    for (const deptSpec of DEFAULT_DEPARTMENTS) {
      let dept = await Department.findOne({ name: deptSpec.name });
      if (!dept) {
        dept = await Department.create(deptSpec);
        createdDepts++;
      } else if (
        deptSpec.name === "Electricity Board" &&
        dept.category === "Street Lighting"
      ) {
        // Migrate legacy Electricity Board category to Electricity / Power Supply
        dept.category = "Electricity / Power Supply";
        await dept.save();
      }
      deptByCategory.set(deptSpec.category, dept);
    }

    console.log(
      `Departments verified (${DEFAULT_DEPARTMENTS.length} configured, ${createdDepts} newly created)`
    );

    // --- Users (idempotent, never overwrites existing accounts) ---
    await ensureUser({
      name: "Admin User",
      email: "admin@nivaran.gov.in",
      password: "admin123",
      role: "admin",
    });

    await ensureUser({
      name: "Officer Ramesh",
      email: "officer@nivaran.gov.in",
      password: "officer123",
      role: "officer",
      department: deptByCategory.get("Waste Management")._id,
    });

    const citizenSpecs = [
      { name: "Anita Sharma", email: "anita@example.com" },
      { name: "Rohit Verma", email: "rohit@example.com" },
      { name: "Priya Nair", email: "priya@example.com" },
      { name: "Suresh Kumar", email: "suresh@example.com" },
    ];

    const citizens = [];
    for (const c of citizenSpecs) {
      const { user } = await ensureUser({
        name: c.name,
        email: c.email,
        password: "citizen123",
        role: "citizen",
      });
      citizens.push(user);
    }
    console.log("Users verified (admin, officer, 4 citizens)");

    // --- Grievances (seed demo records only if collection is empty) ---
    const existingGrievanceCount = await Grievance.countDocuments();
    if (existingGrievanceCount === 0) {
      const clusterGrievances = [];
      const clusterReporters = [citizens[0], citizens[1], citizens[2]];
      const clusterDescriptions = [
        "There is a large pothole on MG Road near the bus stop, very dangerous for two-wheelers.",
        "Deep pothole on MG Road close to the bus stop, my scooter got damaged yesterday.",
        "Big pothole near MG Road bus stop, needs urgent repair, almost caused an accident.",
      ];

      for (let i = 0; i < clusterReporters.length; i++) {
        const g = await Grievance.create({
          grievanceId: generateGrievanceId(),
          citizen: clusterReporters[i]._id,
          title: "Pothole on MG Road",
          description: clusterDescriptions[i],
          category: "Roads",
          department: deptByCategory.get("Roads")._id,
          priority: "High",
          status: "SUBMITTED",
          location: { address: "MG Road, near bus stop" },
          slaRiskScore: 0.4 + i * 0.1,
          statusHistory: [{ status: "SUBMITTED", changedBy: clusterReporters[i]._id }],
        });
        clusterGrievances.push(g);
      }

      const clusterIds = clusterGrievances.map((g) => g._id);
      for (const g of clusterGrievances) {
        g.duplicateOf = clusterIds.filter((id) => id.toString() !== g._id.toString());
        await g.save();
      }

      await Grievance.create({
        grievanceId: generateGrievanceId(),
        citizen: citizens[3]._id,
        title: "Garbage not collected",
        description: "Garbage has not been collected near my apartment for 5 days.",
        category: "Waste Management",
        department: deptByCategory.get("Waste Management")._id,
        priority: "Medium",
        status: "IN_PROGRESS",
        location: { address: "Koramangala 5th Block" },
        slaRiskScore: 0.75,
        statusHistory: [{ status: "SUBMITTED", changedBy: citizens[3]._id }],
      });

      await Grievance.create({
        grievanceId: generateGrievanceId(),
        citizen: citizens[0]._id,
        title: "Water leakage on 2nd Cross",
        description: "Continuous water leakage from a broken pipe for 2 days, wasting a lot of water.",
        category: "Water Supply",
        department: deptByCategory.get("Water Supply")._id,
        priority: "High",
        status: "RESOLVED",
        location: { address: "2nd Cross, Indiranagar" },
        slaRiskScore: 0.1,
        resolutionNote: "Pipe repaired by maintenance team.",
        statusHistory: [{ status: "SUBMITTED", changedBy: citizens[0]._id }],
      });

      console.log("Demo grievances seeded");
    } else {
      console.log(
        `Existing grievances preserved (${existingGrievanceCount} records found)`
      );
    }

    console.log("\nIdempotent seed complete. Login credentials:");
    console.log("  Admin:   admin@nivaran.gov.in / admin123");
    console.log("  Officer: officer@nivaran.gov.in / officer123");
    console.log("  Citizen: anita@example.com / citizen123");



  } catch (error) {
    console.error("Seeding failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log("MongoDB disconnected");
  }
};

seedData();