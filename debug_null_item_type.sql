.mode column
.headers on
.param init
.param set :digits '3015498302'

SELECT '--- Item type for NULL text messages ---';
WITH target_handles AS (
  SELECT ROWID AS handle_id FROM handle
  WHERE REPLACE(REPLACE(REPLACE(REPLACE(id, ' ', ''), '-', ''), '(', ''), ')', '') LIKE '%' || :digits
)
SELECT m.ROWID, m.item_type, m.service
FROM message m
JOIN target_handles th ON m.handle_id = th.handle_id
WHERE m.text IS NULL
LIMIT 10;
