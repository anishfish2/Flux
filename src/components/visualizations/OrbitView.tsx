import { useEffect, useState, useMemo } from 'react';
import { useContacts, Contact } from '@/hooks/useContacts';

interface OrbitNode {
    id: string;
    name: string;
    handle: string;
    distance: number; // 0-100 (percentage of radius)
    size: number; // pixel radius
    color: string;
    speed: number; // radians per frame
    angle: number; // current angle
    reciprocity: number; // -1 to 1
    totalMessages: number;
    fromMeCount: number;
}

interface OrbitViewProps {
    contacts: Contact[];
}

export default function OrbitView({ contacts }: OrbitViewProps) {
    const { getAllInteractionMetrics } = useContacts();
    const [nodes, setNodes] = useState<OrbitNode[]>([]);
    const [hoveredNode, setHoveredNode] = useState<OrbitNode | null>(null);
    const [orbitScale, setOrbitScale] = useState(1); // 0.5 to 3

    useEffect(() => {
        const loadData = async () => {
            const metrics = await getAllInteractionMetrics();

            // Filter metrics to only include added contacts
            const filteredMetrics = metrics.filter(m => contacts.some(c => c.handle === m.handle));

            // Process metrics to create orbit nodes
            const processedNodes = filteredMetrics.map(m => {
                const contact = contacts.find(c => c.handle === m.handle);
                // Should always find contact due to filter, but safe fallback
                const name = contact?.name || m.handle;

                // Calculate Reciprocity (-1: they ghost, 1: you ghost, 0: balanced)
                // fromMeCount / totalMessages
                // 0.45 - 0.55 is balanced.
                const ratio = m.totalMessages > 0 ? m.fromMeCount / m.totalMessages : 0.5;
                let reciprocity = 0;
                let color = '#4b5563'; // Gray (Balanced) - gray-600

                if (ratio < 0.45) {
                    // They sent more (Green)
                    reciprocity = -1;
                    color = '#059669'; // Green-ish - green-600
                } else if (ratio > 0.55) {
                    // You sent more (Red)
                    reciprocity = 1;
                    color = '#dc2626'; // Red-ish - red-600
                }
                // Else balanced (Gray)

                // Distance based on frequency (total messages)
                // More messages = closer orbit
                // Logarithmic scale: 100 - (Log(Total) / Log(Max) * 100)
                const maxMessages = Math.max(...filteredMetrics.map(x => x.totalMessages));
                const normalizedFreq = Math.log(m.totalMessages + 1) / Math.log(maxMessages + 1);
                const distance = 100 - (normalizedFreq * 100); // 0% (closest) to 100% (farthest)
                // Spread them out more by multiplying distance
                const spreadDistance = distance * 2; // Spread out to 200 radius

                // Size based on total volume - Steeper curve
                // Base size 2 (smaller), max size depends on volume
                // Using power of log to make differences more pronounced
                const size = 2 + Math.pow(Math.log(m.totalMessages + 1), 1.5) * 0.5;

                return {
                    id: m.handle,
                    name,
                    handle: m.handle,
                    distance: Math.max(10, spreadDistance), // Keep at least 10 units away from center
                    size,
                    color,
                    speed: (1 / (distance + 10)) * 0.5, // Closer planets move faster
                    angle: Math.random() * Math.PI * 2,
                    reciprocity,
                    totalMessages: m.totalMessages,
                    fromMeCount: m.fromMeCount
                };
            });

            setNodes(processedNodes);
        };

        if (contacts.length > 0) {
            loadData();
        }
    }, [contacts]);

    // Animation loop
    useEffect(() => {
        let animationFrameId: number;

        const animate = () => {
            setNodes(prevNodes => prevNodes.map(node => ({
                ...node,
                angle: (node.angle + node.speed * 0.05) % (Math.PI * 2)
            })));
            animationFrameId = requestAnimationFrame(animate);
        };

        animate();

        return () => cancelAnimationFrame(animationFrameId);
    }, []);

    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
        if (nodes.length === 0) return;

        const svg = e.currentTarget.querySelector('svg');
        if (!svg) return;

        const rect = svg.getBoundingClientRect();
        // Center is 0,0 in viewBox, which corresponds to center of rect
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;

        // Mouse relative to center
        const mouseX = e.clientX - rect.left - centerX;
        const mouseY = e.clientY - rect.top - centerY;

        // Scale mouse coordinates to viewBox coordinates
        // ViewBox width is (500 * orbitScale + 40)
        const viewBoxSize = 500 * orbitScale + 40;
        const scale = viewBoxSize / Math.min(rect.width, rect.height);
        const viewBoxX = mouseX * scale;
        const viewBoxY = mouseY * scale;

        // Find closest node
        let closestNode: OrbitNode | null = null;
        let minDistance = Infinity;
        const threshold = 15; // Detection radius in viewBox units

        nodes.forEach(node => {
            const x = Math.cos(node.angle) * node.distance * orbitScale;
            const y = Math.sin(node.angle) * node.distance * orbitScale;

            const dist = Math.sqrt(Math.pow(viewBoxX - x, 2) + Math.pow(viewBoxY - y, 2));

            if (dist < minDistance && dist < threshold) {
                minDistance = dist;
                closestNode = node;
            }
        });

        setHoveredNode(closestNode);
    };

    return (
        <div
            className="w-full h-full bg-background relative overflow-hidden flex items-center justify-center"
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setHoveredNode(null)}
        >
            <svg
                viewBox={`${-250 * orbitScale - 20} ${-250 * orbitScale - 20} ${500 * orbitScale + 40} ${500 * orbitScale + 40}`}
                className="w-full h-full max-w-3xl max-h-3xl"
            >
                {/* Sun (User) */}
                <circle cx="0" cy="0" r="6" fill="#171717" className="filter drop-shadow-md" />

                {/* Orbit Rings */}
                {[20, 40, 60, 80].map(r => (
                    <circle key={r} cx="0" cy="0" r={r * orbitScale} fill="none" stroke="#d1d5db" strokeWidth="0.5" strokeDasharray="4 4" />
                ))}

                {/* Planets */}
                {nodes.map(node => {
                    const x = Math.cos(node.angle) * node.distance * orbitScale;
                    const y = Math.sin(node.angle) * node.distance * orbitScale;

                    return (
                        <g
                            key={node.id}
                            transform={`translate(${x}, ${y})`}
                        // Removed transition-transform to fix lag with slider
                        >
                            <circle
                                r={node.size}
                                fill={node.color}
                                opacity={hoveredNode?.id === node.id ? "1" : "0.9"}
                                stroke={hoveredNode?.id === node.id ? "#171717" : "white"}
                                strokeWidth={hoveredNode?.id === node.id ? "1.5" : "0.5"}
                            />
                        </g>
                    );
                })}
            </svg>

            {/* Controls */}
            <div className="absolute top-8 right-8 w-64 bg-white/90 backdrop-blur p-4 rounded-xl border border-gray-200 shadow-sm">
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                    Orbit Scale
                </label>
                <input
                    type="range"
                    min="0.5"
                    max="3"
                    step="0.1"
                    value={orbitScale}
                    onChange={(e) => setOrbitScale(parseFloat(e.target.value))}
                    className="w-full accent-foreground"
                />
            </div>

            {/* Hover Tooltip */}
            {hoveredNode && (
                <div className="absolute bottom-8 right-8 p-4 bg-white/90 backdrop-blur rounded-lg border border-gray-200 max-w-xs z-10 pointer-events-none shadow-lg">
                    <h3 className="text-lg font-serif font-bold text-foreground mb-1">{hoveredNode.name}</h3>
                    <p className="text-xs text-gray-500 mb-2">{hoveredNode.handle}</p>
                    <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                            <span className="text-gray-500">Orbit: </span>
                            <span className="text-foreground">{Math.round(100 - hoveredNode.distance)}% Closeness</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-500">Total:</span>
                            <span className="text-foreground">{hoveredNode.totalMessages}</span>
                        </div>
                        <div className="flex justify-between text-xs pt-1 border-t border-gray-100 mt-1">
                            <span className="text-gray-500">From Me:</span>
                            <span className="text-foreground">{hoveredNode.fromMeCount}</span>
                        </div>
                        <div className="flex justify-between text-xs">
                            <span className="text-gray-500">To Me:</span>
                            <span className="text-foreground">{hoveredNode.totalMessages - hoveredNode.fromMeCount}</span>
                        </div>
                    </div>
                </div>
            )}

            <div className="absolute bottom-8 left-8 max-w-md bg-white/90 backdrop-blur p-4 rounded-xl border border-gray-200 text-foreground shadow-sm">
                <h3 className="font-serif font-bold mb-2">Relationship Orbit</h3>
                <p className="text-sm opacity-80 mb-4">
                    Visualizing relationship closeness and dynamics.
                </p>
                <div className="space-y-3 text-xs">
                    <div className="flex items-start gap-2">
                        <div className="mt-0.5 w-2 h-2 rounded-full bg-gray-400"></div>
                        <div>
                            <span className="font-bold block">Distance = Frequency</span>
                            <span className="opacity-70">Contacts you message more often orbit closer to the center.</span>
                        </div>
                    </div>
                    <div className="flex items-start gap-2">
                        <div className="mt-0.5 w-2 h-2 rounded-full bg-gray-400"></div>
                        <div>
                            <span className="font-bold block">Size = Volume</span>
                            <span className="opacity-70">Larger circles represent more total messages exchanged.</span>
                        </div>
                    </div>
                    <div className="flex items-start gap-2">
                        <div className="mt-0.5 w-2 h-2 rounded-full bg-gray-400"></div>
                        <div>
                            <span className="font-bold block">Color = Balance</span>
                            <span className="opacity-70">
                                <span className="text-green-600 font-medium">Green</span> (They initiate)
                                <span className="text-gray-300 mx-2">|</span>
                                <span className="text-gray-500 font-medium">Gray</span> (Balanced)
                                <span className="text-gray-300 mx-2">|</span>
                                <span className="text-red-500 font-medium">Red</span> (You initiate)
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
