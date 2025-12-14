import { Tank, Tile } from '../entities';
import { Direction, Point } from '../types';
import { Pathfinding } from './Pathfinding';
import { GameConfig } from '../config';

export class PlayerAIController {
    private tank: Tank;
    private targetEnemy: Tank | null = null;
    private path: Point[] = [];
    private pathUpdateTimer: number = 0;
    private readonly PATH_UPDATE_INTERVAL = 200; // More frequent updates (was 500)
    private currentTargetPos: Point | null = null;
    private lastPosition: Point | null = null;
    private stuckTimer: number = 0;

    constructor(tank: Tank) {
        this.tank = tank;
    }

    public update(deltaTime: number, tiles: Tile[], enemies: Tank[]): { moveDirection: Direction | null, shouldShoot: boolean } {
        // 1. Find target (Always check for closer/better target)
        this.targetEnemy = this.findNearestEnemy(enemies);

        if (!this.targetEnemy) {
            return { moveDirection: null, shouldShoot: false };
        }

        // 2. Check attack range
        const canAttack = this.isInAttackRange(this.targetEnemy, tiles);
        if (canAttack) {
            // Align direction for shooting
            const aimDirection = this.getAimDirection(this.targetEnemy);
            if (aimDirection) {
                this.tank.direction = aimDirection; // Snap to aim
                return { moveDirection: null, shouldShoot: true };
            }
        }

        // 3. Update path
        this.pathUpdateTimer -= deltaTime * 1000;
        // Replan if timer expired OR if we have no path but have a target
        if (this.pathUpdateTimer <= 0 || (this.path.length === 0 && this.targetEnemy)) {
            // Predict target position (simple leading)
            // Just aim for current pos for now, leading can cause issues in maze
            this.path = Pathfinding.findPath(this.tank.rect, this.targetEnemy.rect, tiles);
            this.pathUpdateTimer = this.PATH_UPDATE_INTERVAL;
            
            // Only update currentTargetPos if we really need to (e.g. it was null or we finished it)
            // Or if the new path is significantly different? 
            // Actually, A* returns full path from start. So index 0 is the immediate next step.
            // If we are already moving to a node that is still in the new path, keep it?
            // Simpler: Just take the first node of new path.
            this.currentTargetPos = this.path.length > 0 ? this.path[0] : null;
        }

        // 4. Anti-stuck check
        if (this.lastPosition) {
            const moveDist = Math.abs(this.tank.rect.x - this.lastPosition.x) + Math.abs(this.tank.rect.y - this.lastPosition.y);
            if (moveDist < 1) { // Not moving
                this.stuckTimer += deltaTime;
            } else {
                this.stuckTimer = 0;
            }
        }
        this.lastPosition = { x: this.tank.rect.x, y: this.tank.rect.y };

        if (this.stuckTimer > 0.2) { // Stuck for 0.2s
            // Try to align to grid center to unstuck
            const alignDir = this.getAlignmentDirection();
            if (alignDir) {
                return { moveDirection: alignDir, shouldShoot: false };
            }
        }

        // 5. Follow path
        let moveDirection: Direction | null = null;
        if (this.currentTargetPos) {
            
            // Check if current target is a WALL
            if (this.isWall(this.currentTargetPos, tiles)) {
                 // Aim at wall and shoot
                 const aimDir = this.getAimDirectionToPoint(this.currentTargetPos);
                 if (aimDir) {
                     this.tank.direction = aimDir;
                     return { moveDirection: null, shouldShoot: true };
                 }
            }

            moveDirection = this.getMoveDirection(this.currentTargetPos);
            
            // If reached current target node (approx), pop it
            if (this.hasReached(this.currentTargetPos)) {
                this.path.shift();
                this.currentTargetPos = this.path.length > 0 ? this.path[0] : null;
            }
        }

        return { moveDirection, shouldShoot: false };
    }

    private isWall(point: Point, tiles: Tile[]): boolean {
        // Simple grid check
        const tileSize = GameConfig.tile.size;
        // Check center of the tile
        const px = point.x + tileSize/2;
        const py = point.y + tileSize/2;
        
        for (const tile of tiles) {
            if (tile.type === 'WALL' && 
                px >= tile.rect.x && px < tile.rect.x + tile.rect.width &&
                py >= tile.rect.y && py < tile.rect.y + tile.rect.height) {
                return true;
            }
        }
        return false;
    }

    private getAimDirectionToPoint(targetPos: Point): Direction | null {
        const dx = targetPos.x - this.tank.rect.x;
        const dy = targetPos.y - this.tank.rect.y;

        if (Math.abs(dx) > Math.abs(dy)) {
            return dx > 0 ? 'RIGHT' : 'LEFT';
        } else {
            return dy > 0 ? 'DOWN' : 'UP';
        }
    }

