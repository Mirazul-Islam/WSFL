-- Data fix for the two Mon Dec 14, 11 PM games, from the referee's match sheet and the organizer:
--   * 223 VIII Shadow Leopards 8–2 Moshe FC (Group B). The console had 1–1.
--   * Halifax Eagles 1–1 Inter de Halifax (crossover): Kanan and Fabián, minutes not known. The console was
--     left "live" at 0–0.
-- Both games are set to full time with the clock as it should have run (kick-off 11 PM Halifax).
-- A crossover draw is worth 1 point to each team from now on (season setting).
-- Matches are found by teams and kick-off, so this does nothing on other databases.
WITH ssn AS (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1),
ko AS (SELECT timestamp '2026-12-14 23:00' AT TIME ZONE 'America/Halifax' AS t),
tm AS (
  SELECT
    (SELECT id FROM teams WHERE season_id = (SELECT id FROM ssn) AND lower(name) = '223 viii shadow leopards') AS leo,
    (SELECT id FROM teams WHERE season_id = (SELECT id FROM ssn) AND lower(name) = 'moshe fc') AS mos,
    (SELECT id FROM teams WHERE season_id = (SELECT id FROM ssn) AND lower(name) = 'halifax eagles') AS eag,
    (SELECT id FROM teams WHERE season_id = (SELECT id FROM ssn) AND lower(name) = 'inter de halifax') AS idh
),
targets AS (
  SELECT m.id, m.home_team_id, m.away_team_id,
    CASE WHEN tm.leo IN (m.home_team_id, m.away_team_id) THEN 'leo' ELSE 'eag' END AS game
  FROM matches m, tm, ko
  WHERE m.season_id = (SELECT id FROM ssn) AND m.kickoff_at = ko.t
    AND (
      (m.home_team_id = tm.leo AND m.away_team_id = tm.mos) OR (m.home_team_id = tm.mos AND m.away_team_id = tm.leo)
      OR (m.home_team_id = tm.eag AND m.away_team_id = tm.idh) OR (m.home_team_id = tm.idh AND m.away_team_id = tm.eag)
    )
)
DELETE FROM match_events WHERE match_id IN (SELECT id FROM targets);
--> statement-breakpoint
WITH ssn AS (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1),
ko AS (SELECT timestamp '2026-12-14 23:00' AT TIME ZONE 'America/Halifax' AS t),
tm AS (
  SELECT
    (SELECT id FROM teams WHERE season_id = (SELECT id FROM ssn) AND lower(name) = '223 viii shadow leopards') AS leo,
    (SELECT id FROM teams WHERE season_id = (SELECT id FROM ssn) AND lower(name) = 'moshe fc') AS mos,
    (SELECT id FROM teams WHERE season_id = (SELECT id FROM ssn) AND lower(name) = 'halifax eagles') AS eag,
    (SELECT id FROM teams WHERE season_id = (SELECT id FROM ssn) AND lower(name) = 'inter de halifax') AS idh
),
games AS (
  SELECT m.id,
    CASE WHEN tm.leo IN (m.home_team_id, m.away_team_id) THEN 'leo' ELSE 'eag' END AS game
  FROM matches m, tm, ko
  WHERE m.season_id = (SELECT id FROM ssn) AND m.kickoff_at = ko.t
    AND (
      (m.home_team_id = tm.leo AND m.away_team_id = tm.mos) OR (m.home_team_id = tm.mos AND m.away_team_id = tm.leo)
      OR (m.home_team_id = tm.eag AND m.away_team_id = tm.idh) OR (m.home_team_id = tm.idh AND m.away_team_id = tm.eag)
    )
),
-- game, side, type, minute, shirt number, first-name pattern
sheet (game, side, type, minute, shirt, fname) AS (
  VALUES
    ('leo', 'leo', 'goal', 9, 7, NULL),
    ('leo', 'leo', 'yellow', 8, NULL, NULL),
    ('leo', 'leo', 'goal', 13, 7, NULL),
    ('leo', 'leo', 'goal', 17, 3, NULL),
    ('leo', 'mos', 'goal', 18, 16, NULL),
    ('leo', 'leo', 'goal', 25, 7, NULL),
    ('leo', 'leo', 'yellow', 35, NULL, NULL),
    ('leo', 'leo', 'goal', 43, 8, NULL),
    ('leo', 'leo', 'goal', 45, 7, NULL),
    ('leo', 'leo', 'goal', 46, 11, NULL),
    ('leo', 'leo', 'goal', 49, 10, NULL),
    ('leo', 'mos', 'goal', 52, 9, NULL),
    ('eag', 'eag', 'goal', NULL, NULL, 'kanan|knan'),
    ('eag', 'idh', 'goal', NULL, NULL, 'fabi.n')
),
rows AS (
  SELECT g.id AS match_id, s.*,
    CASE s.side WHEN 'leo' THEN tm.leo WHEN 'mos' THEN tm.mos WHEN 'eag' THEN tm.eag ELSE tm.idh END AS team_id,
    row_number() OVER () AS ord
  FROM sheet s JOIN games g ON g.game = s.game, tm
)
INSERT INTO match_events (match_id, team_id, player_id, type, minute, note, created_at)
SELECT r.match_id, r.team_id,
  (SELECT p.id FROM players p
    WHERE p.team_id = r.team_id
      AND ((r.shirt IS NOT NULL AND p.jersey_number = r.shirt)
        OR (r.fname IS NOT NULL AND lower(p.first_name) ~ ('^(' || r.fname || ')$')))
    ORDER BY p.id LIMIT 1),
  r.type, r.minute,
  CASE WHEN r.shirt IS NOT NULL THEN 'From the match sheet: #' || r.shirt ELSE 'From the match sheet' END,
  ko.t + make_interval(mins => coalesce(r.minute, 50)) + make_interval(secs => r.ord::int)
