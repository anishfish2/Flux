import { contextBridge, ipcRenderer } from 'electron';

console.log('Preload script loading...');

contextBridge.exposeInMainWorld('electron', {
    getContacts: () => ipcRenderer.invoke('get-contacts'),
    addContact: (contact: any) => ipcRenderer.invoke('add-contact', contact),
    updateContact: (contact: any) => ipcRenderer.invoke('update-contact', contact),
    deleteContact: (id: string) => ipcRenderer.invoke('delete-contact', id),
    checkPermissions: () => ipcRenderer.invoke('check-permissions'),
    getAllMessageContacts: () => ipcRenderer.invoke('get-all-message-contacts'),
    bulkAddContacts: (contacts: any[]) => ipcRenderer.invoke('bulk-add-contacts', contacts),
    getGroupChats: () => ipcRenderer.invoke('get-group-chats'),
    getContactMessages: (handle: string, limit?: number) => ipcRenderer.invoke('get-contact-messages', handle, limit),
    getAllInteractionMetrics: () => ipcRenderer.invoke('get-all-interaction-metrics'),
    getEmbedding: (text: string) => ipcRenderer.invoke('get-embedding', text),
    deleteAllContacts: () => ipcRenderer.invoke('delete-all-contacts'),
    summarize: (text: string) => ipcRenderer.invoke('summarize', text),
    deleteEmailContacts: () => ipcRenderer.invoke('delete-email-contacts'),
    updateAllContactIntervals: (interval: number) => ipcRenderer.invoke('update-all-contact-intervals', interval),
    toggleDemoMode: (enabled: boolean) => ipcRenderer.invoke('toggle-demo-mode', enabled),
    getDemoMode: () => ipcRenderer.invoke('get-demo-mode'),
    openSystemPreferences: () => ipcRenderer.invoke('open-system-preferences'),
});

