import { Direction, EntityType, GameEntity, Rect } from '../types';

export abstract class Entity implements GameEntity {
    public id: string;
    public type: EntityType;
    public rect: Rect;
    public direction: Direction = 'UP';
    public speed: number = 0;
    public isDestroyed: boolean = false;

    constructor(id: string, type: EntityType, x: number, y: number, width: number, height: number) {
        this.id = id;
        this.type = type;
        this.rect = { x, y, width, height };
    }

    abstract update(deltaTime: number): void;
    abstract render(ctx: CanvasRenderingContext2D): void;

    public getBoundingBox(): Rect {
        return this.rect;
    }

    public checkCollision(other: Entity): boolean {
        return (
            this.rect.x < other.rect.x + other.rect.width &&
            this.rect.x + this.rect.width > other.rect.x &&
            this.rect.y < other.rect.y + other.rect.height &&
            this.rect.y + this.rect.height > other.rect.y
        );
    }
}
