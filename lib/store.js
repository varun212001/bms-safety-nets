const fs = require("fs");
const path = require("path");

const SEED_FILE = path.join(__dirname, "..", "data", "content.json");
const CONTENT_PREFIX = "site/content-";
const REQUIRED_SECTIONS = [
  "brand", "hero", "services", "process", "projects", "about", "testimonials", "contact",
];

// On Vercel the filesystem is read-only, so content always lives in Blob.
// Locally, without a token, content is read and written to data/content.json.
const useBlob = Boolean(process.env.VERCEL || process.env.BLOB_READ_WRITE_TOKEN);

// Each save writes a new, uniquely named blob, so CDN caching can never serve stale content.
// Older versions are deleted after the new one is written.
// Loaded on first use, so local mode works before the package is installed.
const blobSdk = () => require("@vercel/blob");

async function listVersions() {
  const { blobs } = await blobSdk().list({ prefix: CONTENT_PREFIX, limit: 1000 });
  return blobs;
}

async function readContent() {
  if (!useBlob) return fs.promises.readFile(SEED_FILE, "utf8");

  const versions = await listVersions();
  if (!versions.length) return fs.promises.readFile(SEED_FILE, "utf8");

  const latest = versions.reduce((a, b) => (a.pathname > b.pathname ? a : b));
  const res = await fetch(latest.url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Could not read stored content (${res.status}).`);
  return res.text();
}

async function writeContent(content) {
  const json = JSON.stringify(content, null, 2);

  if (!useBlob) {
    const tmp = `${SEED_FILE}.tmp`;
    await fs.promises.writeFile(tmp, json, "utf8");
    await fs.promises.rename(tmp, SEED_FILE);
    return;
  }

  const pathname = `${CONTENT_PREFIX}${String(Date.now()).padStart(13, "0")}.json`;
  await blobSdk().put(pathname, json, {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    cacheControlMaxAge: 60,
  });

  const old = (await listVersions()).filter((blob) => blob.pathname !== pathname).map((blob) => blob.url);
  if (old.length) await blobSdk().del(old);
}

function isValidContent(content) {
  return Boolean(content && typeof content === "object" &&
    REQUIRED_SECTIONS.every((key) => content[key] && typeof content[key] === "object"));
}

module.exports = { readContent, writeContent, isValidContent };
