require("dotenv").config();
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const app = express();
const port = process.env.PORT || 5000;
const JWT_SECRET = process.env.ACCESS_TOKEN || "";
const JWT_EXPIRES_IN = "7d";

if (!JWT_SECRET) {
  console.error("ACCESS_TOKEN is required. Set it in the environment.");
}

// ------------------------- middleware -------------------------
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(helmet({ crossOriginResourcePolicy: false }));

const defaultOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
];
const configuredOrigins = (process.env.CLIENT_ORIGINS || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
const allowedOrigins = new Set([...defaultOrigins, ...configuredOrigins]);

function isAllowedOrigin(origin) {
  if (!origin) return true;
  if (allowedOrigins.has(origin)) return true;
  try {
    const url = new URL(origin);
    if (url.protocol === "https:" && url.hostname.endsWith(".vercel.app")) {
      return true;
    }
  } catch {
    /* ignore */
  }
  return false;
}

app.use(
  cors({
    origin(origin, cb) {
      if (isAllowedOrigin(origin)) return cb(null, true);
      const err = new Error("Not allowed by CORS");
      err.status = 403;
      return cb(err);
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json({ limit: "200kb" }));
app.use(morgan(process.env.NODE_ENV === "production" ? "tiny" : "dev"));

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 1000,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "অনেক বেশি অনুরোধ — কিছুক্ষণ পরে আবার চেষ্টা করুন।" },
});
app.use(generalLimiter);

// ------------------------- database -------------------------
const DB_NAME = process.env.DB_NAME || "AadiSwadDB";

function buildMongoUri() {
  if (process.env.MONGODB_URI) return process.env.MONGODB_URI;
  const user = encodeURIComponent(process.env.DB_USER || "");
  const pass = encodeURIComponent(process.env.DB_PASS || "");
  return `mongodb+srv://${user}:${pass}@cluster0.i53p4.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;
}

if (!globalThis.__aadiMongoClient) {
  globalThis.__aadiMongoClient = new MongoClient(buildMongoUri(), {
    serverApi: {
      version: ServerApiVersion.v1,
      strict: true,
      deprecationErrors: true,
    },
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10000,
  });
}
const client = globalThis.__aadiMongoClient;
const db = client.db(DB_NAME);
const userCollection = db.collection("users");
const productCollection = db.collection("products");
const orderCollection = db.collection("orders");
const reviewCollection = db.collection("reviews");
const settingsCollection = db.collection("settings");

// ------------------------- helpers -------------------------
const ORDER_STATUSES = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "completed",
  "cancelled",
];

const STATUS_FLOW = {
  pending: ["processing", "shipped", "delivered", "completed", "cancelled"],
  processing: ["shipped", "delivered", "completed", "cancelled"],
  shipped: ["delivered", "completed", "cancelled"],
  delivered: ["completed"],
  completed: [],
  cancelled: [],
};

const ALLOWED_ROLES = new Set(["admin", "user"]);
const PRODUCT_UNITS = ["গ্রাম", "কেজি", "লিটার", "পিস", "বস্তা"];
const PRODUCT_STATUSES = ["active", "draft"];

const httpError = (status, message) => {
  const err = new Error(message);
  err.status = status;
  return err;
};

const DEFAULT_BRANDING = {
  brandNameBn: "আদি স্বাদ",
  brandNameEn: "Aadi Swad",
  taglineBn: "গ্রামীণ স্বাদ, খাঁটি পণ্য",
  footerDescription:
    "খাঁটি মধু, দেশি চাল, ঘি ও মশলা—গ্রামীণ স্বাদের আসল ঠিকানা। বিশুদ্ধ ও নিরাপদ খাদ্য, সারা দেশে ডেলিভারি।",
  logoMarkUrl: "",
  logoHorizontalUrl: "",
  logoStackedUrl: "",
  faviconUrl: "",
  heroEyebrow: "গ্রাম থেকে আপনার ঘরে — খাঁটি ও নিরাপদ",
  heroTitlePrefix: "গ্রামীণ স্বাদের",
  heroTitleHighlight: "আসল ঠিকানা",
  heroSubtitle:
    "খাঁটি মধু, দেশি চাল, ঘি ও মশলার বিশ্বস্ত সংগ্রহ—এখন ঘরে বসেই।",
  heroBadgeTitle: "১০০% খাঁটি পণ্য",
  heroBadgeSubtitle: "বিশ্বস্ত উৎস থেকে সংগ্রহ",
  heroPrimaryCtaLabel: "এখনই কিনুন",
  heroPrimaryCtaHref: "/all-products",
  heroSecondaryCtaLabel: "আমাদের সম্পর্কে জানুন",
  heroSecondaryCtaHref: "/about",
  heroLiveLabel: "ভোরের উঠান",
  heroLiveBadge: "লাইভ",
  heroMediaType: "image", // "image" | "video"
  heroImageUrl: "",
  heroVideoUrl: "",
  heroVideoPosterUrl: "",
};

const BRANDING_MAX_LENGTHS = {
  brandNameBn: 80,
  brandNameEn: 80,
  taglineBn: 160,
  footerDescription: 800,
  logoMarkUrl: 2000,
  logoHorizontalUrl: 2000,
  logoStackedUrl: 2000,
  faviconUrl: 2000,
  heroEyebrow: 200,
  heroTitlePrefix: 300,
  heroTitleHighlight: 300,
  heroSubtitle: 300,
  heroBadgeTitle: 160,
  heroBadgeSubtitle: 160,
  heroPrimaryCtaLabel: 120,
  heroPrimaryCtaHref: 500,
  heroSecondaryCtaLabel: 120,
  heroSecondaryCtaHref: 500,
  heroLiveLabel: 80,
  heroLiveBadge: 80,
  heroImageUrl: 2000,
  heroVideoUrl: 2000,
  heroVideoPosterUrl: 2000,
};

const BRANDING_URL_FIELDS = new Set([
  "logoMarkUrl",
  "logoHorizontalUrl",
  "logoStackedUrl",
  "faviconUrl",
  "heroImageUrl",
  "heroVideoUrl",
  "heroVideoPosterUrl",
]);

const BRANDING_CTA_HREF_FIELDS = new Set([
  "heroPrimaryCtaHref",
  "heroSecondaryCtaHref",
]);

const isSafeBrandingUrl = (value) =>
  value.startsWith("/") ||
  value.startsWith("http://") ||
  value.startsWith("https://");

const isSafeCtaHref = (value) =>
  value.startsWith("/") ||
  value.startsWith("#") ||
  value.startsWith("http://") ||
  value.startsWith("https://") ||
  value.startsWith("mailto:") ||
  value.startsWith("tel:");

function normalizeBrandingUpdates(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw httpError(400, "সেটিংস ডেটা সঠিক নয়।");
  }

  const updates = {};
  for (const key of Object.keys(DEFAULT_BRANDING)) {
    if (!Object.prototype.hasOwnProperty.call(body, key)) continue;
    const raw = body[key];
    if (typeof raw !== "string") {
      throw httpError(400, "ফিল্ডের মান সঠিক নয়।");
    }
    const value = raw.trim();

    if (key === "brandNameBn" && !value) {
      throw httpError(400, "ব্র্যান্ডের নাম দিন।");
    }
    if (key === "heroMediaType" && value !== "image" && value !== "video") {
      throw httpError(400, "সঠিক মিডিয়া টাইপ নির্বাচন করুন।");
    }
    if (BRANDING_URL_FIELDS.has(key) && value && !isSafeBrandingUrl(value)) {
      throw httpError(400, "সঠিক URL দিন।");
    }
    if (
      BRANDING_CTA_HREF_FIELDS.has(key) &&
      value &&
      !isSafeCtaHref(value)
    ) {
      throw httpError(400, "সঠিক URL দিন।");
    }

    const max = BRANDING_MAX_LENGTHS[key];
    if (max && value.length > max) {
      throw httpError(400, `ফিল্ডের মান ${max} অক্ষরের বেশি হতে পারবে না।`);
    }

    updates[key] = value;
  }
  return updates;
}

async function getBrandingSettings() {
  const stored = await settingsCollection.findOne({ key: "branding" });
  if (!stored) return { ...DEFAULT_BRANDING };
  const { _id, key, updatedAt, updatedBy, ...storedFields } = stored;
  const merged = { ...DEFAULT_BRANDING };
  for (const field of Object.keys(DEFAULT_BRANDING)) {
    if (typeof storedFields[field] === "string") {
      merged[field] = storedFields[field];
    }
  }
  return merged;
}

const normalizeEmail = (email) => String(email || "").trim().toLowerCase();

const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const escapeRegex = (value) =>
  String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const safeUser = (user) => {
  if (!user) return null;
  const { passwordHash, ...rest } = user;
  return rest;
};

const parsePaging = (query, defaultLimit = 20) => {
  const pageNum = Math.max(parseInt(query.page, 10) || 1, 1);
  const limitNum = Math.min(
    Math.max(parseInt(query.limit, 10) || defaultLimit, 1),
    100
  );
  return { pageNum, limitNum, skip: (pageNum - 1) * limitNum };
};

const phoneRegex = /^(?:\+?880|0)1[3-9]\d{8}$/;

function sanitizeShipping(raw, existing = {}) {
  const source = raw && typeof raw === "object" ? raw : {};
  const out = { ...existing };
  const guards = {
    name: 120,
    phone: 30,
    address: 400,
    note: 500,
    email: 160,
  };
  for (const [field, max] of Object.entries(guards)) {
    if (source[field] !== undefined) {
      out[field] = String(source[field] ?? "")
        .trim()
        .slice(0, max);
    }
  }
  return out;
}

function sanitizeVariants(raw) {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw httpError(400, "অন্তত একটি ভ্যারিয়েন্ট প্রয়োজন।");
  }
  if (raw.length > 30) throw httpError(400, "ভ্যারিয়েন্ট সংখ্যা বেশি।");

  const labels = new Set();
  return raw.map((v, index) => {
    const label = String(v?.label ?? "").trim();
    if (!label) throw httpError(400, `ভ্যারিয়েন্ট ${index + 1}: লেবেল দিন।`);
    if (label.length > 80) throw httpError(400, "ভ্যারিয়েন্ট লেবেল অনেক বড়।");
    if (labels.has(label)) {
      throw httpError(400, `একই লেবেল "${label}" দুইবার দেওয়া যাবে না।`);
    }
    labels.add(label);

    const price = Number(v?.price);
    if (!Number.isFinite(price) || price <= 0) {
      throw httpError(400, `ভ্যারিয়েন্ট "${label}": সঠিক দাম দিন।`);
    }
    const stock = Number(v?.stock);
    if (!Number.isInteger(stock) || stock < 0) {
      throw httpError(400, `ভ্যারিয়েন্ট "${label}": স্টক ০ বা তার বেশি পূর্ণসংখ্যা দিন।`);
    }
    const rawQty = v?.qty;
    const qty = rawQty === undefined || rawQty === "" ? 0 : Number(rawQty);
    if (!Number.isFinite(qty) || qty < 0) {
      throw httpError(400, `ভ্যারিয়েন্ট "${label}": পরিমাণ সঠিক নয়।`);
    }
    const unit = String(v?.unit ?? "").trim();
    if (unit && !PRODUCT_UNITS.includes(unit)) {
      throw httpError(400, `ভ্যারিয়েন্ট "${label}": একক সঠিক নয়।`);
    }
    return {
      label,
      unit: unit || undefined,
      qty,
      price,
      stock,
    };
  });
}

function sanitizeProductPayload(body) {
  const name = String(body?.name ?? "").trim();
  if (!name || name.length > 140) throw httpError(400, "পণ্যের নাম দিন।");

  const category = String(body?.category ?? "").trim();
  if (!category || category.length > 50) throw httpError(400, "ক্যাটাগরি নির্বাচন করুন।");

  const statusRaw = String(body?.status ?? "active").trim().toLowerCase();
  if (!PRODUCT_STATUSES.includes(statusRaw)) {
    throw httpError(400, "পণ্যের স্ট্যাটাস সঠিক নয়।");
  }

  const image = String(body?.image ?? "").trim();
  if (!image || image.length > 2000) throw httpError(400, "পণ্যের ছবি যুক্ত করুন।");

  const optionalText = (value, max) => {
    if (value === undefined || value === null) return null;
    const text = String(value).trim().slice(0, max);
    return text || null;
  };

  return {
    name,
    category,
    type: optionalText(body?.type, 100),
    brand: optionalText(body?.brand, 100),
    originDistrict: optionalText(body?.originDistrict, 100),
    description: String(body?.description ?? "").trim().slice(0, 3000),
    image,
    variants: sanitizeVariants(body?.variants),
    status: statusRaw,
    featured: Boolean(body?.featured),
  };
}

// ------------------------- auth -------------------------
const verifyToken = (req, res, next) => {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) {
    return res.status(401).send({ message: "unauthorized!" });
  }
  const token = header.slice(7).trim();
  if (!token) return res.status(401).send({ message: "unauthorized!" });

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err || !decoded?.email) {
      return res.status(401).send({ message: "unauthorized!" });
    }
    req.user = {
      ...decoded,
      email: normalizeEmail(decoded.email),
    };
    next();
  });
};

// Optional auth: guests may proceed without a token; an invalid/stale token
// still gets a 401 so the client can clear the session.
const optionalVerifyToken = (req, res, next) => {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) {
    req.user = null;
    return next();
  }
  const token = header.slice(7).trim();
  if (!token) {
    req.user = null;
    return next();
  }
  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err || !decoded?.email) {
      return res.status(401).send({ message: "unauthorized!" });
    }
    req.user = {
      ...decoded,
      email: normalizeEmail(decoded.email),
    };
    return next();
  });
};

async function isAdminEmail(email) {
  const user = await userCollection.findOne({ email: normalizeEmail(email) });
  return user?.role === "admin";
}

const verifyAdmin = async (req, res, next) => {
  try {
    const ok = await isAdminEmail(req.user?.email);
    if (!ok) return res.status(403).send({ message: "forbidden!" });
    return next();
  } catch (err) {
    return next(err);
  }
};

function issueToken(user) {
  return jwt.sign(
    { sub: String(user._id), email: normalizeEmail(user.email) },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN, algorithm: "HS256" }
  );
}

// POST /auth/register
app.post("/auth/register", authLimiter, async (req, res) => {
  try {
    const name = String(req.body?.name ?? "").trim();
    const email = normalizeEmail(req.body?.email);
    const password = String(req.body?.password ?? "");
    const image = String(req.body?.image ?? "").trim().slice(0, 2000);

    if (name.length < 2 || name.length > 80) {
      return res.status(400).send({ message: "নাম কমপক্ষে ২ অক্ষরের হতে হবে।" });
    }
    if (!isEmail(email)) {
      return res.status(400).send({ message: "সঠিক ইমেইল দিন।" });
    }
    if (password.length < 6 || password.length > 72) {
      return res.status(400).send({ message: "পাসওয়ার্ড ৬–৭২ অক্ষরের হতে হবে।" });
    }

    const existing = await userCollection.findOne({ email });
    if (existing) {
      return res.status(409).send({ message: "এই ইমেইল দিয়ে অ্যাকাউন্ট আছে।" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const now = new Date();
    const doc = {
      email,
      name,
      image,
      phone: "",
      address: "",
      role: "user",
      passwordHash,
      timeStamp: Date.now(),
      createdAt: now,
      updatedAt: now,
    };
    const result = await userCollection.insertOne(doc);
    const user = { ...doc, _id: result.insertedId };
    const token = issueToken(user);
    return res.status(201).send({ token, user: safeUser(user) });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).send({ message: "এই ইমেইল দিয়ে অ্যাকাউন্ট আছে।" });
    }
    console.error("POST /auth/register error:", err);
    return res.status(500).send({ message: "রেজিস্ট্রেশন সম্পন্ন করা যায়নি।" });
  }
});

// POST /auth/login
app.post("/auth/login", authLimiter, async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const password = String(req.body?.password ?? "");
    if (!isEmail(email) || !password) {
      return res.status(400).send({ message: "ইমেইল ও পাসওয়ার্ড দিন।" });
    }

    const user = await userCollection.findOne({ email });
    if (!user?.passwordHash) {
      return res
        .status(401)
        .send({ message: "ইমেইল বা পাসওয়ার্ড সঠিক নয়।" });
    }
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(401).send({ message: "ইমেইল বা পাসওয়ার্ড সঠিক নয়।" });
    }

    const token = issueToken(user);
    return res.send({ token, user: safeUser(user) });
  } catch (err) {
    console.error("POST /auth/login error:", err);
    return res.status(500).send({ message: "লগইন সম্পন্ন করা যায়নি।" });
  }
});

// GET /auth/me
app.get("/auth/me", verifyToken, async (req, res) => {
  try {
    const user = await userCollection.findOne({
      email: req.user.email,
    });
    if (!user) return res.status(404).send({ message: "ব্যবহারকারী পাওয়া যায়নি।" });
    return res.send({ user: safeUser(user) });
  } catch (err) {
    console.error("GET /auth/me error:", err);
    return res.status(500).send({ message: "সেশন যাচাই করা যায়নি।" });
  }
});

// PATCH /auth/password
app.patch("/auth/password", authLimiter, verifyToken, async (req, res) => {
  try {
    const currentPassword = String(req.body?.currentPassword ?? "");
    const newPassword = String(req.body?.newPassword ?? "");
    if (newPassword.length < 6 || newPassword.length > 72) {
      return res
        .status(400)
        .send({ message: "নতুন পাসওয়ার্ড ৬–৭২ অক্ষরের হতে হবে।" });
    }
    const user = await userCollection.findOne({ email: req.user.email });
    if (!user?.passwordHash) {
      return res.status(400).send({ message: "পাসওয়ার্ড পরিবর্তন সম্ভব নয়।" });
    }
    const ok = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!ok) {
      return res
        .status(401)
        .send({ message: "বর্তমান পাসওয়ার্ড সঠিক নয়।" });
    }
    const passwordHash = await bcrypt.hash(newPassword, 10);
    await userCollection.updateOne(
      { _id: user._id },
      { $set: { passwordHash, updatedAt: new Date() } }
    );
    return res.send({ message: "পাসওয়ার্ড পরিবর্তন হয়েছে।" });
  } catch (err) {
    console.error("PATCH /auth/password error:", err);
    return res.status(500).send({ message: "পাসওয়ার্ড পরিবর্তন করা যায়নি।" });
  }
});

// ------------------------- users -------------------------
// GET /users (admin)
app.get("/users", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { search = "", role } = req.query;
    const { pageNum, limitNum, skip } = parsePaging(req.query, 20);

    const query = {};
    if (role) {
      if (!ALLOWED_ROLES.has(role)) {
        return res.status(400).send({ message: "Invalid role" });
      }
      query.role = role;
    }
    const term = String(search || "").trim().slice(0, 80);
    if (term) {
      const rx = { $regex: escapeRegex(term), $options: "i" };
      query.$or = [{ name: rx }, { email: rx }];
    }

    const [items, total] = await Promise.all([
      userCollection
        .find(query)
        .project({ passwordHash: 0 })
        .sort({ _id: -1 })
        .skip(skip)
        .limit(limitNum)
        .toArray(),
      userCollection.countDocuments(query),
    ]);

    return res.send({
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.max(1, Math.ceil(total / limitNum)),
      items,
    });
  } catch (err) {
    console.error("GET /users failed:", err);
    return res.status(500).send({ message: "Failed to fetch users" });
  }
});

// GET /user/admin/:email
app.get("/user/admin/:email", verifyToken, async (req, res) => {
  try {
    const email = normalizeEmail(req.params.email);
    if (!isEmail(email)) return res.status(400).send({ message: "Invalid email" });
    const self = email === req.user.email;
    if (!self && !(await isAdminEmail(req.user.email))) {
      return res.status(403).send({ message: "forbidden!" });
    }
    const user = await userCollection.findOne({ email });
    return res.send({ admin: user?.role === "admin" });
  } catch (err) {
    console.error("GET /user/admin/:email failed:", err);
    return res.status(500).send({ message: "Failed to check role" });
  }
});

// GET /user/:email (self or admin)
app.get("/user/:email", verifyToken, async (req, res) => {
  try {
    const email = normalizeEmail(req.params.email);
    if (!isEmail(email)) return res.status(400).send({ message: "Invalid email" });
    const self = email === req.user.email;
    if (!self && !(await isAdminEmail(req.user.email))) {
      return res.status(403).send({ message: "forbidden!" });
    }
    const user = await userCollection.findOne(
      { email },
      { projection: { passwordHash: 0 } }
    );
    return res.send(user);
  } catch (err) {
    console.error("GET /user/:email failed:", err);
    return res.status(500).send({ message: "Failed to fetch user" });
  }
});

// PATCH /user/update/:id (self or admin)
app.patch("/user/update/:id", verifyToken, async (req, res) => {
  try {
    const id = req.params.id;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: "Invalid user ID" });
    }
    const target = await userCollection.findOne({ _id: new ObjectId(id) });
    if (!target) return res.status(404).send({ message: "User not found" });

    const self = normalizeEmail(target.email) === req.user.email;
    if (!self && !(await isAdminEmail(req.user.email))) {
      return res.status(403).send({ message: "forbidden!" });
    }

    const body = req.body || {};
    const update = {};

    if (body.name !== undefined) {
      const name = String(body.name ?? "").trim();
      if (name.length < 2 || name.length > 80) {
        return res.status(400).send({ message: "নাম কমপক্ষে ২ অক্ষরের হতে হবে।" });
      }
      update.name = name;
    }

    if (body.image !== undefined) {
      const image = String(body.image ?? "").trim().slice(0, 2000);
      update.image = image;
    }

    if (body.phone !== undefined) {
      const phone = String(body.phone ?? "").trim().slice(0, 30);
      if (phone && !phoneRegex.test(phone.replace(/[\s-]/g, ""))) {
        return res.status(400).send({ message: "সঠিক মোবাইল নম্বর দিন।" });
      }
      update.phone = phone;
    }

    if (body.address !== undefined) {
      update.address = String(body.address ?? "").trim().slice(0, 400);
    }

    if (Object.keys(update).length === 0) {
      return res.send(safeUser(target));
    }
    update.updatedAt = new Date();

    const updated = await userCollection.findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: update },
      { returnDocument: "after", projection: { passwordHash: 0 } }
    );
    return res.send(updated || safeUser(target));
  } catch (err) {
    console.error("PATCH /user/update/:id failed:", err);
    return res.status(500).send({ message: "Failed to update user" });
  }
});

// PUT /user/:id/role (admin)
app.put("/user/:id/role", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body || {};
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: "Invalid user ID" });
    }
    if (!ALLOWED_ROLES.has(role)) {
      return res.status(400).send({ message: "Invalid role" });
    }
    const target = await userCollection.findOne({ _id: new ObjectId(id) });
    if (!target) return res.status(404).send({ message: "User not found" });

    if (normalizeEmail(target.email) === req.user.email && role !== target.role) {
      return res.status(400).send({ message: "নিজের রোল পরিবর্তন করা যাবে না।" });
    }
    if (target.role === "admin" && role !== "admin") {
      const adminCount = await userCollection.countDocuments({ role: "admin" });
      if (adminCount <= 1) {
        return res
          .status(400)
          .send({ message: "অন্তত একজন অ্যাডমিন থাকতে হবে।" });
      }
    }

    const result = await userCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: { role, updatedAt: new Date() } }
    );
    const updated = await userCollection.findOne(
      { _id: new ObjectId(id) },
      { projection: { passwordHash: 0 } }
    );

    return res.send({
      modifiedCount: result.modifiedCount,
      role,
      user: updated,
    });
  } catch (err) {
    console.error("PUT /user/:id/role failed:", err);
    return res.status(500).send({ message: "Failed to update user role" });
  }
});

// ------------------------- products -------------------------
// GET /products (public listing with filters)
app.get("/products", async (req, res) => {
  try {
    const {
      search = "",
      category,
      status,
      featured,
      origin,
      brand,
      type,
      unit,
      inStock,
      minPrice,
      maxPrice,
      sort = "newest",
    } = req.query;
    const { pageNum, limitNum, skip } = parsePaging(req.query, 20);

    const and = [];
    if (category) and.push({ category: String(category) });
    if (status) and.push({ status: String(status).toLowerCase() });
    if (origin) and.push({ originDistrict: String(origin) });
    if (brand) and.push({ brand: String(brand) });
    if (type) and.push({ type: String(type) });

    if (featured === "true" || featured === "false") {
      and.push({ featured: featured === "true" });
    }

    if (unit) and.push({ "variants.unit": String(unit) });
    if (String(inStock).toLowerCase() === "true") {
      and.push({ "variants.stock": { $gt: 0 } });
    }

    const priceCond = {};
    if (minPrice !== undefined && minPrice !== "") {
      const min = Number(minPrice);
      if (Number.isFinite(min) && min >= 0) priceCond.$gte = min;
    }
    if (maxPrice !== undefined && maxPrice !== "") {
      const max = Number(maxPrice);
      if (Number.isFinite(max) && max >= 0) priceCond.$lte = max;
    }
    if (Object.keys(priceCond).length) and.push({ "variants.price": priceCond });

    const term = String(search || "").trim().slice(0, 80);
    if (term) {
      const rx = { $regex: escapeRegex(term), $options: "i" };
      and.push({
        $or: [
          { name: rx },
          { type: rx },
          { brand: rx },
          { originDistrict: rx },
          { description: rx },
          { "variants.label": rx },
        ],
      });
    }

    const matchStage = and.length ? { $and: and } : {};
    const total = await productCollection.countDocuments(matchStage);

    const pipeline = [{ $match: matchStage }];
    pipeline.push({
      $addFields: {
        minPrice: { $ifNull: [{ $min: "$variants.price" }, 0] },
      },
    });

    if (sort === "asc") {
      pipeline.push({ $sort: { minPrice: 1, _id: -1 } });
    } else if (sort === "des") {
      pipeline.push({ $sort: { minPrice: -1, _id: -1 } });
    } else {
      pipeline.push({ $sort: { _id: -1 } });
    }
    pipeline.push({ $skip: skip }, { $limit: limitNum });

    const items = await productCollection.aggregate(pipeline).toArray();
    return res.send({
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.max(1, Math.ceil(total / limitNum)),
      items,
    });
  } catch (err) {
    console.error("GET /products failed:", err);
    return res.status(500).send({ message: "Failed to fetch products" });
  }
});

// GET /products/:id (public detail)
app.get("/products/:id", async (req, res) => {
  try {
    const id = req.params.id;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: "Invalid product ID" });
    }
    const product = await productCollection.findOne({ _id: new ObjectId(id) });
    if (!product || product.status === "draft") {
      return res.status(404).send({ message: "পণ্যটি পাওয়া যায়নি।" });
    }
    const prices = (product.variants || [])
      .map((v) => Number(v.price))
      .filter((n) => Number.isFinite(n));
    const minPrice = prices.length ? Math.min(...prices) : 0;
    return res.send({ ...product, minPrice });
  } catch (err) {
    console.error("GET /products/:id failed:", err);
    return res.status(500).send({ message: "Failed to fetch product" });
  }
});

// POST /add-product (admin)
app.post("/add-product", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const product = sanitizeProductPayload(req.body);
    const now = new Date();
    const doc = {
      ...product,
      orderCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    const result = await productCollection.insertOne(doc);
    return res.send(result);
  } catch (err) {
    if (err.status) return res.status(err.status).send({ message: err.message });
    console.error("POST /add-product failed:", err);
    return res.status(500).send({ message: "Failed to add product" });
  }
});

// PUT /product/:id (admin)
app.put("/product/:id", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const id = req.params.id;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: "Invalid product ID" });
    }
    const product = sanitizeProductPayload(req.body);
    const updated = await productCollection.findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: { ...product, updatedAt: new Date() } },
      { returnDocument: "after" }
    );
    if (!updated) {
      return res.status(404).send({ message: "Product not found" });
    }
    return res.send(updated);
  } catch (err) {
    if (err.status) return res.status(err.status).send({ message: err.message });
    console.error("PUT /product/:id failed:", err);
    return res.status(500).send({ message: "Failed to update product" });
  }
});

// DELETE /product/:id (admin)
app.delete("/product/:id", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const id = req.params.id;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: "Invalid product ID" });
    }
    const result = await productCollection.deleteOne({ _id: new ObjectId(id) });
    if (result.deletedCount === 0) {
      return res.status(404).send({ message: "Product not found" });
    }
    return res.send(result);
  } catch (err) {
    console.error("DELETE /product/:id failed:", err);
    return res.status(500).send({ message: "Failed to delete product" });
  }
});

// ------------------------- orders -------------------------
async function restoreOrderInventory(order) {
  const grouped = new Map();
  for (const it of order.items || []) {
    const productIdRaw = it.productId;
    const productId = ObjectId.isValid(String(productIdRaw || ""))
      ? new ObjectId(String(productIdRaw))
      : null;
    if (!productId) continue;
    const label = String(it.label ?? it.variantLabel ?? "").trim();
    const qty = Number(it.qty) || 0;
    if (qty <= 0) continue;
    const key = `${productId.toString()}::${label}`;
    const current = grouped.get(key) || { productId, label, qty: 0 };
    current.qty += qty;
    grouped.set(key, current);
  }

  for (const entry of grouped.values()) {
    try {
      if (entry.label) {
        await productCollection.updateOne(
          { _id: entry.productId, "variants.label": entry.label },
          {
            $inc: {
              "variants.$[v].stock": entry.qty,
              orderCount: -entry.qty,
            },
          },
          { arrayFilters: [{ "v.label": entry.label }] }
        );
      } else {
        await productCollection.updateOne(
          { _id: entry.productId },
          { $inc: { orderCount: -entry.qty } }
        );
      }
    } catch (err) {
      console.error("restoreOrderInventory item failed:", err);
    }
  }
}

async function cancelOrderAtomically(order, fromStatus) {
  const statusFilter = order.status == null ? { $exists: false } : fromStatus;
  const result = await orderCollection.findOneAndUpdate(
    { _id: order._id, status: statusFilter },
    {
      $set: {
        status: "cancelled",
        cancelledAt: new Date(),
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" }
  );
  if (!result) return null;
  await restoreOrderInventory(order);
  return result;
}

// POST /orders (authenticated customer OR guest COD checkout)
app.post("/orders", optionalVerifyToken, async (req, res) => {
  try {
    const { items, shipping = {}, payment = {} } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).send({ message: "No items provided." });
    }
    if (items.length > 50) {
      return res.status(400).send({ message: "Too many items." });
    }

    const requested = items.map((it, index) => {
      const productId = String(it?.productId ?? "");
      const qty = Number(it?.qty);
      const labelRaw = it?.label ?? it?.variantLabel ?? null;
      const label =
        labelRaw === null || labelRaw === undefined
          ? null
          : String(labelRaw).trim();
      if (!ObjectId.isValid(productId)) {
        throw httpError(400, `Invalid item payload at line ${index + 1}.`);
      }
      if (!Number.isInteger(qty) || qty < 1 || qty > 999) {
        throw httpError(400, `Invalid quantity at line ${index + 1}.`);
      }
      return {
        productId: new ObjectId(productId),
        productKey: productId,
        qty,
        label: label || null,
      };
    });

    const productIds = [...new Set(requested.map((r) => r.productKey))];
    const products = await productCollection
      .find({ _id: { $in: productIds.map((id) => new ObjectId(id)) } })
      .toArray();
    const productMap = new Map(products.map((p) => [p._id.toString(), p]));

    const normalizedItems = [];
    const depletionMap = new Map();

    for (const line of requested) {
      const product = productMap.get(line.productKey);
      if (!product) throw httpError(400, "একটি পণ্য পাওয়া যায়নি।");
      if (product.status === "draft") {
        throw httpError(400, `"${product.name}" বর্তমানে বিক্রয়ে নেই।`);
      }
      const variants = Array.isArray(product.variants) ? product.variants : [];
      let variant = null;
      if (line.label) {
        variant = variants.find((v) => String(v.label ?? "").trim() === line.label);
      } else if (variants.length === 1) {
        variant = variants[0];
      }
      if (!variant) {
        throw httpError(400, `"${product.name}" এর ভ্যারিয়েন্ট নির্বাচন করুন।`);
      }
      const label = String(variant.label ?? "").trim();
      const variantStock = Number(variant.stock);
      const variantPrice = Number(variant.price);
      if (variantPrice <= 0 || !Number.isFinite(variantPrice)) {
        throw httpError(400, `"${product.name}" এর দাম সঠিক নয়।`);
      }

      const depKey = `${line.productKey}::${label}`;
      const dep = depletionMap.get(depKey) || {
        productId: line.productId,
        label,
        qty: 0,
        stock: Number.isFinite(variantStock) ? variantStock : 0,
        name: product.name,
      };
      dep.qty += line.qty;
      depletionMap.set(depKey, dep);

      normalizedItems.push({
        productId: line.productId,
        name: product.name,
        productName: product.name,
        label,
        variantLabel: label,
        imageUrl: product.image || null,
        price: variantPrice,
        qty: line.qty,
      });
    }

    // Validate stock against aggregated requested quantities
    for (const dep of depletionMap.values()) {
      if (dep.qty > dep.stock) {
        return res
          .status(409)
          .send({ message: `"${dep.name}" এর স্টক পর্যাপ্ত নয়।` });
      }
    }

    // Decrement stock atomically with compensating rollback on failure
    const applied = [];
    for (const dep of depletionMap.values()) {
      const updateResult = await productCollection.updateOne(
        {
          _id: dep.productId,
          variants: {
            $elemMatch: { label: dep.label, stock: { $gte: dep.qty } },
          },
        },
        {
          $inc: {
            "variants.$[v].stock": -dep.qty,
            orderCount: dep.qty,
          },
        },
        { arrayFilters: [{ "v.label": dep.label }] }
      );
      if (updateResult.modifiedCount !== 1) {
        for (const a of applied) {
          try {
            if (a.label) {
              await productCollection.updateOne(
                { _id: a.productId, "variants.label": a.label },
                {
                  $inc: {
                    "variants.$[v].stock": a.qty,
                    orderCount: -a.qty,
                  },
                },
                { arrayFilters: [{ "v.label": a.label }] }
              );
            } else {
              await productCollection.updateOne(
                { _id: a.productId },
                { $inc: { orderCount: -a.qty } }
              );
            }
          } catch (rollbackErr) {
            console.error("Rollback failed:", rollbackErr);
          }
        }
        return res
          .status(409)
          .send({ message: `"${dep.name}" এর স্টক পর্যাপ্ত নয়।` });
      }
      applied.push(dep);
    }

    const isGuest = !req.user;
    const cleanShipping = sanitizeShipping(shipping);
    // Trust the authenticated email to prevent spoofing order ownership.
    // Guests may optionally provide an email; otherwise the order is guest-only.
    let userEmail = null;
    if (req.user) {
      userEmail = normalizeEmail(req.user.email);
      cleanShipping.email = userEmail;
    } else {
      const guestEmail = normalizeEmail(cleanShipping.email);
      if (guestEmail && !isEmail(guestEmail)) {
        await rollbackApplied(applied);
        return res.status(400).send({ message: "সঠিক ইমেইল দিন।" });
      }
      userEmail = guestEmail || null;
      if (guestEmail) cleanShipping.email = guestEmail;
      else delete cleanShipping.email;
    }
    if (!cleanShipping.name || !cleanShipping.phone || !cleanShipping.address) {
      await rollbackApplied(applied);
      return res
        .status(400)
        .send({ message: "নাম, মোবাইল ও ঠিকানা প্রয়োজন।" });
    }
    if (!phoneRegex.test(cleanShipping.phone.replace(/[\s-]/g, ""))) {
      await rollbackApplied(applied);
      return res.status(400).send({ message: "সঠিক মোবাইল নম্বর দিন।" });
    }

    const subtotal = normalizedItems.reduce(
      (sum, it) => sum + it.price * it.qty,
      0
    );
    const totalsByProduct = normalizedItems.reduce((acc, it) => {
      const key = it.productId.toString();
      if (!acc[key]) {
        acc[key] = {
          productId: it.productId,
          name: it.name,
          imageUrl: it.imageUrl,
          totalQty: 0,
        };
      }
      acc[key].totalQty += it.qty;
      return acc;
    }, {});

    const now = new Date();
    const orderDoc = {
      userEmail,
      isGuest,
      items: normalizedItems,
      productsSummary: Object.values(totalsByProduct),
      shipping: cleanShipping,
      payment: {
        method: String(payment?.method || "COD").trim().slice(0, 40) || "COD",
      },
      amounts: { subtotal, grandTotal: subtotal },
      status: "pending",
      reviewed: false,
      createdAt: now,
      updatedAt: now,
    };

    try {
      const orderResult = await orderCollection.insertOne(orderDoc);
      return res.send({
        ok: true,
        orderId: orderResult.insertedId,
        message: "Order placed successfully.",
      });
    } catch (insertErr) {
      await rollbackApplied(applied);
      throw insertErr;
    }
  } catch (err) {
    if (err.status) return res.status(err.status).send({ message: err.message });
    console.error("POST /orders error:", err);
    return res.status(500).send({ message: "Failed to place order." });
  }
});

async function rollbackApplied(applied) {
  for (const a of applied) {
    try {
      if (a.label) {
        await productCollection.updateOne(
          { _id: a.productId, "variants.label": a.label },
          {
            $inc: {
              "variants.$[v].stock": a.qty,
              orderCount: -a.qty,
            },
          },
          { arrayFilters: [{ "v.label": a.label }] }
        );
      } else {
        await productCollection.updateOne(
          { _id: a.productId },
          { $inc: { orderCount: -a.qty } }
        );
      }
    } catch (err) {
      console.error("rollbackApplied failed:", err);
    }
  }
}

// GET /orders/my/:email (self or admin)
app.get("/orders/my/:email", verifyToken, async (req, res) => {
  try {
    const email = normalizeEmail(req.params.email);
    if (!isEmail(email)) return res.status(400).send({ message: "Email required" });
    const self = email === req.user.email;
    if (!self && !(await isAdminEmail(req.user.email))) {
      return res.status(403).send({ message: "forbidden!" });
    }

    const { pageNum, limitNum, skip } = parsePaging(req.query, 10);
    const rx = { $regex: `^${escapeRegex(email)}$`, $options: "i" };
    const match = {
      $or: [{ userEmail: rx }, { "shipping.email": rx }],
    };
    const total = await orderCollection.countDocuments(match);
    const items = await orderCollection
      .find(match)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limitNum)
      .toArray();

    return res.send({
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.max(1, Math.ceil(total / limitNum)),
      items,
    });
  } catch (err) {
    console.error("GET /orders/my/:email failed:", err);
    return res.status(500).send({ message: "Failed to fetch orders" });
  }
});

// GET /orders/:id (owner or admin)
app.get("/orders/:id", verifyToken, async (req, res) => {
  try {
    const id = req.params.id;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: "Invalid order ID" });
    }
    const order = await orderCollection.findOne({ _id: new ObjectId(id) });
    if (!order) return res.status(404).send({ message: "Order not found" });

    const ownerMatch =
      normalizeEmail(order.userEmail) === req.user.email ||
      normalizeEmail(order.shipping?.email) === req.user.email;
    if (!ownerMatch && !(await isAdminEmail(req.user.email))) {
      return res.status(403).send({ message: "forbidden!" });
    }
    return res.send(order);
  } catch (err) {
    console.error("Error fetching order:", err);
    return res.status(500).send({ message: "Server error while fetching order" });
  }
});

// GET /orders (admin)
app.get("/orders", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { search = "", status, sort = "newest" } = req.query;
    const { pageNum, limitNum, skip } = parsePaging(req.query, 20);

    const query = {};
    if (status) {
      query.status = {
        $regex: `^${escapeRegex(String(status).trim())}$`,
        $options: "i",
      };
    }

    const term = String(search || "").trim().slice(0, 80);
    if (term) {
      const rx = { $regex: escapeRegex(term), $options: "i" };
      const or = [
        { "shipping.name": rx },
        { "shipping.email": rx },
        { "shipping.phone": rx },
        { "shipping.address": rx },
        { userEmail: rx },
      ];
      if (ObjectId.isValid(term)) {
        or.push({ _id: new ObjectId(term) });
      } else {
        or.push({
          $expr: {
            $regexMatch: {
              input: { $toString: "$_id" },
              regex: escapeRegex(term),
              options: "i",
            },
          },
        });
      }
      query.$or = or;
    }

    const sortStage =
      sort === "oldest" ? { createdAt: 1, _id: 1 } : { createdAt: -1, _id: -1 };

    const [items, total] = await Promise.all([
      orderCollection
        .find(query)
        .project({
          items: 1,
          shipping: 1,
          status: 1,
          amounts: 1,
          createdAt: true,
          updatedAt: 1,
          reviewed: 1,
          userEmail: 1,
          payment: 1,
          isGuest: 1,
        })
        .sort(sortStage)
        .skip(skip)
        .limit(limitNum)
        .toArray(),
      orderCollection.countDocuments(query),
    ]);

    return res.send({
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.max(1, Math.ceil(total / limitNum)),
      items,
    });
  } catch (err) {
    console.error("GET /orders failed:", err);
    return res.status(500).send({ message: "Failed to fetch orders" });
  }
});

// PATCH /orders/:id (update shipping; owner while pending or admin)
app.patch("/orders/:id", verifyToken, async (req, res) => {
  try {
    const id = req.params.id;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: "Invalid order ID" });
    }
    const order = await orderCollection.findOne({ _id: new ObjectId(id) });
    if (!order) return res.status(404).send({ message: "Order not found" });

    const admin = await isAdminEmail(req.user.email);
    const ownerMatch =
      normalizeEmail(order.userEmail) === req.user.email ||
      normalizeEmail(order.shipping?.email) === req.user.email;
    if (!ownerMatch && !admin) {
      return res.status(403).send({ message: "forbidden!" });
    }
    if (!admin && String(order.status || "pending").toLowerCase() !== "pending") {
      return res
        .status(400)
        .send({ message: "শুধু পেন্ডিং অর্ডারের ঠিকানা পরিবর্তন করা যায়।" });
    }

    const merged = sanitizeShipping(req.body?.shipping, order.shipping || {});
    if (!merged.name || !merged.phone || !merged.address) {
      return res
        .status(400)
        .send({ message: "Missing required shipping fields" });
    }
    if (merged.phone && !phoneRegex.test(merged.phone.replace(/[\s-]/g, ""))) {
      return res.status(400).send({ message: "সঠিক মোবাইল নম্বর দিন।" });
    }
    if (merged.email) merged.email = normalizeEmail(merged.email);

    const updated = await orderCollection.findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: { shipping: merged, updatedAt: new Date() } },
      { returnDocument: "after" }
    );
    return res.send({
      message: "Order updated successfully",
      modifiedCount: updated ? 1 : 0,
      order: updated,
    });
  } catch (err) {
    console.error("Error updating order:", err);
    return res.status(500).send({ message: "Server error while updating order" });
  }
});

// PATCH /orders/:id/cancel (owner or admin; pending only)
app.patch("/orders/:id/cancel", verifyToken, async (req, res) => {
  try {
    const id = req.params.id;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: "Invalid order ID" });
    }
    const order = await orderCollection.findOne({ _id: new ObjectId(id) });
    if (!order) return res.status(404).send({ message: "Order not found" });

    const admin = await isAdminEmail(req.user.email);
    const ownerMatch =
      normalizeEmail(order.userEmail) === req.user.email ||
      normalizeEmail(order.shipping?.email) === req.user.email;
    if (!ownerMatch && !admin) {
      return res.status(403).send({ message: "forbidden!" });
    }
    const currentStatus = String(order.status || "pending").toLowerCase();
    if (currentStatus !== "pending") {
      return res
        .status(400)
        .send({ message: "Only pending orders can be cancelled" });
    }
    const updated = await cancelOrderAtomically(order, order.status || "pending");
    if (!updated) {
      return res
        .status(409)
        .send({ message: "Order status changed, please refresh." });
    }
    return res.send({
      message: "Order cancelled successfully",
      modifiedCount: 1,
    });
  } catch (err) {
    console.error("Error cancelling order:", err);
    return res
      .status(500)
      .send({ message: "Server error while cancelling order" });
  }
});

// PATCH /orders/:id/status (admin)
app.patch("/orders/:id/status", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const id = req.params.id;
    const statusRaw = req.body?.status;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: "Invalid order ID" });
    }
    const target = String(statusRaw || "").trim().toLowerCase();
    if (!ORDER_STATUSES.includes(target)) {
      return res.status(400).send({ message: "Invalid status" });
    }
    const order = await orderCollection.findOne({ _id: new ObjectId(id) });
    if (!order) return res.status(404).send({ message: "Order not found" });
    const current = String(order.status || "pending").toLowerCase();
    if (current === target) {
      return res.send({ message: "Status updated", modifiedCount: 0 });
    }
    const allowedNext = STATUS_FLOW[current] || [];
    if (!allowedNext.includes(target)) {
      return res.status(400).send({
        message: `"${current}" থেকে "${target}" করা যাবে না।`,
      });
    }

    if (target === "cancelled") {
      const updated = await cancelOrderAtomically(order, order.status || "pending");
      if (!updated) {
        return res
          .status(409)
          .send({ message: "Order status changed, please refresh." });
      }
      return res.send({ message: "Status updated", modifiedCount: 1 });
    }

    const currentStatusFilter =
      order.status == null ? { $exists: false } : order.status;
    const updated = await orderCollection.findOneAndUpdate(
      { _id: new ObjectId(id), status: currentStatusFilter },
      { $set: { status: target, updatedAt: new Date() } },
      { returnDocument: "after" }
    );
    if (!updated) {
      return res
        .status(409)
        .send({ message: "Order status changed, please refresh." });
    }
    return res.send({ message: "Status updated", modifiedCount: 1 });
  } catch (err) {
    console.error("PATCH /orders/:id/status failed:", err);
    return res.status(500).send({ message: "Failed to update status" });
  }
});

// DELETE /orders/:id (admin)
app.delete("/orders/:id", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const id = req.params.id;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: "Invalid order ID" });
    }
    const order = await orderCollection.findOne({ _id: new ObjectId(id) });
    if (!order) return res.status(404).send({ message: "Order not found" });

    const result = await orderCollection.deleteOne({ _id: new ObjectId(id) });
    if (result.deletedCount === 0) {
      return res.status(404).send({ message: "Order not found" });
    }
    if (String(order.status || "pending").toLowerCase() !== "cancelled") {
      await restoreOrderInventory(order);
    }
    return res.send({
      message: "Order deleted",
      deletedCount: result.deletedCount,
    });
  } catch (err) {
    console.error("DELETE /orders/:id failed:", err);
    return res.status(500).send({ message: "Failed to delete order" });
  }
});

// ------------------------- reviews -------------------------
// POST /review
app.post("/review", verifyToken, async (req, res) => {
  try {
    const body = req.body || {};
    const orderIdRaw = String(body.orderId ?? "");
    if (!ObjectId.isValid(orderIdRaw)) {
      return res.status(400).send({ message: "Invalid order ID" });
    }
    const starsRaw = body.stars ?? body.rating;
    const stars = Number(starsRaw);
    if (!Number.isFinite(stars) || stars < 1 || stars > 5) {
      return res.status(400).send({ message: "রেটিং ১ থেকে ৫ এর মধ্যে দিন।" });
    }
    const text = String(body.text ?? "").trim().slice(0, 1000);
    const anonymous = Boolean(body.anonymous);

    const order = await orderCollection.findOne({
      _id: new ObjectId(orderIdRaw),
    });
    if (!order) return res.status(404).send({ message: "Order not found" });

    const ownerMatch =
      normalizeEmail(order.userEmail) === req.user.email ||
      normalizeEmail(order.shipping?.email) === req.user.email;
    if (!ownerMatch) {
      return res.status(403).send({ message: "forbidden!" });
    }
    const status = String(order.status || "").toLowerCase();
    if (!["delivered", "completed"].includes(status)) {
      return res
        .status(400)
        .send({ message: "ডেলিভারি সম্পন্ন হলে রিভিউ দেওয়া যাবে।" });
    }

    const claimed = await orderCollection.findOneAndUpdate(
      {
        _id: order._id,
        reviewed: { $ne: true },
        status: { $in: ["delivered", "completed"] },
      },
      { $set: { reviewed: true, reviewedAt: new Date(), updatedAt: new Date() } },
      { returnDocument: "after" }
    );
    if (!claimed) {
      return res
        .status(409)
        .send({ message: "এই অর্ডারের রিভিউ ইতিমধ্যে দেওয়া হয়েছে।" });
    }

    const dbUser = await userCollection.findOne(
      { email: req.user.email },
      { projection: { passwordHash: 0 } }
    );
    const name = anonymous
      ? "Anonymous"
      : String(body.name || dbUser?.name || "গ্রাহক").trim().slice(0, 80) ||
        "গ্রাহক";

    const reviewDoc = {
      orderId: new ObjectId(orderIdRaw),
      userEmail: req.user.email,
      userId: req.user.sub ? String(req.user.sub) : null,
      name,
      stars,
      rating: stars,
      text,
      anonymous,
      createdAt: new Date(),
    };

    try {
      const result = await reviewCollection.insertOne(reviewDoc);
      return res.send(result);
    } catch (insertErr) {
      await orderCollection.updateOne(
        { _id: order._id },
        { $set: { reviewed: false }, $unset: { reviewedAt: "" } }
      );
      throw insertErr;
    }
  } catch (err) {
    console.error("POST /review error:", err);
    return res.status(500).send({ message: "Failed to submit review." });
  }
});

// GET /reviews (public safe projection)
app.get("/reviews", async (req, res) => {
  try {
    const limitRaw = parseInt(req.query.limit, 10);
    const limit = Math.min(Math.max(Number.isFinite(limitRaw) ? limitRaw : 50, 1), 100);
    const reviews = await reviewCollection
      .find({})
      .project({
        _id: 1,
        name: 1,
        stars: 1,
        rating: 1,
        text: 1,
        anonymous: 1,
        createdAt: 1,
      })
      .sort({ createdAt: -1 })
      .limit(limit)
      .toArray();
    return res.send(reviews);
  } catch (err) {
    console.error("GET /reviews failed:", err);
    return res.status(500).send({ message: "Failed to fetch reviews" });
  }
});

// ------------------------- admin analytics -------------------------
app.get("/admin-stats", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const now = new Date();

    const start30d = new Date(now);
    start30d.setDate(start30d.getDate() - 29);
    start30d.setHours(0, 0, 0, 0);

    const start12m = new Date(now);
    start12m.setDate(1);
    start12m.setHours(0, 0, 0, 0);
    start12m.setMonth(start12m.getMonth() - 11);

    const NOT_CANCELLED = { status: { $ne: "cancelled" } };

    const [totalOrders, totalUsers, totalProducts] = await Promise.all([
      orderCollection.countDocuments({}),
      userCollection.countDocuments({}),
      productCollection.countDocuments({}),
    ]);

    const revenueAgg = await orderCollection
      .aggregate([
        { $match: NOT_CANCELLED },
        {
          $group: {
            _id: null,
            orderCount: { $sum: 1 },
            totalRevenue: { $sum: { $ifNull: ["$amounts.grandTotal", 0] } },
          },
        },
      ])
      .toArray();

    const revenueOrderCount = revenueAgg[0]?.orderCount || 0;
    const totalRevenue = revenueAgg[0]?.totalRevenue || 0;
    const avgOrderValue = revenueOrderCount
      ? totalRevenue / revenueOrderCount
      : 0;

    const statusBreakdown = await orderCollection
      .aggregate([
        { $group: { _id: { $toLower: { $ifNull: ["$status", "pending"] } }, count: { $sum: 1 } } },
        { $project: { _id: 0, status: "$_id", count: 1 } },
        { $sort: { count: -1 } },
      ])
      .toArray();

    const salesByDay = await orderCollection
      .aggregate([
        { $match: { ...NOT_CANCELLED, createdAt: { $gte: start30d } } },
        {
          $group: {
            _id: {
              y: { $year: "$createdAt" },
              m: { $month: "$createdAt" },
              d: { $dayOfMonth: "$createdAt" },
            },
            orders: { $sum: 1 },
            revenue: { $sum: { $ifNull: ["$amounts.grandTotal", 0] } },
          },
        },
        {
          $project: {
            _id: 0,
            date: {
              $dateFromParts: {
                year: "$_id.y",
                month: "$_id.m",
                day: "$_id.d",
              },
            },
            orders: 1,
            revenue: 1,
          },
        },
        { $sort: { date: 1 } },
      ])
      .toArray();

    const salesByMonth = await orderCollection
      .aggregate([
        { $match: { ...NOT_CANCELLED, createdAt: { $gte: start12m } } },
        {
          $group: {
            _id: {
              y: { $year: "$createdAt" },
              m: { $month: "$createdAt" },
            },
            orders: { $sum: 1 },
            revenue: { $sum: { $ifNull: ["$amounts.grandTotal", 0] } },
          },
        },
        {
          $project: {
            _id: 0,
            year: "$_id.y",
            month: "$_id.m",
            ym: {
              $concat: [
                { $toString: "$_id.y" },
                "-",
                {
                  $toString: {
                    $cond: [
                      { $lt: ["$_id.m", 10] },
                      { $concat: ["0", { $toString: "$_id.m" }] },
                      { $toString: "$_id.m" },
                    ],
                  },
                },
              ],
            },
            orders: 1,
            revenue: 1,
          },
        },
        { $sort: { year: 1, month: 1 } },
      ])
      .toArray();

    const topProducts = await orderCollection
      .aggregate([
        { $match: NOT_CANCELLED },
        { $unwind: "$items" },
        {
          $group: {
            _id: "$items.productId",
            qty: { $sum: { $ifNull: ["$items.qty", 0] } },
            revenue: {
              $sum: {
                $multiply: [
                  { $ifNull: ["$items.qty", 0] },
                  { $ifNull: ["$items.price", 0] },
                ],
              },
            },
          },
        },
        { $sort: { qty: -1 } },
        { $limit: 10 },
        {
          $lookup: {
            from: "products",
            localField: "_id",
            foreignField: "_id",
            as: "product",
          },
        },
        { $unwind: { path: "$product", preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 0,
            productId: "$_id",
            name: { $ifNull: ["$product.name", "Unknown"] },
            image: { $ifNull: ["$product.image", null] },
            category: { $ifNull: ["$product.category", null] },
            qty: 1,
            revenue: 1,
          },
        },
      ])
      .toArray();

    const topCustomers = await orderCollection
      .aggregate([
        { $match: NOT_CANCELLED },
        {
          $group: {
            _id: { $ifNull: ["$userEmail", "unknown@unknown"] },
            orders: { $sum: 1 },
            revenue: { $sum: { $ifNull: ["$amounts.grandTotal", 0] } },
          },
        },
        { $sort: { revenue: -1 } },
        { $limit: 10 },
      ])
      .toArray();

    return res.send({
      totals: {
        totalOrders,
        totalUsers,
        totalProducts,
        totalRevenue,
        avgOrderValue,
      },
      statusBreakdown,
      salesByDay,
      salesByMonth,
      topProducts,
      topCustomers,
      generatedAt: new Date(),
    });
  } catch (error) {
    console.error("Error /admin-stats:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
});

// ------------------------- inventory & sales report (admin) -------------------------
// PATCH /product/:id/stock — quick stock adjustment for one variant
app.patch("/product/:id/stock", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const id = req.params.id;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: "Invalid product ID" });
    }
    const label = String(req.body?.label ?? "").trim();
    const stock = Number(req.body?.stock);
    if (!label) return res.status(400).send({ message: "ভ্যারিয়েন্ট লেবেল দিন।" });
    if (!Number.isInteger(stock) || stock < 0) {
      return res
        .status(400)
        .send({ message: "স্টক ০ বা তার বেশি পূর্ণসংখ্যা হতে হবে।" });
    }

    const updated = await productCollection.findOneAndUpdate(
      { _id: new ObjectId(id), "variants.label": label },
      {
        $set: {
          "variants.$[v].stock": stock,
          updatedAt: new Date(),
        },
      },
      {
        arrayFilters: [{ "v.label": label }],
        returnDocument: "after",
      }
    );
    if (!updated) {
      return res
        .status(404)
        .send({ message: "পণ্য বা ভ্যারিয়েন্ট পাওয়া যায়নি।" });
    }
    const variants = (updated.variants || []).map((v) => ({
      label: v.label,
      unit: v.unit || null,
      price: Number(v.price) || 0,
      stock: Number(v.stock) || 0,
    }));
    const totalStock = variants.reduce((s, v) => s + v.stock, 0);
    const stockValue = variants.reduce((s, v) => s + v.price * v.stock, 0);
    return res.send({ ...updated, variants, totalStock, stockValue });
  } catch (err) {
    console.error("PATCH /product/:id/stock failed:", err);
    return res.status(500).send({ message: "স্টক আপডেট করা যায়নি।" });
  }
});

// GET /admin/inventory — stock overview + per-variant stock list
app.get("/admin/inventory", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const products = await productCollection
      .find({})
      .project({
        name: 1,
        image: 1,
        category: 1,
        brand: 1,
        status: 1,
        variants: 1,
        updatedAt: 1,
      })
      .toArray();

    const allItems = products.map((p) => {
      const variants = (p.variants || []).map((v) => ({
        label: String(v.label ?? ""),
        unit: v.unit || null,
        price: Number(v.price) || 0,
        stock: Number(v.stock) || 0,
      }));
      const totalStock = variants.reduce((s, v) => s + v.stock, 0);
      const stockValue = variants.reduce((s, v) => s + v.price * v.stock, 0);
      const minPrice = variants.length
        ? Math.min(...variants.map((v) => v.price))
        : 0;
      return { ...p, variants, totalStock, stockValue, minPrice };
    });

    const summary = {
      totalProducts: allItems.length,
      totalVariants: allItems.reduce((s, p) => s + p.variants.length, 0),
      totalUnits: allItems.reduce((s, p) => s + p.totalStock, 0),
      outOfStock: allItems.filter((p) => p.totalStock <= 0).length,
      lowStock: allItems.filter((p) => p.totalStock > 0 && p.totalStock <= 5)
        .length,
      stockValue: allItems.reduce((s, p) => s + p.stockValue, 0),
    };

    const { search = "", category, status, lowStock } = req.query;
    const term = String(search || "").trim().toLowerCase().slice(0, 80);
    let items = allItems.filter((p) => {
      if (category && p.category !== category) return false;
      if (status && String(p.status || "").toLowerCase() !== String(status).toLowerCase())
        return false;
      if (String(lowStock).toLowerCase() === "true") {
        if (!(p.totalStock > 0 && p.totalStock <= 5)) return false;
      }
      if (term) {
        const haystack = [
          p.name,
          p.category,
          p.brand,
          ...p.variants.map((v) => v.label),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      return true;
    });
    items = items.sort(
      (a, b) =>
        a.totalStock - b.totalStock ||
        String(a.name || "").localeCompare(String(b.name || ""))
    );

    return res.send({ summary, items, generatedAt: new Date() });
  } catch (err) {
    console.error("GET /admin/inventory failed:", err);
    return res.status(500).send({ message: "ইনভেন্টরি লোড করা যায়নি।" });
  }
});

// GET /admin/sales-report?from=YYYY-MM-DD&to=YYYY-MM-DD
app.get("/admin/sales-report", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const parseDateBoundary = (value, endOfDay) => {
      if (value === undefined || value === null || value === "") return null;
      const str = String(value).trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return undefined;
      const d = new Date(`${str}T00:00:00.000Z`);
      if (Number.isNaN(d.getTime())) return undefined;
      if (endOfDay) d.setUTCHours(23, 59, 59, 999);
      return d;
    };

    const fromDate = parseDateBoundary(req.query.from, false);
    const toDate = parseDateBoundary(req.query.to, true);
    if (fromDate === undefined || toDate === undefined) {
      return res
        .status(400)
        .send({ message: "তারিখ YYYY-MM-DD ফরম্যাটে দিন।" });
    }
    if (fromDate && toDate && fromDate > toDate) {
      return res
        .status(400)
        .send({ message: "শুরুর তারিখ শেষ তারিখের পরে হতে পারে না।" });
    }

    const dateMatch = {};
    if (fromDate || toDate) {
      dateMatch.createdAt = {};
      if (fromDate) dateMatch.createdAt.$gte = fromDate;
      if (toDate) dateMatch.createdAt.$lte = toDate;
    }
    const allMatch = { ...dateMatch };
    const nonCancelledMatch = { ...dateMatch, status: { $ne: "cancelled" } };
    const now = new Date();

    const start30d = new Date(now);
    start30d.setDate(start30d.getDate() - 29);
    start30d.setHours(0, 0, 0, 0);

    const start12m = new Date(now);
    start12m.setDate(1);
    start12m.setHours(0, 0, 0, 0);
    start12m.setMonth(start12m.getMonth() - 11);

    const [
      totalOrders,
      cancelledOrders,
      statusBreakdown,
      revenueAgg,
      itemsAgg,
      customersAgg,
    ] = await Promise.all([
      orderCollection.countDocuments(allMatch),
      orderCollection.countDocuments({
        ...dateMatch,
        status: { $regex: "^cancelled$", $options: "i" },
      }),
      orderCollection
        .aggregate([
          { $match: allMatch },
          {
            $group: {
              _id: { $toLower: { $ifNull: ["$status", "pending"] } },
              count: { $sum: 1 },
            },
          },
          { $project: { _id: 0, status: "$_id", count: 1 } },
          { $sort: { count: -1 } },
        ])
        .toArray(),
      orderCollection
        .aggregate([
          { $match: nonCancelledMatch },
          {
            $group: {
              _id: null,
              totalRevenue: { $sum: { $ifNull: ["$amounts.grandTotal", 0] } },
            },
          },
        ])
        .toArray(),
      orderCollection
        .aggregate([
          { $match: nonCancelledMatch },
          { $unwind: "$items" },
          {
            $group: {
              _id: null,
              totalItemsSold: { $sum: { $ifNull: ["$items.qty", 0] } },
            },
          },
        ])
        .toArray(),
      orderCollection
        .aggregate([
          { $match: nonCancelledMatch },
          {
            $group: {
              _id: {
                $ifNull: ["$userEmail", { $ifNull: ["$shipping.email", "guest"] }],
              },
            },
          },
          { $count: "count" },
        ])
        .toArray(),
    ]);

    const totalRevenue = revenueAgg[0]?.totalRevenue || 0;
    const totalItemsSold = itemsAgg[0]?.totalItemsSold || 0;
    const paidOrders = Math.max(0, totalOrders - cancelledOrders);
    const avgOrderValue = paidOrders ? totalRevenue / paidOrders : 0;
    const totalCustomers = customersAgg[0]?.count || 0;

    const dayMatch = fromDate || toDate
      ? nonCancelledMatch
      : { ...nonCancelledMatch, createdAt: { $gte: start30d } };
    const monthMatch = fromDate || toDate
      ? nonCancelledMatch
      : { ...nonCancelledMatch, createdAt: { $gte: start12m } };

    const [salesByDay, salesByMonth, topProducts, topCategories, topCustomers] =
      await Promise.all([
        orderCollection
          .aggregate([
            { $match: dayMatch },
            {
              $group: {
                _id: {
                  y: { $year: "$createdAt" },
                  m: { $month: "$createdAt" },
                  d: { $dayOfMonth: "$createdAt" },
                },
                orders: { $sum: 1 },
                revenue: { $sum: { $ifNull: ["$amounts.grandTotal", 0] } },
              },
            },
            {
              $project: {
                _id: 0,
                date: {
                  $dateFromParts: {
                    year: "$_id.y",
                    month: "$_id.m",
                    day: "$_id.d",
                  },
                },
                orders: 1,
                revenue: 1,
              },
            },
            { $sort: { date: 1 } },
          ])
          .toArray(),
        orderCollection
          .aggregate([
            { $match: monthMatch },
            {
              $group: {
                _id: {
                  y: { $year: "$createdAt" },
                  m: { $month: "$createdAt" },
                },
                orders: { $sum: 1 },
                revenue: { $sum: { $ifNull: ["$amounts.grandTotal", 0] } },
              },
            },
            {
              $project: {
                _id: 0,
                year: "$_id.y",
                month: "$_id.m",
                ym: {
                  $concat: [
                    { $toString: "$_id.y" },
                    "-",
                    {
                      $toString: {
                        $cond: [
                          { $lt: ["$_id.m", 10] },
                          { $concat: ["0", { $toString: "$_id.m" }] },
                          { $toString: "$_id.m" },
                        ],
                      },
                    },
                  ],
                },
                orders: 1,
                revenue: 1,
              },
            },
            { $sort: { year: 1, month: 1 } },
          ])
          .toArray(),
        orderCollection
          .aggregate([
            { $match: nonCancelledMatch },
            { $unwind: "$items" },
            {
              $group: {
                _id: "$items.productId",
                qty: { $sum: { $ifNull: ["$items.qty", 0] } },
                revenue: {
                  $sum: {
                    $multiply: [
                      { $ifNull: ["$items.qty", 0] },
                      { $ifNull: ["$items.price", 0] },
                    ],
                  },
                },
              },
            },
            { $sort: { revenue: -1, qty: -1 } },
            { $limit: 10 },
            {
              $lookup: {
                from: "products",
                localField: "_id",
                foreignField: "_id",
                as: "product",
              },
            },
            { $unwind: { path: "$product", preserveNullAndEmptyArrays: true } },
            {
              $project: {
                _id: 0,
                productId: "$_id",
                name: { $ifNull: ["$product.name", "Unknown"] },
                image: { $ifNull: ["$product.image", null] },
                category: { $ifNull: ["$product.category", null] },
                qty: 1,
                revenue: 1,
              },
            },
          ])
          .toArray(),
        orderCollection
          .aggregate([
            { $match: nonCancelledMatch },
            { $unwind: "$items" },
            {
              $lookup: {
                from: "products",
                localField: "items.productId",
                foreignField: "_id",
                as: "product",
              },
            },
            { $unwind: { path: "$product", preserveNullAndEmptyArrays: true } },
            {
              $group: {
                _id: { $ifNull: ["$product.category", "other"] },
                qty: { $sum: { $ifNull: ["$items.qty", 0] } },
                revenue: {
                  $sum: {
                    $multiply: [
                      { $ifNull: ["$items.qty", 0] },
                      { $ifNull: ["$items.price", 0] },
                    ],
                  },
                },
              },
            },
            { $project: { _id: 0, category: "$_id", qty: 1, revenue: 1 } },
            { $sort: { revenue: -1 } },
          ])
          .toArray(),
        orderCollection
          .aggregate([
            { $match: nonCancelledMatch },
            {
              $group: {
                _id: {
                  $ifNull: [
                    "$userEmail",
                    { $ifNull: ["$shipping.email", "guest"] },
                  ],
                },
                orders: { $sum: 1 },
                revenue: { $sum: { $ifNull: ["$amounts.grandTotal", 0] } },
              },
            },
            { $sort: { revenue: -1 } },
            { $limit: 10 },
          ])
          .toArray(),
      ]);

    return res.send({
      range: {
        from: req.query.from ? String(req.query.from) : null,
        to: req.query.to ? String(req.query.to) : null,
      },
      summary: {
        totalOrders,
        paidOrders,
        cancelledOrders,
        totalRevenue,
        totalItemsSold,
        avgOrderValue,
        totalCustomers,
      },
      statusBreakdown,
      salesByDay,
      salesByMonth,
      topProducts,
      topCategories,
      topCustomers,
      generatedAt: new Date(),
    });
  } catch (error) {
    console.error("GET /admin/sales-report failed:", error);
    return res.status(500).json({ message: "সেলস রিপোর্ট লোড করা যায়নি।" });
  }
});

// ------------------------- settings -------------------------
app.get("/settings", async (req, res) => {
  try {
    const settings = await getBrandingSettings();
    return res.send({ settings });
  } catch (err) {
    console.error("GET /settings failed:", err);
    return res.status(500).json({ message: "সেটিংস লোড করা যায়নি।" });
  }
});

app.put("/settings", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const updates = normalizeBrandingUpdates(req.body);
    const now = new Date();
    const saved = await settingsCollection.findOneAndUpdate(
      { key: "branding" },
      {
        $set: {
          ...updates,
          key: "branding",
          updatedAt: now,
          updatedBy: req.user.email,
        },
      },
      { upsert: true, returnDocument: "after" }
    );
    const settings = await getBrandingSettings();
    return res.send({
      settings,
      updatedAt: saved?.updatedAt || now,
    });
  } catch (err) {
    if (err?.status === 400) {
      return res.status(400).json({ message: err.message });
    }
    console.error("PUT /settings failed:", err);
    return res.status(500).json({ message: "সেটিংস সংরক্ষণ করা যায়নি।" });
  }
});

// ------------------------- misc & error handling -------------------------
app.get("/health", (req, res) => {
  res.json({ ok: true, service: "aadi-swad-api", time: new Date().toISOString() });
});

app.get("/", (req, res) => {
  res.send("Hello from Aadi Swad Server..");
});

app.use((req, res) => {
  res.status(404).json({ message: "Not found" });
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err?.status || 500;
  if (status >= 500) console.error("Unhandled API error:", err);
  return res.status(status).json({
    message:
      status >= 500
        ? "Internal Server Error"
        : err?.message || "Request failed",
  });
});

module.exports = app;

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Aadi Swad is running on port ${port}`);
  });
}
