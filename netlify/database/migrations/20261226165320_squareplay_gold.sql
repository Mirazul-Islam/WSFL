-- SquarePlay is a gold sponsor (it was added as the title sponsor).
UPDATE "sponsors" SET "tier" = 'gold' WHERE lower("name") = 'squareplay' AND "tier" = 'title';
