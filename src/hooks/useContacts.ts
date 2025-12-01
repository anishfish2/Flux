import { useState, useEffect } from 'react';

export interface Contact {
    id: string;
    name: string;
    handle: string;
    description?: string;
    currentWork?: string;
    targetInterval: number;
    lastContactedAt?: Date | null;
    isFromMe?: boolean;
    unreadCount?: number;
}

export function useContacts() {
    const [contacts, setContacts] = useState<Contact[]>([]);
    const [loading, setLoading] = useState(true);

    const loadContacts = async () => {
        if (typeof window !== 'undefined' && window.electron) {
            try {
                const fetchedContacts = await window.electron.getContacts();
                setContacts(fetchedContacts);
            } catch (error) {
                console.error('Failed to load contacts:', error);
            } finally {
                setLoading(false);
            }
        } else {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadContacts();
    }, []);

    const addContact = async (contact: Omit<Contact, 'id' | 'lastContactedAt' | 'isFromMe' | 'unreadCount'>) => {
        if (window.electron) {
            const newContact = {
                ...contact,
                id: crypto.randomUUID(),
                lastContactedAt: null,
                isFromMe: false,
                unreadCount: 0,
            };
            await window.electron.addContact(newContact);
            await loadContacts();
            return true;
        }
        return false;
    };

    const updateContact = async (contact: Contact) => {
        if (window.electron) {
            await window.electron.updateContact(contact);
            await loadContacts();
            return true;
        }
        return false;
    };

    const deleteContact = async (id: string) => {
        if (window.electron) {
            await window.electron.deleteContact(id);
            await loadContacts();
            return true;
        }
        return false;
    };

    const getAllMessageContacts = async () => {
        if (window.electron) {
            return await window.electron.getAllMessageContacts();
        }
        return [];
    };

    const bulkAddContacts = async (contacts: Omit<Contact, 'id' | 'lastContactedAt' | 'isFromMe' | 'unreadCount'>[]) => {
        if (window.electron) {
            const success = await window.electron.bulkAddContacts(contacts);
            if (success) {
                await loadContacts();
            }
            return success;
        }
        return false;
    };

    const getGroupChats = async () => {
        if (window.electron) {
            return await window.electron.getGroupChats();
        }
        return [];
    };

    const getContactMessages = async (handle: string, limit?: number) => {
        if (window.electron) {
            return await window.electron.getContactMessages(handle, limit);
        }
        return [];
    };

    const getAllInteractionMetrics = async () => {
        if (window.electron) {
            return await window.electron.getAllInteractionMetrics();
        }
        return [];
    };

    const getEmbedding = async (text: string) => {
        if (window.electron) {
            return await window.electron.getEmbedding(text);
        }
        return [];
    };

    const deleteAllContacts = async () => {
        if (window.electron) {
            await window.electron.deleteAllContacts();
            await loadContacts();
        }
    };

    const deleteEmailContacts = async () => {
        if (window.electron) {
            await window.electron.deleteEmailContacts();
            await loadContacts();
        }
    };

    const updateAllContactIntervals = async (interval: number) => {
        if (window.electron) {
            await window.electron.updateAllContactIntervals(interval);
            await loadContacts();
        }
    };

    const checkPermissions = async () => {
        if (window.electron) {
            return await window.electron.checkPermissions();
        }
        return false;
    };

    const openSystemPreferences = async () => {
        if (window.electron) {
            await window.electron.openSystemPreferences();
        }
    };

    return {
        contacts,
        loading,
        addContact,
        updateContact,
        deleteContact,
        refresh: loadContacts,
        getAllMessageContacts,
        bulkAddContacts,
        getGroupChats,
        getContactMessages,
        getAllInteractionMetrics,
        getEmbedding,
        deleteAllContacts,
        deleteEmailContacts,
        updateAllContactIntervals,
        checkPermissions,
        openSystemPreferences,
    };
}

export interface MessageContact {
    handle: string;
    name: string;
    lastContactedAt: Date | null;
    messageCount: number;
}

// Add type definition for window.electron
declare global {
    interface Window {
        electron?: {
            getContacts: () => Promise<Contact[]>;
            addContact: (contact: any) => Promise<boolean>;
            updateContact: (contact: Contact) => Promise<void>;
            deleteContact: (id: string) => Promise<void>;
            checkPermissions: () => Promise<boolean>;
            openSystemPreferences: () => Promise<void>;
            getAllMessageContacts: () => Promise<MessageContact[]>;
            bulkAddContacts: (contacts: any[]) => Promise<boolean>;
            getGroupChats: () => Promise<{ id: string; name: string | null; members: string[] }[]>;
            getContactMessages: (handle: string, limit?: number) => Promise<{ text: string; date: Date; isFromMe: boolean }[]>;
            getAllInteractionMetrics: () => Promise<{ handle: string; totalMessages: number; fromMeCount: number; avgLength: number }[]>;
            getEmbedding: (text: string) => Promise<number[]>;
            deleteAllContacts: () => Promise<void>;
            deleteEmailContacts: () => Promise<void>;
            updateAllContactIntervals: (interval: number) => Promise<void>;
            summarize: (text: string) => Promise<string>;
            toggleDemoMode: (enabled: boolean) => Promise<boolean>;
            getDemoMode: () => Promise<boolean>;
        };
    }
}
