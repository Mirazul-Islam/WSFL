-- Rule correction: a no-show is only a forfeit (3–0 loss). It never carries a points deduction,
-- so every no-show / forfeit deduction already applied is removed and those teams get their points back.
-- Other deductions (late arrival, misconduct, ...) and extra points are not touched.
DELETE FROM deductions
WHERE points > 0
  AND (reason ILIKE '%no-show%' OR reason ILIKE '%no show%' OR reason ILIKE '%missed match%' OR reason ILIKE '%forfeit%');
