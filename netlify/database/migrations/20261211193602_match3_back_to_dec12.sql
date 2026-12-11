-- Match 3 (crossover) Shaheen FC v Banu Umayyah goes back to its original slot: Sat Dec 12, 12 AM, Field 3
-- (midnight tonight). Only if it is still unplayed and still on Mon Dec 14 11 PM. The referee stays as is.
WITH ssn AS (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1),
tm AS (
  SELECT
    (SELECT id FROM teams WHERE season_id = (SELECT id FROM ssn) AND lower(name) = 'shaheen fc') AS sha,
    (SELECT id FROM teams WHERE season_id = (SELECT id FROM ssn) AND lower(name) = 'banu umayyah') AS ban
)
UPDATE matches SET kickoff_at = (timestamp '2026-12-12 00:00' AT TIME ZONE 'America/Halifax'), time_tbc = false, field = 'Field 3', updated_at = now()
FROM tm
WHERE matches.season_id = (SELECT id FROM ssn) AND matches.status = 'scheduled' AND matches.stage = 'crossover'
  AND matches.kickoff_at = (timestamp '2026-12-14 23:00' AT TIME ZONE 'America/Halifax')
  AND ((matches.home_team_id = tm.sha AND matches.away_team_id = tm.ban) OR (matches.home_team_id = tm.ban AND matches.away_team_id = tm.sha));
