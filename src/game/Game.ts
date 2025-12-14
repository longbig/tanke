import { GameLoop } from './engine/GameLoop';
import { InputManager } from './engine/InputManager';
import { Tank, Bullet, Tile, Entity } from './entities';
import { EntityType, Direction } from './types';
import { GameConfig } from './config';
import { CollisionSystem } from './systems/CollisionSystem';
import { LEVELS, getTileTypeFromCode } from './data/levels';

import { AIController } from './engine/AIController';
import { PlayerAIController } from './engine/PlayerAIController';
import { useGameStore } from '../store/gameStore';
import { ParticleSystem } from './systems/ParticleSystem';
import { SoundManager } from './systems/SoundManager';
import { EnemyPool } from './utils/ObjectPool';

export class Game {
    private ctx: CanvasRenderingContext2D;
    private loop: GameLoop;
    private input: InputManager;
    private particleSystem: ParticleSystem;
    private soundManager: SoundManager;
    
    private player: Tank | null = null;
    private enemies: Tank[] = [];
    private bullets: Bullet[] = [];
    private tiles: Tile[] = [];
    
    private enemyControllers: Map<string, AIController> = new Map();
    private playerAI: PlayerAIController | null = null;
    
    // Score and state managed by store, but we keep local flags for logic
    private isGameOver: boolean = false;
    private currentLevelIndex: number = 0;
    private respawnTimer: number = 0;
    
    // Spawning Logic
    private enemyPool: EnemyPool = new EnemyPool();
    private remainingEnemiesToSpawn: number = 0;
    private spawnTimer: number = 0;
    private readonly MAX_ACTIVE_ENEMIES = 3;
    private readonly TOTAL_ENEMIES_PER_LEVEL = 9;
    private readonly SPAWN_INTERVAL = 2000;

    // Level Transition
    private levelTransitionTimer: number = 0;

    constructor(ctx: CanvasRenderingContext2D) {
        this.ctx = ctx;
        this.input = new InputManager();
        this.particleSystem = new ParticleSystem();
        this.soundManager = new SoundManager();
        this.loop = new GameLoop(this.update.bind(this), this.render.bind(this));
        
        // Reset store on new game instance? 
        // Better to let UI handle reset.
        // But we should sync initial state.
    }

    public start() {
        this.loop.start();
        this.loadLevel(1);
        useGameStore.getState().setGameStarted(true);
        useGameStore.getState().setGameOver(false);
        useGameStore.getState().setVictory(false);
    }
    
    private updateUI() {
        // Update remaining enemies count for UI
        // Count = Pending Spawns + Active Enemies
        const count = this.remainingEnemiesToSpawn + this.enemies.length;
        useGameStore.getState().setRemainingEnemies(count);
    }

    private loadLevel(levelNum: number) {
        this.currentLevelIndex = levelNum - 1;
        const levelData = LEVELS[this.currentLevelIndex] || LEVELS[0];
        useGameStore.getState().setLevel(levelNum);
        
        // Clear existing
        this.enemyPool.clear();
        this.enemies = [];
        this.tiles = [];
        this.bullets = [];
        this.enemyControllers.clear();
        
        // Reset Spawn State
        this.remainingEnemiesToSpawn = this.TOTAL_ENEMIES_PER_LEVEL;
        this.spawnTimer = 0;
        this.levelTransitionTimer = 0;
        
        this.updateUI();

        // Load Map
        const tileSize = GameConfig.tile.size;
        const tankSize = GameConfig.tank.size;
        const centerOffset = (tileSize - tankSize) / 2;

        levelData.map.forEach((row, r) => {
            row.forEach((code, c) => {
                const type = getTileTypeFromCode(code);
                if (type) {
                    this.tiles.push(new Tile(
                        `tile_${r}_${c}`,
                        type,
                        c * tileSize, 
                        r * tileSize
                    ));
                }
            });
        });
        
        // Spawn Player
        this.player = new Tank(
            'player', 
            EntityType.PLAYER, 
            levelData.playerStart.x * tileSize + centerOffset, 
            levelData.playerStart.y * tileSize + centerOffset
        );
        this.player.direction = 'UP';
        this.playerAI = new PlayerAIController(this.player);
        
        // Initial Spawn
        for (let i = 0; i < this.MAX_ACTIVE_ENEMIES; i++) {
             this.spawnEnemy();
        }
    }

