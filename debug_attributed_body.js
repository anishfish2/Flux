const path = require('path');
const Database = require('better-sqlite3');
const fs = require('fs');
const bplist = require('bplist-parser');

const HOME = process.env.HOME || '';
const CHAT_DB_PATH = path.join(HOME, 'Library/Messages/chat.db');

if (!fs.existsSync(CHAT_DB_PATH)) {
    console.error('chat.db not found');
    process.exit(1);
}

const db = new Database(CHAT_DB_PATH, { readonly: true });

// Find a message with NULL text but populated attributedBody
const query = `
    SELECT ROWID, attributedBody
    FROM message
    WHERE text IS NULL AND attributedBody IS NOT NULL
    ORDER BY date DESC
    LIMIT 1
`;

const msg = db.prepare(query).get();

if (!msg) {
    console.log('No messages found with NULL text and attributedBody');
    process.exit(0);
}

console.log(`Inspecting message ROWID: ${msg.ROWID}`);
console.log(`Buffer length: ${msg.attributedBody.length}`);
console.log(`First 16 bytes: ${msg.attributedBody.slice(0, 16).toString('hex')}`);

// Simple string extraction
const buffer = msg.attributedBody;
const strings = [];
let currentString = '';

for (let i = 0; i < buffer.length; i++) {
    const byte = buffer[i];
    // Check for printable ASCII characters (32-126)
    if (byte >= 32 && byte <= 126) {
        currentString += String.fromCharCode(byte);
    } else {
        if (currentString.length > 3) {
            strings.push(currentString);
        }
        currentString = '';
    }
}
if (currentString.length > 3) {
    strings.push(currentString);
}

console.log('Extracted strings:', strings);
