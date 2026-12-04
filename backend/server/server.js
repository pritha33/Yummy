import "dotenv/config";

import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import crypto from "node:crypto";
import { requireAuth, allowRoles } from "./middleware/requireAuth.js";

// Order system
import orderRoutes from "./routes/orderRoutes.js";
import { seedFoods } from "./seedFoods.js";

// NEW: Food & Review System
import foodRoutes from "./routes/foodRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";
import staffRoutes from "./routes/staffRoutes.js";

const app = express();

const PORT = process.env.PORT || 5000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Support both MongoDB environment variable names
const MONGODB_URI =
  process.env.MONGODB_URI || process.env.MONGO_URI;


// ========================================
// 1. MIDDLEWARE
// ========================================

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173"
}));

app.use(express.json({ limit: "20kb" }));

app.use("/uploads", express.static(path.join(__dirname, "uploads")));


// ========================================
// 2. USER MODEL
// ========================================

const userSchema = new mongoose.Schema({

  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 80
  },

  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },

  phone: {
    type: String,
    required: true,
    trim: true
  },

  vehicle: {
    type: String,
    enum: ["Motorcycle", "Scooter", "Bicycle", "Car"],
    default: null
  },

  passwordHash: {
    type: String,
    required: true
  },

  role: {
    type: String,
    enum: ["customer", "delivery", "admin"],
    default: "customer"
  },

  emailVerified: {
    type: Boolean,
    default: false
  },

  verificationCodeHash: {
    type: String,
    default: null
  },

  verificationCodeExpires: {
    type: Date,
    default: null
  },

  verificationAttempts: {
    type: Number,
    default: 0
  },

  verificationLastSentAt: {
    type: Date,
    default: null
  },

  pendingEmail: {
    type: String,
    default: null
  },

  emailChangeCodeHash: {
    type: String,
    default: null
  },

  emailChangeCodeExpires: {
    type: Date,
    default: null
  },

  emailChangeAttempts: {
    type: Number,
    default: 0
  },

  emailChangeLastSentAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

const User = mongoose.model("User", userSchema);


// ========================================
// 3. EMAIL CONFIGURATION
// ========================================

const mailer = nodemailer.createTransport({

  host: process.env.SMTP_HOST || "smtp.gmail.com",

  port: Number(process.env.SMTP_PORT || 465),

  secure: (process.env.SMTP_SECURE || "true") === "true",

  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }

});

const mailConfigured = Boolean(
  process.env.SMTP_USER && process.env.SMTP_PASS
);


function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}


// ========================================
// 4. AUTHENTICATION HELPERS
// ========================================

function createToken(user) {
  return jwt.sign(
    {
      userId: user._id,
      role: user.role,
      name: user.name,
      email: user.email
    },
    process.env.JWT_SECRET,
    {
      expiresIn: "7d"
    }
  );
}


function publicUser(user) {

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    vehicle: user.vehicle,
    emailVerified: user.emailVerified
  };

}


// ========================================
// 5. SEND EMAIL VERIFICATION CODE
// ========================================

