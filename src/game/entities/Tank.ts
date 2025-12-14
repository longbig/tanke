import { Entity } from './Entity';
import { Direction, EntityType } from '../types';
import { GameConfig } from '../config';

export class Tank extends Entity {
    public cooldown: number = 0;
    public health: number = 1;
    public maxHealth: number = 1;
    public isMoving: boolean = false;
    
    // Boss Properties
    public isBoss: boolean = false;
    public shieldActive: boolean = false;
    public shieldTimer: number = 0;
    public shieldCooldownTimer: number = 0;
    public aoeCooldownTimer: number = 0;
    public level: number = 1; // For scaling

    constructor(id: string, type: EntityType, x: number, y: number, isBoss: boolean = false, level: number = 1) {
        const size = isBoss ? GameConfig.tank.size * GameConfig.boss.sizeMultiplier : GameConfig.tank.size;
        super(id, type, x, y, size, size);
        this.speed = type === EntityType.PLAYER ? GameConfig.tank.playerSpeed : GameConfig.tank.enemySpeed;
        
        this.isBoss = isBoss;
        this.level = level;

        if (this.isBoss) {
            this.maxHealth = GameConfig.boss.baseHealth + (level * GameConfig.boss.healthPerLevel);
            this.health = this.maxHealth;
        }
    }

    update(deltaTime: number): void {
        if (this.cooldown > 0) {
            this.cooldown -= deltaTime * 1000;
        }
        
        if (this.isBoss) {
            this.updateBossSkills(deltaTime);
        }
    }

    private updateBossSkills(deltaTime: number) {
        // Shield Logic
        if (this.shieldActive) {
            this.shieldTimer -= deltaTime * 1000;
            if (this.shieldTimer <= 0) {
                this.shieldActive = false;
                this.shieldCooldownTimer = GameConfig.boss.shieldCooldown;
            }
        } else {
            if (this.shieldCooldownTimer > 0) {
                this.shieldCooldownTimer -= deltaTime * 1000;
            } else {
                // Activate Shield
                this.shieldActive = true;
                this.shieldTimer = GameConfig.boss.shieldDuration;
            }
        }

        // AOE Logic
        if (this.aoeCooldownTimer > 0) {
            this.aoeCooldownTimer -= deltaTime * 1000;
        } else {
            // Trigger AOE (handled by Game class or return flag?)
            // For now, let's reset timer here and assume Game checks specific flag or we add an event queue?
            // Easier: Game loop checks boss state or we add a callback? 
            // Let's just manage timer here. The actual damage effect needs access to other entities.
            // We can set a flag `shouldTriggerAOE` that Game consumes.
        }
    }

    public takeDamage(amount: number): boolean {
        if (this.isBoss && this.shieldActive) {
            return false; // Immune
        }
        this.health -= amount;
        if (this.health <= 0) {
            this.isDestroyed = true;
        }
        return true;
    }

    move(direction: Direction, deltaTime: number) {
        this.direction = direction;
        const distance = this.speed * deltaTime;

        switch (direction) {
            case 'UP':
                this.rect.y -= distance;
                break;
            case 'DOWN':
                this.rect.y += distance;
                break;
            case 'LEFT':
                this.rect.x -= distance;
                break;
            case 'RIGHT':
                this.rect.x += distance;
                break;
        }
    }

    canShoot(): boolean {
        return this.cooldown <= 0;
    }

    resetCooldown() {
        this.cooldown = GameConfig.tank.shootCooldown;
    }

    render(ctx: CanvasRenderingContext2D): void {
        ctx.save();
        
        // Draw tank body
        ctx.fillStyle = this.type === EntityType.PLAYER ? '#fab005' : '#ced4da';
        if (this.type === EntityType.PLAYER) {
            ctx.fillStyle = '#ffec99'; // Gold for player
        } else if (this.isBoss) {
             ctx.fillStyle = '#ff0000'; // Red for BOSS
        } else {
             ctx.fillStyle = '#adb5bd'; // Gray for enemy
        }

        ctx.translate(this.rect.x + this.rect.width / 2, this.rect.y + this.rect.height / 2);
        
        // Rotate based on direction
        let angle = 0;
        switch (this.direction) {
            case 'UP': angle = 0; break;
            case 'RIGHT': angle = Math.PI / 2; break;
            case 'DOWN': angle = Math.PI; break;
            case 'LEFT': angle = -Math.PI / 2; break;
        }
        ctx.save();
        ctx.rotate(angle);

        // Simple tank drawing
        ctx.fillRect(-this.rect.width / 2, -this.rect.height / 2, this.rect.width, this.rect.height);
        
        // Gun barrel
        ctx.fillStyle = '#343a40';
        ctx.fillRect(-2, -this.rect.height / 2 - 5, 4, 15);
        
        ctx.restore(); // Undo rotation

        // Boss Shield Effect
        if (this.isBoss && this.shieldActive) {
            ctx.beginPath();
            ctx.arc(0, 0, this.rect.width / 1.5 + 5, 0, Math.PI * 2);
            ctx.strokeStyle = '#00ffff';
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.fillStyle = 'rgba(0, 255, 255, 0.2)';
            ctx.fill();
        }

        // Boss Health Bar
        if (this.isBoss) {
             const barWidth = this.rect.width + 20;
             const barHeight = 6;
             const yOffset = -this.rect.height / 2 - 15;
             
             // Background
             ctx.fillStyle = '#333';
             ctx.fillRect(-barWidth/2, yOffset, barWidth, barHeight);
             
             // Health
             const pct = Math.max(0, this.health / this.maxHealth);
             ctx.fillStyle = '#00ff00';
             ctx.fillRect(-barWidth/2, yOffset, barWidth * pct, barHeight);
        }

        ctx.restore();
    }
}
