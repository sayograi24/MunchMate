import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { mock } from "node:test";
import Database from "better-sqlite3";
import nodemailer from "nodemailer";
import express from "express";
import { once } from "node:events";

const dir = mkdtempSync(join(tmpdir(), "grab24-ops-"));
Object.assign(process.env, {
  APP_ORIGIN: "https://grab24.example",
  NODE_ENV: "test", DB_PATH: join(dir, "fixture.db"), GRAB24_BACKUP_DIR: dir,
  JWT_SECRET: randomBytes(32).toString("hex"), SMTP_HOST: "localhost",
  SMTP_USER: "sender@example.test", SMTP_PASS: "fixture", CONTACT_NOTIFICATION_EMAIL: "admin@example.test",
});
const migration = spawnSync(process.execPath, ["--import", "tsx", "src/database/migrate.ts"], { encoding: "utf8" });
assert.equal(migration.status, 0, migration.stderr);
const { db } = await import("../database/connection.js");
const { sendContactNotification } = await import("../services/email.service.js");
const { deliverQueuedEnquiryEmails } = await import("../services/enquiry-email-queue.js");
type Message = { to: string; replyTo?: string; subject: string; text: string };
const messages: Message[] = [];
let fail = true;
mock.method(nodemailer, "createTransport", () => ({
  async sendMail(message: Message) {
    if (fail) throw Object.assign(new Error("simulated outage"), { code: "ETIMEDOUT" });
    messages.push(message);
  },
}));
db.exec(`INSERT INTO customers(customer_type,name,phone) VALUES ('individual','Fixture','0000000000');
  INSERT INTO enquiries(customer_id,enquiry_number) VALUES (last_insert_rowid(),'TEST-1');`);
const job = db.prepare("SELECT attempts, last_error, sent_at IS NOT NULL AS sent FROM enquiry_email_queue");
await deliverQueuedEnquiryEmails();
assert.deepEqual(job.get(), { attempts: 1, last_error: "ETIMEDOUT", sent: 0 });
fail = false;
db.exec("UPDATE enquiry_email_queue SET next_attempt = 0");
await deliverQueuedEnquiryEmails();
await deliverQueuedEnquiryEmails();
assert.deepEqual(job.get(), { attempts: 2, last_error: null, sent: 1 });
assert.deepEqual(await sendContactNotification({
  id: 5, name: "Fixture", email: "visitor@example.test", message: "Hello",
}), { status: "sent" });
assert.equal(messages.length, 2);
assert.match(String(messages[0].subject), /TEST-1/);
assert.equal(messages[1].replyTo, "visitor@example.test");
assert.ok(messages.every(message => message.to === "admin@example.test"));
const { default: auth } = await import("../routes/auth.routes.js");
const server = express().use(express.json()).use("/auth", auth).listen(0, "127.0.0.1");
await once(server, "listening");
const address = server.address();
assert.ok(address && typeof address !== "string");
const post = (path: string, body: object) => fetch(`http://127.0.0.1:${address.port}/auth/${path}`, {
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
});
try {
  db.exec("INSERT OR IGNORE INTO roles(name) VALUES ('Admin'),('Customer')");
  for (const portal of ["admin", "customer"]) {
    const email = portal + "1@example.test";
    const user = db.prepare(`INSERT INTO users(role_id,name,email,password_hash)
      VALUES ((SELECT id FROM roles WHERE name=?),'Test',?,'fixture')`).run(portal === "admin" ? "Admin" : "Customer",email);
    if (portal === "admin") db.prepare("INSERT INTO admin_mfa(user_id,encrypted_secret) VALUES (?,'fixture')").run(user.lastInsertRowid);
    const request = () => post("forgot-password", { portal, email });
    const before: number = messages.length;
    assert.equal((await request()).status, 202);
    await new Promise<void>(resolve => setImmediate(resolve));
    assert.equal(messages.length, before + 1);
    const mail: Message = messages[before]!;
    assert.equal(mail.to, email);
    const link = new URL(mail.text.split("\n\n")[1]!);
    assert.equal(link.origin, "https://grab24.example");
    assert.equal(link.pathname, portal === "admin" ? "/admin/login" : "/login");
    const token = link.hash.slice("#reset=".length);
    const password = randomBytes(16).toString("hex");
    const reset = { token, portal, password };
    assert.equal((await post("reset-password", { ...reset, portal: portal === "admin" ? "customer" : "admin" })).status, 400);
    assert.equal((await post("reset-password", { ...reset, password: "short" })).status, 400);
    assert.equal((await post("reset-password", reset)).status, 200);
    assert.equal((await post("reset-password", reset)).status, 400);
    const login = await post("login", { email, password, portal });
    if (portal === "admin") assert.equal((await login.json()).code, "ADMIN_MFA_REQUIRED");
    else assert.equal(login.status, 200);
    assert.deepEqual(db.prepare("SELECT token_version FROM users WHERE email=?").get(email), {token_version: 1});
  }
  assert.equal((await post("forgot-password", { portal: "customer", email: "missing@example.test" })).status, 202);
  await new Promise<void>(resolve => setImmediate(resolve));
  assert.equal(messages.length, 4);
  const customer = { portal: "customer", email: "customer1@example.test" };
  await post("forgot-password", customer);
  await post("forgot-password", customer);
  await new Promise<void>(resolve => setImmediate(resolve));
  assert.equal(messages.length, 5);
  const expired = messages.at(-1)!.text.split("#reset=")[1]!.slice(0, 64);
  db.exec("UPDATE password_resets SET issued_at=issued_at-900001");
  assert.equal((await post("reset-password", {
    portal: "customer", token: expired, password: randomBytes(16).toString("hex"),
  })).status, 400);
  assert.equal((await post("forgot-password", customer)).status, 429);
  console.log("PASS: customer and administrator recovery, role isolation, one-time use, session invalidation and MFA.");
} finally {
  server.close();
}
mock.restoreAll();
for (let i = 1; i <= 7; i++) writeFileSync(join(dir, `grab24-2000-01-0${i}T00-00-00-000Z.db`), "");
await import("./backup.js");
const files = readdirSync(dir).filter(f => f.startsWith("grab24-") && f.endsWith(".db")).sort();
assert.equal(files.length, 7);
const restored = new Database(join(dir, files[6]), { readonly: true });
assert.deepEqual(restored.prepare("SELECT enquiry_number FROM enquiries").get(), { enquiry_number: "TEST-1" });
restored.close();
db.close();
console.log("PASS: mocked contact and enquiry notifications, retry, deduplication, backup rotation and readback.");
