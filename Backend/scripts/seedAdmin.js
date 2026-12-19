/**
 * Super admin bootstrap helper.
 *
 * Creates or promotes a user document with role "admin" directly in MongoDB.
 * Passwords are stored as bcrypt hashes (login is handled by POST /auth/login;
 * no Firebase Auth is used anymore).
 *
 * Usage (from the Backend folder):
 *   SUPER_ADMIN_PASSWORD=strong-password node scripts/seedAdmin.js <email> [name]
 *   node scripts/seedAdmin.js <email> [name] <password>
 *
 * Env overrides: MONGODB_URI, DB_NAME (default AadiSwadDB), SUPER_ADMIN_EMAIL,
 * SUPER_ADMIN_PASSWORD, SUPER_ADMIN_NAME.
 */
require("dotenv").config({
  path: require("path").join(__dirname, "..", ".env"),
});
const { MongoClient, ServerApiVersion } = require("mongodb");
const bcrypt = require("bcryptjs");

const email = String(
  process.argv[2] || process.env.SUPER_ADMIN_EMAIL || ""
)
  .trim()
  .toLowerCase();
const name = String(
  process.argv[3] || process.env.SUPER_ADMIN_NAME || "Super Admin"
).trim();
const password = String(
  process.argv[4] || process.env.SUPER_ADMIN_PASSWORD || ""
);

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("Usage: node scripts/seedAdmin.js <email> [name] [password]");
  console.error("Provide a valid email address (or SUPER_ADMIN_EMAIL env).");
  process.exit(1);
}
if (!password || password.length < 6) {
  console.error("A password (min 6 chars) is required via SUPER_ADMIN_PASSWORD or 3rd arg.");
  process.exit(1);
}
if (!process.env.MONGODB_URI && (!process.env.DB_USER || !process.env.DB_PASS)) {
  console.error("Missing DB_USER/DB_PASS (or MONGODB_URI) in environment.");
  process.exit(1);
}

const uri =
  process.env.MONGODB_URI ||
  `mongodb+srv://${encodeURIComponent(process.env.DB_USER)}:${encodeURIComponent(
    process.env.DB_PASS
  )}@cluster0.i53p4.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;
const dbName = process.env.DB_NAME || "AadiSwadDB";

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

(async () => {
  try {
    await client.connect();
    const users = client.db(dbName).collection("users");
    const passwordHash = await bcrypt.hash(password, 10);
    const now = new Date();

    const existing = await users.findOne({ email });
    if (existing) {
      await users.updateOne(
        { _id: existing._id },
        {
          $set: {
            email,
            name: existing.name || name,
            role: "admin",
            passwordHash,
            updatedAt: now,
          },
          $setOnInsert: {
            image: "",
            phone: "",
            address: "",
            timeStamp: Date.now(),
            createdAt: now,
          },
        }
      );
      console.log(`Existing user "${email}" promoted to super admin (role=admin).`);
    } else {
      await users.insertOne({
        email,
        name,
        image: "",
        phone: "",
        address: "",
        role: "admin",
        passwordHash,
        timeStamp: Date.now(),
        createdAt: now,
        updatedAt: now,
      });
      console.log(`Created super admin "${email}" (${name}) with role=admin.`);
    }

    const check = await users.findOne(
      { email },
      { projection: { email: 1, name: 1, role: 1, passwordHash: 1 } }
    );
    console.log("Verified in DB:", {
      email: check?.email,
      name: check?.name,
      role: check?.role,
      hasPasswordHash: Boolean(check?.passwordHash),
    });
  } catch (err) {
    console.error("seedAdmin failed:", err.message);
    process.exitCode = 1;
  } finally {
    await client.close();
  }
})();
