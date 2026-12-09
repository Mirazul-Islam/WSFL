import "server-only";
import type { Player, Season, Team } from "@/db/schema";
import { LEAGUE, siteUrl } from "./league";
import type { Mail } from "./mail";

const first = (name: string | null | undefined) => (name ?? "").trim().split(/\s+/)[0] || "there";

/** A player's personal waiver link. */
export function waiverInviteMail(p: Pick<Player, "firstName" | "email" | "waiverToken">, team: Pick<Team, "name" | "captainName">, note?: string | null): Mail {
  return {
    to: p.email!,
    subject: `${p.firstName}, sign your Wise SFL waiver for ${team.name}`,
    heading: `You're on ${team.name}!`,
    lines: [
      `Hi ${p.firstName}, ${team.captainName ? `your captain ${team.captainName} has` : "you've been"} added you to ${team.name} for the Wise Street Football League.`,
      "Before your first match, please sign your player waiver. It takes about 2 minutes on your phone. Players who haven't signed can't play.",
      ...(note ? [note] : []),
    ],
    cta: { label: "Sign my waiver", url: `${siteUrl()}/waiver/${p.waiverToken}` },
    footnote: "This link is personal to you. Please don't forward it or use it to sign for anyone else.",
  };
}

/** The captain's private page. */
export function captainLinkMail(team: Pick<Team, "name" | "captainName" | "contactEmail" | "captainToken"> & { season?: Pick<Season, "name"> | null }): Mail {
  return {
    to: team.contactEmail!,
    subject: `Your captain page for ${team.name} · Wise SFL`,
    heading: `Captain, you're up, ${first(team.captainName)}`,
    lines: [
      `This is your private captain page for ${team.name}${team.season ? ` (${team.season.name})` : ""}. From there you can:`,
      "• add your players (name, shirt number, phone or email)",
      "• send each player their personal waiver link by WhatsApp, text or email",
      "• see who has signed and chase who hasn't",
      `Rosters are ${LEAGUE.roster.min}–${LEAGUE.roster.max} players and everyone must sign before their first match.`,
    ],
    cta: { label: "Open my captain page", url: `${siteUrl()}/captain/${team.captainToken}` },
    footnote: "Keep this link to yourself: anyone who has it can change your roster. Lost it? Reply to this email.",
  };
}

/** Confirmation to a player after signing. */
export function waiverSignedMail(w: { fullName: string; email: string; version: string; isMinor: boolean; mediaConsent: boolean; guardianName?: string | null }, team: Pick<Team, "name">, signedAt: Date): Mail {
  return {
    to: w.email,
    subject: `Waiver signed ✓ · ${team.name} · Wise SFL`,
    heading: "You're cleared to play ✓",
    lines: [
      w.guardianName
        ? `Hi ${first(w.guardianName)}. The Wise SFL player waiver for ${w.fullName} (${team.name}) that you signed as parent/guardian is complete. This is your copy of the details.`
        : `Thanks ${first(w.fullName)}. Your Wise SFL player waiver for ${team.name} is signed.`,
      `• Signed by: ${w.fullName}${w.isMinor ? " (with parent/guardian)" : ""}`,
      `• Date: ${signedAt.toLocaleString("en-CA", { timeZone: LEAGUE.timeZone, dateStyle: "long", timeStyle: "short" })} (Halifax time)`,
      `• Waiver version: ${w.version}`,
      `Shin pads are mandatory and referee decisions are final. Need a full copy of what you signed? Reply to this email.`,
    ],
    cta: { label: "See the fixtures", url: `${siteUrl()}/matches` },
  };
}

/** To the captain once every rostered player has signed. */
export function allSignedMail(team: Pick<Team, "name" | "captainName" | "contactEmail" | "captainToken">, n: number): Mail {
  return {
    to: team.contactEmail!,
    subject: `All ${n} waivers signed · ${team.name}`,
    heading: "Whole squad signed ✓",
    lines: [`Nice work, ${first(team.captainName)}. All ${n} players on ${team.name} have signed their waivers, so everyone is eligible to play.`],
    cta: { label: "Open my captain page", url: `${siteUrl()}/captain/${team.captainToken}` },
  };
}

export function passwordResetMail(to: string, name: string, url: string): Mail {
  return {
    to,
    subject: "Reset your Wise SFL password",
    heading: "Reset your password",
    lines: [`Hi ${first(name)}, someone (hopefully you) asked to reset the password for your Wise SFL account.`, "The link works for 1 hour and only once."],
    cta: { label: "Choose a new password", url },
    footnote: "Didn't ask for this? Ignore this email; your password stays the same.",
  };
}

/** A captain's new login. The password is temporary: they can change it with "Forgot password". */
export function captainLoginMail(team: Pick<Team, "name" | "captainName" | "captainToken">, email: string, password: string): Mail {
  return {
    to: email,
    subject: `Your Wise SFL captain login · ${team.name}`,
    heading: `Welcome, captain${team.captainName ? ` ${first(team.captainName)}` : ""}!`,
    lines: [
      `Your login for ${team.name} is ready. From your team page you can add your players, send each of them their waiver link, set your lineup and see your fixtures.`,
      `• Email: ${email}`,
      `• Password: ${password}`,
      `Log in at ${siteUrl()}/login. Want your own password? Use "Forgot your password?" on the login page.`,
    ],
    cta: { label: "Log in", url: `${siteUrl()}/login` },
    footnote: "Keep these details to yourself: anyone with them can change your roster.",
  };
}

/** An admin reset someone's password. */
export function newPasswordMail(name: string, email: string, password: string): Mail {
  return {
    to: email,
    subject: "Your new Wise SFL password",
    heading: `Hi ${first(name)}, your password was reset`,
    lines: [
      "The league has set a new password for your Wise SFL login:",
      `• Email: ${email}`,
      `• Password: ${password}`,
      `Want to choose your own? Use "Forgot your password?" on the login page.`,
    ],
    cta: { label: "Log in", url: `${siteUrl()}/login` },
    footnote: "If you didn't ask for this, reply to this email.",
  };
}

/** A referee's login and/or the games they've been given. `password` only for a brand-new account. */
export function refereeScheduleMail(name: string, email: string, password: string | null, games: string[], alsoCaptain = false): Mail {
  return {
    to: email,
    subject: password ? "Your Wise SFL referee login and games" : "Your Wise SFL referee games",
    heading: `Hi ${first(name)}, thanks for refereeing!`,
    lines: [
      ...(password
        ? ["Your referee login is ready. On matchday, log in on your phone to run the clock and record goals and cards.", `• Email: ${email}`, `• Password: ${password}`]
        : [alsoCaptain ? "Your captain login now opens the referee console too: same email, same password." : "Your games are in the referee console when you log in."]),
      games.length ? "Your games:" : "You don't have any games yet; the league will add them soon.",
      ...games.map((g) => `• ${g}`),
      "The first time you log in there's a 2-minute video showing how everything works, and the Laws of the Game are one tap away.",
    ],
    cta: { label: "Open the referee console", url: `${siteUrl()}/referee` },
    footnote: password ? 'Keep these details to yourself. Want your own password? Use "Forgot your password?" on the login page.' : "Can't make one of these? Tell the league as early as you can.",
  };
}