FROM rows r, (SELECT timestamp '2026-12-14 23:00' AT TIME ZONE 'America/Halifax' AS t) ko
ORDER BY r.ord;
--> statement-breakpoint
WITH ssn AS (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1),
ko AS (SELECT timestamp '2026-12-14 23:00' AT TIME ZONE 'America/Halifax' AS t),
tm AS (
  SELECT
    (SELECT id FROM teams WHERE season_id = (SELECT id FROM ssn) AND lower(name) = '223 viii shadow leopards') AS leo,
    (SELECT id FROM teams WHERE season_id = (SELECT id FROM ssn) AND lower(name) = 'moshe fc') AS mos,
    (SELECT id FROM teams WHERE season_id = (SELECT id FROM ssn) AND lower(name) = 'halifax eagles') AS eag,
    (SELECT id FROM teams WHERE season_id = (SELECT id FROM ssn) AND lower(name) = 'inter de halifax') AS idh
)
UPDATE matches m SET
  status = 'finished',
  forfeit_by = NULL,
  paused_at = NULL,
  first_half_started_at = ko.t,
  second_half_started_at = ko.t + interval '30 minutes',
  ended_at = ko.t + interval '30 minutes' + CASE WHEN tm.leo IN (m.home_team_id, m.away_team_id) THEN interval '28 minutes' ELSE interval '25 minutes' END,
  home_score = (SELECT count(*) FROM match_events e WHERE e.match_id = m.id AND e.team_id = m.home_team_id AND e.type IN ('goal', 'penalty_goal', 'own_goal')),
  away_score = (SELECT count(*) FROM match_events e WHERE e.match_id = m.id AND e.team_id = m.away_team_id AND e.type IN ('goal', 'penalty_goal', 'own_goal')),
  home_pens = NULL,
  away_pens = NULL,
  updated_at = now()
FROM tm, ko
WHERE m.season_id = (SELECT id FROM ssn) AND m.kickoff_at = ko.t
  AND (
    (m.home_team_id = tm.leo AND m.away_team_id = tm.mos) OR (m.home_team_id = tm.mos AND m.away_team_id = tm.leo)
    OR (m.home_team_id = tm.eag AND m.away_team_id = tm.idh) OR (m.home_team_id = tm.idh AND m.away_team_id = tm.eag)
  );
--> statement-breakpoint
UPDATE seasons SET crossover_draw_points = 1
WHERE id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1)
  AND lower(label) LIKE '%winter 2026%' AND crossover_draw_points = 0;
