import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { LEAGUE, siteUrl } from "./league";

/**
 * Outgoing email through Gmail.
 *
 *   GMAIL_USER          the Gmail address that sends (e.g. wisegroupp@gmail.com)
 *   GMAIL_APP_PASSWORD  a 16-character Google "app password" (not the normal password)
 *   LEAGUE_INBOX        optional: where contact-form messages go (defaults to GMAIL_USER)
 *   SMTP_URL            optional: use another SMTP server instead of Gmail (smtp://user:pass@host:port)
 *
 * Without these, nothing is sent: calls return { error } and the site keeps working.
 */

const user = () => process.env.GMAIL_USER?.trim() ?? "";
const pass = () => (process.env.GMAIL_APP_PASSWORD ?? "").replace(/\s+/g, ""); // Google shows it as "abcd efgh ijkl mnop"

export const mailReady = () => !!process.env.SMTP_URL || (!!user() && !!pass());
export const leagueInbox = () => process.env.LEAGUE_INBOX?.trim() || user() || LEAGUE.email;

let transport: Transporter | null = null;
function getTransport() {
  if (!transport) {
    transport = process.env.SMTP_URL
      ? nodemailer.createTransport(process.env.SMTP_URL)
      : nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, pool: true, maxConnections: 3, auth: { user: user(), pass: pass() } });
  }
  return transport;
}

export type Mail = {
  to: string | string[];
  bcc?: string[];
  subject: string;
  /** Big title at the top of the email. */
  heading: string;
  /** Paragraphs of plain text (escaped). Lines starting with "• " render as a list. */
  lines: string[];
  cta?: { label: string; url: string };
  /** Small print under the button. */
  footnote?: string;
  replyTo?: string;
};

/** Best effort: a logging problem must never stop an email (or the page) from working. */
async function logMail(m: Mail, status: "sent" | "failed" | "skipped", error?: string) {
  try {
    const { db } = await import("@/db");
    const { emailLog } = await import("@/db/schema");
    const bcc = Array.isArray(m.bcc) ? m.bcc.length : m.bcc ? 1 : 0;
    await db.insert(emailLog).values({ to: `${m.to}${bcc ? ` + ${bcc} Bcc` : ""}`.slice(0, 300), subject: m.subject.slice(0, 300), status, error: error?.slice(0, 500) ?? null });
  } catch (e) {
    console.error("[mail] could not write email log", e);
  }
}

export async function sendMail(m: Mail): Promise<{ ok: true } | { error: string }> {
  if (!mailReady()) {
    console.warn(`[mail] not configured: skipped "${m.subject}"`);
    await logMail(m, "skipped", "Gmail isn't set up (GMAIL_USER / GMAIL_APP_PASSWORD missing).");
    return { error: "Email isn't set up yet (GMAIL_USER / GMAIL_APP_PASSWORD)." };
  }
  try {
    await getTransport().sendMail({
      from: { name: LEAGUE.name, address: user() || LEAGUE.email },
      to: m.to,
      bcc: m.bcc,
      replyTo: m.replyTo ?? LEAGUE.email,
      subject: m.subject,
      text: toText(m),
      html: toHtml(m),
    });
    await logMail(m, "sent");
    return { ok: true };
  } catch (e) {
    console.error("[mail] send failed", e);
    const msg = e instanceof Error ? e.message : String(e);
    await logMail(m, "failed", msg);
    return { error: /auth|535|534/i.test(msg) ? "Gmail rejected the login. Check GMAIL_USER and the app password." : "The email couldn't be sent. Try again in a minute." };
  }
}

/** Send many personal emails, a few at a time. Returns how many went out. */
export async function sendEach(mails: Mail[]) {
  let sent = 0;
  const failed: string[] = [];
  for (let i = 0; i < mails.length; i += 3) {
    const batch = mails.slice(i, i + 3);
    const res = await Promise.all(batch.map(sendMail));
    res.forEach((r, j) => ("ok" in r ? sent++ : failed.push(String(batch[j].to))));
    if ("error" in res[0] && /isn't set up|rejected the login/.test(res[0].error)) return { sent, failed, error: res[0].error };
  }
  return { sent, failed, error: null as string | null };
}

export const validEmail = (s: string | null | undefined): s is string => !!s && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) && s.length <= 200;

/* ───────────────────────── templates ───────────────────────── */

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function toText(m: Mail) {
  return [m.heading, "", ...m.lines.flatMap((l) => [l, ""]), m.cta ? `${m.cta.label}: ${m.cta.url}\n` : "", m.footnote ?? "", "", `— ${LEAGUE.fullName} · ${siteUrl()}`]
    .join("\n")
    .replace(/\n{3,}/g, "\n\n");
}

function toHtml(m: Mail) {
  const body = m.lines
    .map((l) =>
      l.startsWith("• ")
        ? `<p style="margin:0 0 6px;padding-left:14px;color:#d4d4d8">• ${esc(l.slice(2))}</p>`
        : `<p style="margin:0 0 14px;color:#d4d4d8;white-space:pre-line">${esc(l)}</p>`,
    )
    .join("");
  const cta = m.cta
    ? `<p style="margin:22px 0 8px"><a href="${esc(m.cta.url)}" style="display:inline-block;background:#FFC21A;color:#0B0B0E;font-weight:700;text-decoration:none;padding:14px 26px;border-radius:12px;font-size:16px">${esc(m.cta.label)}</a></p>
       <p style="margin:0 0 14px;font-size:12px;color:#71717a;word-break:break-all">Or open: ${esc(m.cta.url)}</p>`
    : "";
  return `<!doctype html><html><body style="margin:0;background:#0B0B0E;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0B0B0E;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="padding:0 4px 16px"><span style="font-size:22px;font-weight:900;letter-spacing:.02em;color:#fff">WISE <span style="color:#FFC21A">SFL</span></span>
<span style="display:block;font-size:10px;letter-spacing:.3em;color:#a1a1aa">STREET FOOTBALL LEAGUE</span></td></tr>
<tr><td style="background:#141418;border:1px solid #27272a;border-radius:20px;padding:28px 24px;font-size:15px;line-height:1.55">
<h1 style="margin:0 0 16px;font-size:26px;line-height:1.15;color:#fff">${esc(m.heading)}</h1>${body}${cta}
${m.footnote ? `<p style="margin:14px 0 0;font-size:12px;color:#71717a">${esc(m.footnote)}</p>` : ""}
</td></tr>
<tr><td style="padding:16px 4px;font-size:12px;color:#71717a">${esc(LEAGUE.fullName)} · ${esc(LEAGUE.organizer)} · ${esc(LEAGUE.city)}<br>
<a href="${esc(siteUrl())}" style="color:#FFC21A;text-decoration:none">${esc(siteUrl().replace(/^https?:\/\//, ""))}</a> · WhatsApp ${esc(LEAGUE.whatsapp)}</td></tr>
</table></td></tr></table></body></html>`;
}