    private update(deltaTime: number) {
        if (this.isGameOver) return;
        
        // Level Transition Logic
        if (this.remainingEnemiesToSpawn === 0 && this.enemies.length === 0) {
             if (this.levelTransitionTimer === 0) {
                 this.levelTransitionTimer = 2000; // 2 seconds delay
                 // Maybe play level clear sound?
             } else {
                 this.levelTransitionTimer -= deltaTime * 1000;
                 if (this.levelTransitionTimer <= 0) {
                     this.nextLevel();
                     return;
                 }
             }
        }

        this.updateSpawning(deltaTime);
        this.updatePlayer(deltaTime);
        this.updateEnemies(deltaTime);
        this.updateBullets(deltaTime);
        this.particleSystem.update(deltaTime);
        this.checkCollisions();
        
        // Respawn logic
        if (!this.player || this.player.isDestroyed) {
             if (this.respawnTimer <= 0 && useGameStore.getState().lives > 0) {
                 this.respawnTimer = 2000; // 2 seconds to respawn
             } else if (this.respawnTimer > 0) {
                 this.respawnTimer -= deltaTime * 1000;
                 if (this.respawnTimer <= 0) {
                     this.respawnPlayer();
                 }
             }
        }
    }
    
    private nextLevel() {
        const nextLevelIndex = this.currentLevelIndex + 1;
        if (nextLevelIndex < LEVELS.length) {
            this.loadLevel(nextLevelIndex + 1);
        } else {
            // Victory!
            this.isGameOver = true;
            useGameStore.getState().setVictory(true);
            this.soundManager.playVictory();
        }
    }

    private updateSpawning(deltaTime: number) {
        if (this.remainingEnemiesToSpawn > 0 && this.enemies.length < this.MAX_ACTIVE_ENEMIES) {
            // Check if next spawn is BOSS (last one)
            // If it is Boss, we wait until ALL active enemies are cleared
            // AND all previous enemies are defeated (remainingEnemiesToSpawn === 1)
            // This is handled by remainingEnemiesToSpawn check
            
            if (this.remainingEnemiesToSpawn === 1) {
                // Boss Spawn Condition:
                // 1. All active enemies must be cleared (enemies.length === 0)
                // 2. All previous 8 enemies must be dead.
                // Since remainingEnemiesToSpawn counts pending spawns, 
                // if it is 1, it means 8 have spawned.
                // But we need to make sure they are DEAD, not just spawned.
                
                // Active enemies are in `this.enemies`.
                // If `this.enemies.length > 0`, it means some of the previous 8 are still alive.
                if (this.enemies.length > 0) return; 
            }

            this.spawnTimer -= deltaTime * 1000;
            if (this.spawnTimer <= 0) {
                this.spawnEnemy();
                this.spawnTimer = 1000;
            }
        }
    }

    private spawnEnemy() {
        if (this.remainingEnemiesToSpawn <= 0) return;
        if (this.enemies.length >= this.MAX_ACTIVE_ENEMIES) return;

        const levelData = LEVELS[this.currentLevelIndex];
        const tileSize = GameConfig.tile.size;
        
        const isBoss = (this.remainingEnemiesToSpawn === 1);
        
        const tankSize = isBoss ? GameConfig.tank.size * GameConfig.boss.sizeMultiplier : GameConfig.tank.size;
        const centerOffset = (tileSize - tankSize) / 2;

        let spawnPoint: {x: number, y: number};
        if (isBoss) {
            // Force Boss to spawn at top center (roughly x=10)
            // Boss is 4 tiles big (2x2 grid roughly)? No, sizeMultiplier is 1.5. 
            // 36 * 1.5 = 54px. Tile is 40px. So it takes > 1 tile.
            // If we want it to align with grid, spawn at grid intersection?
            // Let's spawn at (9, 0)
            spawnPoint = { x: 9, y: 0 };
        } else {
            spawnPoint = levelData.enemyStarts[Math.floor(Math.random() * levelData.enemyStarts.length)];
        }
        
        const x = spawnPoint.x * tileSize + centerOffset;
        const y = spawnPoint.y * tileSize + centerOffset;

        // Check collision
        const rect = { x, y, width: tankSize, height: tankSize };
        let blocked = false;
        
        if (this.player && !this.player.isDestroyed && CollisionSystem.checkCollision(rect, this.player.rect)) blocked = true;
        
        if (!blocked) {
            for (const enemy of this.enemies) {
                if (CollisionSystem.checkCollision(rect, enemy.rect)) {
                    blocked = true;
                    break;
                }
            }
        }

        if (!blocked) {
            const enemy = this.enemyPool.get(
                `enemy_${Date.now()}_${this.remainingEnemiesToSpawn}`,
                x,
                y,
                isBoss,
                this.currentLevelIndex + 1
            );
            
            enemy.direction = 'DOWN';
            this.enemies.push(enemy);
            this.enemyControllers.set(enemy.id, new AIController(enemy));
            
            this.remainingEnemiesToSpawn--;
            this.updateUI();
            
            this.particleSystem.spawnExplosion(x + tankSize/2, y + tankSize/2, '#fff', 10);
        }
    }
    
