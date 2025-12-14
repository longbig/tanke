import { Entity } from './Entity';
import { Direction, EntityType } from '../types';
import { GameConfig } from '../config';

export class Bullet extends Entity {
    public ownerId: string;
    public isBossBullet: boolean = false;
    public health: number = 1; // Bullet health for collision

    constructor(id: string, x: number, y: number, direction: Direction, ownerId: string, isBossBullet: boolean = false) {
        const size = isBossBullet ? GameConfig.bullet.size * 2 : GameConfig.bullet.size; // Bigger bullet
        super(id, EntityType.BULLET, x, y, size, size);
        this.direction = direction;
        this.speed = GameConfig.tank.bulletSpeed;
        this.ownerId = ownerId;
        this.isBossBullet = isBossBullet;
        this.health = isBossBullet ? 2 : 1; // Boss bullet needs 2 hits
    }

    update(deltaTime: number): void {
        const distance = this.speed * deltaTime;
        switch (this.direction) {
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

        // Check bounds (simple check, CollisionSystem will handle detailed walls)
        if (
            this.rect.x < 0 ||
            this.rect.x > GameConfig.canvas.width ||
            this.rect.y < 0 ||
            this.rect.y > GameConfig.canvas.height
        ) {
            this.isDestroyed = true;
        }
    }

    render(ctx: CanvasRenderingContext2D): void {
        ctx.fillStyle = '#f03e3e';
        ctx.fillRect(this.rect.x, this.rect.y, this.rect.width, this.rect.height);
    }
}
