"use server";

import { and, count, eq, gt } from "drizzle-orm";
import { headers } from "next/headers";
import { after } from "next/server";
import { db } from "@/db";
import { contactMessages } from "@/db/schema";
import { audit } from "@/lib/auth";
import { LEAGUE, siteUrl } from "@/lib/league";
import { leagueInbox, sendMail, validEmail } from "@/lib/mail";
import { optStr, str, type ActionResult } from "@/lib/utils";
import { CONTACT_TOPICS } from "./topics";

export async function sendContact(
  _: ActionResult,
  fd: FormData,
): Promise<ActionResult> {
  // Bots fill every field and post instantly.
  if (str(fd, "website")) return { ok: "Thanks! We'll get back to you soon." };
  const started = Number(str(fd, "t"));
  if (!started || Date.now() - started < 3000)
    return {
      error: "That was quick! Please check your message and send again.",
    };

  const name = str(fd, "name").slice(0, 120);
  const email = str(fd, "email").toLowerCase().slice(0, 200);
  const phone = optStr(fd, "phone")?.slice(0, 40) ?? null;
  const topic = CONTACT_TOPICS.includes(str(fd, "topic"))
    ? str(fd, "topic")
    : "Something else";
  const message = str(fd, "message").slice(0, 4000);
  if (name.length < 2) return { error: "Please enter your name." };
  if (!validEmail(email))
    return { error: "Please enter a valid email so we can reply." };
  if (message.length < 10)
    return { error: "Please write a bit more so we can help." };

  const h = await headers();
  const ip =
    h.get("x-nf-client-connection-ip") ||
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    null;
  if (ip) {
    const [recent] = await db
      .select({ n: count() })
      .from(contactMessages)
      .where(
        and(
          eq(contactMessages.ipAddress, ip),
          gt(contactMessages.createdAt, new Date(Date.now() - 3600e3)),
        ),
      );
    if (recent.n >= 5)
      return {
        error: `Too many messages from this connection. Please WhatsApp us on ${LEAGUE.whatsapp}.`,
      };
  }

  const [saved] = await db
    .insert(contactMessages)
    .values({ name, email, phone, topic, message, ipAddress: ip })
    .returning({ id: contactMessages.id });
  await audit(null, "contact.received", { id: saved.id, topic, from: email });

  after(async () => {
    await sendMail({
      to: leagueInbox(),
      replyTo: `${name} <${email}>`,
      subject: `[Wise SFL] ${topic}: ${name}`,
      heading: topic,
      lines: [
        `From: ${name} <${email}>${phone ? ` · ${phone}` : ""}`,
        message,
        "Just hit Reply to answer them.",
      ],
      cta: { label: "Open the inbox", url: `${siteUrl()}/admin/messages` },
    });
    await sendMail({
      to: email,
      subject: "We got your message · Wise SFL",
      heading: `Thanks, ${name.split(" ")[0]}!`,
      lines: [
        `We've received your message about "${topic.toLowerCase()}" and will reply to this email address, usually within a day or two.`,
        `Need something faster? WhatsApp us on ${LEAGUE.whatsapp}.`,
        `Your message:\n${message}`,
      ],
      cta: { label: "Visit Wise SFL", url: siteUrl() },
    });
  });
  return {
    ok: "Message sent! We'll reply by email. Check your inbox for a confirmation.",
  };
}
