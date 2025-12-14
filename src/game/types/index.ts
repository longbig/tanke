export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export interface Point {
    x: number;
    y: number;
}

export interface Size {
    width: number;
    height: number;
}

export interface Rect extends Point, Size {}

export enum EntityType {
    PLAYER = 'PLAYER',
    ENEMY = 'ENEMY',
    BULLET = 'BULLET',
    WALL = 'WALL',
    STEEL = 'STEEL',
    GRASS = 'GRASS',
    WATER = 'WATER',
    BASE = 'BASE',
    EAGLE = 'EAGLE'
}

export interface GameEntity {
    id: string;
    type: EntityType;
    rect: Rect;
    direction: Direction;
    speed: number;
    isDestroyed: boolean;
    update(deltaTime: number): void;
    render(ctx: CanvasRenderingContext2D): void;
    getBoundingBox(): Rect;
}

export interface IInputManager {
    isKeyPressed(key: string): boolean;
    getDirection(): Direction | null;
    isShooting(): boolean;
}
