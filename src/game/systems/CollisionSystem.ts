import { Entity, Tank, Bullet, Tile } from '../entities';
import { EntityType, Rect } from '../types';

export class CollisionSystem {
    
    public static checkCollision(rect1: Rect, rect2: Rect): boolean {
        return (
            rect1.x < rect2.x + rect2.width &&
            rect1.x + rect1.width > rect2.x &&
            rect1.y < rect2.y + rect2.height &&
            rect1.y + rect1.height > rect2.y
        );
    }

    public static resolveTankMapCollision(tank: Tank, tiles: Tile[]): void {
        for (const tile of tiles) {
            if (tile.type === EntityType.GRASS || tile.type === EntityType.BASE) continue; // Tanks pass through grass, base handled separately

            if (this.checkCollision(tank.rect, tile.rect)) {
                // Simple resolution: move back
                // Ideally we should know the previous position or the direction of movement
                // Since we don't have previous pos here easily, we can just push back based on direction
                // Or better, we check *before* moving in the Game loop.
                // But if we are here, we are already colliding.
                
                // Let's assume this is called *after* a candidate move.
                // If it collides, we return true to indicate "invalid move"
            }
        }
    }

    // Better approach: check if a theoretical rect would collide
    public static isCollidingWithMap(rect: Rect, tiles: Tile[]): boolean {
        for (const tile of tiles) {
            if (tile.type === EntityType.GRASS) continue; 
            // Water stops tanks but bullets fly over.
            
            if (this.checkCollision(rect, tile.rect)) {
                return true;
            }
        }
        return false;
    }
}
