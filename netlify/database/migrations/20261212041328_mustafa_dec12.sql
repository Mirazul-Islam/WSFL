-- Mustafa referees Match 3, Shaheen FC v Banu Umayyah (Sat Dec 12, 12 AM, Field 3), whatever its status.
WITH ref AS (
  SELECT id FROM users
  WHERE active AND (role = 'referee' OR can_referee) AND split_part(lower(trim(name)), ' ', 1) IN ('mustafa', 'moustafa')
  ORDER BY (role = 'referee') DESC, id LIMIT 1
)
UPDATE matches SET referee_id = (SELECT id FROM ref), updated_at = now()
WHERE EXISTS (SELECT 1 FROM ref)
  AND season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1)
  AND kickoff_at = (timestamp '2026-12-12 00:00' AT TIME ZONE 'America/Halifax') AND field = 'Field 3'
  AND home_team_id = (SELECT id FROM teams WHERE season_id = matches.season_id AND lower(name) = 'shaheen fc')
  AND away_team_id = (SELECT id FROM teams WHERE season_id = matches.season_id AND lower(name) = 'banu umayyah');
