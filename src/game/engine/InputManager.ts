import { Direction, IInputManager } from '../types';

export class InputManager implements IInputManager {
    private keys: Set<string> = new Set();

    constructor() {
        this.setupListeners();
    }

    private setupListeners() {
        window.addEventListener('keydown', (e) => {
            this.keys.add(e.code);
        });

        window.addEventListener('keyup', (e) => {
            this.keys.delete(e.code);
        });
    }

    public isKeyPressed(key: string): boolean {
        return this.keys.has(key);
    }

    public getDirection(): Direction | null {
        if (this.isKeyPressed('ArrowUp')) return 'UP';
        if (this.isKeyPressed('ArrowDown')) return 'DOWN';
        if (this.isKeyPressed('ArrowLeft')) return 'LEFT';
        if (this.isKeyPressed('ArrowRight')) return 'RIGHT';
        return null;
    }

    public isShooting(): boolean {
        return this.isKeyPressed('Space');
    }

    public cleanup() {
        // Remove listeners if needed, though usually singleton
        // For strict cleanup we can implement removeEventListener
    }
}
