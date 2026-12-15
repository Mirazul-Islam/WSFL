-- 223 VIII Shadow Leopards v Moshe FC (Mon Dec 14, 11 PM) was 9–2, not 8–2: the team's list shows a second goal for
-- "Mata" (#8, minute not known) that the referee's sheet missed. The sheet's caution was #8 at 35' (the "8" was his
-- shirt number, not a minute), so the two unknown-player yellows become one yellow for #8 at 35'.
-- Only acts while 223 have exactly 8 goals in that game, so it is safe to run again.
WITH ssn AS (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1),
ko AS (SELECT timestamp '2026-12-14 23:00' AT TIME ZONE 'America/Halifax' AS t),
tm AS (
  SELECT
    (SELECT id FROM teams WHERE season_id = (SELECT id FROM ssn) AND lower(name) = '223 viii shadow leopards') AS leo,
    (SELECT id FROM teams WHERE season_id = (SELECT id FROM ssn) AND lower(name) = 'moshe fc') AS mos
),
g AS (
  SELECT m.id FROM matches m, tm, ko
  WHERE m.season_id = (SELECT id FROM ssn) AND m.kickoff_at = ko.t
    AND ((m.home_team_id = tm.leo AND m.away_team_id = tm.mos) OR (m.home_team_id = tm.mos AND m.away_team_id = tm.leo))
    AND (SELECT count(*) FROM match_events e WHERE e.match_id = m.id AND e.team_id = tm.leo AND e.type IN ('goal', 'penalty_goal', 'own_goal')) = 8
  LIMIT 1
),
p8 AS (SELECT p.id FROM players p, tm WHERE p.team_id = tm.leo AND p.jersey_number = 8 ORDER BY p.id LIMIT 1),
drop_yellows AS (
  DELETE FROM match_events e USING g, tm
  WHERE e.match_id = g.id AND e.team_id = tm.leo AND e.type = 'yellow' AND e.player_id IS NULL
  RETURNING e.id
),
add_events AS (
  INSERT INTO match_events (match_id, team_id, player_id, type, minute, note, created_at)
  SELECT g.id, tm.leo, (SELECT id FROM p8), v.type, v.minute, v.note, ko.t + make_interval(mins => v.at)
  FROM g, tm, ko, (VALUES ('yellow', 35, 'From the match sheet: #8', 35), ('goal', NULL::int, 'Second goal for #8 (team list), minute not known', 50)) AS v(type, minute, note, at)
  RETURNING id
)
UPDATE matches m SET
  home_score = CASE WHEN m.home_team_id = tm.leo THEN 9 ELSE 2 END,
  away_score = CASE WHEN m.away_team_id = tm.leo THEN 9 ELSE 2 END,
  updated_at = now()
FROM g, tm
WHERE m.id = g.id;
