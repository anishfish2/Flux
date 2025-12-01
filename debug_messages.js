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

const TEST_HANDLE = '54694'; // Short code from user logs

console.log(`--- Debugging Messages for ${TEST_HANDLE} ---`);

// 1. Get Handle ID and Length
const handleRow = db.prepare('SELECT ROWID, id, LENGTH(id) as len FROM handle WHERE id = ?').get(TEST_HANDLE);
if (!handleRow) {
    console.error('Handle not found in DB!');
    process.exit(0);
}
console.log('Handle Row:', handleRow);

// 2. Count Total Messages (No Filter)
const totalCount = db.prepare('SELECT COUNT(*) as count FROM message WHERE handle_id = ?').get(handleRow.ROWID);
console.log('Total Messages (No Filter):', totalCount.count);

// 3. Count Messages with text IS NOT NULL
const textCount = db.prepare('SELECT COUNT(*) as count FROM message WHERE handle_id = ? AND text IS NOT NULL').get(handleRow.ROWID);
console.log('Messages with text IS NOT NULL:', textCount.count);

// 4. Show sample of NULL text messages
if (totalCount.count > textCount.count) {
    console.log('\n--- Sample NULL text messages ---');
    const nullMsgs = db.prepare(`
        SELECT ROWID, text, date, item_type, service, is_from_me 
        FROM message 
        WHERE handle_id = ? AND text IS NULL 
        LIMIT 5
    `).all(handleRow.ROWID);
    console.table(nullMsgs);
}

// 6. Test getAllMessageContacts Query
console.log('\n--- Testing getAllMessageContacts Query ---');
const contacts = db.prepare(`
    SELECT 
        h.id as handle,
        COUNT(m.ROWID) as messageCount,
        MAX(m.date) as lastDate
    FROM handle h
    INNER JOIN message m ON m.handle_id = h.ROWID
    WHERE m.text IS NOT NULL
      AND (h.id LIKE '%@%' OR LENGTH(h.id) > 6)
    GROUP BY h.id
    ORDER BY lastDate DESC
`).all();

const found = contacts.find(c => c.handle === TEST_HANDLE);
if (found) {
    console.error('FAIL: Handle found in result!', found);
} else {
    console.log('SUCCESS: Handle NOT found in result.');
}

console.log('Total contacts found:', contacts.length);
console.log('Top 5 contacts:', contacts.slice(0, 5));
