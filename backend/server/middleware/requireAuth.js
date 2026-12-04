import jwt from "jsonwebtoken";
import mongoose from "mongoose";

export function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization;

    if (!header || !header.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Authentication required"
      });
    }

    const token = header.split(" ")[1];

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    // Attach the decoded payload to req.user.
    // server.js's createToken() signs { userId, role } — so both are available.
    req.user = {
      _id: decoded.userId,
      role: decoded.role
    };

    next();

  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token"
    });
  }
}

export function allowRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        message: "You do not have permission"
      });
    }

    next();
  };
}

export async function refreshUserRole(req, res, next) {
  if (req.user?._id === "admin" && req.user.role === "admin") {
    return next();
  }

  if (!mongoose.isObjectIdOrHexString(req.user?._id)) {
    return res.status(401).json({ message: "Invalid account session. Please sign in again." });
  }

  try {
    const user = await mongoose.model("User").findById(req.user._id).select("role");
    if (!user) {
      return res.status(401).json({ message: "Account not found. Please sign in again." });
    }

    req.user.role = user.role;
    return next();
  } catch (error) {
    console.error("Could not verify account role:", error);
    return res.status(500).json({ message: "Could not verify account permissions." });
  }
}