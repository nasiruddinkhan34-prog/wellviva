import db from "../config/db.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { generateReferralCode } from "../utils/helpers.js";

const SESSION_DURATION = "2h";
const SESSION_DURATION_MS = 2 * 60 * 60 * 1000; // 2 hours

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

async function createUniqueReferralCode() {
  for (let i = 0; i < 10; i++) {
    const code = generateReferralCode();
    const [check] = await queryWithRetry(
      "SELECT id FROM users WHERE referral_code = ? LIMIT 1",
      [code]
    );
    if (!check.length) return code;
  }
  throw new Error("Could not generate a unique referral code");
}

/* ======================================================
   REGISTER USER (PUBLIC)
   POST /api/auth/register
====================================================== */
export const registerUser = async (req, res) => {
  const firstName = req.body.firstName?.trim() || "";
  const lastName = req.body.lastName?.trim() || "";
  const fullName = req.body.name?.trim() || `${firstName} ${lastName}`.trim();
  const email = req.body.email?.trim().toLowerCase();
  const password = req.body.password;
  const phone = req.body.phone?.trim() || null;
  const uplineReferralCode = req.body.uplineReferralCode?.trim();

  if (!fullName || !email || !password) {
    return res.status(400).json({ message: "All fields are required" });
  }

  if (password.length < 6) {
    return res
      .status(400)
      .json({ message: "Password must be at least 6 characters" });
  }

  try {
    // 1. Check if email already exists
    const [existing] = await queryWithRetry(
      "SELECT id FROM users WHERE email = ? LIMIT 1",
      [email]
    );

    if (existing.length > 0) {
      return res.status(409).json({ message: "Email already registered" });
    }

    // 2. Handle MLM referral logic
    let sponsorId = null;
    let role = "user";

    if (uplineReferralCode) {
      const [upline] = await queryWithRetry(
        "SELECT id FROM users WHERE referral_code = ? AND is_active = 1 LIMIT 1",
        [uplineReferralCode]
      );

      if (!upline.length) {
        return res.status(400).json({ message: "Invalid referral code" });
      }

      sponsorId = upline[0].id;
      role = "distributor";
    }

    // 3. Generate unique referral code for every registered user
    const referralCode = await createUniqueReferralCode();

    // 4. Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 5. Insert user
    const [result] = await db.query(
      `
      INSERT INTO users
      (name, email, phone, password_hash, role, sponsor_id, referral_code, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)
      `,
      [fullName, email, phone, hashedPassword, role, sponsorId, referralCode]
    );

    return res.status(201).json({
      message: "Registration successful",
      userId: result.insertId,
      referralCode,
      role,
    });
  } catch (error) {
    console.error("REGISTER ERROR:", error);
    return res.status(500).json({
      message: "Registration failed",
      error: error.sqlMessage || error.message,
    });
  }
};

/* ======================================================
   LOGIN USER
   POST /api/auth/login
====================================================== */
export const loginUser = async (req, res) => {
  const email = req.body.email?.trim().toLowerCase();
  const password = req.body.password;

  if (!email || !password) {
    return res.status(400).json({ message: "Email and password required" });
  }

  if (!process.env.JWT_SECRET) {
    console.error("LOGIN ERROR: JWT_SECRET is not configured");
    return res.status(500).json({ message: "Server auth configuration error" });
  }

  try {
    const [users] = await queryWithRetry(
      "SELECT * FROM users WHERE email = ? AND is_active = 1 LIMIT 1",
      [email]
    );

    if (!users.length) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign(
      {
        id: user.id,
        role: user.role,
        email: user.email,
      },
      process.env.JWT_SECRET,
      { expiresIn: SESSION_DURATION }
    );

    const [firstName, ...rest] = (user.name || "").split(" ");

    return res.json({
      token,
      expiresAt: Date.now() + SESSION_DURATION_MS,
      user: {
        id: user.id,
        role: user.role,
        name: user.name,
        firstName: firstName || "",
        lastName: rest.join(" "),
        email: user.email,
        referralCode: user.referral_code,
        walletBalance: Number(user.wallet_balance || 0),
        totalBv: Number(user.total_bv || 0),
      },
    });
  } catch (error) {
    console.error("LOGIN ERROR:", error);
    return res.status(500).json({ message: "Login failed" });
  }
};

/* ======================================================
   LOGOUT USER
   POST /api/auth/logout
====================================================== */
export const logoutUser = async (req, res) => {
  return res.json({ message: "Logged out successfully" });
};

/* ======================================================
   GET LOGGED-IN USER PROFILE
   GET /api/auth/profile
====================================================== */
export const getProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    const [users] = await queryWithRetry(
      `
      SELECT
        id,
        name,
        email,
        phone,
        role,
        sponsor_id,
        referral_code,
        wallet_balance,
        total_bv,
        created_at
      FROM users
      WHERE id = ?
      LIMIT 1
      `,
      [userId]
    );

    if (!users.length) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.json(users[0]);
  } catch (error) {
    console.error("Profile Error:", error);
    return res.status(500).json({ message: "Failed to fetch profile" });
  }
};