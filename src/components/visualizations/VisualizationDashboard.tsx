'use client';

import { useState } from 'react';
import ConstellationView from './ConstellationView';
import NebulaView from './NebulaView';
import OrbitView from './OrbitView';
import TopicGarden from './TopicGarden';

type ViewMode = 'constellation' | 'nebula' | 'orbit' | 'garden';

export default function VisualizationDashboard({ onClose, contacts }: { onClose: () => void; contacts: any[] }) {
    const [mode, setMode] = useState<ViewMode>('constellation');

    return (
        <div className="fixed inset-0 bg-background z-50 flex flex-col">
            {/* Header */}
            <div className="flex justify-between items-center p-6 border-b border-gray-300 bg-background/95 backdrop-blur">
                <div className="flex items-center gap-4">
                    <h2 className="text-2xl font-serif font-bold text-foreground">Visualizations</h2>
                    <div className="flex bg-gray-200 rounded-lg p-1">
                        <button
                            onClick={() => setMode('orbit')}
                            className={`px-3 py-1 rounded-md text-sm transition-colors ${mode === 'orbit' ? 'bg-white shadow-sm text-foreground' : 'text-gray-500 hover:text-foreground'}`}
                        >
                            Orbit
                        </button>
                        <button
                            onClick={() => setMode('nebula')}
                            className={`px-3 py-1 rounded-md text-sm transition-colors ${mode === 'nebula' ? 'bg-white shadow-sm text-foreground' : 'text-gray-500 hover:text-foreground'}`}
                        >
                            Nebula
                        </button>
                        <button
                            onClick={() => setMode('constellation')}
                            className={`px-3 py-1 rounded-md text-sm transition-colors ${mode === 'constellation' ? 'bg-white shadow-sm text-foreground' : 'text-gray-500 hover:text-foreground'}`}
                        >
                            Constellation
                        </button>
                        <button
                            onClick={() => setMode('garden')}
                            className={`px-3 py-1 rounded-md text-sm transition-colors ${mode === 'garden' ? 'bg-white shadow-sm text-foreground' : 'text-gray-500 hover:text-foreground'}`}
                        >
                            Topic Garden
                        </button>
                    </div>
                </div>
                <button
                    onClick={onClose}
                    className="text-gray-500 hover:text-foreground transition-colors"
                >
                    ✕ Close
                </button>
            </div>

            {/* Content */}
            <div className="flex-1 relative overflow-hidden bg-background">
                {mode === 'orbit' && <OrbitView contacts={contacts} />}
                {mode === 'nebula' && <NebulaView contacts={contacts} />}
                {mode === 'constellation' && <ConstellationView contacts={contacts} />}
                {mode === 'garden' && <TopicGarden contacts={contacts} />}
            </div>
        </div>
    );
}
