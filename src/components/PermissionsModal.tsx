'use client';

import { ShieldAlert } from 'lucide-react';

interface PermissionsModalProps {
    isOpen: boolean;
    onOpenSettings: () => void;
    onCheckAgain: () => void;
}

export default function PermissionsModal({ isOpen, onOpenSettings, onCheckAgain }: PermissionsModalProps) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 backdrop-blur-sm z-50">
            <div className="bg-white rounded-xl max-w-sm w-full p-6 shadow-2xl border border-gray-200 text-center">
                <h2 className="text-lg font-semibold text-gray-900 mb-2">
                    Full Disk Access Required
                </h2>

                <p className="text-gray-600 text-sm mb-6">
                    Flux needs disk access to read your iMessage database. Please grant permissions in System Settings.
                </p>

                <div className="text-left bg-gray-50 p-4 rounded-lg border border-gray-100 mb-4">
                    <ol className="list-decimal list-inside space-y-2 text-sm text-gray-600">
                        <li>Open <strong>System Settings</strong>.</li>
                        <li>Go to <strong>Privacy & Security</strong> &gt; <strong>Full Disk Access</strong>.</li>
                        <li>Toggle the switch next to <strong>Flux</strong>.</li>
                        <li><strong>Restart</strong> the app.</li>
                    </ol>
                </div>

                <p className="text-xs text-gray-400">
                    The app will check for permissions again on restart.
                </p>
            </div>
        </div>
    );
}
