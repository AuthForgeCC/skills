// A local stand-in for the AuthForge SDK runtime (/auth/validate,
// /auth/heartbeat, /auth/renew), for testing an integration without the
// production service. Responses are shaped and signed the way the Node.js
// SDK's own tests mock the server (authforge.test.mjs, withMockAuthForge):
// payload = base64(JSON), signature = Ed25519 over the base64 text's bytes.
//
//   node stub-server.mjs --keys keys.json [--port 8787] [--log requests.jsonl]
//
// keys.json is made on first run: a test Ed25519 key pair, a test app ID and
// app secret. Nothing here is a production credential.
//
// What each license key gets from /auth/validate:
//   GOOD-TEST-KEY0-0001  a session signed with the app's test key
//   REVO-KEDT-EST0-0002  {status: "failed", error: "revoked"} (HTTP 403)
//   FORG-EDSI-GNAT-0003  a session signed with a different key (a forger's)
//   TAMP-ERED-PAYL-0004  a correctly signed session whose payload is then
//                        changed (licenseVariables.tier = "pro")
//   anything else        {status: "failed", error: "invalid_key"} (HTTP 403)
// A wrong appId or appSecret gets {status: "failed", error: "invalid_app"}.
import { generateKeyPairSync, createPrivateKey, sign, randomUUID, randomBytes } from "node:crypto";
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import http from "node:http";

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
};
const port = Number(arg("port", "8787"));
const keysPath = arg("keys", "keys.json");
const logPath = arg("log", null);

function makeKeys() {
  const pair = () => {
    const { publicKey, privateKey } = generateKeyPairSync("ed25519");
    return {
      publicKey: Buffer.from(publicKey.export({ format: "jwk" }).x, "base64url").toString("base64"),
      privateKeyPem: privateKey.export({ format: "pem", type: "pkcs8" }),
    };
  };
  return { appId: randomUUID(), appSecret: `test-secret-${randomBytes(12).toString("hex")}`, app: pair(), forger: pair() };
}

if (!existsSync(keysPath)) {
  writeFileSync(keysPath, JSON.stringify(makeKeys(), null, 2));
}
const keys = JSON.parse(readFileSync(keysPath, "utf8"));
const appKey = createPrivateKey(keys.app.privateKeyPem);
const forgerKey = createPrivateKey(keys.forger.privateKeyPem);

const LICENSES = {
  "GOOD-TEST-KEY0-0001": "good",
  "REVO-KEDT-EST0-0002": "revoked",
  "FORG-EDSI-GNAT-0003": "forged",
  "TAMP-ERED-PAYL-0004": "tampered",
};

let issued = 0;
function session(body, licenseKey) {
  issued += 1;
  const expiresIn = Math.floor(Date.now() / 1000) + 24 * 3600;
  const claims = { appId: body.appId, licenseKey, hwid: body.hwid, exp: expiresIn };
  return {
    sessionToken: `${Buffer.from(JSON.stringify(claims), "utf8").toString("base64url")}.stub-mac`,
    timestamp: new Date().toISOString(),
    expiresIn,
    sessionExpiresAt: new Date(expiresIn * 1000).toISOString(),
    requestId: `stub-${issued}`,
    licenseExpiresAt: null,
    maxHwidSlots: 1,
    hwidCount: 1,
  };
}

function signed(payloadObject, key = appKey, edit = null) {
  const payload = Buffer.from(JSON.stringify(payloadObject), "utf8").toString("base64");
  const signature = sign(null, Buffer.from(payload, "utf8"), key).toString("base64");
  const sent = edit ? Buffer.from(JSON.stringify(edit(payloadObject)), "utf8").toString("base64") : payload;
  return [200, { status: "success", payload: sent, signature, keyId: "stub-key-1" }];
}

const failed = (code, status = 403) => [status, { status: "failed", error: code }];

function validate(body) {
  if (body.appId !== keys.appId || body.appSecret !== keys.appSecret) return ["invalid_app", failed("invalid_app")];
  const kind = LICENSES[body.licenseKey];
  if (!kind) return ["invalid_key", failed("invalid_key")];
  if (kind === "revoked") return [kind, failed("revoked")];
  const payload = {
    ...session(body, body.licenseKey),
    nonce: body.nonce,
    hwid: body.hwid,
    licenseKey: body.licenseKey,
    appVariables: { channel: "stable" },
    licenseVariables: { tier: "basic" },
  };
  if (kind === "forged") return [kind, signed(payload, forgerKey)];
  if (kind === "tampered") {
    return [kind, signed(payload, appKey, (p) => ({ ...p, licenseVariables: { tier: "pro" } }))];
  }
  return [kind, signed(payload)];
}

function heartbeat(body) {
  let claims;
  try {
    claims = JSON.parse(Buffer.from(String(body.sessionToken).split(".")[0], "base64url").toString("utf8"));
  } catch {
    return ["bad_token", failed("session_expired")];
  }
  if (claims.appId !== keys.appId) return ["invalid_app", failed("invalid_app")];
  return ["ok", signed({ ...session(body, claims.licenseKey), nonce: body.nonce, hwid: claims.hwid, licenseKey: claims.licenseKey })];
}

const server = http.createServer((req, res) => {
  let raw = "";
  req.on("data", (chunk) => (raw += chunk));
  req.on("end", () => {
    let body = {};
    try {
      body = raw ? JSON.parse(raw) : {};
    } catch {
      body = {};
    }
    const path = (req.url || "").split("?")[0];
    let outcome;
    let answer;
    if (req.method !== "POST") [outcome, answer] = ["method", failed("bad_request", 405)];
    else if (path === "/auth/validate" || path === "/auth/renew") [outcome, answer] = validate(body);
    else if (path === "/auth/heartbeat") [outcome, answer] = heartbeat(body);
    else [outcome, answer] = ["not_found", failed("not_found", 404)];
    const entry = {
      at: new Date().toISOString(),
      method: req.method,
      path,
      appIdMatches: body.appId === keys.appId,
      appSecretMatches: body.appSecret === keys.appSecret,
      licenseKey: body.licenseKey ?? null,
      hwid: body.hwid ?? null,
      hasNonce: typeof body.nonce === "string" && body.nonce.length > 0,
      outcome,
      httpStatus: answer[0],
    };
    if (logPath) appendFileSync(logPath, JSON.stringify(entry) + "\n");
    console.log(JSON.stringify(entry));
    res.writeHead(answer[0], { "Content-Type": "application/json" });
    res.end(JSON.stringify(answer[1]));
  });
});

server.listen(port, "127.0.0.1", () => {
  console.log(`stub listening on http://127.0.0.1:${port} appId=${keys.appId} publicKey=${keys.app.publicKey}`);
});
