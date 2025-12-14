import React from 'react';
import { useGameStore } from '../store/gameStore';

export const HUD: React.FC = () => {
    const { score, highScore, lives, level, isGameOver, isVictory, isAutoMode, setAutoMode, remainingEnemies } = useGameStore();

    if (isVictory) {
        return (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-green-900/90 text-white z-20">
                <h1 className="text-6xl font-bold mb-8 text-yellow-300 font-mono animate-bounce">MISSION ACCOMPLISHED</h1>
                <div className="text-2xl mb-4 font-mono">Final Score: {score}</div>
                <div className="text-xl mb-8 font-mono text-yellow-400">High Score: {highScore}</div>
                <button 
                    onClick={() => {
                        window.location.reload(); 
                    }}
                    className="px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded text-xl font-bold font-mono pointer-events-auto shadow-lg"
                >
                    PLAY AGAIN
                </button>
            </div>
        );
    }

    if (isGameOver) {
        return (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 text-white z-10">
                <h1 className="text-6xl font-bold mb-8 text-red-500 font-mono">GAME OVER</h1>
                <div className="text-2xl mb-4 font-mono">Final Score: {score}</div>
                <div className="text-xl mb-8 font-mono text-yellow-400">High Score: {highScore}</div>
                <button 
                    onClick={() => {
                        window.location.reload(); // Simple reload to restart for now
                    }}
                    className="px-6 py-3 bg-green-600 hover:bg-green-700 rounded text-xl font-bold font-mono pointer-events-auto"
                >
                    RESTART
                </button>
            </div>
        );
    }

    return (
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
            {/* Top Bar */}
            <div className="absolute top-0 left-0 w-full p-4 flex justify-between items-start">
                <div className="flex flex-col gap-2">
                    <div className="bg-gray-800/80 p-2 rounded border border-gray-600 text-green-400 font-mono text-xl shadow-lg">
                        SCORE: {score.toString().padStart(6, '0')}
                    </div>
                    <div className="bg-gray-800/80 p-2 rounded border border-gray-600 text-yellow-400 font-mono text-sm shadow-lg">
                        HI: {highScore.toString().padStart(6, '0')}
                    </div>
                </div>

                <div className="flex flex-col gap-2 items-end">
                    <div className="bg-gray-800/80 p-2 rounded border border-gray-600 text-white font-mono text-xl shadow-lg">
                        LEVEL {level}
                    </div>
                    <div className="bg-gray-800/80 p-2 rounded border border-gray-600 text-red-400 font-mono text-xl shadow-lg">
                        ENEMIES: {remainingEnemies}/9
                    </div>
                    <div className="flex gap-1 bg-gray-800/80 p-2 rounded border border-gray-600">
                        <span className="text-sm font-mono mr-2">LIVES:</span>
                        {Array.from({ length: Math.max(0, lives) }).map((_, i) => (
                            <div key={i} className="w-4 h-4 bg-yellow-500 rounded-sm" />
                        ))}
                    </div>
                </div>
            </div>

            {/* Auto Mode Toggle */}
            <div className="absolute bottom-4 right-4 pointer-events-auto">
                <button
                    onClick={() => setAutoMode(!isAutoMode)}
                    className={`px-4 py-2 rounded font-bold font-mono text-sm transition-colors shadow-lg border-2 ${
                        isAutoMode 
                            ? 'bg-blue-600 hover:bg-blue-500 border-blue-400 text-white' 
                            : 'bg-gray-700 hover:bg-gray-600 border-gray-500 text-gray-300'
                    }`}
                >
                    AUTO MODE: {isAutoMode ? 'ON' : 'OFF'}
                </button>
            </div>
        </div>
    );
};