    private respawnPlayer() {
        const lives = useGameStore.getState().lives;
        if (lives > 0) {
            useGameStore.getState().setLives(lives - 1);
            const tileSize = GameConfig.tile.size;
            const tankSize = GameConfig.tank.size;
            const centerOffset = (tileSize - tankSize) / 2;
            
            // Hardcoded spawn for now, should come from level data
            this.player = new Tank('player', EntityType.PLAYER, 6 * tileSize + centerOffset, 14 * tileSize + centerOffset);
            this.player.direction = 'UP';
            this.playerAI = new PlayerAIController(this.player);
        } else {
            this.isGameOver = true;
            useGameStore.getState().setGameOver(true);
        }
    }

    private updatePlayer(deltaTime: number) {
        if (!this.player || this.player.isDestroyed) return;
        
        const isAutoMode = useGameStore.getState().isAutoMode;
        
        this.player.update(deltaTime);

        let direction: Direction | null = null;
        let shouldShoot = false;

        if (isAutoMode && this.playerAI) {
            const aiAction = this.playerAI.update(deltaTime, this.tiles, this.enemies);
            direction = aiAction.moveDirection;
            shouldShoot = aiAction.shouldShoot;
        } else {
            // Manual Control
            direction = this.input.getDirection();
            shouldShoot = this.input.isShooting();
        }

        // Movement
        if (direction) {
            const originalX = this.player.rect.x;
            const originalY = this.player.rect.y;

            this.player.move(direction, deltaTime);

            if (CollisionSystem.isCollidingWithMap(this.player.rect, this.tiles) || 
                this.isOutOfBounds(this.player.rect)) {
                this.player.rect.x = originalX;
                this.player.rect.y = originalY;
            }
        }

        // Shooting
        if (shouldShoot && this.player.canShoot()) {
            this.shoot(this.player);
        }
    }

    private updateEnemies(deltaTime: number) {
        this.enemies.forEach(enemy => {
            if (enemy.isDestroyed) return;
            
            const controller = this.enemyControllers.get(enemy.id);
            if (controller) {
                const action = controller.update(deltaTime, this.tiles, this.player ? this.player.rect : null);
                
                if (action.shouldShoot && enemy.canShoot()) {
                    this.shoot(enemy);
                }
                
                if (action.moveDirection) {
                    const originalX = enemy.rect.x;
                    const originalY = enemy.rect.y;
                    
                    enemy.move(action.moveDirection, deltaTime);
                    
                    // BOSS Wall Destruction Logic
                    if (enemy.isBoss) {
                         // Check collision specifically with map tiles
                         const collidingTile = this.getCollidingTile(enemy.rect);
                         if (collidingTile && (collidingTile.type === EntityType.WALL || collidingTile.type === EntityType.STEEL)) {
                             // Destroy the tile!
                             this.tiles = this.tiles.filter(t => t !== collidingTile);
                             this.particleSystem.spawnExplosion(collidingTile.rect.x + collidingTile.rect.width/2, collidingTile.rect.y + collidingTile.rect.height/2, '#b06a41', 10);
                             this.soundManager.playExplosion(); // Crunch sound?
                         } else if (CollisionSystem.isCollidingWithMap(enemy.rect, this.tiles) || this.isOutOfBounds(enemy.rect)) {
                             // Still collided with something else (like water or base or bounds)
                             enemy.rect.x = originalX;
                             enemy.rect.y = originalY;
                             controller.onCollision();
                         }
                    } else {
                        // Normal enemy collision
                        if (CollisionSystem.isCollidingWithMap(enemy.rect, this.tiles) ||
                            this.isOutOfBounds(enemy.rect)) {
                            enemy.rect.x = originalX;
                            enemy.rect.y = originalY;
                            controller.onCollision();
                        }
                    }
                }
            }
            
            enemy.update(deltaTime);
        });
    }

