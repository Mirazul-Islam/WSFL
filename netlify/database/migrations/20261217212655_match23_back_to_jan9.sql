-- Match 23 (Group B) Iconic v Moshe FC goes back to its original slot: Sat Jan 9, 12 AM, Field 1
-- (Friday Jan 8 late night, BMOSC 1). Only if it is still unplayed and still on Thu Dec 17 11 PM.
-- The referee stays as is (Haroon).
WITH ssn AS (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1),
tm AS (
  SELECT
    (SELECT id FROM teams WHERE season_id = (SELECT id FROM ssn) AND lower(name) = 'iconic') AS ico,
    (SELECT id FROM teams WHERE season_id = (SELECT id FROM ssn) AND lower(name) = 'moshe fc') AS mos
)
UPDATE matches SET kickoff_at = (timestamp '2027-01-09 00:00' AT TIME ZONE 'America/Halifax'), time_tbc = false, field = 'Field 1', updated_at = now()
FROM tm
WHERE matches.season_id = (SELECT id FROM ssn) AND matches.status = 'scheduled' AND matches.stage = 'group'
  AND matches.kickoff_at = (timestamp '2026-12-17 23:00' AT TIME ZONE 'America/Halifax')
  AND ((matches.home_team_id = tm.ico AND matches.away_team_id = tm.mos) OR (matches.home_team_id = tm.mos AND matches.away_team_id = tm.ico));
