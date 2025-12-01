'use client';

import { useContacts, Contact } from '@/hooks/useContacts';
import { useState, useEffect } from 'react';
import NetworkGraph from '@/components/NetworkGraph';
import ContactPanel from '@/components/ContactPanel';
import SettingsModal from '@/components/SettingsModal';
import ImportContactsModal from '@/components/ImportContactsModal';
import NotificationBar from '@/components/NotificationBar';
import VisualizationDashboard from '@/components/visualizations/VisualizationDashboard';
import { Sparkles, Settings, Download, UserPlus, LayoutGrid, List as ListIcon, ArrowUpDown, Network, Search, RefreshCw } from 'lucide-react';
import ContactList from '@/components/ContactList';
import GraphContainer from '@/components/GraphContainer';
import SearchModal from '@/components/SearchModal';
import PermissionsModal from '@/components/PermissionsModal';

export default function Home() {
  const { contacts: initialContacts, loading, addContact, updateContact, deleteContact, getAllMessageContacts, bulkAddContacts, getContactMessages, checkPermissions, openSystemPreferences } = useContacts();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showVisualizations, setShowVisualizations] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [showPermissionsModal, setShowPermissionsModal] = useState(false);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [newContact, setNewContact] = useState({ name: '', handle: '', targetInterval: 30 });
  const [viewMode, setViewMode] = useState<'graph' | 'list'>('graph');
  const [sortBy, setSortBy] = useState<'name' | 'recent'>('recent');
  const [visualizationMode, setVisualizationMode] = useState<'nebula' | 'orbit' | 'garden'>('nebula');

  useEffect(() => {
    const verifyPermissions = async () => {
      const hasPermissions = await checkPermissions();
      if (!hasPermissions) {
        setShowPermissionsModal(true);
      }
    };
    verifyPermissions();
  }, []);

  useEffect(() => {
    if (initialContacts) {
      setContacts(initialContacts);
    }
  }, [initialContacts]);

  useEffect(() => {
    // Keyboard shortcut for search
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen(prev => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (loading) return <div className="min-h-screen bg-background flex items-center justify-center text-foreground">Loading...</div>;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newContact.handle.includes('@')) {
      alert('Please enter a valid phone number. Email addresses are not supported.');
      return;
    }
    const success = await addContact(newContact);
    if (success) {
      // Refresh contacts or add to local state
      if (window.electron) {
        const updated = await window.electron.getContacts();
        setContacts(updated);
      }
    }
    setShowAddForm(false);
    setNewContact({ name: '', handle: '', targetInterval: 30 });
  };

  const handleUpdateContact = async (updatedContact: Contact) => {
    const success = await updateContact(updatedContact);
    if (success) {
      setContacts(contacts.map(c => c.id === updatedContact.id ? updatedContact : c));
      if (selectedContact?.id === updatedContact.id) {
        setSelectedContact(updatedContact);
      }
    }
  };

  const handleDeleteContact = async (id: string) => {
    const success = await deleteContact(id);
    if (success) {
      setContacts(contacts.filter(c => c.id !== id));
      setSelectedContact(null);
    }
  };

  return (
    <div className="h-screen bg-background text-foreground font-sans flex flex-col overflow-hidden">
      <NotificationBar contacts={contacts} onContactClick={setSelectedContact} />
      {showVisualizations && <VisualizationDashboard onClose={() => setShowVisualizations(false)} contacts={contacts} />}
      <header className="flex justify-between items-center p-6 border-b border-gray-300 bg-background/95 backdrop-blur z-10">
        <div className="flex items-center gap-4">
          <div className="flex flex-col">
            <h1 className="text-3xl font-serif font-bold text-foreground leading-none">
              Flux
            </h1>
            <p className="text-xs font-serif text-gray-500 mt-1">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
            </p>
          </div>
          <button
            onClick={() => setShowVisualizations(true)}
            className="flex items-center gap-2 px-3 py-1.5 bg-white hover:bg-gray-50 rounded-full text-xs font-medium text-foreground border border-gray-200 shadow-sm transition-all hover:shadow-md"
          >
            <Sparkles className="w-3.5 h-3.5 text-orange-400" />
            Visualize
          </button>
          <button
            onClick={async () => {
              if (window.electron) {
                const updated = await window.electron.getContacts();
                setContacts(updated);
              }
            }}
            className="p-1.5 text-gray-400 hover:text-foreground transition-colors hover:bg-gray-100 rounded-full"
            title="Refresh Data"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
        <div className="flex bg-gray-200/50 p-1 rounded-lg border border-gray-200">
          <button
            onClick={() => setViewMode('graph')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm transition-all ${viewMode === 'graph' ? 'bg-white shadow-sm text-foreground font-medium' : 'text-gray-500 hover:text-foreground'}`}
          >
            <LayoutGrid className="w-4 h-4" />
            Graph
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm transition-all ${viewMode === 'list' ? 'bg-white shadow-sm text-foreground font-medium' : 'text-gray-500 hover:text-foreground'}`}
          >
            <ListIcon className="w-4 h-4" />
            List
          </button>
        </div>

        {viewMode === 'list' && (
          <div className="flex bg-gray-200/50 p-1 rounded-lg border border-gray-200 ml-4">
            <button
              onClick={() => setSortBy('recent')}
              className={`px-3 py-1.5 rounded-md text-sm transition-all ${sortBy === 'recent' ? 'bg-white shadow-sm text-foreground font-medium' : 'text-gray-500 hover:text-foreground'}`}
            >
              Recent
            </button>
            <button
              onClick={() => setSortBy('name')}
              className={`px-3 py-1.5 rounded-md text-sm transition-all ${sortBy === 'name' ? 'bg-white shadow-sm text-foreground font-medium' : 'text-gray-500 hover:text-foreground'}`}
            >
              Name
            </button>
          </div>
        )}

        <div className="flex gap-3">
          <button
            onClick={() => setIsSearchOpen(true)}
            className="p-2 text-gray-500 hover:text-foreground transition-colors hover:bg-gray-100 rounded-lg"
            title="Search (Cmd+K)"
          >
            <Search className="w-5 h-5" />
          </button>
          <button
            onClick={() => setShowSettings(true)}
            className="p-2 text-gray-500 hover:text-foreground transition-colors hover:bg-gray-100 rounded-lg"
            title="Settings"
          >
            <Settings className="w-5 h-5" />
          </button>
          <button
            onClick={() => setShowImportModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-foreground text-background hover:bg-gray-800 rounded-lg transition-colors shadow-lg font-medium text-sm"
          >
            <Download className="w-4 h-4" />
            Import
          </button>
          <button
            onClick={() => setShowAddForm(true)}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 bg-white text-foreground hover:bg-gray-50 rounded-lg transition-colors font-medium text-sm shadow-sm"
          >
            <UserPlus className="w-4 h-4" />
            Add Contact
          </button>
        </div>
      </header >

      <main className="flex-1 relative flex flex-col min-h-0">
        {viewMode === 'graph' ? (
          <NetworkGraph
            contacts={contacts}
            onNodeClick={setSelectedContact}
          />
        ) : (
          <div className="p-8 overflow-y-auto flex-1">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-w-7xl mx-auto">
              {contacts
                .filter(c => !c.handle.includes('@')) // Filter out email contacts from view
                .sort((a, b) => {
                  if (sortBy === 'recent') {
                    const dateA = a.lastContactedAt ? new Date(a.lastContactedAt).getTime() : 0;
                    const dateB = b.lastContactedAt ? new Date(b.lastContactedAt).getTime() : 0;
                    return dateB - dateA;
                  }
                  return a.name.localeCompare(b.name);
                })
                .map(contact => (
                  <div
                    key={contact.id}
                    onClick={() => setSelectedContact(contact)}
                    className="bg-white border border-gray-200 rounded-xl p-4 hover:border-gray-400 transition-all cursor-pointer hover:shadow-md"
                  >
                    <h3 className="text-xl font-serif font-semibold text-foreground">{contact.name}</h3>
                    <p className="text-gray-500 text-sm mb-2">{contact.handle}</p>

                    <div className="mt-4 space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Last Contact:</span>
                        <span className={contact.lastContactedAt ? 'text-green-600' : 'text-gray-400'}>
                          {contact.lastContactedAt ? new Date(contact.lastContactedAt).toLocaleDateString() : 'Never'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Contact Panel */}
        {selectedContact && (
          <ContactPanel
            contact={selectedContact}
            onClose={() => setSelectedContact(null)}
            onUpdate={handleUpdateContact}
            onDelete={handleDeleteContact}
            getContactMessages={getContactMessages}
          />
        )}

        {/* Settings Modal */}
        <SettingsModal
          isOpen={showSettings}
          onClose={() => setShowSettings(false)}
          onContactsChange={async () => {
            if (window.electron) {
              const updated = await window.electron.getContacts();
              setContacts(updated);
            }
          }}
        />

        {/* Import Contacts Modal */}
        <ImportContactsModal
          isOpen={showImportModal}
          onClose={() => setShowImportModal(false)}
          onImportComplete={async () => {
            if (window.electron) {
              const updated = await window.electron.getContacts();
              setContacts(updated);
            }
          }}
        />

        {/* Permissions Modal */}
        <PermissionsModal
          isOpen={showPermissionsModal}
          onOpenSettings={openSystemPreferences}
          onCheckAgain={async () => {
            const hasPermissions = await checkPermissions();
            if (hasPermissions) {
              setShowPermissionsModal(false);
              // Reload contacts if permissions granted
              if (window.electron) {
                const updated = await window.electron.getContacts();
                setContacts(updated);
              }
            }
          }}
        />

        {/* Search Modal */}
        <SearchModal
          isOpen={isSearchOpen}
          onClose={() => setIsSearchOpen(false)}
          contacts={contacts}
          onSelect={setSelectedContact}
        />

        {/* Add Contact Modal */}
        {showAddForm && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 backdrop-blur-sm z-50">
            <form onSubmit={handleSubmit} className="bg-gray-800 p-6 rounded-xl w-full max-w-md border border-gray-700 shadow-2xl">
              <h2 className="text-xl font-semibold mb-4">New Contact</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Name</label>
                  <input
                    type="text"
                    required
                    className="w-full bg-gray-700 rounded p-2 focus:ring-2 focus:ring-blue-500 outline-none text-white"
                    value={newContact.name}
                    onChange={e => setNewContact({ ...newContact, name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Handle (Phone)</label>
                  <input
                    type="text"
                    required
                    placeholder="+15550001234"
                    className="w-full bg-gray-700 rounded p-2 focus:ring-2 focus:ring-blue-500 outline-none text-white"
                    value={newContact.handle}
                    onChange={e => setNewContact({ ...newContact, handle: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Target Interval (Days)</label>
                  <input
                    type="number"
                    required
                    className="w-full bg-gray-700 rounded p-2 focus:ring-2 focus:ring-blue-500 outline-none text-white"
                    value={newContact.targetInterval}
                    onChange={e => setNewContact({ ...newContact, targetInterval: parseInt(e.target.value) })}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-6">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-2 text-gray-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-white font-medium"
                >
                  Save Contact
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div >
  );
}