    private getCollidingTile(rect: {x: number, y: number, width: number, height: number}): Tile | null {
         for (const tile of this.tiles) {
             if (tile.type === EntityType.GRASS || tile.type === EntityType.WATER) continue;
             if (CollisionSystem.checkCollision(rect, tile.rect)) {
                 return tile;
             }
         }
         return null;
    }

    private updateBullets(deltaTime: number) {
        this.bullets.forEach(bullet => {
            if (bullet.isDestroyed) return;
            bullet.update(deltaTime);
            
            if (this.isOutOfBounds(bullet.rect)) {
                bullet.isDestroyed = true;
            }
        });
        
        this.bullets = this.bullets.filter(b => !b.isDestroyed);
    }

    private checkCollisions() {
        // ... existing collision logic ...
        // Bullet vs Map
        this.bullets.forEach(bullet => {
             for (const tile of this.tiles) {
                 if (tile.type === EntityType.GRASS || tile.type === EntityType.WATER) continue;
                 
                 // BOSS Bullets break everything except base
                 if (bullet.isBossBullet && tile.type !== EntityType.BASE) {
                     // Check expanded collision for big bullets
                     if (CollisionSystem.checkCollision(bullet.rect, tile.rect)) {
                         bullet.isDestroyed = true;
                         this.particleSystem.spawnExplosion(bullet.rect.x, bullet.rect.y, '#f03e3e', 5);
                         
                         // Destroy wall/steel
                         this.tiles = this.tiles.filter(t => t !== tile);
                         this.particleSystem.spawnExplosion(tile.rect.x + tile.rect.width/2, tile.rect.y + tile.rect.height/2, '#b06a41', 15);
                         this.soundManager.playExplosion();
                         break;
                     }
                 } else {
                     // Normal bullet logic
                     if (CollisionSystem.checkCollision(bullet.rect, tile.rect)) {
                         bullet.isDestroyed = true;
                         this.particleSystem.spawnExplosion(bullet.rect.x, bullet.rect.y, '#f03e3e', 5);
                         
                         if (tile.type === EntityType.WALL) {
                             this.tiles = this.tiles.filter(t => t !== tile);
                             this.particleSystem.spawnExplosion(tile.rect.x + tile.rect.width/2, tile.rect.y + tile.rect.height/2, '#b06a41', 10);
                             this.soundManager.playExplosion();
                         } else if (tile.type === EntityType.BASE) {
                             // Base destroyed!
                             this.isGameOver = true;
                             this.particleSystem.spawnExplosion(tile.rect.x + tile.rect.width/2, tile.rect.y + tile.rect.height/2, '#e03131', 50);
                             this.soundManager.playExplosion();
                             useGameStore.getState().setGameOver(true);
                         }
                         break; 
                     }
                 }
             }
        });

        // Bullet vs Tank
        // ... (Tank collision logic)

        // Bullet vs Bullet (Collision)
        for (let i = 0; i < this.bullets.length; i++) {
            for (let j = i + 1; j < this.bullets.length; j++) {
                const b1 = this.bullets[i];
                const b2 = this.bullets[j];

                if (b1.isDestroyed || b2.isDestroyed) continue;
                
                // Only collide if different owners (Player vs Enemy)
                // Actually, maybe allow same owner collision? Usually not.
                // Classic Tank: Player vs Enemy bullets collide.
                if (b1.ownerId !== b2.ownerId) { // Simplified check: ownerId 'player' vs others
                     // Check collision
                     if (CollisionSystem.checkCollision(b1.rect, b2.rect)) {
                         this.handleBulletCollision(b1, b2);
                     }
                }
            }
        }

        this.bullets.forEach(bullet => {
            if (bullet.isDestroyed) return;

            // Player vs Enemy Bullet
            if (bullet.ownerId !== 'player' && this.player && !this.player.isDestroyed) {
                if (CollisionSystem.checkCollision(bullet.rect, this.player.rect)) {
                    bullet.isDestroyed = true;
                    this.player.isDestroyed = true;
                    this.particleSystem.spawnExplosion(this.player.rect.x + this.player.rect.width/2, this.player.rect.y + this.player.rect.height/2, '#fab005', 30);
                    this.soundManager.playExplosion();
                    // Lives handling is in update()
                }
            }

            // Enemy vs Player Bullet
            if (bullet.ownerId === 'player') {
                this.enemies.forEach(enemy => {
                    if (!enemy.isDestroyed && CollisionSystem.checkCollision(bullet.rect, enemy.rect)) {
                        bullet.isDestroyed = true;
                        
                        const damaged = enemy.takeDamage(1);
                        if (damaged) {
                            if (enemy.isDestroyed) {
                                this.particleSystem.spawnExplosion(enemy.rect.x + enemy.rect.width/2, enemy.rect.y + enemy.rect.height/2, '#adb5bd', 20);
                                this.soundManager.playExplosion();
                                useGameStore.getState().addScore(GameConfig.scoring.enemyKill * (enemy.isBoss ? 5 : 1));
                                
                                this.enemyPool.release(enemy);
                                this.enemyControllers.delete(enemy.id);
                                this.enemies = this.enemies.filter(e => e !== enemy);
                                this.updateUI();
                                this.spawnEnemy();
                            } else {
                                this.particleSystem.spawnExplosion(bullet.rect.x, bullet.rect.y, '#fff', 5);
                            }
                        } else {
                            // No damage (shield)
                            this.particleSystem.spawnExplosion(bullet.rect.x, bullet.rect.y, '#00ffff', 5);
                            this.soundManager.playShieldHit();
                        }
                    }
                });
            }
        });
        
        // this.enemies = this.enemies.filter(e => !e.isDestroyed); // Handled in kill logic
    }


