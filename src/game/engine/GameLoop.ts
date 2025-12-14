export class GameLoop {
    private lastTime: number = 0;
    private requestID: number | null = null;
    private isRunning: boolean = false;
    private updateCallback: (deltaTime: number) => void;
    private renderCallback: () => void;

    constructor(update: (dt: number) => void, render: () => void) {
        this.updateCallback = update;
        this.renderCallback = render;
    }

    public start() {
        if (this.isRunning) return;
        this.isRunning = true;
        this.lastTime = performance.now();
        this.loop(this.lastTime);
    }

    public stop() {
        this.isRunning = false;
        if (this.requestID !== null) {
            cancelAnimationFrame(this.requestID);
            this.requestID = null;
        }
    }

    private loop = (timestamp: number) => {
        if (!this.isRunning) return;

        const deltaTime = (timestamp - this.lastTime) / 1000; // Convert to seconds
        this.lastTime = timestamp;

        // Cap deltaTime to avoid huge jumps if tab is inactive
        const safeDeltaTime = Math.min(deltaTime, 0.05);

        this.updateCallback(safeDeltaTime);
        this.renderCallback();

        this.requestID = requestAnimationFrame(this.loop);
    };
}
