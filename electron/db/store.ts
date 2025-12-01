import path from 'path';
import { app } from 'electron';
import fs from 'fs';

const userDataPath = app.getPath('userData');
const dbPath = path.join(userDataPath, 'flux-app.db');

// Ensure directory exists
if (!fs.existsSync(userDataPath)) {
  fs.mkdirSync(userDataPath, { recursive: true });
}

// Ensure directory exists
if (!fs.existsSync(userDataPath)) {
  fs.mkdirSync(userDataPath, { recursive: true });
}

let db: any = null;

function getDb() {
  if (db) return db;
  try {
    console.log('Initializing Store DB at', dbPath);
    const Database = require('better-sqlite3');
    db = new Database(dbPath);
    // Initialize Schema
    db.exec(`
      CREATE TABLE IF NOT EXISTS contacts (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        handle TEXT NOT NULL,
        description TEXT,
        currentWork TEXT,
        targetInterval INTEGER DEFAULT 30,
        lastNotifiedAt TEXT,
        createdAt TEXT DEFAULT (datetime('now')),
        updatedAt TEXT DEFAULT (datetime('now'))
      );
    `);
    return db;
  } catch (err) {
    console.error('Failed to initialize Store DB', err);
    return null;
  }
}

export interface Contact {
  id: string;
  name: string;
  handle: string;
  description?: string;
  currentWork?: string;
  targetInterval: number;
  lastNotifiedAt?: string | null;
}

export function getAllContacts(): Contact[] {
  const database = getDb();
  if (!database) return [];
  return database.prepare('SELECT * FROM contacts').all() as Contact[];
}

export function addContact(contact: Contact) {
  const database = getDb();
  if (!database) return;
  const stmt = database.prepare(`
    INSERT INTO contacts (id, name, handle, description, currentWork, targetInterval, lastNotifiedAt, updatedAt)
    VALUES (@id, @name, @handle, @description, @currentWork, @targetInterval, @lastNotifiedAt, datetime('now'))
  `);
  stmt.run(contact);
}

export function updateContact(contact: Contact) {
  const database = getDb();
  if (!database) return;

  const contactData = {
    id: contact.id,
    name: contact.name,
    handle: contact.handle,
    description: contact.description || null,
    currentWork: contact.currentWork || null,
    targetInterval: contact.targetInterval || 30,
    lastNotifiedAt: contact.lastNotifiedAt || null,
  };

  const stmt = database.prepare(`
    UPDATE contacts
    SET name = @name, handle = @handle, description = @description, currentWork = @currentWork, targetInterval = @targetInterval, lastNotifiedAt = @lastNotifiedAt, updatedAt = datetime('now')
    WHERE id = @id
  `);
  stmt.run(contactData);
}

export function deleteContact(id: string) {
  const database = getDb();
  if (!database) return;
  database.prepare('DELETE FROM contacts WHERE id = ?').run(id);
}

export function bulkAddContacts(contacts: Contact[]) {
  const database = getDb();
  if (!database) return;

  console.log(`[Store] bulkAddContacts called with ${contacts.length} contacts`);

  // Use a transaction for better performance
  const insert = database.prepare(`
    INSERT OR REPLACE INTO contacts (id, name, handle, description, currentWork, targetInterval, lastNotifiedAt, updatedAt)
    VALUES (@id, @name, @handle, @description, @currentWork, @targetInterval, @lastNotifiedAt, datetime('now'))
  `);

  const insertMany = database.transaction((contactList: Contact[]) => {
    for (const contact of contactList) {
      try {
        // Ensure all fields have values (use null for optional fields if undefined)
        const contactData = {
          id: contact.id,
          name: contact.name,
          handle: contact.handle,
          description: contact.description || null,
          currentWork: contact.currentWork || null,
          targetInterval: contact.targetInterval || 30,
          lastNotifiedAt: contact.lastNotifiedAt || null,
        };
        insert.run(contactData);
        console.log(`[Store] Inserted contact: ${contact.name} (${contact.handle})`);
      } catch (err) {
        console.error(`[Store] Failed to insert contact ${contact.handle}:`, err);
      }
    }
  });

  insertMany(contacts);
  console.log(`[Store] bulkAddContacts completed`);
}

export function deleteAllContacts() {
  const database = getDb();
  if (!database) return;
  database.prepare('DELETE FROM contacts').run();
  console.log('[Store] All contacts deleted');
}

export function deleteEmailContacts() {
  const database = getDb();
  if (!database) return;
  database.prepare("DELETE FROM contacts WHERE handle LIKE '%@%'").run();
  console.log('[Store] Email contacts deleted');
}

export function updateAllContactIntervals(interval: number) {
  const database = getDb();
  if (!database) return;
  database.prepare('UPDATE contacts SET targetInterval = ?, updatedAt = datetime("now")').run(interval);
  console.log(`[Store] Updated all contact intervals to ${interval}`);
}
