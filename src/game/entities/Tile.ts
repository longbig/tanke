import { Entity } from './Entity';
import { EntityType } from '../types';
import { GameConfig } from '../config';

export class Tile extends Entity {
    constructor(id: string, type: EntityType, x: number, y: number) {
        super(id, type, x, y, GameConfig.tile.size, GameConfig.tile.size);
    }

    update(deltaTime: number): void {
        // Static tile usually doesn't update, but could handle animation for water
    }

    render(ctx: CanvasRenderingContext2D): void {
        switch (this.type) {
            case EntityType.WALL:
                ctx.fillStyle = '#b06a41'; // Brick color
                ctx.fillRect(this.rect.x, this.rect.y, this.rect.width, this.rect.height);
                // Draw some brick lines
                ctx.fillStyle = '#8a4b29';
                ctx.fillRect(this.rect.x + 2, this.rect.y + 2, this.rect.width - 4, this.rect.height - 4);
                break;
            case EntityType.STEEL:
                ctx.fillStyle = '#dee2e6';
                ctx.fillRect(this.rect.x, this.rect.y, this.rect.width, this.rect.height);
                ctx.fillStyle = '#adb5bd';
                ctx.fillRect(this.rect.x + 4, this.rect.y + 4, this.rect.width - 8, this.rect.height - 8);
                break;
            case EntityType.GRASS:
                ctx.fillStyle = 'rgba(64, 192, 87, 0.5)'; // Transparent green
                ctx.fillRect(this.rect.x, this.rect.y, this.rect.width, this.rect.height);
                break;
            case EntityType.WATER:
                ctx.fillStyle = '#4dabf7';
                ctx.fillRect(this.rect.x, this.rect.y, this.rect.width, this.rect.height);
                break;
            case EntityType.BASE:
                 ctx.fillStyle = '#e03131'; // Red base
                 ctx.beginPath();
                 ctx.moveTo(this.rect.x + this.rect.width/2, this.rect.y);
                 ctx.lineTo(this.rect.x + this.rect.width, this.rect.y + this.rect.height);
                 ctx.lineTo(this.rect.x, this.rect.y + this.rect.height);
                 ctx.fill();
                break;
        }
    }
}
