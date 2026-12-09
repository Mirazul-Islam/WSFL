"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { players, teams, waivers } from "@/db/schema";
import { audit } from "@/lib/auth";
import { LEAGUE } from "@/lib/league";
import { sendMail, validEmail } from "@/lib/mail";
import { allSignedMail, waiverSignedMail } from "@/lib/mail-templates";
import { ageOn } from "@/lib/time";
import { bool, optStr, str, type ActionResult } from "@/lib/utils";
import { WAIVER_SECTIONS, WAIVER_VERSION } from "@/lib/waiver";

/** Age of majority in Nova Scotia. */
const MAJORITY = 19;

function validSignature(v: string) {
  return (
    /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(v) &&
    v.length > 1500 &&
    v.length < 600_000
  );
}

export async function signWaiver(
  _: ActionResult,
  fd: FormData,
): Promise<ActionResult> {
  const token = str(fd, "token");
  const player = await db.query.players.findFirst({
    where: eq(players.waiverToken, token),
    with: { waiver: true },
  });
  if (!player)
    return {
      error:
        "This waiver link is no longer valid. Ask the league admin for a new one.",
    };
  if (player.waiver) return { error: "This waiver has already been signed." };

  const fullName = str(fd, "fullName");
  const dateOfBirth = str(fd, "dateOfBirth");
  const emergencyName = str(fd, "emergencyName");
  const emergencyPhone = str(fd, "emergencyPhone");
  const emergencyRelation = optStr(fd, "emergencyRelation");
  const signature = str(fd, "signature");

  if (fullName.split(/\s+/).length < 2)
    return { error: "Please type your full legal name (first and last)." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth))
    return { error: "Please enter your date of birth." };
  const age = ageOn(dateOfBirth);
  if (age < 8 || age > 90) return { error: "Please check your date of birth." };
  if (!emergencyName || !emergencyPhone || !emergencyRelation)
    return {
      error:
        "Your emergency contact's name, relationship and phone number are required.",
    };
  if (emergencyPhone.replace(/\D/g, "").length < 10)
    return {
      error:
        "Please enter the emergency contact's full phone number (with area code).",
    };
  if (emergencyName.toLowerCase() === fullName.toLowerCase())
    return { error: "Your emergency contact must be someone other than you." };
  for (const s of WAIVER_SECTIONS)
    if (!bool(fd, `agree_${s.id}`))
      return { error: `Please read and tick "${s.title}".` };
  if (!validSignature(signature))
    return { error: "Please draw your signature in the box." };

  const isMinor = age < MAJORITY;
  const guardianName = optStr(fd, "guardianName");
  const guardianSignature = optStr(fd, "guardianSignature");
  const guardianRelation = optStr(fd, "guardianRelation");
  const guardianPhone = optStr(fd, "guardianPhone");
  const guardianEmail = optStr(fd, "guardianEmail")?.toLowerCase() ?? null;
  if (isMinor) {
    if (!guardianName)
      return {
        error: `Participants under ${MAJORITY} need a parent or guardian to sign. Enter their name.`,
      };
    if (!guardianRelation)
      return {
        error: "Enter the parent/guardian's relationship to the player.",
      };
    if (!guardianPhone || guardianPhone.replace(/\D/g, "").length < 10)
      return {
        error:
          "Enter the parent/guardian's full phone number (with area code).",
      };
    if (!validEmail(guardianEmail))
      return { error: "Enter the parent/guardian's email address." };
    if (!guardianSignature || !validSignature(guardianSignature))
      return { error: "The parent/guardian must also sign." };
    if (!bool(fd, "agree_guardian"))
      return { error: "The parent/guardian must tick the consent box." };
  }

  const h = await headers();
  const ip =
    h.get("x-nf-client-connection-ip") ||
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    null;

  try {
    await db.insert(waivers).values({
      playerId: player.id,
      version: WAIVER_VERSION,
      fullName,
      dateOfBirth,
      email: optStr(fd, "email"),
      phone: optStr(fd, "phone"),
      emergencyName,
      emergencyPhone,
      emergencyRelation,
      medicalNotes: optStr(fd, "medicalNotes"),
      allergies: optStr(fd, "allergies"),
      medications: optStr(fd, "medications"),
      isMinor,
      guardianName: isMinor ? guardianName : null,
      guardianSignature: isMinor ? guardianSignature : null,
      guardianRelation: isMinor ? guardianRelation : null,
      guardianPhone: isMinor ? guardianPhone : null,
      guardianEmail: isMinor ? guardianEmail : null,
      signature,
      mediaConsent: true, // 2026.4: photos & video are part of the agreement (section 5)
      ipAddress: ip,
      userAgent: h.get("user-agent")?.slice(0, 300) ?? null,
    });
  } catch (e) {
    // Show the problem on the form (the player keeps what they entered) instead of a crash page.
    const cause = e instanceof Error && e.cause instanceof Error ? e.cause : e; // Drizzle wraps the real database error
    const msg = cause instanceof Error ? cause.message : String(cause);
    console.error("[waiver] could not save", e);
    if (/unique|duplicate/i.test(msg))
      return { error: "This waiver has already been signed." };
    return {
      error: `Sorry, your waiver couldn't be saved. Please try again in a minute, or WhatsApp the league on ${LEAGUE.whatsapp}. (Details: ${msg.slice(0, 160)})`,
    };
  }
  await db
    .update(players)
    .set({
      dateOfBirth: player.dateOfBirth ?? dateOfBirth,
      email: player.email ?? optStr(fd, "email"),
      phone: player.phone ?? optStr(fd, "phone"),
    })
    .where(eq(players.id, player.id));
  await audit(null, "waiver.signed", { playerId: player.id, name: fullName });

  // Emails go out after the response so signing stays instant.
  const email = optStr(fd, "email") ?? player.email;
  after(async () => {
    const team = await db.query.teams.findFirst({
      where: eq(teams.id, player.teamId),
      with: { players: { with: { waiver: { columns: { id: true } } } } },
    });
    if (!team) return;
    if (validEmail(email))
      await sendMail(
        waiverSignedMail(
          {
            fullName,
            email,
            version: WAIVER_VERSION,
            isMinor,
            mediaConsent: true, // 2026.4: photos & video are part of the agreement (section 5)
          },
          team,
          new Date(),
        ),
      );
    // The parent/guardian gets their own copy.
    if (
      isMinor &&
      validEmail(guardianEmail) &&
      guardianEmail !== email?.toLowerCase()
    )
      await sendMail(
        waiverSignedMail(
          {
            fullName,
            email: guardianEmail!,
            version: WAIVER_VERSION,
            isMinor,
            mediaConsent: true, // 2026.4: photos & video are part of the agreement (section 5)
            guardianName,
          },
          team,
          new Date(),
        ),
      );
    if (
      validEmail(team.contactEmail) &&
      team.players.length >= 2 &&
      team.players.every((p) => p.waiver)
    )
      await sendMail(allSignedMail(team, team.players.length));
  });
  revalidatePath("/", "layout");
  redirect(`/waiver/${token}?signed=1`);
}
