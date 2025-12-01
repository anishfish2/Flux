'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useContacts, Contact } from '@/hooks/useContacts';
import { PCA } from 'ml-pca';
import SpriteText from 'three-spritetext';

const ForceGraph3D = dynamic(() => import('react-force-graph-3d'), { ssr: false });

interface NebulaViewProps {
    contacts: Contact[];
}

export default function NebulaView({ contacts }: NebulaViewProps) {
    const { getContactMessages, getEmbedding, getAllInteractionMetrics } = useContacts();
    const [graphData, setGraphData] = useState({ nodes: [], links: [] });
    const [loading, setLoading] = useState(true);
    const [status, setStatus] = useState('Initializing...');
    const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
    const [containerRef, setContainerRef] = useState<HTMLDivElement | null>(null);

    useEffect(() => {
        if (!containerRef) return;

        const resizeObserver = new ResizeObserver(entries => {
            for (const entry of entries) {
                const { width, height } = entry.contentRect;
                setDimensions({ width, height });
            }
        });

        resizeObserver.observe(containerRef);
        return () => resizeObserver.disconnect();
    }, [containerRef]);

    useEffect(() => {
        const processData = async () => {
            try {
                setStatus('Fetching interaction metrics...');
                const metrics = await getAllInteractionMetrics();

                // Filter to top 30 contacts by message volume to keep it fast
                // AND ensure they are in our added contacts list
                const topContacts = metrics
                    .filter(m => contacts.some(c => c.handle === m.handle))
                    .sort((a, b) => b.totalMessages - a.totalMessages)
                    .slice(0, 30);

                const nodes: any[] = [];
                const embeddings: number[][] = [];

                setStatus('Analyzing semantic data...');

                for (const m of topContacts) {
                    const contact = contacts.find(c => c.handle === m.handle);
                    const name = contact?.name || m.handle;

                    // Fetch recent messages
                    const messages = await getContactMessages(m.handle, 50);
                    const text = messages.map(msg => msg.text).join(' ');

                    if (text.length > 0) {
                        // Generate embedding
                        const embedding = await getEmbedding(text);
                        if (embedding.length > 0) {
                            embeddings.push(embedding);
                            nodes.push({
                                id: m.handle,
                                name,
                                val: Math.log(m.totalMessages) * 2,
                                group: 1 // We'll update this later if we do clustering
                            });
                        }
                    }
                }

                if (embeddings.length > 3) {
                    setStatus('Projecting to 3D space...');
                    // Run PCA to reduce to 3D
                    const pca = new PCA(embeddings);
                    const projected = pca.predict(embeddings, { nComponents: 3 });

                    // Update node positions
                    for (let i = 0; i < nodes.length; i++) {
                        nodes[i].fx = projected.getRow(i)[0] * 100; // Scale up
                        nodes[i].fy = projected.getRow(i)[1] * 100;
                        nodes[i].fz = projected.getRow(i)[2] * 100;

                        // Color based on the first principal component (roughly similar topics)
                        const val = projected.getRow(i)[0];
                        // Map -1..1 to hue
                        const hue = ((val + 1) / 2) * 360;
                        nodes[i].color = `hsl(${hue}, 70%, 60%)`;
                    }

                    // Add Axes Nodes (Visual Guides)
                    const axisLength = 150;
                    const axes = [
                        { id: 'axis-x-start', fx: -axisLength, fy: 0, fz: 0, color: 'transparent', val: 0 },
                        { id: 'axis-x-end', fx: axisLength, fy: 0, fz: 0, color: 'red', val: 0, name: 'Chaos' },
                        { id: 'axis-y-start', fx: 0, fy: -axisLength, fz: 0, color: 'transparent', val: 0 },
                        { id: 'axis-y-end', fx: 0, fy: axisLength, fz: 0, color: 'green', val: 0, name: 'Heroism' },
                        { id: 'axis-z-start', fx: 0, fy: 0, fz: -axisLength, color: 'transparent', val: 0 },
                        { id: 'axis-z-end', fx: 0, fy: 0, fz: axisLength, color: 'blue', val: 0, name: 'Technology' },
                    ];
                    nodes.push(...axes);

                    const axisLinks = [
                        { source: 'axis-x-start', target: 'axis-x-end', color: 'rgba(255,0,0,0.3)', width: 1 },
                        { source: 'axis-y-start', target: 'axis-y-end', color: 'rgba(0,255,0,0.3)', width: 1 },
                        { source: 'axis-z-start', target: 'axis-z-end', color: 'rgba(0,0,255,0.3)', width: 1 },
                    ];

                    setGraphData({ nodes, links: axisLinks } as any);
                } else {
                    setStatus('Not enough data for semantic analysis');
                }
            } catch (err) {
                console.error('Error in NebulaView', err);
                setStatus('Error processing data');
            } finally {
                setLoading(false);
            }
        };

        if (contacts.length > 0) {
            processData();
        }
    }, [contacts]);

    const [selectedNode, setSelectedNode] = useState<any | null>(null);

    const handleNodeClick = (node: any) => {
        setSelectedNode(node);
    };

    return (
        <div ref={setContainerRef} className="w-full h-full bg-black relative overflow-hidden">
            {loading && (
                <div className="absolute inset-0 flex items-center justify-center z-10 bg-black/80">
                    <div className="text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500 mx-auto mb-4"></div>
                        <p className="text-purple-400">{status}</p>
                    </div>
                </div>
            )}

            {!loading && graphData.nodes.length === 0 && (
                <div className="absolute inset-0 flex items-center justify-center text-gray-500">
                    No semantic data available. Try importing more contacts with messages.
                </div>
            )}

            <ForceGraph3D
                width={dimensions.width}
                height={dimensions.height}
                graphData={graphData}
                nodeLabel="name"
                nodeColor={node => (node as any).color}
                nodeVal={node => (node as any).val}
                linkColor={link => (link as any).color}
                linkWidth={link => (link as any).width || 1}
                backgroundColor="#EBEBE3"
                showNavInfo={false}
                nodeResolution={16}
                linkOpacity={0.2}
                // Disable forces so nodes stay in their PCA positions
                enableNodeDrag={false}
                cooldownTicks={0}
                onNodeClick={handleNodeClick}
                nodeThreeObject={(node: any) => {
                    if (node.id.startsWith('axis-') && node.name) {
                        // Create a label for the axis
                        const sprite = new SpriteText(node.name);
                        sprite.color = node.color;
                        sprite.textHeight = 8;
                        return sprite;
                    }
                    return false; // Use default sphere for other nodes
                }}
            />

            {/* Node Detail Panel */}
            {selectedNode ? (
                <div className="absolute top-8 right-8 w-80 bg-white/90 backdrop-blur p-6 rounded-xl border border-gray-200 text-foreground shadow-lg transition-all">
                    <button
                        onClick={() => setSelectedNode(null)}
                        className="absolute top-4 right-4 text-gray-400 hover:text-foreground"
                    >
                        ✕
                    </button>
                    <h3 className="font-serif font-bold text-xl mb-1">{selectedNode.name}</h3>
                    <p className="text-xs text-gray-500 mb-4">{selectedNode.id}</p>

                    <div className="space-y-4">
                        <div>
                            <h4 className="text-xs font-bold uppercase tracking-wider opacity-60 mb-2">Semantic Coordinates</h4>
                            <div className="text-sm space-y-2 font-mono text-xs opacity-80">
                                <p>
                                    <span className="font-sans font-medium text-gray-500 mr-2">DIM 1:</span>
                                    {selectedNode.fx.toFixed(2)}
                                </p>
                                <p>
                                    <span className="font-sans font-medium text-gray-500 mr-2">DIM 2:</span>
                                    {selectedNode.fy.toFixed(2)}
                                </p>
                                <p>
                                    <span className="font-sans font-medium text-gray-500 mr-2">DIM 3:</span>
                                    {selectedNode.fz.toFixed(2)}
                                </p>
                            </div>
                        </div>

                        <div className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                            <p className="text-xs italic opacity-70">
                                These coordinates represent the contact's unique position in your semantic universe, derived from message content analysis.
                            </p>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="absolute bottom-8 left-8 max-w-md bg-white/90 backdrop-blur p-4 rounded-xl border border-gray-200 text-foreground shadow-sm">
                    <h3 className="font-serif font-bold mb-2">Semantic Nebula</h3>
                    <p className="text-sm opacity-80 mb-4">
                        Click on a star to reveal its semantic coordinates.
                    </p>
                    <div className="text-xs opacity-60 space-y-1">
                        <p>Spatial distance represents conversational similarity.</p>
                        <p>Colors represent different semantic clusters.</p>
                    </div>
                </div>
            )}
        </div>
    );
}
