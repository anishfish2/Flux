import { Contact } from '@/hooks/useContacts';
import { useState } from 'react';

interface ContactListProps {
    contacts: Contact[];
    onSelectContact: (contact: Contact) => void;
    selectedId?: string;
}

export default function ContactList({ contacts, onSelectContact, selectedId }: ContactListProps) {
    const [sortBy, setSortBy] = useState<'name' | 'recent'>('recent');

    const sortedContacts = [...contacts]
        .filter(c => !c.handle.includes('@')) // Filter out email contacts
        .sort((a, b) => {
            if (sortBy === 'recent') {
                const dateA = a.lastContactedAt ? new Date(a.lastContactedAt).getTime() : 0;
                const dateB = b.lastContactedAt ? new Date(b.lastContactedAt).getTime() : 0;
                return dateB - dateA;
            }
            return a.name.localeCompare(b.name);
        });

    return (
        <div className="flex flex-col h-full">
            <div className="p-4 border-b border-gray-200 flex gap-2">
                <button
                    onClick={() => setSortBy('recent')}
                    className={`flex-1 py-1 text-xs font-medium rounded ${sortBy === 'recent' ? 'bg-gray-200 text-foreground' : 'text-gray-500 hover:bg-gray-100'
                        }`}
                >
                    Recent
                </button>
                <button
                    onClick={() => setSortBy('name')}
                    className={`flex-1 py-1 text-xs font-medium rounded ${sortBy === 'name' ? 'bg-gray-200 text-foreground' : 'text-gray-500 hover:bg-gray-100'
                        }`}
                >
                    Name
                </button>
            </div>
            <div className="flex-1 overflow-y-auto">
                {sortedContacts.map(contact => (
                    <button
                        key={contact.id}
                        onClick={() => onSelectContact(contact)}
                        className={`w-full text-left p-4 border-b border-gray-100 hover:bg-gray-50 transition-colors ${selectedId === contact.id ? 'bg-blue-50 border-l-4 border-l-blue-500' : ''
                            }`}
                    >
                        <div className="font-medium text-foreground truncate">{contact.name}</div>
                        <div className="flex justify-between items-center mt-1">
                            <span className="text-xs text-gray-500 truncate max-w-[60%]">{contact.handle}</span>
                            {contact.lastContactedAt && (
                                <span className="text-[10px] text-gray-400">
                                    {new Date(contact.lastContactedAt).toLocaleDateString()}
                                </span>
                            )}
                        </div>
                    </button>
                ))}
            </div>
        </div>
    );
}
