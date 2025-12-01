.mode column
.headers on
.param init
.param set :digits '3015498302'

SELECT '--- Inspecting flags for last 20 messages ---';

WITH target_handles AS (
  SELECT ROWID AS handle_id FROM handle
  WHERE REPLACE(REPLACE(REPLACE(REPLACE(id, ' ', ''), '-', ''), '(', ''), ')', '') LIKE '%' || :digits
),
chats_for_target AS (
  SELECT DISTINCT chj.chat_id
  FROM chat_handle_join chj
  JOIN target_handles th ON chj.handle_id = th.handle_id
),
chat_messages AS (
  SELECT DISTINCT m.ROWID, m.text, m.is_from_me, m.is_read, m.date
  FROM message m
  JOIN chat_message_join cmj ON cmj.message_id = m.ROWID
  JOIN chats_for_target cft ON cmj.chat_id = cft.chat_id
)
SELECT 
    ROWID,
    is_from_me,
    is_read,
    datetime(date/1000000000 + 978307200, 'unixepoch', 'localtime') as date,
    CASE WHEN text IS NULL THEN '(NULL)' ELSE substr(text, 1, 20) END as preview
FROM chat_messages
ORDER BY date DESC
LIMIT 20;

SELECT '--- Unread Count Check ---';
WITH target_handles AS (
  SELECT ROWID AS handle_id FROM handle
  WHERE REPLACE(REPLACE(REPLACE(REPLACE(id, ' ', ''), '-', ''), '(', ''), ')', '') LIKE '%' || :digits
),
chats_for_target AS (
  SELECT DISTINCT chj.chat_id
  FROM chat_handle_join chj
  JOIN target_handles th ON chj.handle_id = th.handle_id
)
SELECT COUNT(DISTINCT m.ROWID) as unread_count
FROM message m
JOIN chat_message_join cmj ON cmj.message_id = m.ROWID
JOIN chats_for_target cft ON cmj.chat_id = cft.chat_id
WHERE m.is_from_me = 0
  AND m.is_read = 0;
