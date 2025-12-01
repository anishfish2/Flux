'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';

interface GraphContainerProps {
    children: React.ReactNode;
    className?: string;
}

export default function GraphContainer({ children, className = '' }: GraphContainerProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [transform, setTransform] = useState({ x: 0, y: 0, k: 1 });
    const [isDragging, setIsDragging] = useState(false);
    const lastMousePos = useRef({ x: 0, y: 0 });
    const initialized = useRef(false);

    // Center on mount
    useEffect(() => {
        if (containerRef.current && !initialized.current) {
            const { width, height } = containerRef.current.getBoundingClientRect();
            setTransform({ x: width / 2, y: height / 2, k: 1 });
            initialized.current = true;
        }
    }, []);

    const handleWheel = useCallback((e: WheelEvent) => {
        e.preventDefault();

        const zoomIntensity = 0.02;
        const delta = -Math.sign(e.deltaY);
        const scaleChange = Math.exp(delta * zoomIntensity);

        // Get mouse position relative to the container
        const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        setTransform(prev => {
            const newScale = Math.min(Math.max(prev.k * scaleChange, 0.1), 4);

            // Calculate new position to keep the point under the mouse stationary
            // formula: new_pos = mouse_pos - (mouse_pos - old_pos) * (new_scale / old_scale)
            const newX = mouseX - (mouseX - prev.x) * (newScale / prev.k);
            const newY = mouseY - (mouseY - prev.y) * (newScale / prev.k);

            return {
                x: newX,
                y: newY,
                k: newScale
            };
        });
    }, []);

    const handleMouseDown = (e: React.MouseEvent) => {
        setIsDragging(true);
        lastMousePos.current = { x: e.clientX, y: e.clientY };
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (!isDragging) return;

        const dx = e.clientX - lastMousePos.current.x;
        const dy = e.clientY - lastMousePos.current.y;

        lastMousePos.current = { x: e.clientX, y: e.clientY };

        setTransform(prev => ({
            ...prev,
            x: prev.x + dx,
            y: prev.y + dy
        }));
    };

    const handleMouseUp = () => {
        setIsDragging(false);
    };

    const handleMouseLeave = () => {
        setIsDragging(false);
    };

    // Attach non-passive wheel listener to prevent browser zooming
    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        container.addEventListener('wheel', handleWheel, { passive: false });
        return () => {
            container.removeEventListener('wheel', handleWheel);
        };
    }, [handleWheel]);

    return (
        <div
            ref={containerRef}
            className={`w-full h-full overflow-hidden cursor-grab active:cursor-grabbing ${className}`}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseLeave}
        >
            <div
                style={{
                    transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.k})`,
                    transformOrigin: '0 0',
                    width: '100%',
                    height: '100%',
                    position: 'relative',
                    transition: isDragging ? 'none' : 'transform 0.1s ease-out'
                }}
            >
                {children}
            </div>
        </div>
    );
}
