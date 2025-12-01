'use client';

import { useState, useEffect } from 'react';
import { useContacts } from '@/hooks/useContacts';

interface SettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
    onContactsChange?: () => void;
}

export default function SettingsModal({ isOpen, onClose, onContactsChange }: SettingsModalProps) {
    const { deleteEmailContacts, deleteAllContacts } = useContacts();
    const [isClearing, setIsClearing] = useState(false);
    const [hasPermission, setHasPermission] = useState<boolean | null>(null);

    useEffect(() => {
        if (isOpen && window.electron) {
            window.electron.checkPermissions().then(setHasPermission);
        }
    }, [isOpen]);

    const handleClearEmailContacts = async () => {
        if (!confirm('Are you sure you want to delete all contacts with email addresses? This cannot be undone.')) {
            return;
        }

        setIsClearing(true);
        try {
            await deleteEmailContacts();
            alert('Email contacts cleared successfully.');
            if (onContactsChange) onContactsChange();
            onClose();
        } catch (error) {
            console.error('Failed to clear email contacts:', error);
            alert('Failed to clear email contacts');
        } finally {
            setIsClearing(false);
        }
    };

    const handleDeleteAllContacts = async () => {
        if (!confirm('Are you sure you want to delete ALL contacts? This cannot be undone.')) {
            return;
        }
        setIsClearing(true);
        try {
            await deleteAllContacts();
            alert('All contacts deleted successfully.');
            if (onContactsChange) onContactsChange();
            onClose();
        } catch (error) {
            console.error('Failed to delete all contacts:', error);
            alert('Failed to delete contacts');
        } finally {
            setIsClearing(false);
        }
    };

    const [isDemoMode, setIsDemoMode] = useState(false);

    useEffect(() => {
        if (window.electron) {
            window.electron.getDemoMode().then(setIsDemoMode);
        }
    }, []);

    const handleToggleDemoMode = async () => {
        if (window.electron) {
            const newState = !isDemoMode;
            await window.electron.toggleDemoMode(newState);
            setIsDemoMode(newState);
            if (onContactsChange) onContactsChange(); // Reload data
        }
    };

    if (!isOpen) return null;

    // Placeholder for X and Trash2 components if they are not imported
    const X = ({ size }: { size: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>;
    const Trash2 = ({ size, className }: { size: number, className?: string }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M3 6h18"></path><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>;

    const checkPermissions = async () => {
        if (window.electron) {
            const permissionStatus = await window.electron.checkPermissions();
            setHasPermission(permissionStatus);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={onClose}>
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden" onClick={e => e.stopPropagation()}>
                <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                    <h2 className="text-xl font-serif font-bold text-black">Settings</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-black transition-colors">
                        <X size={24} />
                    </button>
                </div>

                <div className="p-6 space-y-6">
                    {/* Demo Mode */}
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="font-medium text-black">Demo Mode</h3>
                            <p className="text-sm text-gray-500">Use mock data for demonstration</p>
                        </div>
                        <button
                            onClick={handleToggleDemoMode}
                            className={`w-12 h-6 rounded-full transition-colors relative ${isDemoMode ? 'bg-black' : 'bg-gray-200'}`}
                        >
                            <div className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${isDemoMode ? 'translate-x-6' : ''}`} />
                        </button>
                    </div>

                    <div className="h-px bg-gray-100" />

                    {/* Permissions */}
                    <div className="space-y-3">
                        <h3 className="font-medium text-black">Permissions</h3>
                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <div className="flex items-center gap-3">
                                <div className={`w-2 h-2 rounded-full ${hasPermission ? 'bg-green-500' : 'bg-red-500'}`} />
                                <span className="text-sm text-gray-700">Full Disk Access</span>
                            </div>
                            {!hasPermission && (
                                <button
                                    onClick={checkPermissions}
                                    className="text-xs bg-black text-white px-3 py-1.5 rounded-full hover:bg-gray-800 transition-colors"
                                >
                                    Check Again
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="h-px bg-gray-100" />

                    {/* Data Management */}
                    <div className="space-y-3">
                        <h3 className="font-medium text-black">Data Management</h3>

                        <button
                            onClick={handleDeleteAllContacts}
                            disabled={isClearing}

                            className="w-full px-4 py-2 bg-red-600 text-white border border-red-700 rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 font-medium"
                        >
                            {isClearing ? 'Deleting...' : 'Delete All Contacts'}
                        </button>
                    </div>
                </div>
            </div>
        </div >
    );
}
