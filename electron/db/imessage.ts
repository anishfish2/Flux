import path from 'path';
import fs from 'fs';

const HOME = process.env.HOME || '';
const CHAT_DB_PATH = path.join(HOME, 'Library/Messages/chat.db');

// Ensure we don't crash if we can't read the DB (permissions)
let db: any = null; // Type as any to avoid import type issues with lazy load
let hasTriedToConnect = false;

function getDb() {
    if (db) return db;
    if (hasTriedToConnect) return null; // Don't retry endlessly if it failed

    hasTriedToConnect = true;
    try {
        // We open in readonly mode
        if (fs.existsSync(CHAT_DB_PATH)) {
            const Database = require('better-sqlite3');
            db = new Database(CHAT_DB_PATH, { readonly: true });
            return db;
        } else {
            console.warn('chat.db not found at', CHAT_DB_PATH);
            return null;
        }
    } catch (err) {
        console.error('Failed to open chat.db. Likely missing Full Disk Access.', err);
        return null;
    }
}

export interface InteractionStats {
    lastContactedAt: Date | null;
    isFromMe: boolean;
    unreadCount: number;
}

export function getLastInteraction(handle: string): InteractionStats {
    const database = getDb();
    if (!database) {
        return { lastContactedAt: null, isFromMe: false, unreadCount: 0 };
    }

    try {
        const MAC_EPOCH_OFFSET = 978307200;
        const digits = handle.replace(/\D/g, '').slice(-10);

        const lastMsg = database.prepare(`
            WITH target_handles AS (
                SELECT ROWID AS handle_id
                FROM handle
                WHERE REPLACE(REPLACE(REPLACE(REPLACE(id, ' ', ''), '-', ''), '(', ''), ')', '') LIKE '%' || :digits
            ),
            chats_for_target AS (
                SELECT DISTINCT chj.chat_id
                FROM chat_handle_join chj
                JOIN target_handles th ON chj.handle_id = th.handle_id
                JOIN chat c ON c.ROWID = chj.chat_id
                WHERE (SELECT COUNT(*) FROM chat_handle_join c WHERE c.chat_id = chj.chat_id) <= 1
                  AND c.room_name IS NULL -- Ensure not a named group chat
            ),
            chat_messages AS (
                SELECT DISTINCT m.ROWID AS message_id
                FROM message m
                JOIN chat_message_join cmj ON cmj.message_id = m.ROWID
                JOIN chats_for_target cft ON cmj.chat_id = cft.chat_id
                WHERE m.associated_message_type = 0 -- Exclude reactions
            )
            SELECT
                m.date,
                m.is_from_me
            FROM message m
            JOIN chat_messages ami ON ami.message_id = m.ROWID
            ORDER BY m.date DESC
            LIMIT 1
        `).get({ digits }) as { date: number; is_from_me: number } | undefined;

        if (!lastMsg) {
            return { lastContactedAt: null, isFromMe: false, unreadCount: 0 };
        }

        let timestamp = lastMsg.date;
        if (timestamp > 100000000000) {
            timestamp = timestamp / 1000000000;
        }

        const lastContactedAt = new Date((timestamp + MAC_EPOCH_OFFSET) * 1000);

        // Count unread messages
        const unreadCountRow = database.prepare(`
            WITH target_handles AS (
                SELECT ROWID AS handle_id
                FROM handle
                WHERE REPLACE(REPLACE(REPLACE(REPLACE(id, ' ', ''), '-', ''), '(', ''), ')', '') LIKE '%' || :digits
            ),
            chats_for_target AS (
                SELECT DISTINCT chj.chat_id
                FROM chat_handle_join chj
                JOIN target_handles th ON chj.handle_id = th.handle_id
                WHERE (SELECT COUNT(*) FROM chat_handle_join c WHERE c.chat_id = chj.chat_id) <= 1
            )
            SELECT COUNT(DISTINCT m.ROWID) as count
            FROM message m
            JOIN chat_message_join cmj ON cmj.message_id = m.ROWID
            JOIN chats_for_target cft ON cmj.chat_id = cft.chat_id
            WHERE m.is_from_me = 0
              AND m.is_read = 0
              AND m.item_type = 0
        `).get({ digits }) as { count: number };

        return {
            lastContactedAt,
            isFromMe: !!lastMsg.is_from_me,
            unreadCount: unreadCountRow.count,
        };

    } catch (err) {
        console.error('Error querying chat.db', err);
        return { lastContactedAt: null, isFromMe: false, unreadCount: 0 };
    }
}

export interface MessageContact {
    handle: string;
    name: string;
    lastContactedAt: Date | null;
    messageCount: number;
}

