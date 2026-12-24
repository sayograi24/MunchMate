import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { mock } from "node:test";
import Database from "better-sqlite3";
import nodemailer from "nodemailer";

const dir = mkdtempSync(join(tmpdir(), "grab24-ops-"));
Object.assign(process.env, {
  NODE_ENV: "test", DB_PATH: join(dir, "fixture.db"), GRAB24_BACKUP_DIR: dir,
  JWT_SECRET: randomBytes(32).toString("hex"), SMTP_HOST: "localhost",
  SMTP_USER: "sender@example.test", SMTP_PASS: "fixture", CONTACT_NOTIFICATION_EMAIL: "admin@example.test",
});
const migration = spawnSync(process.execPath, ["--import", "tsx", "src/database/migrate.ts"], { encoding: "utf8" });
assert.equal(migration.status, 0, migration.stderr);
const { db } = await import("../database/connection.js");
const { sendContactNotification } = await import("../services/email.service.js");
const { deliverQueuedEnquiryEmails } = await import("../services/enquiry-email-queue.js");
type Message = { to: string; replyTo?: string; subject: string };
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
