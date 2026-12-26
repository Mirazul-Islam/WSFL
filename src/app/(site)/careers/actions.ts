"use server";

import { and, count, eq, gt } from "drizzle-orm";
import { headers } from "next/headers";
import { after } from "next/server";
import { db } from "@/db";
import { jobApplications } from "@/db/schema";
import { audit } from "@/lib/auth";
import { DAYS, EXPERIENCE, REFEREE_JOB } from "@/lib/careers";
import { siteUrl } from "@/lib/league";
import { leagueInbox, sendMail, validEmail } from "@/lib/mail";
import { optStr, str, type ActionResult } from "@/lib/utils";

export async function applyForReferee(_: ActionResult, fd: FormData): Promise<ActionResult> {
  // Bots fill every field and post instantly.
  if (str(fd, "website")) return { ok: "Thanks! We'll be in touch." };
  const started = Number(str(fd, "t"));
  if (!started || Date.now() - started < 3000) return { error: "That was quick! Please check your answers and send again." };

  const name = str(fd, "name").replace(/\s+/g, " ").slice(0, 120);
  const email = str(fd, "email").toLowerCase().slice(0, 200);
  const phone = str(fd, "phone").slice(0, 40);
  const chosen = fd.getAll("days");
  const availability = DAYS.filter((d) => chosen.includes(d));
  const experience = str(fd, "experience");
  const message = optStr(fd, "message")?.slice(0, 3000) ?? null;
  if (name.length < 2) return { error: "Please enter your name." };
  if (!validEmail(email)) return { error: "Please enter a valid email so we can reply." };
  if (phone.replace(/\D/g, "").length < 10) return { error: "Please enter a phone number with the area code. On-call shifts are arranged by phone." };
  if (!availability.length) return { error: "Pick at least one day you can usually work." };
  if (!EXPERIENCE.includes(experience)) return { error: "Tell us how much refereeing you've done." };

  const h = await headers();
  const ip = h.get("x-nf-client-connection-ip") || h.get("x-forwarded-for")?.split(",")[0]?.trim() || null;
  if (ip) {
    const [recent] = await db
      .select({ n: count() })
      .from(jobApplications)
      .where(and(eq(jobApplications.ipAddress, ip), gt(jobApplications.createdAt, new Date(Date.now() - 3600e3))));
    if (recent.n >= 5) return { error: "Too many applications from this connection. Please try again later." };
  }
  const [open] = await db
    .select({ n: count() })
    .from(jobApplications)
    .where(and(eq(jobApplications.email, email), eq(jobApplications.role, REFEREE_JOB.key), eq(jobApplications.status, "new")));
  if (open.n) return { ok: "We already have your application. We'll be in touch." };

  const [saved] = await db
    .insert(jobApplications)
    .values({ role: REFEREE_JOB.key, name, email, phone, availability, experience, message, ipAddress: ip })
    .returning({ id: jobApplications.id });
  await audit(null, "application.received", { id: saved.id, role: REFEREE_JOB.key });

  after(async () => {
    await sendMail({
      to: leagueInbox(),
      replyTo: `${name} <${email}>`,
      subject: `[Wise SFL] Referee application: ${name}`,
      heading: "New referee application",
      lines: [`${name} <${email}> · ${phone}`, `Available: ${availability.join(", ")}`, `Experience: ${experience}`, ...(message ? [message] : [])],
      cta: { label: "Open applications", url: `${siteUrl()}/admin/applications` },
    });
    await sendMail({
      to: email,
      subject: "We got your referee application · Wise SFL",
      heading: `Thanks, ${name.split(" ")[0]}!`,
      lines: ["We've received your application to referee with Wise SFL. An organizer will read it and contact you by email or phone."],
      cta: { label: "Read the Laws of the Game", url: `${siteUrl()}/laws` },
    });
  });
  return { ok: "Application sent! We'll contact you by email or phone." };
}
