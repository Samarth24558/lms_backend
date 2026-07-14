require("dotenv").config();
const dns = require('node:dns');
dns.setServers(['8.8.8.8', '1.1.1.1']); // Google and Cloudflare DNS

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const User = require("./models/User");

mongoose.connect(process.env.MONGODB_URI);

async function createAdmin() {
    const existing = await User.findOne({
        email: "admin@gmail.com",
    });

    if (existing) {
        console.log("Admin already exists");
        process.exit();
    }

    const password = await bcrypt.hash("admin123", 10);

    await User.create({
        name: "Administrator",
        email: "admin@gmail.com",
        password,
        role: "admin",
    });

    console.log("Admin created");
    process.exit();
}

createAdmin();