async function sendVerificationEmail(email, name, code) {

  if (!mailConfigured) {
    throw new Error(
      "Email service is not configured. Check SMTP_USER and SMTP_PASS."
    );
  }

  async function sendEmailChangeVerification(email, name, code) {
    if (!mailConfigured) {
      throw new Error("Email service is not configured. Check SMTP_USER and SMTP_PASS.");
    }
    const safeName = escapeHtml(name);
    await mailer.sendMail({
      from: process.env.MAIL_FROM || `Yummy <${process.env.SMTP_USER}>`,
      to: email,
      subject: "Confirm your new email address",
      text: `Hi ${name}, your email-change verification code is ${code}. It expires in 10 minutes.`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:28px;color:#202b3d">
          <h2>Confirm your new email address</h2>
          <p>Hi ${safeName}, use this code to verify the new email address:</p>
          <div style="font-size:32px;letter-spacing:8px;font-weight:bold;background:#f2f4fb;padding:18px;text-align:center;border-radius:10px">${code}</div>
          <p>This code expires in 10 minutes. Do not share it with anyone.</p>
        </div>
      `
    });
  }

  const safeName = escapeHtml(name);

  await mailer.sendMail({

    from: process.env.MAIL_FROM ||
      `Yummy Cafe <${process.env.SMTP_USER}>`,

    to: email,

    subject: "Verify your Yummy Cafe email",

    text: `Hi ${name}, your Yummy Cafe verification code is ${code}. It expires in 10 minutes.`,

    html: `
      <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:28px;color:#202b3d">

        <h2 style="color:#e8174b">
          Welcome to Yummy Cafe!
        </h2>

        <p>Hi ${safeName},</p>

        <p>Use this code to verify your email address:</p>

        <div style="font-size:32px;letter-spacing:8px;font-weight:bold;background:#f2f4fb;padding:18px;text-align:center;border-radius:10px">
          ${code}
        </div>

        <p>This code expires in <b>10 minutes</b>.</p>

        <p>Do not share this code with anyone.</p>

        <p>Enjoy your meal,<br/>Yummy Cafe Team</p>

      </div>
    `

  });

}


// ========================================
// 6. HEALTH CHECK
// ========================================

app.get("/api/health", (req, res) => {

  res.json({
    status: "ok",
    app: "Yummy API"
  });

});


// ========================================
// 7. CUSTOMER / DELIVERY REGISTRATION
// ========================================

app.post("/api/auth/register", async (req, res) => {

  try {

    const {
      name,
      email,
      phone,
      password,
      deliveryPin,
      vehicle,
      role = "customer"
    } = req.body;

    if (!name || !email || !phone || !password) {

      return res.status(400).json({
        message: "Please complete all fields."
      });

    }

    if (!/^\S+@\S+\.\S+$/.test(email)) {

      return res.status(400).json({
        message: "Enter a valid email address."
      });

    }

    if (String(password).length < 8) {

      return res.status(400).json({
        message: "Password must contain at least 8 characters."
      });

    }

    if (!["customer", "delivery"].includes(role)) {

      return res.status(403).json({
        message: "Admin accounts cannot be created through public registration."
      });

    }

    if (role === "delivery") {
      const expectedPin = process.env.DELIVERY_SIGNUP_PIN || "";
      const providedPin = String(deliveryPin || "");
      const validVehicles = ["Motorcycle", "Scooter", "Bicycle", "Car"];

      if (!expectedPin) {
        return res.status(503).json({
          message: "Rider registration is not configured. Contact the head office."
        });
      }

      const expectedBuffer = Buffer.from(expectedPin);
      const providedBuffer = Buffer.from(providedPin);
      const pinMatches =
        expectedBuffer.length === providedBuffer.length &&
        crypto.timingSafeEqual(expectedBuffer, providedBuffer);

      if (!pinMatches) {
        return res.status(403).json({
          message: "The rider PIN is incorrect. Contact the head office."
        });
      }

      if (!validVehicles.includes(vehicle)) {
        return res.status(400).json({
          message: "Select a valid delivery vehicle."
        });
      }
    }

    const normalizedEmail = email.toLowerCase().trim();

    let user = await User.findOne({
      email: normalizedEmail
    });

    if (user?.emailVerified) {

      return res.status(409).json({
        message: "This email is already registered. Please sign in."
      });

    }

    const passwordHash = await bcrypt.hash(password, 12);

    const code = String(
      crypto.randomInt(100000, 1000000)
    );

    if (user) {

      user.name = name.trim();
      user.phone = phone.trim();
      user.passwordHash = passwordHash;
      user.role = role;
      user.vehicle = role === "delivery" ? vehicle : null;

    } else {

      user = new User({
        name: name.trim(),
        email: normalizedEmail,
        phone: phone.trim(),
        passwordHash,
        role,
        vehicle: role === "delivery" ? vehicle : null
      });

    }

    user.verificationCodeHash = await bcrypt.hash(code, 10);

    user.verificationCodeExpires =
      new Date(Date.now() + 10 * 60 * 1000);

    user.verificationAttempts = 0;

    user.verificationLastSentAt = new Date();

    user.emailVerified = false;

    await user.save();

    try {

      await sendVerificationEmail(
        user.email,
        user.name,
        code
      );

    } catch (mailError) {

      await User.deleteOne({
        _id: user._id
      });

      console.error(
        "Verification email error:",
        mailError.message
      );

      return res.status(503).json({
        message: "We could not send the verification email. Check your email settings and try again."
      });

    }

    return res.status(201).json({

      message: `A 6-digit verification code has been sent to ${user.email}. It expires in 10 minutes.`

    });

  } catch (error) {

    console.error("Registration error:", error);

    return res.status(500).json({
      message: "Could not start registration."
    });

  }

});


// ========================================
// 8. VERIFY EMAIL
// ========================================

app.post("/api/auth/verify-email", async (req, res) => {

  try {

    const { email, code } = req.body;

    if (
      !email ||
      !/^\d{6}$/.test(String(code || ""))
    ) {

      return res.status(400).json({
        message: "Enter the 6-digit code sent to your email."
      });

    }

    const user = await User.findOne({
      email: email.toLowerCase().trim()
    });

    if (!user) {

      return res.status(404).json({
        message: "No pending registration found for this email."
      });

    }

    if (user.emailVerified) {

      return res.json({
        message: "Your email is already verified. Please sign in."
      });

    }

    if (
      !user.verificationCodeHash ||
      !user.verificationCodeExpires ||
      user.verificationCodeExpires.getTime() < Date.now()
    ) {

      return res.status(400).json({
        message: "Your verification code has expired. Request a new code."
      });

    }

    if (user.verificationAttempts >= 5) {

      return res.status(429).json({
        message: "Too many incorrect attempts. Request a new verification code."
      });

    }

    const matches = await bcrypt.compare(
      String(code),
      user.verificationCodeHash
    );

    if (!matches) {

      user.verificationAttempts += 1;

      await user.save();

      return res.status(400).json({
        message: "Incorrect verification code. Please try again."
      });

    }

    user.emailVerified = true;

    user.verificationCodeHash = null;

    user.verificationCodeExpires = null;

    user.verificationAttempts = 0;

    await user.save();

    return res.json({
      message: "Your account has been verified successfully. Please sign in."
    });

  } catch (error) {

    console.error("Verification error:", error);

    return res.status(500).json({
      message: "Email verification failed."
    });

  }

});


// ========================================
// 9. RESEND VERIFICATION CODE
// ========================================

app.post("/api/auth/resend-code", async (req, res) => {

  try {

    const { email } = req.body;

    const user = await User.findOne({
      email: String(email || "").toLowerCase().trim()
    });

    if (!user) {

      return res.status(404).json({
        message: "No pending registration found."
      });

    }

    if (user.emailVerified) {

      return res.status(400).json({
        message: "This email is already verified. Please sign in."
      });

    }

    if (
      user.verificationLastSentAt &&
      Date.now() - user.verificationLastSentAt.getTime() < 60000
    ) {

      return res.status(429).json({
        message: "Please wait one minute before requesting another code."
      });

    }

    const code = String(
      crypto.randomInt(100000, 1000000)
    );

    user.verificationCodeHash = await bcrypt.hash(code, 10);

    user.verificationCodeExpires =
      new Date(Date.now() + 10 * 60 * 1000);

    user.verificationAttempts = 0;

    user.verificationLastSentAt = new Date();

    await user.save();

    await sendVerificationEmail(
      user.email,
      user.name,
      code
    );

    return res.json({
      message: "A new verification code has been sent to your email."
    });

  } catch (error) {

    console.error("Resend code error:", error);

    return res.status(503).json({
      message: "Could not send a new code. Please try again later."
    });

  }

});


// ========================================
// 10. USER LOGIN
// ========================================

app.post("/api/auth/login", async (req, res) => {

  try {

    const {
      email,
      password,
      role
    } = req.body;

    const user = await User.findOne({
      email: String(email || "").toLowerCase().trim()
    });

    if (
      !user ||
      !(await bcrypt.compare(password || "", user.passwordHash))
    ) {

      return res.status(401).json({
        message: "Email or password is incorrect."
      });

    }

    if (!user.emailVerified) {

      return res.status(403).json({
        message: "Please verify your email before signing in. Check your inbox for the verification code."
      });

    }

    if (role && user.role !== role) {

      return res.status(403).json({
        message: `This account is registered as ${user.role}. Select the correct role.`
      });

    }

    return res.json({

      message: "Welcome back!",

      token: createToken(user),

      user: publicUser(user)

    });

  } catch (error) {

    console.error("Login error:", error);

    return res.status(500).json({
      message: "Could not log in."
    });

  }

});

// ========================================
// 10b. FIXED ADMIN LOGIN (no signup)
// ========================================

app.post("/api/auth/admin-login", async (req, res) => {

  try {

    const { email, password } = req.body;

    const adminEmail = (process.env.ADMIN_EMAIL || "").toLowerCase().trim();
    const adminPassword = process.env.ADMIN_PASSWORD || "";

    if (!adminEmail || !adminPassword) {
      return res.status(500).json({
        message: "Admin credentials are not configured on the server."
      });
    }

    if (
      String(email || "").toLowerCase().trim() !== adminEmail ||
      String(password || "") !== adminPassword
    ) {
      return res.status(401).json({
        message: "Invalid admin credentials."
      });
    }

    // Build a token payload that matches the shape used elsewhere.
    // Admin has no DB record, so we use a fixed pseudo-id.
    const token = jwt.sign(
      {
        userId: "admin",
        role: "admin",
        name: process.env.ADMIN_NAME || "Yummy Admin",
        email: adminEmail
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.json({
      message: "Welcome, Admin!",
      token,
      user: {
        id: "admin",
        name: process.env.ADMIN_NAME || "Yummy Admin",
        email: adminEmail,
        role: "admin",
        emailVerified: true
      }
    });

  } catch (error) {

    console.error("Admin login error:", error);

    return res.status(500).json({
      message: "Could not log in as admin."
    });

  }

});

// ========================================
// 11. GET LOGGED-IN USER PROFILE
// ========================================

app.get("/api/auth/me", async (req, res) => {

  try {

    const header = req.headers.authorization || "";

    const token = header.startsWith("Bearer ")
      ? header.slice(7)
      : null;

    if (!token) {

      return res.status(401).json({
        message: "Authentication required."
      });

    }

    const payload = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    const user = await User.findById(
      payload.userId
    ).select("name email phone role vehicle emailVerified");

    if (!user) {

      return res.status(401).json({
        message: "Account not found."
      });

    }

    return res.json({
      user: publicUser(user)
    });

  } catch (error) {

    return res.status(401).json({
      message: "Invalid or expired session. Please sign in again."
    });

  }

});

app.patch("/api/auth/profile", requireAuth, allowRoles("delivery"), async (req, res) => {
  try {
    const { currentPassword, name, phone, vehicle, newPassword } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "Account not found." });

    if (!currentPassword || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
      return res.status(401).json({ message: "Your current password is incorrect." });
    }

    if (typeof name !== "string" || !name.trim() || name.trim().length > 80) {
      return res.status(400).json({ message: "Enter a name between 1 and 80 characters." });
    }
    if (typeof phone !== "string" || !phone.trim()) {
      return res.status(400).json({ message: "Enter a phone number." });
    }
    if (!["Motorcycle", "Scooter", "Bicycle", "Car"].includes(vehicle)) {
      return res.status(400).json({ message: "Select a valid delivery vehicle." });
    }
    if (newPassword && String(newPassword).length < 8) {
      return res.status(400).json({ message: "New password must contain at least 8 characters." });
    }

    user.name = name.trim();
    user.phone = phone.trim();
    user.vehicle = vehicle;
    if (newPassword) {
      user.passwordHash = await bcrypt.hash(newPassword, 12);
    }
    await user.save();

    return res.json({
      message: newPassword ? "Profile and password updated." : "Profile updated.",
      token: createToken(user),
      user: publicUser(user)
    });
  } catch (error) {
    console.error("Rider profile update error:", error);
    return res.status(500).json({ message: "Could not update rider profile." });
  }
});

app.post("/api/auth/profile/email/request", requireAuth, allowRoles("delivery"), async (req, res) => {
  try {
    const { currentPassword, email } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "Account not found." });
    if (!currentPassword || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
      return res.status(401).json({ message: "Your current password is incorrect." });
    }

    const newEmail = String(email || "").toLowerCase().trim();
    if (!/^\S+@\S+\.\S+$/.test(newEmail)) {
      return res.status(400).json({ message: "Enter a valid email address." });
    }
    if (newEmail === user.email) {
      return res.status(400).json({ message: "That is already your current email address." });
    }
    if (
      user.emailChangeLastSentAt &&
      Date.now() - user.emailChangeLastSentAt.getTime() < 60000
    ) {
      return res.status(429).json({ message: "Wait one minute before requesting another verification code." });
    }
    if (await User.exists({ email: newEmail, _id: { $ne: user._id } })) {
      return res.status(409).json({ message: "That email address is already in use." });
    }

    const code = String(crypto.randomInt(100000, 1000000));
    user.pendingEmail = newEmail;
    user.emailChangeCodeHash = await bcrypt.hash(code, 10);
    user.emailChangeCodeExpires = new Date(Date.now() + 10 * 60 * 1000);
    user.emailChangeAttempts = 0;
    user.emailChangeLastSentAt = new Date();
    await user.save();

    try {
      await sendEmailChangeVerification(newEmail, user.name, code);
    } catch (mailError) {
      user.pendingEmail = null;
      user.emailChangeCodeHash = null;
      user.emailChangeCodeExpires = null;
      user.emailChangeAttempts = 0;
      await user.save();
      console.error("Email change verification error:", mailError.message);
      return res.status(503).json({ message: "Could not send verification email. Check the email settings and try again." });
    }

    return res.json({ message: `A verification code was sent to ${newEmail}.` });
  } catch (error) {
    console.error("Email change request error:", error);
    return res.status(500).json({ message: "Could not start email change." });
  }
});

app.post("/api/auth/profile/email/verify", requireAuth, allowRoles("delivery"), async (req, res) => {
  try {
    const code = String(req.body.code || "");
    if (!/^\d{6}$/.test(code)) {
      return res.status(400).json({ message: "Enter the 6-digit verification code." });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "Account not found." });
    if (!user.pendingEmail || !user.emailChangeCodeHash || !user.emailChangeCodeExpires) {
      return res.status(400).json({ message: "Request an email change verification code first." });
    }
    if (user.emailChangeCodeExpires.getTime() < Date.now()) {
      return res.status(400).json({ message: "The verification code expired. Request a new one." });
    }
    if (user.emailChangeAttempts >= 5) {
      return res.status(429).json({ message: "Too many incorrect attempts. Request a new code." });
    }
    if (!(await bcrypt.compare(code, user.emailChangeCodeHash))) {
      user.emailChangeAttempts += 1;
      await user.save();
      return res.status(400).json({ message: "Incorrect verification code." });
    }
    if (await User.exists({ email: user.pendingEmail, _id: { $ne: user._id } })) {
      return res.status(409).json({ message: "That email address has already been registered." });
    }

    user.email = user.pendingEmail;
    user.pendingEmail = null;
    user.emailChangeCodeHash = null;
    user.emailChangeCodeExpires = null;
    user.emailChangeAttempts = 0;
    user.emailChangeLastSentAt = null;
    await user.save();
    return res.json({
      message: "Email address verified and updated.",
      token: createToken(user),
      user: publicUser(user)
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "That email address has already been registered." });
    }
    console.error("Email change verification error:", error);
    return res.status(500).json({ message: "Could not verify the new email address." });
  }
});


// ========================================
// 12. ORDER SYSTEM ROUTES
// ========================================

// Food menu, cart checkout, order history,
// kitchen dashboard and delivery dashboard.

app.use("/api/orders", orderRoutes);

// NEW: Food details and reviews routes
app.use("/api/foods", foodRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/staff", staffRoutes);


// ========================================
// 13. START SERVER AND CONNECT DATABASE
// ========================================

async function startServer() {

  try {

    if (!MONGODB_URI) {
      throw new Error(
        "Please add MONGODB_URI or MONGO_URI to server/.env"
      );
    }

    if (!process.env.JWT_SECRET) {
      throw new Error(
        "Please add JWT_SECRET to server/.env"
      );
    }

    await mongoose.connect(MONGODB_URI);

    console.log("MongoDB Connected Successfully!");

    // Insert initial menu foods if needed
    await seedFoods();

    console.log("Food menu initialized!");

    app.listen(PORT, () => {

      console.log(
        `Yummy API running at http://localhost:${PORT}`
      );

    });

  } catch (error) {

    console.error(
      "Server startup error:",
      error.message
    );

    process.exit(1);

  }

}

startServer();