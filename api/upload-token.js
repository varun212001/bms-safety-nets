const { handleUpload } = require("@vercel/blob/client");
const { requireAuth } = require("../lib/auth");
const { httpError, send, readJson } = require("../lib/http");

const MAX_UPLOAD_BYTES = 200 * 1024 * 1024;
const ALLOWED_TYPES = [
  "image/jpeg", "image/png", "image/webp", "image/gif",
  "video/mp4", "video/webm", "video/quicktime",
];

// Issues a short-lived client token so the browser uploads straight to Blob.
// This bypasses the 4.5 MB request limit of Vercel functions.
module.exports = async (req, res) => {
  try {
    if (req.method !== "POST") throw httpError(405, "Method not allowed.");
    requireAuth(req);

    const body = await readJson(req);
    const result = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        requireAuth(req);
        if (!pathname.startsWith("uploads/")) throw new Error("Invalid upload path.");
        return {
          allowedContentTypes: ALLOWED_TYPES,
          maximumSizeInBytes: MAX_UPLOAD_BYTES,
          addRandomSuffix: true,
        };
      },
    });
    send(res, 200, result);
  } catch (err) {
    send(res, err.status || 400, { error: err.message || "Upload failed." });
  }
};
