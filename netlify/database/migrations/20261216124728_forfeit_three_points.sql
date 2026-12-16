-- No-show rule is now a 3-point deduction (was 5). Forfeit deductions that were applied more than once
-- for the same team and match are collapsed to one, and any 5-point no-show deduction becomes 3.
DELETE FROM deductions d
USING deductions k
WHERE d.match_id IS NOT NULL
  AND d.match_id = k.match_id AND d.team_id = k.team_id AND d.id > k.id
  AND (d.reason ILIKE '%no-show%' OR d.reason ILIKE '%no show%' OR d.reason ILIKE '%missed match%' OR d.reason ILIKE '%forfeit%')
  AND (k.reason ILIKE '%no-show%' OR k.reason ILIKE '%no show%' OR k.reason ILIKE '%missed match%' OR k.reason ILIKE '%forfeit%');
--> statement-breakpoint
UPDATE deductions SET points = 3
WHERE match_id IS NOT NULL AND points = 5
  AND (reason ILIKE '%no-show%' OR reason ILIKE '%no show%' OR reason ILIKE '%missed match%' OR reason ILIKE '%forfeit%');