    private handleBulletCollision(b1: Bullet, b2: Bullet) {
        b1.health--;
        b2.health--;

        if (b1.health <= 0) {
            b1.isDestroyed = true;
            this.particleSystem.spawnExplosion(b1.rect.x, b1.rect.y, '#fff', 3);
        }
        
        if (b2.health <= 0) {
            b2.isDestroyed = true;
            this.particleSystem.spawnExplosion(b2.rect.x, b2.rect.y, '#fff', 3);
        }
        
        // Sound? Small tick sound
    }

    private shoot(tank: Tank) {
        tank.resetCooldown();
        // Spawn bullet at center of tank front
        let bx = tank.rect.x + tank.rect.width / 2 - GameConfig.bullet.size / 2;
        let by = tank.rect.y + tank.rect.height / 2 - GameConfig.bullet.size / 2;
        
        switch (tank.direction) {
            case 'UP': by = tank.rect.y - GameConfig.bullet.size; break;
            case 'DOWN': by = tank.rect.y + tank.rect.height; break;
            case 'LEFT': bx = tank.rect.x - GameConfig.bullet.size; break;
            case 'RIGHT': bx = tank.rect.x + tank.rect.width; break;
        }

        const bullet = new Bullet(
            `bullet_${Date.now()}_${Math.random()}`,
            bx, by, tank.direction, tank.id,
            tank.isBoss
        );

        this.bullets.push(bullet);
        this.soundManager.playShoot();
    }

    private isOutOfBounds(rect: {x: number, y: number, width: number, height: number}): boolean {
        return (
            rect.x < 0 ||
            rect.x + rect.width > GameConfig.canvas.width ||
            rect.y < 0 ||
            rect.y + rect.height > GameConfig.canvas.height
        );
    }

    private render() {
        // Clear background
        this.ctx.fillStyle = GameConfig.canvas.backgroundColor;
        this.ctx.fillRect(0, 0, GameConfig.canvas.width, GameConfig.canvas.height);

        // Render Map
        this.tiles.forEach(tile => tile.render(this.ctx));

        // Render Enemies
        this.enemies.forEach(enemy => enemy.render(this.ctx));

        // Render Player
        if (this.player && !this.player.isDestroyed) {
            this.player.render(this.ctx);
        }

        // Render Bullets
        this.bullets.forEach(bullet => bullet.render(this.ctx));
        
        // Render Particles
        this.particleSystem.render(this.ctx);
    }
    
    public stop() {
        this.loop.stop();
    }

    public cleanup() {
        this.stop();
        this.input.cleanup();
    }
}
