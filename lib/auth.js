const crypto = require("crypto");
const { httpError } = require("./http");

const SESSION_MS = 12 * 60 * 60 * 1000;

// Tokens are stateless (HMAC-signed with an expiry), so any serverless instance can verify them.
function signingKey() {
  return process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || "bms-local-dev-secret";
}

function sign(value) {
  return crypto.createHmac("sha256", signingKey()).update(value).digest("hex");
}

function passwordMatches(input) {
  // On Vercel the default password must never be used.
  const expected = process.env.ADMIN_PASSWORD || (process.env.VERCEL ? null : "admin123");
  if (!expected) throw httpError(500, "ADMIN_PASSWORD is not set on the server.");

  const a = Buffer.from(String(input ?? ""));
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function createToken() {
  const expires = String(Date.now() + SESSION_MS);
  return `${expires}.${sign(expires)}`;
}

function isValidToken(token) {
  const [expires, signature] = String(token || "").split(".");
  if (!expires || !signature) return false;

  const a = Buffer.from(signature);
  const b = Buffer.from(sign(expires));
  return a.length === b.length && crypto.timingSafeEqual(a, b) && Number(expires) > Date.now();
}

function requireAuth(req) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!isValidToken(token)) throw httpError(401, "Please log in to the admin console.");
}

module.exports = { passwordMatches, createToken, requireAuth };
