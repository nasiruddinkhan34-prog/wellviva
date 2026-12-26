import jwt from "jsonwebtoken";
import db from "../config/db.js";

async function queryWithRetry(sql, params = [], retries = 1) {
  try {
    return await db.query(sql, params);
  } catch (error) {
    if (
      retries > 0 &&
      (error.code === "ECONNRESET" || error.code === "PROTOCOL_CONNECTION_LOST")
    ) {
      return queryWithRetry(sql, params, retries - 1);
    }
    throw error;
  }
}

/* ======================================================
   PROTECT – VERIFY JWT
====================================================== */
export const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Not authorized, no token" });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({ message: "Not authorized, no token" });
  }

  if (!process.env.JWT_SECRET) {
    console.error("AUTH MIDDLEWARE ERROR: JWT_SECRET is not configured");
    return res.status(500).json({ message: "Server auth configuration error" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const [users] = await queryWithRetry(
      "SELECT id, role, email, is_active FROM users WHERE id = ? LIMIT 1",
      [decoded.id]
    );

    if (!users.length) {
      return res.status(401).json({ message: "User not found" });
    }

    if (Number(users[0].is_active) !== 1) {
      return res.status(403).json({ message: "User is inactive" });
    }

    req.user = {
      id: users[0].id,
      role: users[0].role,
      email: users[0].email,
    };

    return next();
  } catch (error) {
    console.error("Token verification failed:", error.message);
    return res.status(401).json({ message: "Not authorized, token invalid" });
  }
};

/* ======================================================
   ADMIN ONLY
====================================================== */
export const adminOnly = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: "Not authorized" });
  }

  if (req.user.role !== "admin" && req.user.role !== "super_admin") {
    return res.status(403).json({ message: "Admin access only" });
  }

  return next();
};