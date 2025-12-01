'use client';

import { useCallback, useEffect, useState, useRef } from 'react';
import { forceSimulation, forceManyBody, forceCenter, SimulationNodeDatum } from 'd3-force';
import { Contact } from '@/hooks/useContacts';
import CustomContactNode from './CustomContactNode';
import GraphContainer from './GraphContainer';

interface NetworkGraphProps {
    contacts: Contact[];
    onNodeClick: (contact: Contact) => void;
}

// Extend Node type for d3 simulation
interface SimNode extends SimulationNodeDatum {
    id: string;
    contact: Contact;
    x?: number;
    y?: number;
}

export default function NetworkGraph({ contacts, onNodeClick }: NetworkGraphProps) {
    const [nodes, setNodes] = useState<SimNode[]>([]);

    const nodesRef = useRef<SimNode[]>([]);

    // Initialize simulation
    useEffect(() => {
        console.log('NetworkGraph: contacts updated', contacts.length);
        if (contacts.length === 0) {
            setNodes([]);
            nodesRef.current = [];
            return;
        }

        // Check if topology changed (nodes added/removed)
        const currentIds = new Set(nodesRef.current.map(n => n.id));
        const isTopologyChanged = contacts.length !== nodesRef.current.length ||
            !contacts.every(c => currentIds.has(c.id));

        // Create simulation nodes, preserving positions for existing nodes
        const simNodes: SimNode[] = contacts.map(c => {
            const existingNode = nodesRef.current.find(n => n.id === c.id);
            if (existingNode) {
                return {
                    ...existingNode,
                    contact: c, // Update contact data (important for colors)
                    // Keep existing position and velocity
                    x: existingNode.x,
                    y: existingNode.y,
                    vx: existingNode.vx,
                    vy: existingNode.vy
                };
            }
            return {
                id: c.id,
                contact: c,
                x: Math.random() * 100 - 50,
                y: Math.random() * 100 - 50
            };
        });

        // Only run simulation if topology changed
        if (isTopologyChanged) {
            const simulation = forceSimulation(simNodes)
                .force('charge', forceManyBody().strength(-300)) // Repel each other
                .force('center', forceCenter(0, 0)) // Attracted to center
                .stop();

            // Run simulation for a few ticks to get initial stable positions
            // Only run if we have new nodes or it's the first load
            if (nodesRef.current.length === 0) {
                simulation.tick(300);
            } else {
                // Run a smaller tick for updates to settle new nodes gently
                simulation.tick(50);
            }
        }

        nodesRef.current = simNodes;
        setNodes(simNodes);
    }, [contacts]);

    return (
        <div className="w-full h-full min-h-[500px] bg-background rounded-xl overflow-hidden border border-gray-300 relative shadow-sm">
            <GraphContainer>
                {nodes.map((node) => (
                    <CustomContactNode
                        key={node.id}
                        contact={node.contact}
                        style={{
                            left: node.x,
                            top: node.y,
                            // Center the node (assuming 64px width/height from CustomContactNode)
                            transform: 'translate(-50%, -50%)'
                        }}
                        onClick={() => onNodeClick(node.contact)}
                    />
                ))}
            </GraphContainer>
        </div>
    );
}
