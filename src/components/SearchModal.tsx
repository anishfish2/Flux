import { useState, useEffect, useRef } from 'react';
import { Contact } from '@/hooks/useContacts';
import { Search } from 'lucide-react';

interface SearchModalProps {
    isOpen: boolean;
    onClose: () => void;
    contacts: Contact[];
    onSelect: (contact: Contact) => void;
}

export default function SearchModal({ isOpen, onClose, contacts, onSelect }: SearchModalProps) {
    const [query, setQuery] = useState('');
    const [selectedIndex, setSelectedIndex] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);
    const listRef = useRef<HTMLDivElement>(null);

    // Filter contacts based on query
    const filteredContacts = contacts.filter(contact =>
        contact.name.toLowerCase().includes(query.toLowerCase()) ||
        contact.handle.toLowerCase().includes(query.toLowerCase())
    ).slice(0, 50); // Limit to 50 results for performance

    // Reset state when modal opens
    useEffect(() => {
        if (isOpen) {
            setQuery('');
            setSelectedIndex(0);
            setTimeout(() => inputRef.current?.focus(), 50);
        }
    }, [isOpen]);

    // Handle keyboard navigation
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (!isOpen) return;

            switch (e.key) {
                case 'ArrowDown':
                    e.preventDefault();
                    setSelectedIndex(prev => Math.min(prev + 1, filteredContacts.length - 1));
                    break;
                case 'ArrowUp':
                    e.preventDefault();
                    setSelectedIndex(prev => Math.max(prev - 1, 0));
                    break;
                case 'Enter':
                    e.preventDefault();
                    if (filteredContacts[selectedIndex]) {
                        onSelect(filteredContacts[selectedIndex]);
                        onClose();
                    }
                    break;
                case 'Escape':
                    e.preventDefault();
                    onClose();
                    break;
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, filteredContacts, selectedIndex, onSelect, onClose]);

    // Scroll selected item into view
    useEffect(() => {
        if (listRef.current && filteredContacts.length > 0) {
            const selectedElement = listRef.current.children[selectedIndex] as HTMLElement;
            if (selectedElement) {
                selectedElement.scrollIntoView({ block: 'nearest' });
            }
        }
    }, [selectedIndex, filteredContacts]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[20vh]" onClick={onClose}>
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />

            {/* Modal Content */}
            <div
                className="relative w-full max-w-2xl bg-background border border-gray-200 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[60vh]"
                onClick={e => e.stopPropagation()}
            >
                {/* Search Input */}
                <div className="flex items-center px-4 py-4 border-b border-gray-100">
                    <Search className="w-5 h-5 text-gray-400 mr-3" />
                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={e => {
                            setQuery(e.target.value);
                            setSelectedIndex(0);
                        }}
                        placeholder="Search contacts..."
                        className="flex-1 bg-transparent text-lg text-foreground placeholder-gray-400 focus:outline-none"
                    />
                    <div className="text-xs text-gray-400 border border-gray-200 rounded px-1.5 py-0.5">ESC</div>
                </div>

                {/* Results List */}
                <div ref={listRef} className="overflow-y-auto flex-1 p-2">
                    {filteredContacts.length > 0 ? (
                        filteredContacts.map((contact, index) => (
                            <button
                                key={contact.id}
                                onClick={() => {
                                    onSelect(contact);
                                    onClose();
                                }}
                                className={`w-full text-left px-4 py-3 rounded-lg flex items-center justify-between transition-colors ${index === selectedIndex ? 'bg-gray-100' : 'hover:bg-gray-50'
                                    }`}
                                onMouseEnter={() => setSelectedIndex(index)}
                            >
                                <div>
                                    <div className="font-medium text-foreground">{contact.name}</div>
                                    <div className="text-sm text-gray-500">{contact.handle}</div>
                                </div>
                                {contact.lastContactedAt && (
                                    <div className="text-xs text-gray-400">
                                        {new Date(contact.lastContactedAt).toLocaleDateString()}
                                    </div>
                                )}
                            </button>
                        ))
                    ) : (
                        <div className="py-8 text-center text-gray-500">
                            No contacts found
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="px-4 py-2 bg-gray-50 border-t border-gray-100 text-xs text-gray-400 flex justify-between">
                    <span>Select to view details</span>
                    <span>{filteredContacts.length} results</span>
                </div>
            </div>
        </div>
    );
}
