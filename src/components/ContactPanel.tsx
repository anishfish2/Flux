import { useState, useEffect, useRef } from 'react';
import { Contact } from '@/hooks/useContacts';

interface ContactPanelProps {
    contact: Contact | null;
    onClose: () => void;
    onUpdate: (contact: Contact) => void;
    onDelete: (id: string) => void;
    getContactMessages?: (handle: string, limit?: number) => Promise<{ text: string; date: Date; isFromMe: boolean }[]>;
}

export default function ContactPanel({ contact, onClose, onUpdate, onDelete, getContactMessages }: ContactPanelProps) {
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState<Contact | null>(null);
    const [messages, setMessages] = useState<{ text: string; date: Date; isFromMe: boolean }[]>([]);
    const [loadingMessages, setLoadingMessages] = useState(false);

    const [activeTab, setActiveTab] = useState<'details' | 'messages'>('details');
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (contact) {
            setFormData(contact);
            setIsEditing(false);
            setActiveTab('details'); // Reset to details on contact change

            // Fetch messages
            if (getContactMessages && contact.handle) {
                setLoadingMessages(true);
                getContactMessages(contact.handle, 50).then(msgs => {
                    setMessages(msgs.reverse()); // Reverse to show oldest first (chat style)
                    setLoadingMessages(false);
                });
            }
        }
    }, [contact, getContactMessages]);

    // Auto-scroll to bottom when messages load or tab changes
    useEffect(() => {
        if (activeTab === 'messages' && messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages, activeTab]);

    if (!contact || !formData) return null;

    const handleSubmit = () => {
        if (formData) {
            // Validation
            if (!formData.handle || formData.handle.trim() === '') {
                alert('Handle cannot be empty');
                return;
            }
            onUpdate(formData);
            setIsEditing(false);
        }
    };

    const getStatus = (contact: Contact) => {
        if (!contact.lastContactedAt) return 'overdue';
        const daysSince = Math.floor((Date.now() - new Date(contact.lastContactedAt).getTime()) / (1000 * 60 * 60 * 24));
        if (daysSince > contact.targetInterval) return 'overdue';
        if (daysSince > contact.targetInterval * 0.8) return 'due';
        return 'good';
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'overdue': return 'text-red-600';
            case 'due': return 'text-orange-500';
            default: return 'text-green-600';
        }
    };

    const status = getStatus(contact);

    return (
        <div className="fixed inset-y-0 right-0 w-96 bg-background border-l border-gray-300 shadow-2xl transform transition-transform duration-300 ease-in-out z-40 flex flex-col">
            <div className="p-6 flex-none border-b border-gray-200 bg-background z-10">
                <div className="flex justify-between items-start mb-4">
                    {isEditing ? (
                        <input
                            type="text"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            className="text-2xl font-serif font-bold bg-white border border-gray-300 rounded px-2 py-1 text-foreground w-full mr-2 focus:outline-none focus:border-gray-500"
                        />
                    ) : (
                        <h2 className="text-2xl font-serif font-bold text-foreground">{contact.name}</h2>
                    )}
                    <button
                        onClick={onClose}
                        className="text-gray-500 hover:text-foreground transition-colors"
                    >
                        ✕
                    </button>
                </div>

                {/* Tabs */}
                <div className="flex gap-4 border-b border-gray-200">
                    <button
                        onClick={() => setActiveTab('details')}
                        className={`pb-2 text-sm font-medium transition-colors ${activeTab === 'details'
                            ? 'text-foreground border-b-2 border-foreground'
                            : 'text-gray-400 hover:text-gray-600'
                            }`}
                    >
                        Details
                    </button>
                    <button
                        onClick={() => setActiveTab('messages')}
                        className={`pb-2 text-sm font-medium transition-colors ${activeTab === 'messages'
                            ? 'text-foreground border-b-2 border-foreground'
                            : 'text-gray-400 hover:text-gray-600'
                            }`}
                    >
                        Messages
                    </button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto bg-gray-50 relative">
                {activeTab === 'details' ? (
                    <div className="p-6 space-y-6">
                        {/* Basic Info */}
                        <div className="space-y-4">
                            <div>
                                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Handle</label>
                                {isEditing ? (
                                    <input
                                        type="text"
                                        value={formData.handle}
                                        onChange={(e) => setFormData({ ...formData, handle: e.target.value })}
                                        className="w-full bg-white border border-gray-300 rounded px-3 py-2 mt-1 text-foreground focus:outline-none focus:border-gray-500"
                                    />
                                ) : (
                                    <p className="text-foreground">{contact.handle}</p>
                                )}
                            </div>

                            <div>
                                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Current Work</label>
                                {isEditing ? (
                                    <input
                                        type="text"
                                        value={formData.currentWork || ''}
                                        onChange={(e) => setFormData({ ...formData, currentWork: e.target.value })}
                                        className="w-full bg-white border border-gray-300 rounded px-3 py-2 mt-1 text-foreground focus:outline-none focus:border-gray-500"
                                        placeholder="e.g. Software Engineer at Google"
                                    />
                                ) : (
                                    <p className="text-foreground">{contact.currentWork || 'Not set'}</p>
                                )}
                            </div>

                            <div>
                                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Description</label>
                                {isEditing ? (
                                    <textarea
                                        value={formData.description || ''}
                                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                        className="w-full bg-white border border-gray-300 rounded px-3 py-2 mt-1 text-foreground focus:outline-none focus:border-gray-500 h-24"
                                        placeholder="Add notes about this contact..."
                                    />
                                ) : (
                                    <p className="text-foreground whitespace-pre-wrap">{contact.description || 'No description'}</p>
                                )}
                            </div>

                            <div>
                                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Contact Frequency</label>
                                {isEditing ? (
                                    <div className="flex items-center gap-2 mt-1">
                                        <span className="text-gray-500 text-sm">Every</span>
                                        <input
                                            type="number"
                                            value={formData.targetInterval}
                                            onChange={(e) => setFormData({ ...formData, targetInterval: parseInt(e.target.value) || 30 })}
                                            className="w-20 bg-white border border-gray-300 rounded px-2 py-1 text-foreground focus:outline-none focus:border-gray-500"
                                        />
                                        <span className="text-gray-500 text-sm">days</span>
                                    </div>
                                ) : (
                                    <p className="text-foreground">Target: Every {contact.targetInterval} days</p>
                                )}
                            </div>
                        </div>

                        {/* Stats */}
                        <div className="pt-6 border-t border-gray-300">
                            <h3 className="text-lg font-serif font-semibold text-foreground mb-4">Interaction Stats</h3>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="bg-white border border-gray-200 p-3 rounded-lg">
                                    <div className="text-xs text-gray-500 mb-1">Last Contacted</div>
                                    <div className={`font-medium ${contact.lastContactedAt ? 'text-green-600' : 'text-gray-400'}`}>
                                        {contact.lastContactedAt ? new Date(contact.lastContactedAt).toLocaleDateString() : 'Never'}
                                    </div>
                                </div>
                                <div className="bg-white border border-gray-200 p-3 rounded-lg">
                                    <div className="text-xs text-gray-500 mb-1">Status</div>
                                    <div className={`font-medium ${getStatusColor(status)}`}>
                                        {status.charAt(0).toUpperCase() + status.slice(1)}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="p-6 min-h-full flex flex-col">
                        {loadingMessages ? (
                            <div className="flex justify-center py-10">
                                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900"></div>
                            </div>
                        ) : messages.length > 0 ? (
                            <div className="space-y-3 flex-1">
                                {messages.map((msg, idx) => (
                                    <div key={idx} className={`flex ${msg.isFromMe ? 'justify-end' : 'justify-start'}`}>
                                        <div
                                            className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm shadow-sm ${msg.isFromMe
                                                ? 'bg-black text-white rounded-br-none'
                                                : 'bg-gray-200 text-black border border-gray-300 rounded-bl-none'
                                                }`}
                                        >
                                            <p>{msg.text || <span className="italic opacity-70">Attachment/Image</span>}</p>
                                            <p className={`text-[10px] mt-1 ${msg.isFromMe ? 'text-gray-400' : 'text-gray-500'}`}>
                                                {new Date(msg.date).toLocaleDateString()}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                                <div ref={messagesEndRef} />
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center h-full text-gray-400 py-10">
                                <p className="text-sm italic">No recent messages found.</p>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Actions (Only show in Details tab) */}
            {activeTab === 'details' && (
                <div className="p-6 border-t border-gray-300 flex gap-3 bg-background flex-none">
                    {isEditing ? (
                        <>
                            <button
                                onClick={handleSubmit}
                                className="flex-1 bg-foreground text-background py-2 rounded-lg hover:bg-gray-800 transition-colors font-medium"
                            >
                                Save Changes
                            </button>
                            <button
                                onClick={() => {
                                    setFormData(contact);
                                    setIsEditing(false);
                                }}
                                className="px-4 py-2 border border-gray-300 text-foreground rounded-lg hover:bg-gray-100 transition-colors"
                            >
                                Cancel
                            </button>
                        </>
                    ) : (
                        <>
                            <button
                                onClick={() => setIsEditing(true)}
                                className="flex-1 bg-white border border-gray-300 text-foreground py-2 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                            >
                                Edit Contact
                            </button>
                            <button
                                onClick={() => onDelete(contact.id)}
                                className="px-4 py-2 border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
                            >
                                Delete
                            </button>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}
