import { relations } from "drizzle-orm";
import { boolean, index, integer, jsonb, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { image } from "./image-column";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

/** admin = super access · referee = scores & match events · team = (future) team manager login */
export type Role = "admin" | "referee" | "team";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").$type<Role>().notNull().default("referee"),
  teamId: integer("team_id"), // reserved for team-manager logins
  /** A captain (role "team") who also referees: opens the referee console with the same login. */
  canReferee: boolean("can_referee").notNull().default(false),
  phone: text("phone"),
  /** Profile photo (small JPEG data URL). Referees add their own; shown on match pages. */
  photo: image("photo"),
  active: boolean("active").notNull().default(true),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  /** When a referee watched or skipped the "how to referee" video (it opens automatically until then). */
  tutorialSeenAt: timestamp("tutorial_seen_at", { withTimezone: true }),
  createdAt: createdAt(),
});

export const seasons = pgTable("seasons", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(), // e.g. "13th Annual Tournament"
  label: text("label").notNull().default(""), // e.g. "Winter 2026"
  startsOn: text("starts_on"), // YYYY-MM-DD
  paymentDeadline: text("payment_deadline"),
  venue: text("venue").notNull().default("BMO Centre"),
  qualifiersPerGroup: integer("qualifiers_per_group").notNull().default(2),
  /** Points for crossover (cross-group) matches; group matches are always 3/1/0. */
  crossoverWinPoints: integer("crossover_win_points").notNull().default(1),
  crossoverDrawPoints: integer("crossover_draw_points").notNull().default(0),
  isActive: boolean("is_active").notNull().default(false),
  registrationOpen: boolean("registration_open").notNull().default(false),
  createdAt: createdAt(),
});

