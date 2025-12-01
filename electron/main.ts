import { app, BrowserWindow, ipcMain, Notification as ElectronNotification } from 'electron';
import path from 'path';
import fs from 'fs';
import os from 'os';

// Setup simple file logging
const logPath = path.join(os.homedir(), 'flux-debug.log');
function log(msg: string) {
    const timestamp = new Date().toISOString();
    const line = `[${timestamp}] ${msg}\n`;
    fs.appendFileSync(logPath, line);
    console.log(line.trim());
}

log('App starting...');

// Lazy load db services to prevent top-level native module issues
let dbServices: any = null;
function getServices() {
    if (!dbServices) {
        log('Loading DB services...');
        try {
            dbServices = {
                imessage: require('./db/imessage'),
                store: require('./db/store'),
                semantic: require('./services/semantic')
            };
            log('DB services loaded');
        } catch (e) {
            log(`Failed to load DB services: ${e}`);
        }
    }
    return dbServices;
}

let mainWindow: BrowserWindow | null;

function createWindow() {
    log('Creating window...');
    // In production, the app is packaged. We need to find preload.js relative to the app root.
    // app.getAppPath() returns the path to the app bundle (e.g. .../Contents/Resources/app.asar)
    // Our structure inside is:
    // - dist/
    //   - main.js
    //   - preload.js
    // - package.json
    const preloadPath = path.join(app.getAppPath(), 'dist', 'preload.js');
    log(`Preload path: ${preloadPath}`);

    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        webPreferences: {
            preload: preloadPath,
            nodeIntegration: false,
            contextIsolation: true,
        },
    });

    const devUrl = 'http://localhost:3000';
    const prodUrl = `file://${path.join(__dirname, '../out/index.html')}`;

    const isDev = !app.isPackaged;
    log(`Environment: ${isDev ? 'DEV' : 'PROD'}`);

    if (isDev) {
        mainWindow.loadURL(devUrl);
        mainWindow.webContents.openDevTools();
    } else {
        mainWindow.loadURL(prodUrl);
        // DevTools disabled in production
        // mainWindow.webContents.openDevTools();
    }

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

