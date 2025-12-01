.mode column
.headers on

SELECT '--- Distribution of is_from_me and is_read ---';
SELECT is_from_me, is_read, COUNT(*) as count
FROM message
GROUP BY is_from_me, is_read;

SELECT '--- Sample of sent unread messages (is_from_me=1, is_read=0) ---';
SELECT ROWID, text, service
FROM message
WHERE is_from_me = 1 AND is_read = 0
LIMIT 5;
