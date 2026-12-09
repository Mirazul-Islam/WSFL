-- Schedule update (new official image): two pairs of games swap teams. Each time slot keeps its
-- match row, field and referee; only the teams (and "Match N" note) change, and saved lineups follow
-- their team. Only touches games that are still 'scheduled' and still have the old teams, so it is
-- safe to run again and does nothing on databases without this season.
--   Dec 10 11 PM F2: Halifax Eagles v Inter de Halifax  ->  CICrack FC v Moshe FC        (Match 2)
--   Dec 14 11 PM F2: CICrack FC v Moshe FC              ->  Halifax Eagles v Inter de Halifax (Match 4)
--   Dec 14 11 PM F3: Inter de Halifax v 223 VIII        ->  223 VIII v Moshe FC          (Match 5)
--   Dec 17 11 PM F3: 223 VIII v Moshe FC                ->  Inter de Halifax v 223 VIII  (Match 9)

-- Swap 1: lineups first (rows are found by their old teams), then the teams.
WITH tm AS (SELECT (SELECT id FROM teams WHERE season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND lower(name) = 'halifax eagles') AS eag, (SELECT id FROM teams WHERE season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND lower(name) = 'inter de halifax') AS inter, (SELECT id FROM teams WHERE season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND lower(name) = 'cicrack fc') AS cic, (SELECT id FROM teams WHERE season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND lower(name) = 'moshe fc') AS mos, (SELECT id FROM teams WHERE season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND lower(name) = '223 viii shadow leopards') AS leo),
r1 AS (SELECT m.id FROM matches m, tm WHERE m.season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND m.status = 'scheduled' AND m.kickoff_at = (timestamp '2026-12-10 23:00' AT TIME ZONE 'America/Halifax') AND ((m.home_team_id = tm.eag AND m.away_team_id = tm.inter) OR (m.home_team_id = tm.inter AND m.away_team_id = tm.eag)) LIMIT 1),
r2 AS (SELECT m.id FROM matches m, tm WHERE m.season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND m.status = 'scheduled' AND m.kickoff_at = (timestamp '2026-12-14 23:00' AT TIME ZONE 'America/Halifax') AND ((m.home_team_id = tm.cic AND m.away_team_id = tm.mos) OR (m.home_team_id = tm.mos AND m.away_team_id = tm.cic)) LIMIT 1)
UPDATE lineups SET match_id = CASE WHEN lineups.match_id = (SELECT id FROM r1) THEN (SELECT id FROM r2) ELSE (SELECT id FROM r1) END
WHERE EXISTS (SELECT 1 FROM r1) AND EXISTS (SELECT 1 FROM r2) AND lineups.match_id IN ((SELECT id FROM r1), (SELECT id FROM r2));
--> statement-breakpoint
WITH tm AS (SELECT (SELECT id FROM teams WHERE season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND lower(name) = 'halifax eagles') AS eag, (SELECT id FROM teams WHERE season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND lower(name) = 'inter de halifax') AS inter, (SELECT id FROM teams WHERE season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND lower(name) = 'cicrack fc') AS cic, (SELECT id FROM teams WHERE season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND lower(name) = 'moshe fc') AS mos, (SELECT id FROM teams WHERE season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND lower(name) = '223 viii shadow leopards') AS leo),
r1 AS (SELECT m.id FROM matches m, tm WHERE m.season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND m.status = 'scheduled' AND m.kickoff_at = (timestamp '2026-12-10 23:00' AT TIME ZONE 'America/Halifax') AND ((m.home_team_id = tm.eag AND m.away_team_id = tm.inter) OR (m.home_team_id = tm.inter AND m.away_team_id = tm.eag)) LIMIT 1),
r2 AS (SELECT m.id FROM matches m, tm WHERE m.season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND m.status = 'scheduled' AND m.kickoff_at = (timestamp '2026-12-14 23:00' AT TIME ZONE 'America/Halifax') AND ((m.home_team_id = tm.cic AND m.away_team_id = tm.mos) OR (m.home_team_id = tm.mos AND m.away_team_id = tm.cic)) LIMIT 1),
plan AS (
  SELECT r1.id AS mid, tm.cic AS h, tm.mos AS a, 'Match 2' AS note FROM r1, r2, tm
  UNION ALL
  SELECT r2.id, tm.eag, tm.inter, 'Match 4' FROM r1, r2, tm
)
UPDATE matches SET home_team_id = plan.h, away_team_id = plan.a, notes = plan.note FROM plan WHERE matches.id = plan.mid;
--> statement-breakpoint
-- Swap 2: 223 VIII plays in both games, so its two lineups swap contents rather than rows.
WITH tm AS (SELECT (SELECT id FROM teams WHERE season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND lower(name) = 'halifax eagles') AS eag, (SELECT id FROM teams WHERE season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND lower(name) = 'inter de halifax') AS inter, (SELECT id FROM teams WHERE season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND lower(name) = 'cicrack fc') AS cic, (SELECT id FROM teams WHERE season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND lower(name) = 'moshe fc') AS mos, (SELECT id FROM teams WHERE season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND lower(name) = '223 viii shadow leopards') AS leo),
r3 AS (SELECT m.id FROM matches m, tm WHERE m.season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND m.status = 'scheduled' AND m.kickoff_at = (timestamp '2026-12-14 23:00' AT TIME ZONE 'America/Halifax') AND ((m.home_team_id = tm.inter AND m.away_team_id = tm.leo) OR (m.home_team_id = tm.leo AND m.away_team_id = tm.inter)) LIMIT 1),
r4 AS (SELECT m.id FROM matches m, tm WHERE m.season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND m.status = 'scheduled' AND m.kickoff_at = (timestamp '2026-12-17 23:00' AT TIME ZONE 'America/Halifax') AND ((m.home_team_id = tm.leo AND m.away_team_id = tm.mos) OR (m.home_team_id = tm.mos AND m.away_team_id = tm.leo)) LIMIT 1)
UPDATE lineups l SET formation = o.formation, starters = o.starters, bench = o.bench, updated_at = o.updated_at
FROM lineups o, r3, r4, tm
WHERE l.team_id = tm.leo AND o.team_id = tm.leo AND ((l.match_id = r3.id AND o.match_id = r4.id) OR (l.match_id = r4.id AND o.match_id = r3.id));
--> statement-breakpoint
WITH tm AS (SELECT (SELECT id FROM teams WHERE season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND lower(name) = 'halifax eagles') AS eag, (SELECT id FROM teams WHERE season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND lower(name) = 'inter de halifax') AS inter, (SELECT id FROM teams WHERE season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND lower(name) = 'cicrack fc') AS cic, (SELECT id FROM teams WHERE season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND lower(name) = 'moshe fc') AS mos, (SELECT id FROM teams WHERE season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND lower(name) = '223 viii shadow leopards') AS leo),
r3 AS (SELECT m.id FROM matches m, tm WHERE m.season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND m.status = 'scheduled' AND m.kickoff_at = (timestamp '2026-12-14 23:00' AT TIME ZONE 'America/Halifax') AND ((m.home_team_id = tm.inter AND m.away_team_id = tm.leo) OR (m.home_team_id = tm.leo AND m.away_team_id = tm.inter)) LIMIT 1),
r4 AS (SELECT m.id FROM matches m, tm WHERE m.season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND m.status = 'scheduled' AND m.kickoff_at = (timestamp '2026-12-17 23:00' AT TIME ZONE 'America/Halifax') AND ((m.home_team_id = tm.leo AND m.away_team_id = tm.mos) OR (m.home_team_id = tm.mos AND m.away_team_id = tm.leo)) LIMIT 1)
UPDATE lineups SET match_id = CASE WHEN lineups.match_id = (SELECT id FROM r3) THEN (SELECT id FROM r4) ELSE (SELECT id FROM r3) END
WHERE EXISTS (SELECT 1 FROM r3) AND EXISTS (SELECT 1 FROM r4) AND lineups.match_id IN ((SELECT id FROM r3), (SELECT id FROM r4))
  AND (lineups.team_id <> (SELECT leo FROM tm) OR (SELECT count(*) FROM lineups x WHERE x.team_id = (SELECT leo FROM tm) AND x.match_id IN ((SELECT id FROM r3), (SELECT id FROM r4))) = 1);