export const groups = pgTable("groups", {
  id: serial("id").primaryKey(),
  seasonId: integer("season_id").notNull().references(() => seasons.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const teams = pgTable(
  "teams",
  {
    id: serial("id").primaryKey(),
    seasonId: integer("season_id").notNull().references(() => seasons.id, { onDelete: "cascade" }),
    groupId: integer("group_id").references(() => groups.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    shortName: text("short_name").notNull(),
    primaryColor: text("primary_color").notNull().default("#FFC21A"),
    secondaryColor: text("secondary_color").notNull().default("#0B0B0E"),
    logo: image("logo"), // small data URL
    captainName: text("captain_name"),
    contactEmail: text("contact_email"),
    contactPhone: text("contact_phone"),
    amountPaid: integer("amount_paid").notNull().default(0), // whole dollars
    waiverToken: text("waiver_token").notNull().unique(),
    /** Private link for the captain to manage the roster and send players their personal waiver links. */
    captainToken: text("captain_token").notNull().unique(),
    notes: text("notes"),
    createdAt: createdAt(),
  },
  (t) => [index("teams_season_idx").on(t.seasonId)],
);

export type PlayerStatus = "active" | "suspended" | "banned";

export const players = pgTable(
  "players",
  {
    id: serial("id").primaryKey(),
    teamId: integer("team_id").notNull().references(() => teams.id, { onDelete: "cascade" }),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    jerseyNumber: integer("jersey_number"),
    position: text("position"), // GK / DEF / MID / FWD
    dateOfBirth: text("date_of_birth"),
    email: text("email"),
    phone: text("phone"),
    photo: image("photo"),
    isCaptain: boolean("is_captain").notNull().default(false),
    status: text("status").$type<PlayerStatus>().notNull().default("active"),
    statusNote: text("status_note"),
    waiverToken: text("waiver_token").notNull().unique(),
    /** Last time the waiver link was emailed to the player (stops repeat sends). */
    inviteSentAt: timestamp("invite_sent_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("players_team_idx").on(t.teamId)],
);

export const waivers = pgTable(
  "waivers",
  {
    id: serial("id").primaryKey(),
    playerId: integer("player_id").notNull().references(() => players.id, { onDelete: "cascade" }),
    version: text("version").notNull(),
    fullName: text("full_name").notNull(),
    dateOfBirth: text("date_of_birth").notNull(),
    email: text("email"),
    phone: text("phone"),
    emergencyName: text("emergency_name").notNull(),
    emergencyPhone: text("emergency_phone").notNull(),
    emergencyRelation: text("emergency_relation"),
    /** Medical conditions, injuries and other safety notes. */
    medicalNotes: text("medical_notes"),
    allergies: text("allergies"),
    medications: text("medications"),
    isMinor: boolean("is_minor").notNull().default(false),
    guardianName: text("guardian_name"),
    guardianSignature: text("guardian_signature"),
    guardianRelation: text("guardian_relation"),
    guardianPhone: text("guardian_phone"),
    guardianEmail: text("guardian_email"),
    signature: text("signature").notNull(), // PNG data URL
    mediaConsent: boolean("media_consent").notNull().default(true),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    signedAt: timestamp("signed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("waivers_player_uq").on(t.playerId)],
);

export type MatchStage = "group" | "crossover" | "quarter" | "semi" | "third" | "final" | "friendly";
export type MatchStatus = "scheduled" | "live" | "halftime" | "finished" | "postponed" | "cancelled";

export const matches = pgTable(
  "matches",
  {
    id: serial("id").primaryKey(),
    seasonId: integer("season_id").notNull().references(() => seasons.id, { onDelete: "cascade" }),
    groupId: integer("group_id").references(() => groups.id, { onDelete: "set null" }),
    stage: text("stage").$type<MatchStage>().notNull().default("group"),
    round: integer("round"),
    homeTeamId: integer("home_team_id").references(() => teams.id, { onDelete: "set null" }),
    awayTeamId: integer("away_team_id").references(() => teams.id, { onDelete: "set null" }),
    homeLabel: text("home_label"), // placeholder like "Winner SF1" when team not yet known
    awayLabel: text("away_label"),
    kickoffAt: timestamp("kickoff_at", { withTimezone: true }),
    /** Date is known but kick-off time is still to be confirmed. */
    timeTbc: boolean("time_tbc").notNull().default(false),
    field: text("field"),
    refereeId: integer("referee_id").references(() => users.id, { onDelete: "set null" }),
    status: text("status").$type<MatchStatus>().notNull().default("scheduled"),
    halfLength: integer("half_length").notNull().default(25),
    firstHalfStartedAt: timestamp("first_half_started_at", { withTimezone: true }),
    secondHalfStartedAt: timestamp("second_half_started_at", { withTimezone: true }),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    /** Set while the referee has stopped the clock; on resume the current half start moves forward by the pause. */
    pausedAt: timestamp("paused_at", { withTimezone: true }),
    homeScore: integer("home_score").notNull().default(0),
    awayScore: integer("away_score").notNull().default(0),
    homePens: integer("home_pens"),
    awayPens: integer("away_pens"),
    forfeitBy: text("forfeit_by").$type<"home" | "away" | "both" | null>(), // both = neither team showed up
    streamUrl: text("stream_url"),
    notes: text("notes"),
    refereeReport: text("referee_report"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: createdAt(),
  },
  (t) => [index("matches_season_idx").on(t.seasonId), index("matches_kickoff_idx").on(t.kickoffAt)],
);

export type EventType = "goal" | "penalty_goal" | "own_goal" | "yellow" | "red";

export const matchEvents = pgTable(
  "match_events",
  {
    id: serial("id").primaryKey(),
    matchId: integer("match_id").notNull().references(() => matches.id, { onDelete: "cascade" }),
    teamId: integer("team_id").notNull().references(() => teams.id, { onDelete: "cascade" }), // team credited
    playerId: integer("player_id").references(() => players.id, { onDelete: "set null" }),
    type: text("type").$type<EventType>().notNull(),
    minute: integer("minute"),
    note: text("note"),
    createdBy: integer("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("events_match_idx").on(t.matchId)],
);

export const deductions = pgTable("deductions", {
  id: serial("id").primaryKey(),
  seasonId: integer("season_id").notNull().references(() => seasons.id, { onDelete: "cascade" }),
  teamId: integer("team_id").notNull().references(() => teams.id, { onDelete: "cascade" }),
  matchId: integer("match_id").references(() => matches.id, { onDelete: "set null" }),
  points: integer("points").notNull(),
  reason: text("reason").notNull(),
  createdBy: integer("created_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
});

/** A captain's lineup for one match: 8 starting slots (GK first) in a formation, plus the bench. */
export const lineups = pgTable(
  "lineups",
  {
    id: serial("id").primaryKey(),
    matchId: integer("match_id").notNull().references(() => matches.id, { onDelete: "cascade" }),
    teamId: integer("team_id").notNull().references(() => teams.id, { onDelete: "cascade" }),
    formation: text("formation").notNull(),
    /** Player id per slot, index 0 = goalkeeper; null = empty slot. */
    starters: jsonb("starters").$type<(number | null)[]>().notNull(),
    bench: jsonb("bench").$type<number[]>().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("lineups_match_team_uq").on(t.matchId, t.teamId)],
);
export type Lineup = typeof lineups.$inferSelect;

/** Every email the site tried to send, so the admin can see what went out and why something failed. */
export const emailLog = pgTable(
  "email_log",
  {
    id: serial("id").primaryKey(),
    to: text("to").notNull(),
    subject: text("subject").notNull(),
    status: text("status").$type<"sent" | "failed" | "skipped">().notNull(),
    error: text("error"),
    createdAt: createdAt(),
  },
  (t) => [index("email_log_created_idx").on(t.createdAt)],
);

export type SponsorTier = "title" | "gold" | "silver" | "bronze";

/** League sponsors, shown on /sponsors and in the site footer. Managed in Admin -> Sponsors. */
export const sponsors = pgTable("sponsors", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  tier: text("tier").$type<SponsorTier>().notNull().default("bronze"),
  /** Logo as a small PNG data URL (cleaned up in the browser before upload). */
  logo: image("logo"),
  url: text("url"),
  blurb: text("blurb"),
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
});
export type Sponsor = typeof sponsors.$inferSelect;

/** Messages from the public contact form. Kept even if the email notification fails. */
export const contactMessages = pgTable("contact_messages", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  topic: text("topic").notNull(),
  message: text("message").notNull(),
  ipAddress: text("ip_address"),
  handled: boolean("handled").notNull().default(false),
  createdAt: createdAt(),
});
export type ContactMessage = typeof contactMessages.$inferSelect;

export type ApplicationStatus = "new" | "contacted" | "hired" | "declined";

/** Applications from the public careers page. Kept even if the email notification fails. */
export const jobApplications = pgTable("job_applications", {
  id: serial("id").primaryKey(),
  /** Role key from lib/careers.ts. */
  role: text("role").notNull(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  /** Nights the person can usually work, e.g. ["Fri", "Sat"]. */
  availability: jsonb("availability").$type<string[]>().notNull(),
  experience: text("experience").notNull(),
  message: text("message"),
  status: text("status").$type<ApplicationStatus>().notNull().default("new"),
  ipAddress: text("ip_address"),
  createdAt: createdAt(),
});
export type JobApplication = typeof jobApplications.$inferSelect;

export const auditLog = pgTable("audit_log", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  details: text("details"),
  createdAt: createdAt(),
});

// ---- relations (for db.query.*) ----
export const seasonsRelations = relations(seasons, ({ many }) => ({ groups: many(groups), teams: many(teams) }));
export const groupsRelations = relations(groups, ({ one, many }) => ({
  season: one(seasons, { fields: [groups.seasonId], references: [seasons.id] }),
  teams: many(teams),
}));
export const teamsRelations = relations(teams, ({ one, many }) => ({
  season: one(seasons, { fields: [teams.seasonId], references: [seasons.id] }),
  group: one(groups, { fields: [teams.groupId], references: [groups.id] }),
  players: many(players),
}));
export const playersRelations = relations(players, ({ one }) => ({
  team: one(teams, { fields: [players.teamId], references: [teams.id] }),
  waiver: one(waivers, { fields: [players.id], references: [waivers.playerId] }),
}));
export const waiversRelations = relations(waivers, ({ one }) => ({
  player: one(players, { fields: [waivers.playerId], references: [players.id] }),
}));
export const matchesRelations = relations(matches, ({ one, many }) => ({
  homeTeam: one(teams, { fields: [matches.homeTeamId], references: [teams.id], relationName: "home" }),
  awayTeam: one(teams, { fields: [matches.awayTeamId], references: [teams.id], relationName: "away" }),
  group: one(groups, { fields: [matches.groupId], references: [groups.id] }),
  referee: one(users, { fields: [matches.refereeId], references: [users.id] }),
  events: many(matchEvents),
}));
export const matchEventsRelations = relations(matchEvents, ({ one }) => ({
  match: one(matches, { fields: [matchEvents.matchId], references: [matches.id] }),
  team: one(teams, { fields: [matchEvents.teamId], references: [teams.id] }),
  player: one(players, { fields: [matchEvents.playerId], references: [players.id] }),
}));
export const deductionsRelations = relations(deductions, ({ one }) => ({
  team: one(teams, { fields: [deductions.teamId], references: [teams.id] }),
}));
export const auditRelations = relations(auditLog, ({ one }) => ({
  user: one(users, { fields: [auditLog.userId], references: [users.id] }),
}));

export type User = typeof users.$inferSelect;
export type Season = typeof seasons.$inferSelect;
export type Group = typeof groups.$inferSelect;
export type Team = typeof teams.$inferSelect;
export type Player = typeof players.$inferSelect;
export type Waiver = typeof waivers.$inferSelect;
export type Match = typeof matches.$inferSelect;
export type MatchEvent = typeof matchEvents.$inferSelect;
export type Deduction = typeof deductions.$inferSelect;
