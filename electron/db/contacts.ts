import path from 'path';
import fs from 'fs';

const HOME = process.env.HOME || '';
const CONTACTS_DB_PATH = path.join(HOME, 'Library/Application Support/AddressBook/Sources/*/AddressBook-v22.abcddb');

// Ensure we don't crash if we can't read the DB (permissions)
let db: any = null;
let hasTriedToConnect = false;

function getDb() {
    if (db) return db;
    if (hasTriedToConnect) return null;

    hasTriedToConnect = true;
    try {
        // Find the actual contacts database path (glob pattern)
        const glob = require('glob');
        const contactsDbPattern = path.join(HOME, 'Library/Application Support/AddressBook/Sources/*/AddressBook-v22.abcddb');
        const matches = glob.sync(contactsDbPattern);

        if (matches.length === 0) {
            console.warn('Contacts database not found');
            return null;
        }

        const dbPath = matches[0];
        console.log('Found contacts database at:', dbPath);

        if (fs.existsSync(dbPath)) {
            const Database = require('better-sqlite3');
            db = new Database(dbPath, { readonly: true });
            return db;
        } else {
            console.warn('Contacts database not accessible at', dbPath);
            return null;
        }
    } catch (err) {
        console.error('Failed to open contacts database:', err);
        return null;
    }
}

export interface ContactInfo {
    name: string | null;
    firstName: string | null;
    lastName: string | null;
}

/**
 * Look up a contact name by phone number or email
 */
export function getContactName(handle: string): ContactInfo {
    const database = getDb();
    if (!database) {
        return { name: null, firstName: null, lastName: null };
    }

    try {
        // Normalize the handle for comparison
        const normalizedHandle = handle.replace(/[\s\-\(\)]/g, '');

        // Try to find by phone number
        const phoneResult = database.prepare(`
            SELECT p.ZFIRSTNAME as firstName, p.ZLASTNAME as lastName
            FROM ZABCDPHONENUMBER pn
            JOIN ZABCDRECORD p ON pn.ZOWNER = p.Z_PK
            WHERE REPLACE(REPLACE(REPLACE(REPLACE(pn.ZFULLNUMBER, ' ', ''), '-', ''), '(', ''), ')', '') LIKE ?
            LIMIT 1
        `).get(`%${normalizedHandle}%`) as { firstName: string; lastName: string } | undefined;

        if (phoneResult) {
            const name = [phoneResult.firstName, phoneResult.lastName].filter(Boolean).join(' ');
            return {
                name: name || null,
                firstName: phoneResult.firstName || null,
                lastName: phoneResult.lastName || null,
            };
        }

        // Try to find by email
        const emailResult = database.prepare(`
            SELECT p.ZFIRSTNAME as firstName, p.ZLASTNAME as lastName
            FROM ZABCDEMAILADDRESS ea
            JOIN ZABCDRECORD p ON ea.ZOWNER = p.Z_PK
            WHERE ea.ZADDRESS = ?
            LIMIT 1
        `).get(handle) as { firstName: string; lastName: string } | undefined;

        if (emailResult) {
            const name = [emailResult.firstName, emailResult.lastName].filter(Boolean).join(' ');
            return {
                name: name || null,
                firstName: emailResult.firstName || null,
                lastName: emailResult.lastName || null,
            };
        }

        return { name: null, firstName: null, lastName: null };

    } catch (err) {
        console.error('Error querying contacts database:', err);
        return { name: null, firstName: null, lastName: null };
    }
}
