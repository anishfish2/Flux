'use client';

import { Contact } from '@/hooks/useContacts';

// Helper to get initials
const getInitials = (name: string) => {
    return name
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
};

// Helper to determine status color
const getStatusColor = (contact: Contact) => {
    if (contact.unreadCount && contact.unreadCount > 0) return 'border-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.6)]';

    const lastContact = contact.lastContactedAt ? new Date(contact.lastContactedAt) : null;
    if (!lastContact) return 'border-gray-600';

    const daysSince = (Date.now() - lastContact.getTime()) / (1000 * 60 * 60 * 24);
    if (daysSince > contact.targetInterval) return 'border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.6)]';

    return 'border-green-500';
};

interface CustomContactNodeProps {
    contact: Contact;
    onClick?: () => void;
    style?: React.CSSProperties;
}

export default function CustomContactNode({ contact, onClick, style }: CustomContactNodeProps) {
    if (!contact) return null;

    const statusClass = getStatusColor(contact);

    return (
        <div
            className={`absolute w-16 h-16 rounded-full bg-[#171717] border-2 ${statusClass} flex items-center justify-center transition-transform hover:scale-110 group cursor-pointer shadow-sm`}
            style={style}
            onClick={onClick}
        >
            <span className="text-lg font-bold text-[#EBEBE3] select-none font-serif">{getInitials(contact.name)}</span>

            {/* Hover Tooltip */}
            <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-[#171717] text-[#EBEBE3] text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 whitespace-nowrap pointer-events-none transition-opacity z-10 shadow-lg border border-gray-800">
                {contact.name}
            </div>

            {/* Unread Badge */}
            {contact.unreadCount && contact.unreadCount > 0 ? (
                <div className="absolute -top-1 -right-1 w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center text-[10px] font-bold text-white border-2 border-[#EBEBE3]">
                    {contact.unreadCount}
                </div>
            ) : null}
        </div>
    );
}