--> statement-breakpoint
WITH tm AS (SELECT (SELECT id FROM teams WHERE season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND lower(name) = 'halifax eagles') AS eag, (SELECT id FROM teams WHERE season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND lower(name) = 'inter de halifax') AS inter, (SELECT id FROM teams WHERE season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND lower(name) = 'cicrack fc') AS cic, (SELECT id FROM teams WHERE season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND lower(name) = 'moshe fc') AS mos, (SELECT id FROM teams WHERE season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND lower(name) = '223 viii shadow leopards') AS leo),
r3 AS (SELECT m.id FROM matches m, tm WHERE m.season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND m.status = 'scheduled' AND m.kickoff_at = (timestamp '2026-12-14 23:00' AT TIME ZONE 'America/Halifax') AND ((m.home_team_id = tm.inter AND m.away_team_id = tm.leo) OR (m.home_team_id = tm.leo AND m.away_team_id = tm.inter)) LIMIT 1),
r4 AS (SELECT m.id FROM matches m, tm WHERE m.season_id = (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1) AND m.status = 'scheduled' AND m.kickoff_at = (timestamp '2026-12-17 23:00' AT TIME ZONE 'America/Halifax') AND ((m.home_team_id = tm.leo AND m.away_team_id = tm.mos) OR (m.home_team_id = tm.mos AND m.away_team_id = tm.leo)) LIMIT 1),
plan AS (
  SELECT r3.id AS mid, tm.leo AS h, tm.mos AS a, 'Match 5' AS note FROM r3, r4, tm
  UNION ALL
  SELECT r4.id, tm.inter, tm.leo, 'Match 9' FROM r3, r4, tm
)
UPDATE matches SET home_team_id = plan.h, away_team_id = plan.a, notes = plan.note FROM plan WHERE matches.id = plan.mid;
--> statement-breakpoint
-- A captain who also referees is never left refereeing their own team's game.
UPDATE matches SET referee_id = NULL
WHERE status = 'scheduled' AND referee_id IN (SELECT u.id FROM users u WHERE u.role = 'team' AND u.team_id IN (matches.home_team_id, matches.away_team_id));
