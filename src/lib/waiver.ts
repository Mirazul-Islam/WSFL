/**
 * Participant waiver. Bump WAIVER_VERSION whenever the wording changes — signed waivers record the
 * version they agreed to, and the admin can ask players to re-sign.
 *
 * IMPORTANT: this is a template drafted from the league handbook. Have it reviewed by a lawyer licensed
 * in Nova Scotia before relying on it.
 */
export const WAIVER_VERSION = "2026.2";

export const WAIVER_TITLE = "Release of Liability, Waiver of Claims, Assumption of Risk & Code of Conduct Agreement";

export type WaiverSection = { id: string; title: string; body: string[] };

/** Version 2026.1: kept word-for-word so waivers signed on it still print the text that was agreed to. */
const SECTIONS_2026_1: WaiverSection[] = [
  {
    id: "risk",
    title: "1. Assumption of risk",
    body: [
      "I am voluntarily participating in the Wise Street Football League (\"Wise SFL\") tournament, including matches, warm-ups, qualifiers and related activities (the \"Activities\"), organized by Wise Group Non-profit (the \"Organizer\") and held at the BMO Centre and any other venue the Organizer selects.",
      "I understand that indoor football is a physical contact sport and involves risks including, but not limited to: collisions with players, walls, goals or equipment; being struck by the ball; slips and falls; sprains, fractures, concussions and other head injuries; cardiac events; aggravation of pre-existing conditions; and, in rare cases, permanent disability or death.",
      "I freely accept and assume all such risks, both known and unknown, whether caused by my own actions, the actions of other participants, referees, volunteers, or the condition of the facility.",
    ],
  },
  {
    id: "release",
    title: "2. Release & waiver of claims",
    body: [
      "In consideration of being allowed to participate, I, for myself, my heirs, executors and assigns, hereby release, waive and discharge the Organizer, Wise SFL, its directors, organizers, volunteers, referees, sponsors and the facility operators (the \"Released Parties\") from any and all claims, demands, losses or damages for personal injury, death, or loss of or damage to property arising from my participation in the Activities, INCLUDING CLAIMS ARISING FROM THE NEGLIGENCE OF THE RELEASED PARTIES, to the fullest extent permitted by law.",
      "I agree to indemnify and hold harmless the Released Parties from any claim brought by me or on my behalf, or arising from my conduct.",
    ],
  },
  {
    id: "medical",
    title: "3. Fitness & medical consent",
    body: [
      "I confirm that I am physically fit to participate and have no medical condition that would make participation unsafe, other than those I have disclosed on this form.",
      "I am responsible for my own health and medical insurance. In an emergency I authorize the Organizer to call emergency services and to obtain first aid or medical treatment for me, and I accept responsibility for any related costs.",
      "I will wear shin pads at all times (and gloves when playing as goalkeeper), as required by the tournament rules.",
    ],
  },
  {
    id: "conduct",
    title: "4. Rules & code of conduct",
    body: [
      "I have read and agree to follow the Wise SFL tournament handbook, including the rules and regulations, match rules, and the zero-tolerance policy on harassment, fighting and disruption.",
      "I understand that discriminatory or hateful language, racism, religious profanity, swearing, aggression or fighting will result in immediate dismissal without appeal, may be reported to police and/or the facility, and may result in a permanent ban. The Organizer reserves the right to pursue legal action against any participant who commits assault.",
      "I understand that fines (minimum $50) and additional team charges (minimum $100) may apply for misconduct as a condition of continued participation, that referee decisions during matches are final, and that no refunds are issued for injury, travel, dismissal or bans.",
      "I am responsible for any damage I cause to facility property or equipment, including retrieving or replacing a ball lodged in the ceiling.",
    ],
  },
  {
    id: "media",
    title: "5. Media consent",
    body: [
      "I consent to the Organizer recording, photographing and live-streaming matches, and to the use of my name, image, likeness, team information and statistics on the Wise SFL website and social media (including Instagram and Facebook) for promotional and non-commercial purposes, without compensation.",
    ],
  },
  {
    id: "general",
    title: "6. General",
    body: [
      "This agreement is governed by the laws of the Province of Nova Scotia and the federal laws of Canada applicable therein. If any part is held invalid, the remainder continues in full force.",
      "I confirm that I have read and understood this agreement, that I am signing it voluntarily, and that my electronic signature below has the same legal effect as a handwritten signature.",
    ],
  },
];

const [risk, release, medical, conduct, , general] = SECTIONS_2026_1;

/** Current version. 2026.2: live scores replace streaming, photo/video consent becomes a choice, privacy section added. */
export const WAIVER_SECTIONS: WaiverSection[] = [
  risk,
  release,
  {
    ...medical,
    body: [
      ...medical.body,
      "If I hit my head or show any sign of a concussion (headache, dizziness, confusion, nausea, blurred vision), I will stop playing and will not return to play that day.",
    ],
  },
  {
    ...conduct,
    body: [
      ...conduct.body,
      "I will play only for the team that registered me, under my own name, and I will not let anyone else play using my registration.",
    ],
  },
  {
    id: "records",
    title: "5. League records & live scores",
    body: [
      "I understand that my name, team, shirt number, goals, cards, suspensions and statistics are recorded by the referees and published on the Wise SFL website (including live match scores) and in league posts on social media. This is part of running the league.",
    ],
  },
  {
    id: "privacy",
    title: "6. Privacy",
    body: [
      "My date of birth, contact details, emergency contact and any medical information I give are kept private. They are seen only by the league organizers and used only to run the league and to help me in an emergency. They are never published, sold or shared with anyone else, except with emergency services or where the law requires it.",
    ],
  },
  { ...general, title: "7. General" },
];

const SECTIONS_BY_VERSION: Record<string, WaiverSection[]> = { "2026.1": SECTIONS_2026_1, [WAIVER_VERSION]: WAIVER_SECTIONS };

/** The exact sections a signed waiver agreed to. */
export const sectionsFor = (version: string) => SECTIONS_BY_VERSION[version] ?? WAIVER_SECTIONS;

/** Optional: players can say no and still play. Saved as waivers.media_consent. */
export const PHOTO_CONSENT =
  "I agree that photos and video clips of me taken at Wise SFL matches can be posted on the Wise SFL website and social media (Instagram, Facebook, TikTok) to promote the league, without payment.";

export const MINOR_CLAUSE =
  "PARENT / GUARDIAN CONSENT: I am the parent or legal guardian of the participant named above, who is under 19 years of age (the age of majority in Nova Scotia). I have read this agreement, consent to the participant's involvement in the Activities, agree to its terms on the participant's behalf and on my own behalf, and accept the risks described.";
