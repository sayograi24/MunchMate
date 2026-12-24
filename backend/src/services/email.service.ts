
import nodemailer from "nodemailer";
import { env } from "../config/env.js";
import type { getEnquiryById } from "./enquiry.service.js";

type ContactNotification = {
  id: number;
  name: string;
  email: string;
  message: string;
};

type NotificationResult =
  | { status: "sent" }
  | { status: "not_configured" }
  | { status: "failed"; error: string };

export function sendContactNotification(contact: ContactNotification) {
  return sendAdminEmail(
    contact.email,
    `Grab24 contact message #${contact.id}`,
    `From: ${contact.name} <${contact.email}>\n\n${contact.message}`,
  );
}

export function sendEnquiryNotification(enquiry: NonNullable<ReturnType<typeof getEnquiryById>>) {
  const machines = enquiry.items.map(({ quantity, machine_name, notes }) =>
    `${quantity} × ${machine_name}${notes ? ` — ${notes}` : ""}`,
  );
  const body = [
    `From: ${enquiry.customer_name}${enquiry.email ? ` <${enquiry.email}>` : ""}`,
    machines.join("\n"),
    enquiry.message,
  ].filter(Boolean).join("\n\n");
  return sendAdminEmail(enquiry.email, `Grab24 enquiry ${enquiry.enquiry_number}`, body);
}

export function createMailTransport() {
  return nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    requireTLS: env.SMTP_PORT !== 465,
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 30000,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
  });
}

export async function verifyMailTransport() {
  if (!env.SMTP_USER || !env.SMTP_PASS) throw new Error("SMTP credentials missing");
  await createMailTransport().verify();
}

async function sendAdminEmail(replyTo: string | null, subject: string, text: string): Promise<NotificationResult> {
  const recipient = env.CONTACT_NOTIFICATION_EMAIL ?? env.SMTP_USER;

  if (!env.SMTP_USER || !env.SMTP_PASS || !recipient) {
    console.warn("[Email] SMTP is not configured.");
    return { status: "not_configured" };
  }

  try {
    const transport = createMailTransport();
    await transport.sendMail({
      from: env.SMTP_USER,
      to: recipient,
      ...(replyTo && { replyTo }),
      subject,
      text,
    });

    return { status: "sent" };
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error ? String(error.code) : "";
    return { status: "failed", error: /^[A-Z0-9_]{1,32}$/.test(code) ? code : "SMTP_ERROR" };
  }
}
