/** Static league information (from the 2026 handbook). */
export const LEAGUE = {
  name: "Wise SFL",
  fullName: "Wise Street Football League",
  /** The incorporated society that runs the league (legal name). */
  organizer: "Wise Soccer Football League",
  legal: {
    name: "Wise Soccer Football League",
    form: "a non-profit society incorporated under the Societies Act (Nova Scotia)",
    registryId: "4689406",
    incorporated: "February 5, 2025",
    certificate: "/legal/certificate-of-incorporation.webp",
  },
  city: "Halifax, Nova Scotia",
  timeZone: "America/Halifax",
  venue: "BMO Centre",
  email: "wisegroupp@gmail.com",
  whatsapp: "902-800-9986",
  whatsappLink: "https://wa.me/19028009986",
  instagram: "wise_SFL",
  instagramUrl: "https://instagram.com/wise_SFL",
  /** Facebook group: "Wise Group Community Sports Events (HFX_SFL)". */
  facebook: "Wise Sports Facebook group",
  facebookUrl: "https://www.facebook.com/groups/WiseSports",
  tiktok: "wise_sfl",
  tiktokUrl: "https://www.tiktok.com/@wise_sfl",
  kickoffSlots: ["20:00", "21:00", "22:00", "23:00", "24:00"],
  fees: { team: 800, playersIncluded: 10, extraPlayer: 40, knockoutAddition: 40, minFine: 50, misconductCharge: 100 },
  roster: { min: 10, max: 16, onField: 8, minToStart: 6 },
  prizes: [
    { place: "1st place", prize: "Trophy + $1,000" },
    { place: "2nd place", prize: "$200" },
  ],
};

/** Past champions, edition → winner. */
export const CHAMPIONS: { edition: number; team: string }[] = [
  { edition: 1, team: "Starz FC" },
  { edition: 2, team: "Trap House FC" },
  { edition: 3, team: "Starz FC" },
  { edition: 4, team: "Iconic FC" },
  { edition: 5, team: "Ghost FC" },
  { edition: 6, team: "Trap House FC" },
  { edition: 7, team: "Atlantic Lions FC" },
  { edition: 8, team: "Atlantic Lions FC" },
  { edition: 9, team: "Trap House FC" },
  { edition: 10, team: "Inter de Halifax" },
  { edition: 11, team: "Iconic FC" },
  { edition: 12, team: "Bora Bora" },
];

/** The edition currently being played (shown as "Who's next?"). */
export const CURRENT_EDITION = 13;

export const STAGE_LABEL: Record<string, string> = {
  group: "Group stage",
  crossover: "Crossover",
  quarter: "Quarter-final",
  semi: "Semi-final",
  third: "3rd place",
  final: "Final",
  friendly: "Qualifier friendly",
};

export const STATUS_LABEL: Record<string, string> = {
  scheduled: "Scheduled",
  live: "Live",
  halftime: "Half-time",
  finished: "Full-time",
  postponed: "Postponed",
  cancelled: "Cancelled",
};

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || process.env.URL || "http://localhost:3000").replace(/\/$/, "");
}
