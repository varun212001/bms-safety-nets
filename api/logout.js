const { httpError, send, sendError } = require("../lib/http");

// Tokens are stateless, so the browser simply discards its token.
module.exports = async (req, res) => {
  try {
    if (req.method !== "POST") throw httpError(405, "Method not allowed.");
    send(res, 200, { ok: true });
  } catch (err) {
    sendError(res, err);
  }
};
