-- Schedule and referee update (handwritten note, Dec 11). Only unplayed games are touched, each move is
-- guarded by its old date and teams, so this is safe to run again and does nothing on other databases.
--   Match 3  Shaheen FC v Banu Umayyah (crossover): Sat Dec 12 12 AM F3  ->  Mon Dec 14 11 PM Field 1
--   Match 23 Iconic v Moshe FC (Group B):            Sat Jan 9 12 AM F1   ->  Thu Dec 17 11 PM Field 1
--   Semi-final A1 v B2:                              Sat Jan 23 (TBC)     ->  Thu Jan 28 (TBC)
-- The two moved games start without a referee (Haroon takes them once his account is created).
WITH ssn AS (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1),
tm AS (
  SELECT
    (SELECT id FROM teams WHERE season_id = (SELECT id FROM ssn) AND lower(name) = 'shaheen fc') AS sha,
    (SELECT id FROM teams WHERE season_id = (SELECT id FROM ssn) AND lower(name) = 'banu umayyah') AS ban
)
UPDATE matches SET kickoff_at = (timestamp '2026-12-14 23:00' AT TIME ZONE 'America/Halifax'), time_tbc = false, field = 'Field 1', referee_id = NULL, updated_at = now()
FROM tm
WHERE matches.season_id = (SELECT id FROM ssn) AND matches.status = 'scheduled' AND matches.stage = 'crossover'
  AND matches.kickoff_at = (timestamp '2026-12-12 00:00' AT TIME ZONE 'America/Halifax')
  AND ((matches.home_team_id = tm.sha AND matches.away_team_id = tm.ban) OR (matches.home_team_id = tm.ban AND matches.away_team_id = tm.sha));
--> statement-breakpoint
WITH ssn AS (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1),
tm AS (
  SELECT
    (SELECT id FROM teams WHERE season_id = (SELECT id FROM ssn) AND lower(name) = 'iconic') AS ico,
    (SELECT id FROM teams WHERE season_id = (SELECT id FROM ssn) AND lower(name) = 'moshe fc') AS mos
)
UPDATE matches SET kickoff_at = (timestamp '2026-12-17 23:00' AT TIME ZONE 'America/Halifax'), time_tbc = false, field = 'Field 1', referee_id = NULL, updated_at = now()
FROM tm
WHERE matches.season_id = (SELECT id FROM ssn) AND matches.status = 'scheduled' AND matches.stage = 'group'
  AND matches.kickoff_at = (timestamp '2027-01-09 00:00' AT TIME ZONE 'America/Halifax')
  AND ((matches.home_team_id = tm.ico AND matches.away_team_id = tm.mos) OR (matches.home_team_id = tm.mos AND matches.away_team_id = tm.ico));
--> statement-breakpoint
UPDATE matches SET kickoff_at = (timestamp '2027-01-28 12:00' AT TIME ZONE 'America/Halifax'), time_tbc = true, updated_at = now()
WHERE season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1)
  AND status = 'scheduled' AND stage = 'semi'
  AND (kickoff_at AT TIME ZONE 'America/Halifax')::date = date '2027-01-23'
  AND coalesce(home_label, '') = 'A1' AND coalesce(away_label, '') = 'B2';
--> statement-breakpoint
-- Referees by slot (local time + field). A referee is found by the first word of their name; a name with
-- no referee account is skipped and that game keeps whoever it had.
WITH plan(ts, field, who) AS (
  VALUES
    ('2026-12-15 23:00', 'Field 2', 'mustafa'),
    ('2026-12-15 23:00', 'Field 3', 'billy'),
    ('2026-12-17 23:00', 'Field 2', 'mahmoud'),
    ('2026-12-17 23:00', 'Field 3', 'jordan'),
    ('2026-12-22 21:00', 'Field 1', 'mustafa'),
    ('2026-12-22 22:00', 'Field 1', 'islombik'),
    ('2026-12-23 22:00', 'Field 3', 'mahmoud'),
    ('2026-12-27 22:00', 'Field 3', 'islombik'),
    ('2026-12-27 23:00', 'Field 3', 'islombik'),
    ('2026-12-28 21:00', 'Field 3', 'mahmoud'),
    ('2026-12-29 22:00', 'Field 3', 'ashok'),
    ('2026-12-29 23:00', 'Field 3', 'mustafa'),
    ('2027-01-21 23:00', 'Field 3', 'mahmoud')
),
refs AS (
  SELECT DISTINCT ON (split_part(lower(trim(name)), ' ', 1)) id, split_part(lower(trim(name)), ' ', 1) AS who
  FROM users
  WHERE active AND (role = 'referee' OR can_referee)
  ORDER BY split_part(lower(trim(name)), ' ', 1), (role = 'referee') DESC, id
),
target AS (
  SELECT m.id AS match_id, r.id AS ref_id
  FROM plan p
  JOIN refs r ON r.who = p.who
  JOIN matches m ON m.kickoff_at = (p.ts::timestamp AT TIME ZONE 'America/Halifax') AND m.field = p.field
  WHERE m.season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND m.status = 'scheduled'
)
UPDATE matches SET referee_id = target.ref_id, updated_at = now() FROM target WHERE matches.id = target.match_id;
--> statement-breakpoint
-- A captain who also referees is never left refereeing their own team's game.
UPDATE matches SET referee_id = NULL
WHERE status = 'scheduled' AND referee_id IN (SELECT u.id FROM users u WHERE u.role = 'team' AND u.team_id IN (matches.home_team_id, matches.away_team_id));
