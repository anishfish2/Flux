import { useState } from 'react';
import { useContacts } from '@/hooks/useContacts';

interface ImportContactsModalProps {
    isOpen: boolean;
    onClose: () => void;
    onImportComplete?: () => void;
}

export default function ImportContactsModal({ isOpen, onClose, onImportComplete }: ImportContactsModalProps) {
    const { getAllMessageContacts, bulkAddContacts } = useContacts();
    const [isLoading, setIsLoading] = useState(false);
    const [step, setStep] = useState<'initial' | 'selection'>('initial');
    const [scannedContacts, setScannedContacts] = useState<any[]>([]);
    const [selectedHandles, setSelectedHandles] = useState<Set<string>>(new Set());

    const handleScan = async () => {
        setIsLoading(true);
        try {
            const candidates = await getAllMessageContacts();
            setScannedContacts(candidates);
            // Select all by default
            setSelectedHandles(new Set(candidates.map(c => c.handle)));
            setStep('selection');
        } catch (error) {
            console.error('Failed to scan contacts:', error);
            alert('Failed to scan contacts');
        } finally {
            setIsLoading(false);
        }
    };

    const handleImport = async () => {
        setIsLoading(true);
        try {
            const contactsToAdd = scannedContacts
                .filter(c => selectedHandles.has(c.handle))
                .map(c => ({
                    name: c.name || c.handle,
                    handle: c.handle,
                    targetInterval: 30,
                }));

            if (contactsToAdd.length === 0) {
                alert('Please select at least one contact.');
                return;
            }

            await bulkAddContacts(contactsToAdd);
            if (onImportComplete) onImportComplete();
            handleClose();
        } catch (error) {
            console.error('Failed to import contacts:', error);
            alert('Failed to import contacts');
        } finally {
            setIsLoading(false);
        }
    };

    const handleClose = () => {
        setStep('initial');
        setScannedContacts([]);
        setSelectedHandles(new Set());
        onClose();
    };

    const toggleSelection = (handle: string) => {
        const newSet = new Set(selectedHandles);
        if (newSet.has(handle)) {
            newSet.delete(handle);
        } else {
            newSet.add(handle);
        }
        setSelectedHandles(newSet);
    };

    const toggleAll = () => {
        if (selectedHandles.size === scannedContacts.length) {
            setSelectedHandles(new Set());
        } else {
            setSelectedHandles(new Set(scannedContacts.map(c => c.handle)));
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-50">
            <div className="bg-background border border-gray-300 rounded-2xl p-6 w-full max-w-2xl shadow-xl flex flex-col max-h-[80vh]">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-serif font-bold text-foreground">Import Contacts</h2>
                    <button
                        onClick={handleClose}
                        className="text-gray-500 hover:text-foreground transition-colors"
                    >
                        ✕
                    </button>
                </div>

                {step === 'initial' ? (
                    <div className="space-y-4">
                        <p className="text-gray-600">
                            Flux will scan your local iMessage database to find people you talk to frequently.
                        </p>
                        <div className="flex justify-end gap-3 mt-6">
                            <button
                                onClick={handleClose}
                                className="px-4 py-2 text-gray-600 hover:text-foreground transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleScan}
                                disabled={isLoading}
                                className="px-4 py-2 bg-foreground text-background hover:bg-gray-800 rounded-lg transition-colors shadow-lg disabled:opacity-50"
                            >
                                {isLoading ? 'Scanning...' : 'Start Scan'}
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col flex-1 min-h-0">
                        <div className="flex justify-between items-center mb-4">
                            <p className="text-sm text-gray-600">
                                Found {scannedContacts.length} contacts. Selected: {selectedHandles.size}
                            </p>
                            <button
                                onClick={toggleAll}
                                className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                            >
                                {selectedHandles.size === scannedContacts.length ? 'Deselect All' : 'Select All'}
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto border border-gray-200 rounded-lg bg-gray-50 p-2 space-y-1">
                            {scannedContacts.map(contact => (
                                <div
                                    key={contact.handle}
                                    onClick={() => toggleSelection(contact.handle)}
                                    className={`flex items-center p-3 rounded-lg cursor-pointer transition-colors ${selectedHandles.has(contact.handle) ? 'bg-white shadow-sm border border-blue-200' : 'hover:bg-gray-100 border border-transparent'
                                        }`}
                                >
                                    <input
                                        type="checkbox"
                                        checked={selectedHandles.has(contact.handle)}
                                        onChange={() => { }} // Handled by div click
                                        className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 mr-3"
                                    />
                                    <div className="flex-1">
                                        <h4 className="font-medium text-foreground">{contact.name || contact.handle}</h4>
                                        <p className="text-xs text-gray-500">{contact.handle} • {contact.messageCount} messages</p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-200">
                            <button
                                onClick={() => setStep('initial')}
                                className="px-4 py-2 text-gray-600 hover:text-foreground transition-colors"
                            >
                                Back
                            </button>
                            <button
                                onClick={handleImport}
                                disabled={isLoading || selectedHandles.size === 0}
                                className="px-4 py-2 bg-foreground text-background hover:bg-gray-800 rounded-lg transition-colors shadow-lg disabled:opacity-50"
                            >
                                {isLoading ? 'Importing...' : `Import ${selectedHandles.size} Contacts`}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
