'use client';

import { Contact } from '@/hooks/useContacts';
import { useMemo, useState } from 'react';
import { Clock } from 'lucide-react';

interface NotificationBarProps {
    contacts: Contact[];
    onContactClick: (contact: Contact) => void;
}

export default function NotificationBar({ contacts, onContactClick }: NotificationBarProps) {
    const [isExpanded, setIsExpanded] = useState(false);

    const overdueContacts = useMemo(() => {
        const now = Date.now();
        const ONE_DAY = 24 * 60 * 60 * 1000;

        return contacts
            .filter(contact => {
                if (!contact.lastContactedAt) return false;
                const lastContactTime = new Date(contact.lastContactedAt).getTime();
                const daysSince = (now - lastContactTime) / ONE_DAY;
                return daysSince > contact.targetInterval;
            })
            .map(contact => {
                const lastContactTime = new Date(contact.lastContactedAt!).getTime();
                const daysSince = Math.floor((now - lastContactTime) / ONE_DAY);
                const daysOverdue = daysSince - contact.targetInterval;
                return { ...contact, daysSince, daysOverdue };
            })
            .sort((a, b) => b.daysOverdue - a.daysOverdue);
    }, [contacts]);

    if (overdueContacts.length === 0) return null;

    return (
        <div className="fixed top-32 left-8 z-40 flex flex-col items-start">
            {/* Collapsed State (Dot) */}
            {!isExpanded && (
                <button
                    onClick={() => setIsExpanded(true)}
                    className="w-8 h-8 rounded-full bg-orange-300 shadow-sm flex items-center justify-center hover:bg-orange-400 transition-all hover:scale-105"
                    title={`${overdueContacts.length} overdue contacts`}
                >
                    <span className="text-orange-900 text-xs font-bold">{overdueContacts.length}</span>
                </button>
            )}

            {/* Expanded State (Card) */}
            {isExpanded && (
                <div className="w-80 animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="bg-white/95 border border-orange-100 rounded-xl shadow-lg p-4 flex items-start justify-between backdrop-blur-sm">
                        <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                                <Clock className="w-4 h-4 text-orange-400" />
                                <h3 className="font-serif font-bold text-stone-800 text-sm">
                                    {overdueContacts.length} Overdue
                                </h3>
                            </div>

                            <div className="space-y-1 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                                {overdueContacts.map(contact => (
                                    <div
                                        key={contact.id}
                                        onClick={() => onContactClick(contact)}
                                        className="flex items-center justify-between p-2 hover:bg-orange-50 rounded-lg cursor-pointer transition-colors group"
                                    >
                                        <div className="flex items-center gap-2">
                                            <div className="w-1.5 h-1.5 rounded-full bg-orange-300"></div>
                                            <span className="font-medium text-stone-700 text-sm">{contact.name}</span>
                                        </div>
                                        <span className="text-[10px] text-orange-600 font-medium bg-orange-50 px-1.5 py-0.5 rounded-full">
                                            {contact.daysOverdue}d
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <button
                            onClick={() => setIsExpanded(false)}
                            className="ml-2 text-stone-400 hover:text-stone-600 transition-colors"
                            title="Collapse"
                        >
                            ✕
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
