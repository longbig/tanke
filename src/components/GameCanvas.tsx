import React, { useEffect, useRef } from 'react';
import { Game } from '../game/Game';
import { GameConfig } from '../game/config';
import { HUD } from './HUD';

export const GameCanvas: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const gameRef = useRef<Game | null>(null);

    useEffect(() => {
        if (!canvasRef.current) return;

        const ctx = canvasRef.current.getContext('2d');
        if (!ctx) return;

        // Initialize Game
        const game = new Game(ctx);
        gameRef.current = game;
        game.start();

        // Cleanup
        return () => {
            game.stop();
            game.cleanup();
        };
    }, []);

    return (
        <div className="flex justify-center items-center h-screen bg-gray-900">
            <div className="relative border-4 border-gray-600 rounded shadow-lg">
                <canvas
                    ref={canvasRef}
                    width={GameConfig.canvas.width}
                    height={GameConfig.canvas.height}
                    className="block bg-black"
                />
                <HUD />
            </div>
        </div>
    );
};
