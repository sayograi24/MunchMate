import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createHmac, randomBytes } from "node:crypto";
import { once } from "node:events";
import { mkdtempSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import bcrypt from "bcryptjs";
import Database from "better-sqlite3";

const fixture = mkdtempSync(join(tmpdir(), "grab24-security-"));
const origin = "https://grab24.example";
Object.assign(process.env, {
  APP_ORIGIN: origin,
  BIND_HOST: "127.0.0.1",
  DB_PATH: join(fixture, "security.db"),
  NODE_ENV: "production",
  JWT_SECRET: randomBytes(32).toString("hex"),
  ADMIN_MFA_KEY: randomBytes(32).toString("hex"),
  SMTP_USER: "mail@example.test",
  SMTP_PASS: "",
  FONEPAY_MERCHANT_CODE: "",
});

const migrated = spawnSync(process.execPath, ["--import", "tsx", "src/database/migrate.ts"], { encoding: "utf8" });
assert.equal(migrated.status, 0, migrated.stderr);

const { db } = await import("../database/connection.js");
const { enrollAdminMfa, matchingMfaStep } = await import("../services/admin-mfa.service.js");
assert.equal(matchingMfaStep(Buffer.from("12345678901234567890"), "287082", 59_000), 1);
const password = randomBytes(24).toString("hex");
const hash = await bcrypt.hash(password, 12);
db.exec("INSERT OR IGNORE INTO roles(name) VALUES ('Admin'), ('Customer')");
const admin = db.prepare(`INSERT INTO users(role_id,name,email,password_hash)
  VALUES ((SELECT id FROM roles WHERE name='Admin'),'Fixture admin','admin@example.test',?)`).run(hash);
for (const name of ["owner", "other"]) {
  const customer = db.prepare("INSERT INTO customers(customer_type,name,phone) VALUES ('individual',?,'0000000000')").run(name);
  db.prepare(`INSERT INTO users(role_id,name,email,password_hash,customer_id)
    VALUES ((SELECT id FROM roles WHERE name='Customer'),?,?,?,?)`).run(name, `${name}@example.test`, hash, customer.lastInsertRowid);
  if (name === "other") continue;
  const enquiry = db.prepare("INSERT INTO enquiries(customer_id,enquiry_number) VALUES (?,'E-1')").run(customer.lastInsertRowid);
  const quote = db.prepare(`INSERT INTO quotations(enquiry_id,quotation_number,version_number,status,subtotal_paisa,total_amount_paisa,created_by)
    VALUES (?,'Q-1',1,'accepted',100,100,?)`).run(enquiry.lastInsertRowid, admin.lastInsertRowid);
  const order = db.prepare(`INSERT INTO orders(customer_id,quotation_id,order_number,subtotal_paisa,total_amount_paisa)
    VALUES (?,?,'O-1',100,100)`).run(customer.lastInsertRowid, quote.lastInsertRowid);
  db.prepare(`INSERT INTO payments(order_id,provider,amount_paisa,provider_reference,qr_message,qr_status)
    VALUES (?,'fonepay',100,'fixture-reference','fixture-qr','created')`).run(order.lastInsertRowid);
}

const portFinder = createServer().listen(0, "127.0.0.1");
await once(portFinder, "listening");
const address = portFinder.address();
assert.ok(address && typeof address !== "string");
const port = address.port;
await new Promise<void>((resolve) => portFinder.close(() => resolve()));
const child = spawn(process.execPath, ["--import", "tsx", "src/server.ts"], {
  env: { ...process.env, PORT: String(port) },
  stdio: ["ignore", "ignore", "pipe"],
  windowsHide: true,
});
const childExited = once(child, "exit");
let stderr = "";
child.stderr.on("data", (chunk: Buffer) => { stderr += chunk.toString(); });

function request(path: string, options: { cookie?: string; body?: object; origin?: string } = {}) {
  return fetch(`http://127.0.0.1:${port}/api${path}`, {
    method: options.body ? "POST" : "GET",
    headers: {
      Origin: options.origin ?? origin,
      ...(options.cookie ? { Cookie: options.cookie } : {}),
      ...(options.body ? { "Content-Type": "application/json" } : {}),
    },
    body: options.body && JSON.stringify(options.body),
    signal: AbortSignal.timeout(4000),
  });
}

function cookieFrom(response: Response) {
  const cookie = response.headers.get("set-cookie");
  assert.ok(cookie && cookie.includes("HttpOnly") && cookie.includes("Secure") && cookie.includes("SameSite=Lax"));
  return cookie.split(";", 1)[0]!;
}

function login(account: string, code?: string, portal: "admin" | "customer" = account === "admin" ? "admin" : "customer") {
  return request("/auth/login", { body: { email: `${account}@example.test`, password, code, portal } });
}

try {
  let ready = false;
  let healthResult = "no response";
  for (let attempt = 0; attempt < 180 && child.exitCode === null; attempt++) {
    const health = await request("/health").catch((error: Error) => {
      healthResult = `${error.message} ${String(error.cause ?? "")}`;
      return null;
    });
    if (health?.ok) { ready = true; break; }
    if (health) healthResult = `HTTP ${health.status}`;
    await delay(150);
  }
  assert.ok(ready, `Health check: ${healthResult}. Server exit: ${child.exitCode}. ${stderr}`);
  assert.equal((await request("/auth/me")).status, 401);
  for (const [account, portal] of [["owner", "admin"], ["admin", "customer"]] as const) {
    const rejected = await login(account, undefined, portal);
    assert.equal(rejected.status, 401);
    assert.equal(rejected.headers.get("set-cookie"), null);
  }
  assert.equal((await login("admin")).status, 403);

  const owner = cookieFrom(await login("owner"));
  const other = cookieFrom(await login("other"));
  const secondOwnerSession = cookieFrom(await login("owner"));
  assert.notEqual(secondOwnerSession, owner);
  for (const path of ["/orders/my/1", "/quotations/my/1"]) {
    assert.equal((await request(path, { cookie: owner })).status, 200, path);
    assert.equal((await request(path, { cookie: other })).status, 404, path);
  }
  assert.equal((await request("/payments/admin", { cookie: owner })).status, 403);
  for (const path of ["/payments/1/qr", "/payments/my"]) {
    assert.equal((await request(path, { cookie: owner })).status, 404, path);
  }
  for (const path of ["/payments/orders/1/fonepay", "/payments/1/check-status", "/payments/orders/1/initiate"]) {
    assert.equal((await request(path, { cookie: owner, body: {} })).status, 404, path);
  }
  assert.equal(db.prepare("SELECT COUNT(*) FROM payments").pluck().get(), 1);
  assert.equal((await request("/payments/1/simulate", { cookie: owner, body: {} })).status, 404);
  assert.equal((await request("/auth/logout", { cookie: owner, body: {}, origin: "https://other.example" })).status, 403);
  for (const [path, limit] of [["/contact", 4], ["/enquiries", 8]] as const) {
    for (let i = 0; i < limit; i++) {
      assert.equal((await request(path, { cookie: owner, body: {} })).status, 400);
    }
    assert.equal((await request(path, { cookie: owner, body: {} })).status, 429);
    assert.equal((await request(path, { cookie: other, body: {} })).status, 400);
  }
  assert.equal((await request("/auth/logout", { cookie: owner, body: {} })).status, 200);
  assert.equal((await request("/auth/me", { cookie: owner })).status, 401);
  assert.equal((await request("/auth/me", { cookie: secondOwnerSession })).status, 200);

  const secret = randomBytes(20);
  enrollAdminMfa(Number(admin.lastInsertRowid), secret, -1);
  const challenge = await login("admin");
  assert.equal(challenge.status, 401);
  assert.equal((await challenge.json()).code, "ADMIN_MFA_REQUIRED");
  assert.equal(challenge.headers.get("set-cookie"), null);
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const digest = createHmac("sha1", secret).update(counter).digest();
  const code = String((digest.readUInt32BE(digest[digest.length - 1]! & 15) & 0x7fffffff) % 1_000_000).padStart(6, "0");
  const adminCookie = cookieFrom(await login("admin", code));
  assert.equal((await request("/payments/admin", { cookie: adminCookie })).status, 200);
  assert.equal((await login("admin", code)).status, 401);

  const mfaBefore = db.prepare("SELECT * FROM admin_mfa WHERE user_id = ?").get(admin.lastInsertRowid);
  const newPassword = randomBytes(24).toString("hex");
  const reset = spawnSync(process.execPath, ["--import", "tsx", "src/scripts/reset-admin-password.ts", "admin@example.test"], {
    input: newPassword, encoding: "utf8",
  });
  assert.equal(reset.status, 0, reset.stderr);
  const updated = db.prepare("SELECT password_hash FROM users WHERE id = ?").get(admin.lastInsertRowid) as { password_hash: string };
  assert.equal(await bcrypt.compare(newPassword, updated.password_hash), true);
  assert.equal(await bcrypt.compare(password, updated.password_hash), false);
  assert.deepEqual(db.prepare("SELECT * FROM admin_mfa WHERE user_id = ?").get(admin.lastInsertRowid), mfaBefore);
  assert.equal((await request("/auth/me", { cookie: adminCookie })).status, 401);
  assert.equal((await request("/auth/me", { cookie: secondOwnerSession })).status, 200);

  const backupPath = join(fixture, "restored.db");
  await db.backup(backupPath);
  const restored = new Database(backupPath, { readonly: true });
  try {
    assert.equal(restored.pragma("integrity_check", { simple: true }), "ok");
    assert.deepEqual(restored.pragma("foreign_key_check"), []);
    assert.equal(restored.prepare("SELECT COUNT(*) AS total FROM users").pluck().get(), 3);
  } finally {
    restored.close();
  }
  console.log("PASS: record isolation, server-side logout, origin checks, submission limits, portal role isolation, admin MFA, admin password reset, disabled online checkout, and SQLite backup restore.");
} finally {
  child.kill();
  await childExited;
  db.close();
}
