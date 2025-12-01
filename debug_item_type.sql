.mode column
.headers on

SELECT '--- Item types for unread incoming messages ---';
SELECT item_type, COUNT(*) as count
FROM message
WHERE is_from_me = 0 AND is_read = 0
GROUP BY item_type;

SELECT '--- Sample of unread items with item_type != 0 ---';
SELECT ROWID, text, item_type, group_action_type
FROM message
WHERE is_from_me = 0 AND is_read = 0 AND item_type != 0
LIMIT 5;
