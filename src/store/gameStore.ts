import { create } from 'zustand';

interface GameState {
    score: number;
    highScore: number;
    lives: number;
    level: number;
    isGameOver: boolean;
    isVictory: boolean;
    isGameStarted: boolean; // For menu
    isAutoMode: boolean; // Auto-battle toggle
    remainingEnemies: number; // For HUD

    setScore: (score: number) => void;
    addScore: (points: number) => void;
    setLives: (lives: number) => void;
    setLevel: (level: number) => void;
    setGameOver: (isGameOver: boolean) => void;
    setVictory: (isVictory: boolean) => void;
    setGameStarted: (isStarted: boolean) => void;
    setAutoMode: (isAuto: boolean) => void;
    setRemainingEnemies: (count: number) => void;
    resetGame: () => void;
}

export const useGameStore = create<GameState>((set) => ({
    score: 0,
    highScore: parseInt(localStorage.getItem('tank_high_score') || '0'),
    lives: 3,
    level: 1,
    isGameOver: false,
    isVictory: false,
    isGameStarted: false,
    isAutoMode: false,
    remainingEnemies: 0,

    setScore: (score) => set({ score }),
    addScore: (points) => set((state) => {
        const newScore = state.score + points;
        const newHighScore = Math.max(newScore, state.highScore);
        if (newHighScore > state.highScore) {
            localStorage.setItem('tank_high_score', newHighScore.toString());
        }
        return { score: newScore, highScore: newHighScore };
    }),
    setLives: (lives) => set({ lives }),
    setLevel: (level) => set({ level }),
    setGameOver: (isGameOver) => set({ isGameOver }),
    setVictory: (isVictory) => set({ isVictory }),
    setGameStarted: (isStarted) => set({ isGameStarted: isStarted }),
    setAutoMode: (isAuto) => set({ isAutoMode: isAuto }),
    setRemainingEnemies: (count) => set({ remainingEnemies: count }),
    resetGame: () => set({ score: 0, lives: 3, level: 1, isGameOver: false, isVictory: false, remainingEnemies: 0 }),
}));
