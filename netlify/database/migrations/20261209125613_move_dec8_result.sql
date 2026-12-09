-- Data fix: the Dec 8 game (Match 1, crossover: Bora Bora v 223 VIII Shadow Leopards) was scored on the
-- wrong match row: the Group A game Bora Bora v Shaheen FC. This moves the result, events and report onto
-- Match 1 (Shaheen's side becomes 223 VIII's), puts Bora Bora v Shaheen FC back to "not played", and lifts
-- any automatic red-card suspension it gave a Shaheen player.
-- One statement, so it all happens together. It only acts while the Shaheen game has a result and Match 1
-- is still unplayed with no events, so it is safe to run again and does nothing on other databases.
WITH ssn AS (SELECT id FROM seasons WHERE is_active ORDER BY id DESC LIMIT 1),
tm AS (
  SELECT
    (SELECT id FROM teams WHERE season_id = (SELECT id FROM ssn) AND lower(name) = 'bora bora') AS bor,
    (SELECT id FROM teams WHERE season_id = (SELECT id FROM ssn) AND lower(name) = 'shaheen fc') AS sha,
    (SELECT id FROM teams WHERE season_id = (SELECT id FROM ssn) AND lower(name) = '223 viii shadow leopards') AS leo
),
src AS (
  SELECT m.*,
    CASE WHEN m.home_team_id = tm.bor THEN m.home_score ELSE m.away_score END AS bor_score,
    CASE WHEN m.home_team_id = tm.bor THEN m.away_score ELSE m.home_score END AS oth_score,
    CASE WHEN m.home_team_id = tm.bor THEN m.home_pens ELSE m.away_pens END AS bor_pens,
    CASE WHEN m.home_team_id = tm.bor THEN m.away_pens ELSE m.home_pens END AS oth_pens,
    CASE
      WHEN m.forfeit_by IS NULL THEN NULL
      WHEN (m.forfeit_by = 'home') = (m.home_team_id = tm.bor) THEN 'bor'
      ELSE 'oth'
    END AS forfeit_team
  FROM matches m, tm
  WHERE m.season_id = (SELECT id FROM ssn) AND m.stage = 'group'
    AND ((m.home_team_id = tm.bor AND m.away_team_id = tm.sha) OR (m.home_team_id = tm.sha AND m.away_team_id = tm.bor))
    AND (m.status <> 'scheduled' OR EXISTS (SELECT 1 FROM match_events e WHERE e.match_id = m.id))
  ORDER BY m.id LIMIT 1
),
tgt AS (
  SELECT m.id, m.home_team_id, m.referee_id FROM matches m, tm
  WHERE m.season_id = (SELECT id FROM ssn) AND m.stage = 'crossover' AND m.status = 'scheduled'
    AND ((m.home_team_id = tm.bor AND m.away_team_id = tm.leo) OR (m.home_team_id = tm.leo AND m.away_team_id = tm.bor))
    AND NOT EXISTS (SELECT 1 FROM match_events e WHERE e.match_id = m.id)
  ORDER BY m.kickoff_at NULLS LAST, m.id LIMIT 1
),
fix_target AS (
  UPDATE matches SET
    status = src.status,
    half_length = src.half_length,
    first_half_started_at = src.first_half_started_at,
    second_half_started_at = src.second_half_started_at,
    ended_at = src.ended_at,
    paused_at = src.paused_at,
    home_score = CASE WHEN tgt.home_team_id = tm.bor THEN src.bor_score ELSE src.oth_score END,
    away_score = CASE WHEN tgt.home_team_id = tm.bor THEN src.oth_score ELSE src.bor_score END,
    home_pens = CASE WHEN tgt.home_team_id = tm.bor THEN src.bor_pens ELSE src.oth_pens END,
    away_pens = CASE WHEN tgt.home_team_id = tm.bor THEN src.oth_pens ELSE src.bor_pens END,
    forfeit_by = CASE
      WHEN src.forfeit_team IS NULL THEN NULL
      WHEN (src.forfeit_team = 'bor') = (tgt.home_team_id = tm.bor) THEN 'home'
      ELSE 'away'
    END,
    referee_report = src.referee_report,
    referee_id = COALESCE(tgt.referee_id, src.referee_id),
    updated_at = now()
  FROM src, tgt, tm
  WHERE matches.id = tgt.id
  RETURNING matches.id
),
move_events AS (
  UPDATE match_events SET
    match_id = tgt.id,
    team_id = CASE WHEN match_events.team_id = tm.sha THEN tm.leo ELSE match_events.team_id END,
    player_id = CASE WHEN match_events.team_id = tm.sha THEN NULL ELSE match_events.player_id END
  FROM src, tgt, tm
  WHERE match_events.match_id = src.id
  RETURNING match_events.id
),
lift_suspensions AS (
  UPDATE players SET status = 'active', status_note = NULL
  FROM src, tgt, tm
  WHERE players.team_id = tm.sha AND players.status = 'suspended'
    AND players.status_note LIKE 'Red card in match #' || src.id || ' %'
  RETURNING players.id
),
reset_source AS (
  UPDATE matches SET
    status = 'scheduled',
    first_half_started_at = NULL,
    second_half_started_at = NULL,
    ended_at = NULL,
    paused_at = NULL,
    home_score = 0,
    away_score = 0,
    home_pens = NULL,
    away_pens = NULL,
    forfeit_by = NULL,
    referee_report = NULL,
    updated_at = now()
  FROM src, tgt
  WHERE matches.id = src.id
  RETURNING matches.id
)
SELECT (SELECT count(*) FROM fix_target) AS target, (SELECT count(*) FROM move_events) AS events,
       (SELECT count(*) FROM lift_suspensions) AS suspensions, (SELECT count(*) FROM reset_source) AS source;
