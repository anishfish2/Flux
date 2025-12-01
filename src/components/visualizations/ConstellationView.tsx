'use client';

import { useEffect, useState, useMemo, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { useContacts, Contact } from '@/hooks/useContacts';

const ForceGraph2D = dynamic(() => import('react-force-graph-2d'), { ssr: false });

interface ConstellationViewProps {
    contacts: Contact[];
}

export default function ConstellationView({ contacts }: ConstellationViewProps) {
    const { getGroupChats } = useContacts();
    const [graphData, setGraphData] = useState({ nodes: [], links: [] });
    const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
    const containerRef = useState<HTMLDivElement | null>(null);

    useEffect(() => {
        if (!containerRef[0]) return;

        const resizeObserver = new ResizeObserver(entries => {
            for (const entry of entries) {
                const { width, height } = entry.contentRect;
                setDimensions({ width, height });
            }
        });

        resizeObserver.observe(containerRef[0]);
        return () => resizeObserver.disconnect();
    }, [containerRef[0]]);

    useEffect(() => {
        const loadData = async () => {
            const groups = await getGroupChats();

            // Create nodes for all contacts
            const nodes = contacts.map(c => ({
                id: c.handle,
                name: c.name,
                val: 1, // Size
                color: '#4f46e5' // Default blue
            }));

            // Create links based on group membership
            // If contacts are in the same group, connect them
            const links: any[] = [];

            groups.forEach(group => {
                // For each group, connect all members to each other (clique)
                // Or connect to a central "Group Node"?
                // Let's connect members to each other for a "constellation" look

                // Filter members that are in our contacts list
                const members = group.members.filter(m => contacts.some(c => c.handle === m));

                for (let i = 0; i < members.length; i++) {
                    for (let j = i + 1; j < members.length; j++) {
                        links.push({
                            source: members[i],
                            target: members[j],
                            color: 'rgba(255, 255, 255, 0.2)'
                        });
                    }
                }
            });

            setGraphData({ nodes, links } as any);
        };

        if (contacts.length > 0) {
            loadData();
        }
    }, [contacts]);

    const handleNodeClick = useCallback((node: any) => {
        // Example: Log node data or open a modal
        console.log('Node clicked:', node);
        // You might want to update state here to show more info about the node
    }, []);

    return (
        <div ref={containerRef[1]} className="w-full h-full relative bg-background overflow-hidden">
            <ForceGraph2D
                width={dimensions.width}
                height={dimensions.height}
                graphData={graphData}
                nodeLabel="name"
                nodeColor={node => (node as any).group === 1 ? '#171717' : '#666666'}
                nodeVal={node => (node as any).val}
                linkColor={() => '#999999'}
                backgroundColor="#EBEBE3"
                onNodeClick={handleNodeClick}
            />
            <div className="absolute bottom-8 left-8 max-w-md bg-white/90 backdrop-blur p-4 rounded-xl border border-gray-200 text-foreground">
                <h3 className="font-serif font-bold mb-2">Constellation View</h3>
                <p className="text-sm opacity-80">
                    Connections between your contacts.
                    Lines represent shared group chats or mutual connections.
                </p>
            </div>
        </div>
    );
}
