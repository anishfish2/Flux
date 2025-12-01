'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useContacts, Contact } from '@/hooks/useContacts';
import { kmeans } from 'ml-kmeans';


const ForceGraph2D = dynamic(() => import('react-force-graph-2d'), { ssr: false });

interface TopicGardenProps {
    contacts: Contact[];
}

export default function TopicGarden({ contacts }: TopicGardenProps) {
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

                // Filter to top 30 contacts
                const topContacts = metrics
                    .filter(m => contacts.some(c => c.handle === m.handle))
                    .sort((a, b) => b.totalMessages - a.totalMessages)
                    .slice(0, 30);

                const contactData: any[] = [];
                const embeddings: number[][] = [];

                setStatus('Analyzing semantic data...');

                for (const m of topContacts) {
                    const contact = contacts.find(c => c.handle === m.handle);
                    const name = contact?.name || m.handle;

                    // Fetch recent messages
                    const messages = await getContactMessages(m.handle, 50);
                    const text = messages.map(msg => msg.text).join(' ');

                    if (text.length > 0) {
                        const embedding = await getEmbedding(text);
                        if (embedding.length > 0) {
                            embeddings.push(embedding);
                            contactData.push({
                                id: m.handle,
                                name,
                                text,
                                val: Math.log(m.totalMessages) * 2,
                            });
                        }
                    }
                }

                if (embeddings.length > 5) {
                    setStatus('Clustering topics...');
                    // Run K-Means
                    const k = 5;
                    let result;
                    try {
                        result = kmeans(embeddings, k, { initialization: 'kmeans++' });
                    } catch (kmeansError) {
                        console.error('K-Means failed:', kmeansError);
                        setStatus('Clustering failed');
                        setLoading(false);
                        return;
                    }

                    const nodes: any[] = [];
                    const links: any[] = [];

                    // Create Topic Nodes
                    const clusterDocs: string[] = [];
                    for (let i = 0; i < k; i++) {
                        const clusterIndices = result.clusters.reduce((acc: number[], val, idx) => val === i ? [...acc, idx] : acc, []);
                        const clusterText = clusterIndices.map(idx => contactData[idx].text).join(' ');
                        clusterDocs.push(clusterText);
                    }

                    // Extract Keywords
                    setStatus('Extracting keywords...');
                    const clusterLabels: string[] = [];

                    // Simple stop words list
                    const stopWords = new Set([
                        'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i', 'it', 'for', 'not', 'on', 'with', 'he', 'as', 'you', 'do', 'at',
                        'this', 'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her', 'she', 'or', 'an', 'will', 'my', 'one', 'all', 'would', 'there',
                        'their', 'what', 'so', 'up', 'out', 'if', 'about', 'who', 'get', 'which', 'go', 'me', 'when', 'make', 'can', 'like', 'time', 'no',
                        'just', 'him', 'know', 'take', 'people', 'into', 'year', 'your', 'good', 'some', 'could', 'them', 'see', 'other', 'than', 'then',
                        'now', 'look', 'only', 'come', 'its', 'over', 'think', 'also', 'back', 'after', 'use', 'two', 'how', 'our', 'work', 'first', 'well',
                        'way', 'even', 'new', 'want', 'because', 'any', 'these', 'give', 'day', 'most', 'us', 'is', 'are', 'was', 'were', 'has', 'had', 'been',
                        'am', 'did', 'does', 'doing', 'should', 'would', 'could', 'might', 'must', 'shall', 'will', 'may', 'can', 'cant', 'wont', 'dont',
                        'didnt', 'doesnt', 'isnt', 'arent', 'wasnt', 'werent', 'hasnt', 'hadnt', 'havent', 'im', 'youre', 'hes', 'shes', 'its', 'were',
                        'theyre', 'ive', 'youve', 'weve', 'theyve', 'id', 'youd', 'hed', 'shed', 'wed', 'theyd', 'ill', 'youll', 'hell', 'shell', 'well',
                        'theyll', 'thats', 'theres', 'whats', 'wheres', 'whos', 'whys', 'hows', 'lets', 'heres', 'theres', 'whens', 'whys', 'hows'
                    ]);

                    for (const doc of clusterDocs) {
                        // Tokenize and count frequency
                        const words = doc.toLowerCase().match(/\b[a-z]{3,}\b/g) || [];
                        const frequency: Record<string, number> = {};

                        words.forEach(word => {
                            if (!stopWords.has(word)) {
                                frequency[word] = (frequency[word] || 0) + 1;
                            }
                        });

                        // Sort by frequency
                        const sortedWords = Object.entries(frequency)
                            .sort((a, b) => b[1] - a[1])
                            .slice(0, 3) // Top 3 keywords
                            .map(([word]) => word.charAt(0).toUpperCase() + word.slice(1)); // Capitalize

                        clusterLabels.push(sortedWords.join(', ') || 'Miscellaneous');
                    }

                    for (let i = 0; i < k; i++) {
                        const label = clusterLabels[i];
                        const topicId = `topic-${i}`;

                        nodes.push({
                            id: topicId,
                            name: label,
                            val: 10,
                            color: '#fbbf24', // Yellow for topics
                            isTopic: true
                        });

                        // Connect contacts to topic
                        const clusterIndices = result.clusters.reduce((acc: number[], val, idx) => val === i ? [...acc, idx] : acc, []);
                        clusterIndices.forEach(idx => {
                            const contact = contactData[idx];
                            if (!nodes.find(n => n.id === contact.id)) {
                                nodes.push({
                                    ...contact,
                                    color: '#60a5fa', // Blue for contacts
                                    isTopic: false
                                });
                            }
                            links.push({
                                source: topicId,
                                target: contact.id,
                                color: 'rgba(255, 255, 255, 0.2)'
                            });
                        });
                    }

                    setGraphData({ nodes, links } as any);
                } else {
                    setStatus('Not enough data for topic analysis');
                }
            } catch (err) {
                console.error('Error in TopicGarden', err);
                setStatus('Error processing data');
            } finally {
                setLoading(false);
            }
        };

        if (contacts.length > 0) {
            processData();
        }
    }, [contacts]);

    const handleNodeClick = (node: any) => {
        console.log('Clicked node:', node);
    };

    return (
        <div ref={setContainerRef} className="w-full h-full relative bg-background overflow-hidden">
            {loading && (
                <div className="absolute inset-0 flex items-center justify-center z-10 bg-black/80">
                    <div className="text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-green-500 mx-auto mb-4"></div>
                        <p className="text-green-400">{status}</p>
                    </div>
                </div>
            )}

            {!loading && graphData.nodes.length === 0 && (
                <div className="absolute inset-0 flex items-center justify-center text-gray-500">
                    No topic data available. Try importing more contacts with messages.
                </div>
            )}

            <ForceGraph2D
                width={dimensions.width}
                height={dimensions.height}
                graphData={graphData}
                nodeLabel="name"
                nodeColor={node => (node as any).type === 'topic' ? '#171717' : '#666666'}
                nodeVal={node => (node as any).val}
                linkColor={() => '#999999'}
                backgroundColor="#EBEBE3"
                onNodeClick={handleNodeClick}
                nodeCanvasObject={(node: any, ctx, globalScale) => {
                    const label = node.name;
                    const fontSize = node.type === 'topic' ? 16 / globalScale : 12 / globalScale;
                    ctx.font = `${fontSize}px Sans-Serif`;
                    const textWidth = ctx.measureText(label).width;
                    const bckgDimensions = [textWidth, fontSize].map(n => n + fontSize * 0.2);

                    ctx.fillStyle = 'rgba(235, 235, 227, 0.8)';
                    if (node.type === 'topic') {
                        ctx.fillRect(node.x - bckgDimensions[0] / 2, node.y - bckgDimensions[1] / 2, bckgDimensions[0], bckgDimensions[1]);
                    }

                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillStyle = node.type === 'topic' ? '#171717' : '#666666';
                    ctx.fillText(label, node.x, node.y);

                    node.__bckgDimensions = bckgDimensions; // to re-use in nodePointerAreaPaint
                }}
            />

            <div className="absolute bottom-8 left-8 max-w-md bg-white/90 backdrop-blur p-4 rounded-xl border border-gray-200 text-foreground shadow-sm">
                <h3 className="font-serif font-bold mb-2">Conversation Themes</h3>
                <p className="text-sm opacity-80">
                    Clusters of conversation topics. Larger nodes represent more frequent themes.
                    Click a theme to see related contacts.
                </p>
            </div>
        </div>
    );
}
