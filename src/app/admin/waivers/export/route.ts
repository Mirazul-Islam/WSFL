import { asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { players, teams } from "@/db/schema";
import { audit, getCurrentUser } from "@/lib/auth";
import { getActiveSeason } from "@/lib/queries";
import { ageOn } from "@/lib/time";

export const dynamic = "force-dynamic";

/** Escape for CSV; a leading = + - @ is neutralised so spreadsheets don't run it as a formula. */
const cell = (v: unknown) => {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Every player with waiver status, emergency contact and medical notes: print it for matchday first aid. */
export async function GET() {
  const me = await getCurrentUser();
  if (!me || me.role !== "admin") return new Response("Forbidden", { status: 403 });
  const season = await getActiveSeason();
  if (!season) return new Response("No active season", { status: 404 });

  const teamList = await db.query.teams.findMany({ where: eq(teams.seasonId, season.id), orderBy: [asc(teams.name)] });
  const byId = new Map(teamList.map((t) => [t.id, t]));
  const rows = teamList.length
    ? await db.query.players.findMany({
        where: inArray(players.teamId, teamList.map((t) => t.id)),
        with: { waiver: true },
        orderBy: [asc(players.teamId), asc(players.jerseyNumber), asc(players.lastName)],
      })
    : [];
  rows.sort((a, b) => byId.get(a.teamId)!.name.localeCompare(byId.get(b.teamId)!.name));

  const header = [
    "Team", "Shirt #", "First name", "Last name", "Captain", "Waiver", "Signed at", "Age", "Under 19", "Parent/guardian", "Guardian relationship", "Guardian phone",
    "Phone", "Email", "Emergency contact", "Relationship", "Emergency phone", "Medical conditions", "Allergies", "Medications", "Photo consent", "Waiver version", "Player status",
  ];
  const lines = rows.map((p) => {
    const w = p.waiver;
    const dob = w?.dateOfBirth ?? p.dateOfBirth;
    return [
      byId.get(p.teamId)!.name, p.jerseyNumber, p.firstName, p.lastName, p.isCaptain ? "Yes" : "",
      w ? "Signed" : "NOT SIGNED", w ? w.signedAt.toLocaleString("en-CA", { timeZone: "America/Halifax" }) : "",
      dob ? ageOn(dob) : "", w?.isMinor ? "Yes" : "", w?.guardianName ?? "", w?.guardianRelation ?? "", w?.guardianPhone ?? "",
      w?.phone ?? p.phone ?? "", w?.email ?? p.email ?? "",
      w?.emergencyName ?? "", w?.emergencyRelation ?? "", w?.emergencyPhone ?? "", w?.medicalNotes ?? "", w?.allergies ?? "", w?.medications ?? "",
      w ? (w.mediaConsent ? "Yes" : "No") : "", w?.version ?? "", p.status,
    ].map(cell).join(",");
  });
  await audit(me.id, "waivers.exported", { rows: rows.length });

  const date = new Date().toISOString().slice(0, 10);
  return new Response("﻿" + [header.join(","), ...lines].join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="wise-sfl-players-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