export function getAllMessageContacts(): MessageContact[] {
    const database = getDb();
    if (!database) return [];

    try {
        const MAC_EPOCH_OFFSET = 978307200;

        // Union both paths to get complete message coverage
        const contacts = database.prepare(`
            SELECT 
                mm.handle,
                COUNT(DISTINCT mm.mid) as messageCount,
                MAX(mm.date) as lastDate
            FROM (
                -- Path: chat-based (Strict 1:1)
                SELECT 
                    h.id as handle,
                    m.ROWID as mid,
                    m.date
                FROM message m
                JOIN chat_message_join cmj ON cmj.message_id = m.ROWID
                JOIN chat_handle_join chj ON chj.chat_id = cmj.chat_id
                JOIN chat c ON c.ROWID = chj.chat_id
                JOIN handle h ON h.ROWID = chj.handle_id
                WHERE (SELECT COUNT(*) FROM chat_handle_join c2 WHERE c2.chat_id = cmj.chat_id) <= 1
                  AND c.room_name IS NULL -- Ensure not a named group chat
                  AND m.associated_message_type = 0 -- Exclude reactions
            ) mm
            WHERE (mm.handle NOT LIKE '%@%' AND LENGTH(mm.handle) > 6)
            GROUP BY mm.handle
            ORDER BY lastDate DESC
        `).all() as { handle: string; messageCount: number; lastDate: number }[];

        // Import contacts module to get names
        const contactsModule = require('./contacts');

        return contacts.map(contact => {
            let timestamp = contact.lastDate;
            if (timestamp > 100000000000) {
                timestamp = timestamp / 1000000000;
            }

            // Look up the contact name from macOS Contacts
            const contactInfo = contactsModule.getContactName(contact.handle);
            const displayName = contactInfo.name || contact.handle;

            return {
                handle: contact.handle,
                name: displayName,
                lastContactedAt: new Date((timestamp + MAC_EPOCH_OFFSET) * 1000),
                messageCount: contact.messageCount,
            };
        });
    } catch (err) {
        console.error('Error fetching all message contacts', err);
        return [];
    }
}

export interface GroupChat {
    id: string;
    name: string | null;
    members: string[]; // List of handles
}

export function getGroupChats(): GroupChat[] {
    const database = getDb();
    if (!database) return [];

    try {
        // Fetch all chats that have more than 1 participant (implied by chat_handle_join)
        // chat table has ROWID, chat_identifier, display_name
        const chats = database.prepare(`
            SELECT c.chat_identifier, c.display_name, c.ROWID
            FROM chat c
        `).all() as { chat_identifier: string; display_name: string | null; ROWID: number }[];

        const groupChats: GroupChat[] = [];

        for (const chat of chats) {
            // Get members for this chat
            const members = database.prepare(`
                SELECT h.id
                FROM handle h
                JOIN chat_handle_join chj ON h.ROWID = chj.handle_id
                WHERE chj.chat_id = ?
            `).all(chat.ROWID) as { id: string }[];

            // Only consider it a group chat if it has multiple members or a display name
            // (Note: 1-on-1 chats also exist in chat table, usually with 1 member)
            if (members.length > 1 || chat.display_name) {
                groupChats.push({
                    id: chat.chat_identifier,
                    name: chat.display_name,
                    members: members.map(m => m.id),
                });
            }
        }

        return groupChats;
    } catch (err) {
        console.error('Error fetching group chats', err);
        return [];
    }
}

export interface ContactMessage {
    text: string;
    date: Date;
    isFromMe: boolean;
}

