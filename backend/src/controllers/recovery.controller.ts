import { createHash, randomBytes } from "node:crypto";
import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "../database/connection.js";
import { env } from "../config/env.js";
import { createMailTransport } from "../services/email.service.js";

const portal = z.enum(["customer", "admin"]);
const digest = (token: string) => createHash("sha256").update(token).digest("hex");
const lifetime = 15 * 60_000;
const role = (p: string) => p === "admin" ? "Admin" : "Customer";

export function requestReset(req: Request, res: Response) {
  const input = z.object({ portal, email: z.string().trim().email().max(254) }).safeParse(req.body);
  if (!input.success) return res.status(400).json({ message: "Enter a valid email address." });
  const { email, portal: site } = input.data;
  // Respond before account lookup and SMTP to avoid revealing account membership.
  res.status(202).json({ success: true });
  setImmediate(() => {
    sendLink(email.toLowerCase(), site).catch(() => console.error("[Recovery] Could not send reset email."));
  });
}

async function sendLink(email: string, site: string) {
  if (!env.APP_ORIGIN || !env.SMTP_USER || !env.SMTP_PASS) throw Error("Missing configuration");
  const token = randomBytes(32).toString("hex");
  const hash = digest(token);
  const now = Date.now();
  const issued = db.prepare(`
    INSERT INTO password_resets(user_id, token_hash, email, token_version, issued_at)
    SELECT u.id, ?, u.email, u.token_version, ? FROM users u JOIN roles r ON r.id=u.role_id
    WHERE u.email=? AND u.is_active=1 AND r.name=?
    ON CONFLICT(user_id) DO UPDATE SET token_hash=excluded.token_hash,
      issued_at=excluded.issued_at, email=excluded.email, token_version=excluded.token_version
    WHERE password_resets.issued_at <= ?
  `).run(hash, now, email, role(site), now - 60_000);
  if (!issued.changes) return;
  const url = new URL(site === "admin" ? "/admin/login" : "/login", env.APP_ORIGIN);
  url.hash = "reset=" + token;
  try {
    await createMailTransport().sendMail({
      from: env.SMTP_USER, to: email, subject: "Reset your Grab24 " + site + " password",
      text: "Choose a new password within 15 minutes using this one-time link.\n\n" + url.href +
        "\n\nIf you did not request this, ignore this email. Never share this link.",
    });
  } catch (error) {
    db.prepare("DELETE FROM password_resets WHERE token_hash=?").run(hash);
    throw error;
  }
}

export async function resetPassword(req: Request, res: Response) {
  const input = z.object({ portal, token: z.string().regex(/^[a-f0-9]{64}$/), password: z.string() }).safeParse(req.body);
  const invalid = () => res.status(400).json({ message: "This link is invalid or expired. Request a new link." });
  if (!input.success) return invalid();
  const { portal: site, token, password } = input.data;
  const minimum = site === "admin" ? 14 : 8;
  if (password.length < minimum || password.includes("\0") || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ message: `Use at least ${minimum} characters and at most 72 UTF-8 bytes.` });
  }
  // Recheck after bcrypt in the same statement that consumes the token via the trigger.
  const eligible = `SELECT u.id FROM password_resets p JOIN users u ON u.id=p.user_id
    JOIN roles r ON r.id=u.role_id WHERE p.token_hash=? AND r.name=? AND p.issued_at>?
    AND u.token_version=p.token_version AND u.email=p.email AND u.is_active=1`;
  const args = () => [digest(token), role(site), Date.now() - lifetime];
  if (!db.prepare(eligible).get(...args())) return invalid();
  const hash = await bcrypt.hash(password, 12);
  const result = db.prepare(`UPDATE users SET password_hash=?, token_version=token_version+1,
    updated_at=CURRENT_TIMESTAMP WHERE id=(${eligible})`).run(hash, ...args());
  if (!result.changes) return invalid();
  return res.json({ success: true });
}
