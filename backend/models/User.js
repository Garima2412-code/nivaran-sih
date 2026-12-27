const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Name is required"],
            trim: true,
        },
        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            lowercase: true,
            trim: true,
        },
        password: {
            type: String,
            required: [true, "Password is required"],
            minlength: 6,
            select: false, // never return password field by default
        },
        role: {
            type: String,
            enum: ["citizen", "officer", "admin", "department_head"],
            default: "citizen",
        },
        department: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Department",
            default: null, // required for department_head (and legacy officer)
        },
    },
    { timestamps: true }
);

const bcrypt = require("bcryptjs");

userSchema.pre("save", async function () {
    if (!this.isModified("password")) return;

    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.comparePassword = async function (candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model("User", userSchema);