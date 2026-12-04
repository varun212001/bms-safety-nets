const MAX_JSON_BYTES = 2 * 1024 * 1024;

function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

function sendError(res, err) {
  if (!err.status) console.error(err);
  send(res, err.status || 500, { error: err.status ? err.message : "Server error." });
}

function parseJson(text) {
  try {
    return JSON.parse(text || "null");
  } catch {
    throw httpError(400, "The request is not valid JSON.");
  }
}

// Vercel parses JSON bodies before calling the function, so req.body is usually
// already set. The local server (server.js) has to read the stream itself.
async function readJson(req) {
  if (req.body !== undefined && req.body !== null) {
    return typeof req.body === "string" ? parseJson(req.body) : req.body;
  }

  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_JSON_BYTES) throw httpError(413, "The request is too large.");
    chunks.push(chunk);
  }
  return parseJson(Buffer.concat(chunks).toString("utf8"));
}

module.exports = { httpError, send, sendError, readJson };
