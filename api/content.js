const { readContent, writeContent, isValidContent } = require("../lib/store");
const { requireAuth } = require("../lib/auth");
const { httpError, send, sendError, readJson } = require("../lib/http");

module.exports = async (req, res) => {
  try {
    if (req.method === "GET") {
      const json = await readContent();
      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.setHeader("Cache-Control", "no-store");
      return res.end(json);
    }

    if (req.method === "PUT") {
      requireAuth(req);
      const content = await readJson(req);
      if (!isValidContent(content)) throw httpError(400, "The content is missing required sections.");
      await writeContent(content);
      return send(res, 200, { ok: true });
    }

    throw httpError(405, "Method not allowed.");
  } catch (err) {
    sendError(res, err);
  }
};
