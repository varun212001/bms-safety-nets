const { passwordMatches, createToken } = require("../lib/auth");
const { httpError, send, sendError, readJson } = require("../lib/http");

module.exports = async (req, res) => {
  try {
    if (req.method !== "POST") throw httpError(405, "Method not allowed.");
    const body = await readJson(req);
    if (!passwordMatches(body && body.password)) throw httpError(401, "Incorrect password.");
    send(res, 200, { token: createToken() });
  } catch (err) {
    sendError(res, err);
  }
};