export function getContactMessages(handle: string, limit: number = 100): ContactMessage[] {
    const database = getDb();
    if (!database) return [];

    try {
        const MAC_EPOCH_OFFSET = 978307200;

        // Extract last 10 digits for normalization
        const digits = handle.replace(/\D/g, '').slice(-10);

        if (!digits || digits.length < 4) {
            console.warn(`getContactMessages: Invalid handle or digits too short for ${handle}`);
            return [];
        }

        const query = `
            WITH target_handles AS (
                SELECT ROWID AS handle_id
                FROM handle
                WHERE REPLACE(REPLACE(REPLACE(REPLACE(id, ' ', ''), '-', ''), '(', ''), ')', '') LIKE '%' || :digits
            ),
            chats_for_target AS (
                SELECT DISTINCT chj.chat_id
                FROM chat_handle_join chj
                JOIN target_handles th ON chj.handle_id = th.handle_id
                JOIN chat c ON c.ROWID = chj.chat_id
                WHERE (SELECT COUNT(*) FROM chat_handle_join c2 WHERE c2.chat_id = chj.chat_id) <= 1
                  AND c.room_name IS NULL -- Ensure not a named group chat
            ),
            chat_messages AS (
                SELECT DISTINCT m.ROWID AS message_id
                FROM message m
                JOIN chat_message_join cmj ON cmj.message_id = m.ROWID
                JOIN chats_for_target cft ON cmj.chat_id = cft.chat_id
                WHERE m.associated_message_type = 0 -- Exclude reactions
            )
            SELECT
                m.ROWID,
                m.text,
                m.attributedBody,
                m.date,
                m.is_from_me
            FROM message m
            JOIN chat_messages ami ON ami.message_id = m.ROWID
            ORDER BY m.date DESC
            LIMIT :limit
        `;

        const rows = database.prepare(query).all({
            digits,
            limit,
        }) as {
            ROWID: number;
            text: string | null;
            attributedBody: Buffer | null;
            date: number;
            is_from_me: number;
        }[];

        console.log(`getContactMessages: Fetched ${rows.length} messages for ${handle} (digits: ${digits})`);

        // Import bplist-parser dynamically or require it
        const bplist = require('bplist-parser');

        return rows.map(msg => {
            let timestamp = msg.date;
            if (timestamp > 100000000000) {
                timestamp = timestamp / 1000000000;
            }

            let text = msg.text;
            if (!text && msg.attributedBody) {
                try {
                    // Check for bplist header ('bplist00')
                    const header = msg.attributedBody.subarray(0, 6).toString('ascii');
                    if (header === 'bplist') {
                        // Try parsing as binary plist
                        const parsed = bplist.parseBuffer(msg.attributedBody);
                        if (parsed && parsed.length > 0 && parsed[0].$objects) {
                            const objects = parsed[0].$objects;
                            for (const obj of objects) {
                                if (typeof obj === 'string' && obj.length > 0 &&
                                    obj !== 'NSAttributedString' &&
                                    obj !== 'NSMutableAttributedString' &&
                                    obj !== 'NSMutableString' &&
                                    obj !== 'NSDictionary') {
                                    text = obj;
                                    break;
                                }
                            }
                        }
                    }
                } catch (e) {
                    // Squelch error, just fallback
                }

                if (!text) {
                    // Fallback: Extract printable strings
                    const buffer = msg.attributedBody;
                    let currentString = '';
                    const candidates: string[] = [];

                    for (let i = 0; i < buffer.length; i++) {
                        const byte = buffer[i];
                        // Allow standard printable chars
                        if (byte >= 32 && byte <= 126) {
                            currentString += String.fromCharCode(byte);
                        } else {
                            if (currentString.length > 0) {
                                candidates.push(currentString);
                            }
                            currentString = '';
                        }
                    }
                    if (currentString.length > 0) {
                        candidates.push(currentString);
                    }

                    // Filter out known system strings
                    const systemStrings = new Set([
                        'streamtyped', 'NSAttributedString', 'NSMutableAttributedString',
                        'NSMutableString', 'NSDictionary',
                        'NSString', 'NSObject', 'NSNumber', 'NSValue', 'NSArray',
                        '__kIMMessagePartAttributeName'
                    ]);

                    for (const candidate of candidates) {
                        if (candidate.length > 1 && !systemStrings.has(candidate)) {
                            // Clean up common artifacts (leading + or +=)
                            let clean = candidate;
                            // Remove leading non-alphanumeric chars if they look like artifacts
                            // e.g. "+=Hello" -> "Hello"
                            // But be careful not to remove valid starting punctuation like "..." or "("
                            if (clean.match(/^[\+\=\*]{1,2}[A-Za-z0-9]/)) {
                                clean = clean.replace(/^[\+\=\*]+/, '');
                            }

                            text = clean;
                            break;
                        }
                    }
                }
            }

            return {
                text: text || '',
                date: new Date((timestamp + MAC_EPOCH_OFFSET) * 1000),
                isFromMe: !!msg.is_from_me,
            };
        });
    } catch (err) {
        console.error('Error fetching contact messages', err);
        return [];
    }
}

export interface InteractionMetrics {
    handle: string;
    totalMessages: number;
    fromMeCount: number;
    avgLength: number;
}

export function getAllInteractionMetrics(): InteractionMetrics[] {
    const database = getDb();
    if (!database) return [];

    try {
        // Union both paths to get complete metrics
        const metrics = database.prepare(`
            SELECT 
                mm.handle,
                COUNT(DISTINCT mm.mid) as totalMessages,
                SUM(CASE WHEN mm.is_from_me = 1 THEN 1 ELSE 0 END) as fromMeCount,
                AVG(LENGTH(mm.text)) as avgLength
            FROM (
                -- Path: chat-based (Strict 1:1)
                SELECT 
                    h.id as handle,
                    m.ROWID as mid,
                    m.is_from_me,
                    m.text
                FROM message m
                JOIN chat_message_join cmj ON cmj.message_id = m.ROWID
                JOIN chat_handle_join chj ON chj.chat_id = cmj.chat_id
                JOIN chat c ON c.ROWID = chj.chat_id
                JOIN handle h ON h.ROWID = chj.handle_id
                WHERE (SELECT COUNT(*) FROM chat_handle_join c2 WHERE c2.chat_id = cmj.chat_id) <= 1
                  AND c.room_name IS NULL -- Ensure not a named group chat
                  AND m.associated_message_type = 0 -- Exclude reactions
            ) mm
            WHERE (mm.handle LIKE '%@%' OR LENGTH(mm.handle) > 6)
            GROUP BY mm.handle
        `).all() as { handle: string; totalMessages: number; fromMeCount: number; avgLength: number }[];

        return metrics.map(m => ({
            handle: m.handle,
            totalMessages: m.totalMessages,
            fromMeCount: m.fromMeCount,
            avgLength: Math.round(m.avgLength || 0)
        }));
    } catch (err) {
        console.error('Error fetching interaction metrics', err);
        return [];
    }
}