    private findNearestEnemy(enemies: Tank[]): Tank | null {
        let nearest: Tank | null = null;
        let minDist = Infinity;

        for (const enemy of enemies) {
            if (enemy.isDestroyed) continue;
            const dist = this.getDistance(this.tank.rect, enemy.rect);
            if (dist < minDist) {
                minDist = dist;
                nearest = enemy;
            }
        }
        return nearest;
    }

    private isInAttackRange(target: Tank, tiles: Tile[]): boolean {
        // Relaxed alignment check (allow half tank width error)
        const tolerance = GameConfig.tank.size * 0.8;
        
        // Check X alignment
        const alignX = Math.abs((this.tank.rect.x + this.tank.rect.width/2) - (target.rect.x + target.rect.width/2)) < tolerance;
        // Check Y alignment
        const alignY = Math.abs((this.tank.rect.y + this.tank.rect.height/2) - (target.rect.y + target.rect.height/2)) < tolerance;

        if (alignX || alignY) {
            // Check line of sight (simple wall check)
            if (this.hasLineOfSight(target, tiles)) {
                return true;
            }
        }
        return false;
    }

    private hasLineOfSight(target: Tank, tiles: Tile[]): boolean {
        // Check if any wall is strictly between tank and target
        const start = { x: this.tank.rect.x + this.tank.rect.width/2, y: this.tank.rect.y + this.tank.rect.height/2 };
        const end = { x: target.rect.x + target.rect.width/2, y: target.rect.y + target.rect.height/2 };
        
        // Simplified AABB check against all walls
        // Construct bounding box of the ray
        const minX = Math.min(start.x, end.x);
        const maxX = Math.max(start.x, end.x);
        const minY = Math.min(start.y, end.y);
        const maxY = Math.max(start.y, end.y);

        for (const tile of tiles) {
            // Only check blocking tiles
            if (tile.type !== 'WALL' && tile.type !== 'STEEL') continue;
            
            // If tile is inside the ray box
            if (tile.rect.x + tile.rect.width > minX && tile.rect.x < maxX &&
                tile.rect.y + tile.rect.height > minY && tile.rect.y < maxY) {
                
                // Detailed line intersection check could go here, 
                // but simple box overlap is safer (pessimistic)
                return false;
            }
        }
        return true;
    }

    private getAimDirection(target: Tank): Direction | null {
        const dx = target.rect.x - this.tank.rect.x;
        const dy = target.rect.y - this.tank.rect.y;

        if (Math.abs(dx) > Math.abs(dy)) {
            return dx > 0 ? 'RIGHT' : 'LEFT';
        } else {
            return dy > 0 ? 'DOWN' : 'UP';
        }
    }

    private getMoveDirection(targetPos: Point): Direction {
        const dx = targetPos.x - this.tank.rect.x;
        const dy = targetPos.y - this.tank.rect.y;

        // Alignment check before turning
        // If we want to move Horizontally (major delta is X), we MUST be vertically aligned
        // If we want to move Vertically (major delta is Y), we MUST be horizontally aligned
        
        const ALIGN_TOLERANCE = 2.0; // Strictly enforce 2px tolerance for turning
        
        // Determine intended direction based on distance
        let intendedDir: Direction;
        if (Math.abs(dx) > Math.abs(dy)) {
            intendedDir = dx > 0 ? 'RIGHT' : 'LEFT';
        } else {
            intendedDir = dy > 0 ? 'DOWN' : 'UP';
        }

        // Check if we need to align first
        if (intendedDir === 'LEFT' || intendedDir === 'RIGHT') {
            // Check Y alignment (dy must be small)
            if (Math.abs(dy) > ALIGN_TOLERANCE) {
                // Not aligned! Force vertical movement to fix Y error
                return dy > 0 ? 'DOWN' : 'UP';
            }
        } else {
            // Check X alignment (dx must be small)
            if (Math.abs(dx) > ALIGN_TOLERANCE) {
                // Not aligned! Force horizontal movement to fix X error
                return dx > 0 ? 'RIGHT' : 'LEFT';
            }
        }

        return intendedDir;
    }

    private getAlignmentDirection(): Direction | null {
        // Find nearest grid center
        const tileSize = GameConfig.tile.size;
        const centerX = Math.round(this.tank.rect.x / tileSize) * tileSize + (tileSize - this.tank.rect.width)/2;
        const centerY = Math.round(this.tank.rect.y / tileSize) * tileSize + (tileSize - this.tank.rect.height)/2;
        
        const dx = centerX - this.tank.rect.x;
        const dy = centerY - this.tank.rect.y;
        
        if (Math.abs(dx) > 0.1) return dx > 0 ? 'RIGHT' : 'LEFT';
        if (Math.abs(dy) > 0.1) return dy > 0 ? 'DOWN' : 'UP';
        
        return null;
    }

    private hasReached(targetPos: Point): boolean {
        // More strict tolerance for waypoints
        const dist = Math.abs(this.tank.rect.x - targetPos.x) + Math.abs(this.tank.rect.y - targetPos.y);
        return dist < 2; 
    }

    private getDistance(p1: Point, p2: Point): number {
        return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
    }
}
