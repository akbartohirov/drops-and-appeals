const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const db = require("../config/db");

const JWT_SECRET = process.env.JWT_SECRET || "banking_admin_secret_key_2026";

const verifyToken = (req, res, next) => {
  const token = req.headers["authorization"]?.split(" ")[1];
  
  if (!token) {
    return res.status(403).json({ message: "Token talab qilinadi!" });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Noto'g'ri yoki muddati o'tgan token!" });
  }
};

const verifyBasicAuth = (req, res, next) => {
  const authHeader = req.headers["authorization"];

  if (!authHeader || !authHeader.startsWith("Basic ")) {
    res.setHeader("WWW-Authenticate", 'Basic realm="Drop Cards API"');
    return res.status(401).json({ message: "Basic autentifikatsiya talab qilinadi!" });
  }

  try {
    const base64Credentials = authHeader.slice(6).trim();
    const credentials = Buffer.from(base64Credentials, "base64").toString("utf8");
    const separatorIndex = credentials.indexOf(":");

    if (separatorIndex === -1) {
      res.setHeader("WWW-Authenticate", 'Basic realm="Drop Cards API"');
      return res.status(401).json({ message: "Noto'g'ri Basic Auth formati!" });
    }

    const username = credentials.slice(0, separatorIndex).trim();
    const password = credentials.slice(separatorIndex + 1);

    if (!username || !password) {
      res.setHeader("WWW-Authenticate", 'Basic realm="Drop Cards API"');
      return res.status(401).json({ message: "Foydalanuvchi nomi va parol talab qilinadi!" });
    }

    const user = db.prepare("SELECT * FROM users WHERE username = ?").get(username.toLowerCase());
    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      res.setHeader("WWW-Authenticate", 'Basic realm="Drop Cards API"');
      return res.status(401).json({ message: "Foydalanuvchi nomi yoki parol noto'g'ri!" });
    }

    req.user = {
      id: user.id,
      username: user.username,
      role: user.is_admin === 1 ? "Admin" : "User"
    };
    next();
  } catch (err) {
    console.error(err);
    return res.status(401).json({ message: "Autentifikatsiyada xatolik!" });
  }
};

const requireAdmin = (req, res, next) => {
  if (req.user && req.user.role === "Admin") {
    next();
  } else {
    return res.status(403).json({ message: "Kirish taqiqlangan! Faqat Adminlar uchun." });
  }
};

module.exports = {
  verifyToken,
  verifyBasicAuth,
  requireAdmin
};