app.whenReady().then(() => {
    log('App Ready');
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

// Notification Logic
function checkStaleContacts() {
    log('Checking stale contacts...');
    const services = getServices();
    if (!services) return;

    const contacts = services.store.getAllContacts();
    const now = Date.now();
    const ONE_DAY = 24 * 60 * 60 * 1000;

    contacts.forEach((contact: any) => {
        const stats = services.imessage.getLastInteraction(contact.handle);
        if (!stats.lastContactedAt) return; // Never contacted or not found

        const lastContactTime = stats.lastContactedAt.getTime();
        const daysSince = (now - lastContactTime) / ONE_DAY;

        if (daysSince > contact.targetInterval) {
            // Check if we already notified recently (e.g., in the last 24 hours)
            const lastNotified = contact.lastNotifiedAt ? new Date(contact.lastNotifiedAt).getTime() : 0;
            if (now - lastNotified > ONE_DAY) {
                // Send Notification
                new ElectronNotification({
                    title: `Time to catch up with ${contact.name}`,
                    body: `You haven't spoken in ${Math.floor(daysSince)} days.`,
                }).show();

                // Update lastNotifiedAt
                services.store.updateContact({ ...contact, lastNotifiedAt: new Date().toISOString() });
            }
        }
    });
}

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

// Start checking loop
setInterval(checkStaleContacts, 60 * 60 * 1000); // Check every hour

// IPC Handlers
// Demo Mode State
let isDemoMode = false;
const mockData = require('./services/mockData');

// IPC Handlers
ipcMain.handle('check-permissions', async () => {
    log('IPC: check-permissions called');
    try {
        const dbPath = path.join(process.env.HOME || '', 'Library/Messages/chat.db');
        const fs = require('fs');
        await fs.promises.access(dbPath, fs.constants.R_OK);
        log('IPC: check-permissions success');
        return true;
    } catch (error) {
        log(`IPC: check-permissions failed: ${error}`);
        return false;
    }
});

ipcMain.handle('get-contacts', async () => {
    log(`IPC: get-contacts called (Demo: ${isDemoMode})`);
    if (isDemoMode) {
        return mockData.getMockContacts();
    }
    try {
        const services = getServices();
        if (!services) throw new Error('DB Services not initialized');

        const contacts = services.store.getAllContacts();
        log(`IPC: get-contacts fetched ${contacts.length} contacts`);
        // Enrich with iMessage data
        const enriched = contacts.map((contact: any) => {
            const stats = services.imessage.getLastInteraction(contact.handle);
            return { ...contact, ...stats };
        });
        log('IPC: get-contacts enriched');
        return enriched;
    } catch (err) {
        log(`IPC: get-contacts error: ${err}`);
        return [];
    }
});

ipcMain.handle('add-contact', async (event, contact: any) => {
    log('IPC: add-contact');
    if (isDemoMode) return true; // No-op in demo mode
    getServices()?.store.addContact(contact);
    return true;
});

ipcMain.handle('update-contact', async (event, contact: any) => {
    log('IPC: update-contact');
    if (isDemoMode) {
        mockData.updateMockContactOverride(contact);
        return true;
    }
    getServices()?.store.updateContact(contact);
    return true;
});

ipcMain.handle('delete-contact', async (event, id: string) => {
    log('IPC: delete-contact');
    if (isDemoMode) return true;
    getServices()?.store.deleteContact(id);
    return true;
});

ipcMain.handle('get-all-interaction-metrics', async () => {
    log(`IPC: get-all-interaction-metrics called (Demo: ${isDemoMode})`);
    if (isDemoMode) {
        return mockData.getMockInteractionMetrics();
    }
    try {
        const services = getServices();
        if (!services) throw new Error('DB Services not initialized');
        const metrics = services.imessage.getAllInteractionMetrics();
        log(`IPC: get-all-interaction-metrics fetched metrics for ${metrics.length} contacts`);
        return metrics;
    } catch (err) {
        log(`IPC: get-all-interaction-metrics error: ${err}`);
        return [];
    }
});

ipcMain.handle('get-embedding', async (event, text: string) => {
    // log(`IPC: get-embedding called for text length ${text.length}`);
    try {
        const services = getServices();
        if (!services) throw new Error('DB Services not initialized');
        // Real embedding model works for both real and mock text
        const embedding = await services.semantic.getEmbedding(text);
        return embedding;
    } catch (err) {
        log(`IPC: get-embedding error: ${err}`);
        return [];
    }
});

ipcMain.handle('get-all-message-contacts', async () => {
    log(`IPC: get-all-message-contacts called (Demo: ${isDemoMode})`);
    if (isDemoMode) {
        return mockData.getMockMessageContacts();
    }
    try {
        const services = getServices();
        if (!services) throw new Error('DB Services not initialized');

        const contacts = services.imessage.getAllMessageContacts();
        log(`IPC: get-all-message-contacts fetched ${contacts.length} contacts`);
        return contacts;
    } catch (err) {
        log(`IPC: get-all-message-contacts error: ${err}`);
        return [];
    }
});

ipcMain.handle('bulk-add-contacts', async (event, contacts: any[]) => {
    log(`IPC: bulk-add-contacts with ${contacts.length} contacts`);
    if (isDemoMode) return true;
    try {
        if (!contacts || contacts.length === 0) {
            log('IPC: bulk-add-contacts - no contacts provided');
            return false;
        }
        log(`IPC: bulk-add-contacts - first contact: ${JSON.stringify(contacts[0])}`);
        getServices()?.store.bulkAddContacts(contacts);
        log('IPC: bulk-add-contacts completed successfully');
        return true;
    } catch (err) {
        log(`IPC: bulk-add-contacts error: ${err}`);
        return false;
    }
});

ipcMain.handle('get-group-chats', async () => {
    log('IPC: get-group-chats called');
    if (isDemoMode) {
        return mockData.getMockGroupChats();
    }
    try {
        const services = getServices();
        if (!services) throw new Error('DB Services not initialized');
        const chats = services.imessage.getGroupChats();
        log(`IPC: get-group-chats fetched ${chats.length} chats`);
        return chats;
    } catch (err) {
        log(`IPC: get-group-chats error: ${err}`);
        return [];
    }
});

ipcMain.handle('get-contact-messages', async (event, handle: string, limit: number = 100) => {
    log(`IPC: get-contact-messages called for ${handle} (Demo: ${isDemoMode})`);
    if (isDemoMode) {
        return mockData.getMockContactMessages(handle, limit);
    }
    try {
        const services = getServices();
        if (!services) throw new Error('DB Services not initialized');
        const messages = services.imessage.getContactMessages(handle, limit);
        log(`IPC: get-contact-messages fetched ${messages.length} messages`);
        return messages;
    } catch (err) {
        log(`IPC: get-contact-messages error: ${err}`);
        return [];
    }
});

ipcMain.handle('summarize', async (_, text: string) => {
    const { summarize } = await import('./services/semantic');
    return summarize(text);
});

ipcMain.handle('delete-all-contacts', async () => {
    log('IPC: delete-all-contacts');
    if (isDemoMode) return true;
    getServices()?.store.deleteAllContacts();
    return true;
});

ipcMain.handle('delete-email-contacts', async () => {
    log('IPC: delete-email-contacts');
    if (isDemoMode) return true;
    getServices()?.store.deleteEmailContacts();
    return true;
});

ipcMain.handle('update-all-contact-intervals', async (event, interval: number) => {
    log(`IPC: update-all-contact-intervals to ${interval}`);
    if (isDemoMode) return true;
    getServices()?.store.updateAllContactIntervals(interval);
    return true;
});

ipcMain.handle('toggle-demo-mode', async (event, enabled: boolean) => {
    log(`IPC: toggle-demo-mode to ${enabled}`);
    isDemoMode = enabled;
    return isDemoMode;
});

ipcMain.handle('get-demo-mode', async () => {
    return isDemoMode;
});


