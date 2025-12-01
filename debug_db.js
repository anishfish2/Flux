const path = require('path');
const Database = require('better-sqlite3');
const fs = require('fs');

const HOME = process.env.HOME || '';
const CHAT_DB_PATH = path.join(HOME, 'Library/Messages/chat.db');

if (!fs.existsSync(CHAT_DB_PATH)) {
    console.error('chat.db not found');
    process.exit(1);
}

const db = new Database(CHAT_DB_PATH, { readonly: true });

console.log('--- Top 10 Handles ---');
const handles = db.prepare('SELECT * FROM handle LIMIT 10').all();
console.table(handles);

console.log('\n--- Top 10 Messages ---');
const messages = db.prepare(`
    SELECT ROWID, handle_id, text, date, is_from_me, is_read, item_type, service 
    FROM message 
    ORDER BY date DESC 
    LIMIT 10
`).all();
console.table(messages);

console.log('\n--- Unread Messages Check ---');
// Find a handle with unread messages and show them
const unread = db.prepare(`
    SELECT m.ROWID, m.handle_id, h.id as handle, m.text, m.date, m.is_read, m.is_from_me
    FROM message m
    JOIN handle h ON m.handle_id = h.ROWID
    WHERE m.is_read = 0 AND m.is_from_me = 0
    LIMIT 10
`).all();
console.table(unread);

console.log('\n--- "Fake" Numbers Check ---');
// Look for handles that are short or weird
const weirdHandles = db.prepare(`
    SELECT * FROM handle 
    WHERE length(id) < 8 AND id NOT LIKE '%@%'
    LIMIT 10
`).all();
console.table(weirdHandles);
