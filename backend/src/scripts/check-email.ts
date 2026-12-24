import Database from "better-sqlite3";
import { env } from "../config/env.js";
import { verifyMailTransport } from "../services/email.service.js";

const db = new Database(env.DB_PATH, { readonly: true, fileMustExist: true });
try {
  console.table(db.prepare("SELECT email_status, count(*) AS contacts FROM contact_messages GROUP BY email_status").all());
  console.table(db.prepare(`SELECT CASE WHEN sent_at IS NOT NULL THEN 'sent'
    WHEN last_error IS NULL THEN 'pending' ELSE 'retry' END AS status,
    count(*) AS enquiries FROM enquiry_email_queue GROUP BY 1`).all());
} finally {
  db.close();
}
if (!env.SMTP_USER || !env.SMTP_PASS) {
  console.error("Missing SMTP_USER or SMTP_PASS in the backend environment.");
  process.exitCode = 1;
} else {
  try {
    await verifyMailTransport();
    console.log("SMTP connection and authentication verified. No email sent.");
    console.log(env.CONTACT_NOTIFICATION_EMAIL ? "Using configured notification recipient." : "Notifications go to SMTP_USER.");
  } catch (error) {
    const code = error instanceof Error && "code" in error ? error.code : "SMTP_ERROR";
    console.error("SMTP verification failed", code);
    process.exitCode = 1;
  }
}
