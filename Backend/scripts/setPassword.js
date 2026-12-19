/**
 * Set a user's password directly in MongoDB (bcrypt hash).
 *
 * Useful for legacy Firebase-era users who have no `passwordHash` yet, or to
 * set a temporary password for an existing account.
 *
 * Usage (from the Backend folder):
 *   node scripts/setPassword.js <email> <password>
 *
 * Env overrides: MONGODB_URI, DB_NAME (default AadiSwadDB).
 */
require("dotenv").config({
  path: require("path").join(__dirname, "..", ".env"),
});
const { MongoClient, ServerApiVersion } = require("mongodb");
const bcrypt = require("bcryptjs");

const email = String(process.argv[2] || "")
  .trim()
  .toLowerCase();
const password = String(process.argv[3] || "");

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("Usage: node scripts/setPassword.js <email> <password>");
  process.exit(1);
}
if (password.length < 6 || password.length > 72) {
  console.error("Password must be 6–72 characters.");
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

    const existing = await users.findOne({ email });
    if (!existing) {
      console.error(`No user found with email "${email}" in ${dbName}.users`);
      process.exitCode = 1;
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await users.updateOne(
      { _id: existing._id },
      { $set: { passwordHash, updatedAt: new Date() } }
    );
    console.log(
      `Password updated for "${email}" (role: ${existing.role || "user"}).`
    );
  } catch (err) {
    console.error("setPassword failed:", err.message);
    process.exitCode = 1;
  } finally {
    await client.close();
  }
})();
