import { Tank, Tile } from '../entities';
import { Direction } from '../types';
import { GameConfig } from '../config';

type BossState = 'IDLE' | 'MOVING' | 'ATTACK_PREP' | 'ATTACKING';

export class AIController {
    private tank: Tank;
    private changeDirectionTimer: number = 0;
    private shootTimer: number = 0;
    private currentDirection: Direction = 'DOWN';
    
    // Boss State
    private bossState: BossState = 'IDLE';
    private bossStateTimer: number = 0;
    private bossMoveTarget: Direction | null = null;
    
    constructor(tank: Tank) {
        this.tank = tank;
        this.changeDirectionTimer = Math.random() * 2000 + 1000; // 1-3 seconds
        this.shootTimer = Math.random() * 2000 + 500;
        this.currentDirection = tank.direction;
        
        if (tank.isBoss) {
            this.bossState = 'IDLE';
            this.bossStateTimer = 1000;
        }
    }

    public update(deltaTime: number, tiles: Tile[], playerRect: {x: number, y: number} | null): { moveDirection: Direction | null, shouldShoot: boolean } {
        // Boss Logic
        if (this.tank.isBoss) {
            return this.updateBoss(deltaTime);
        }

        // Shooting logic
        let shouldShoot = false;
        this.shootTimer -= deltaTime * 1000;
        if (this.shootTimer <= 0) {
            shouldShoot = true;
            this.shootTimer = Math.random() * 3000 + 1000;
        }

        // Movement logic
        this.changeDirectionTimer -= deltaTime * 1000;
        
        if (this.changeDirectionTimer <= 0) {
            this.changeDirection();
            this.changeDirectionTimer = Math.random() * 2000 + 1000;
        }
        
        // Simple tracking logic (optional): if aligned with player, shoot or turn towards
        // For now, random movement is enough for MVP.

        return {
            moveDirection: this.currentDirection,
            shouldShoot
        };
    }
    
    private updateBoss(deltaTime: number): { moveDirection: Direction | null, shouldShoot: boolean } {
        this.bossStateTimer -= deltaTime * 1000;
        let moveDirection: Direction | null = null;
        let shouldShoot = false;

        // Enraged Check
        const hpPct = this.tank.health / this.tank.maxHealth;
        const isEnraged = hpPct < 0.3;
        const speedMultiplier = isEnraged ? 1.5 : 1.0;

        switch (this.bossState) {
            case 'IDLE':
                if (this.bossStateTimer <= 0) {
                    // Decide next state
                    if (Math.random() < GameConfig.boss.attackChance) {
                        this.bossState = 'ATTACK_PREP';
                        this.bossStateTimer = isEnraged ? 300 : 500; // Faster prep if enraged
                    } else {
                        this.bossState = 'MOVING';
                        // Move for 2-5 seconds (or until collision)
                        this.bossStateTimer = (Math.random() * (GameConfig.boss.moveIntervalMax - GameConfig.boss.moveIntervalMin) + GameConfig.boss.moveIntervalMin);
                        if (isEnraged) this.bossStateTimer *= 0.7; 
                        
                        // Pick random direction
                        const dirs: Direction[] = ['UP', 'DOWN', 'LEFT', 'RIGHT'];
                        this.currentDirection = dirs[Math.floor(Math.random() * dirs.length)];
                        this.tank.direction = this.currentDirection;
                    }
                }
                break;

            case 'MOVING':
                moveDirection = this.currentDirection;
                
                // Randomly shoot while moving
                this.shootTimer -= deltaTime * 1000;
                if (this.shootTimer <= 0) {
                    shouldShoot = true;
                    this.shootTimer = isEnraged ? 800 : 1500;
                }
                
                // BOSS moves faster? 
                // Currently speed is defined in Tank class (enemySpeed)
                // If we want Boss to move 2 tiles at a time, we increase speed?
                // Or just let physics handle it. 
                // User asked: "BOSS can move... because it is 4 tiles big, so move 2 grids forward at a time"
                // This implies a "step" movement or just faster speed.
                // Continuous movement is better for smooth rendering.
                // We can increase boss speed in Tank.ts if needed.

                if (this.bossStateTimer <= 0) {
                    this.bossState = 'IDLE';
                    this.bossStateTimer = isEnraged ? 200 : 500;
                }
                break;

            case 'ATTACK_PREP':
                // Flash or wait
                if (this.bossStateTimer <= 0) {
                    this.bossState = 'ATTACKING';
                    this.bossStateTimer = 200; // Short attack frame
                    shouldShoot = true;
                }
                break;

            case 'ATTACKING':
                // Already shot in transition, just wait to go back to IDLE
                if (this.bossStateTimer <= 0) {
                    this.bossState = 'IDLE';
                    this.bossStateTimer = isEnraged ? 200 : 1000;
                }
                break;
        }

        return { moveDirection, shouldShoot };
    }

    public onCollision() {
        if (this.tank.isBoss) {
            // Boss collision logic:
            if (this.bossState === 'MOVING') {
                // If hit something, pick another direction immediately
                const dirs: Direction[] = ['UP', 'DOWN', 'LEFT', 'RIGHT'];
                let newDir = dirs[Math.floor(Math.random() * dirs.length)];
                while (newDir === this.currentDirection) {
                     newDir = dirs[Math.floor(Math.random() * dirs.length)];
                }
                this.currentDirection = newDir;
                this.tank.direction = newDir;
            }
            return;
        }

        this.changeDirection();
        this.changeDirectionTimer = Math.random() * 2000 + 1000;
    }

    private changeDirection() {
        const directions: Direction[] = ['UP', 'DOWN', 'LEFT', 'RIGHT'];
        // Avoid 180 degree turns if possible? No, random is fine.
        // Pick a direction different from current?
        let newDir = directions[Math.floor(Math.random() * directions.length)];
        while(newDir === this.currentDirection && Math.random() > 0.1) {
             newDir = directions[Math.floor(Math.random() * directions.length)];
        }
        this.currentDirection = newDir;
        this.tank.direction = newDir; // Sync visual direction
    }
}
