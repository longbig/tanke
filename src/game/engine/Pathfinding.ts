import { Tile } from '../entities';
import { EntityType, Point, Direction } from '../types';
import { GameConfig } from '../config';

interface Node {
    x: number;
    y: number;
    g: number; // Cost from start
    h: number; // Heuristic to end
    f: number; // Total cost
    parent: Node | null;
}

export class Pathfinding {
    private static gridSizeX = Math.ceil(GameConfig.canvas.width / GameConfig.tile.size);
    private static gridSizeY = Math.ceil(GameConfig.canvas.height / GameConfig.tile.size);

    public static findPath(start: Point, end: Point, tiles: Tile[]): Point[] {
        // Convert world coordinates to grid coordinates
        const startGrid = this.toGrid(start);
        const endGrid = this.toGrid(end);

        // Quick check: if start equals end
        if (startGrid.x === endGrid.x && startGrid.y === endGrid.y) return [];

        // Build grid map (0: walkable, 1: obstacle)
        const grid = this.buildGrid(tiles);

        const openList: Node[] = [];
        const closedList: Set<string> = new Set();

        const startNode: Node = {
            x: startGrid.x,
            y: startGrid.y,
            g: 0,
            h: 0,
            f: 0,
            parent: null
        };

        openList.push(startNode);

        let bestNode: Node | null = null;
        let minH = Infinity;

        // Limit iterations to prevent freezing
        let iterations = 0;
        const MAX_ITERATIONS = 500; 

        while (openList.length > 0 && iterations < MAX_ITERATIONS) {
            iterations++;
            
            // Get node with lowest f
            openList.sort((a, b) => a.f - b.f);
            const currentNode = openList.shift()!;
            
            // Check if reached end
            if (currentNode.x === endGrid.x && currentNode.y === endGrid.y) {
                return this.reconstructPath(currentNode);
            }
            
            // Keep track of node closest to target in case we don't find full path
            const dist = Math.abs(currentNode.x - endGrid.x) + Math.abs(currentNode.y - endGrid.y);
            if (dist < minH) {
                minH = dist;
                bestNode = currentNode;
            }

            closedList.add(`${currentNode.x},${currentNode.y}`);

            const neighbors = this.getNeighbors(currentNode, grid);
            for (const neighborPos of neighbors) {
                if (closedList.has(`${neighborPos.x},${neighborPos.y}`)) continue;

                const gScore = currentNode.g + 1;
                let neighborNode = openList.find(n => n.x === neighborPos.x && n.y === neighborPos.y);

                if (!neighborNode) {
                    // Cost: 1 for empty, 5 for wall
                    const stepCost = grid[neighborPos.y][neighborPos.x] === 2 ? 5 : 1;
                    
                    neighborNode = {
                        x: neighborPos.x,
                        y: neighborPos.y,
                        g: currentNode.g + stepCost,
                        h: this.heuristic(neighborPos, endGrid),
                        f: 0,
                        parent: currentNode
                    };
                    neighborNode.f = neighborNode.g + neighborNode.h;
                    openList.push(neighborNode);
                } else {
                    const stepCost = grid[neighborPos.y][neighborPos.x] === 2 ? 5 : 1;
                    const gScore = currentNode.g + stepCost;
                    
                    if (gScore < neighborNode.g) {
                        neighborNode.g = gScore;
                        neighborNode.parent = currentNode;
                        neighborNode.f = neighborNode.g + neighborNode.h;
                    }
                }
            }
        }

        // Return partial path if full path not found
        if (bestNode) {
             return this.reconstructPath(bestNode);
        }

        return [];
    }

    private static toGrid(point: Point): Point {
        return {
            x: Math.floor(point.x / GameConfig.tile.size),
            y: Math.floor(point.y / GameConfig.tile.size)
        };
    }

    private static toWorld(point: Point): Point {
        return {
            x: point.x * GameConfig.tile.size,
            y: point.y * GameConfig.tile.size
        };
    }

    private static buildGrid(tiles: Tile[]): number[][] {
        const grid: number[][] = Array(this.gridSizeY).fill(0).map(() => Array(this.gridSizeX).fill(0));
        
        for (const tile of tiles) {
            const gx = Math.floor(tile.rect.x / GameConfig.tile.size);
            const gy = Math.floor(tile.rect.y / GameConfig.tile.size);
            
            if (gy >= 0 && gy < this.gridSizeY && gx >= 0 && gx < this.gridSizeX) {
                if (tile.type === EntityType.STEEL || tile.type === EntityType.WATER || tile.type === EntityType.BASE) {
                    grid[gy][gx] = 1; // Blocked
                } else if (tile.type === EntityType.WALL) {
                    grid[gy][gx] = 2; // Breakable (High Cost)
                }
            }
        }
        return grid;
    }

    private static getNeighbors(node: Node, grid: number[][]): Point[] {
        const neighbors: Point[] = [];
        const dirs = [[0, -1], [0, 1], [-1, 0], [1, 0]]; // Up, Down, Left, Right

        for (const [dx, dy] of dirs) {
            const nx = node.x + dx;
            const ny = node.y + dy;

            if (ny >= 0 && ny < this.gridSizeY && nx >= 0 && nx < this.gridSizeX) {
                // Allow walking on 0 (empty) and 2 (breakable wall)
                if (grid[ny][nx] !== 1) { 
                    neighbors.push({ x: nx, y: ny });
                }
            }
        }
        return neighbors;
    }

    private static heuristic(a: Point, b: Point): number {
        // Manhattan distance
        return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
    }

    private static reconstructPath(node: Node): Point[] {
        const path: Point[] = [];
        let current: Node | null = node;
        while (current) {
            path.unshift(this.toWorld({ x: current.x, y: current.y }));
            current = current.parent;
        }
        // Remove start node as we are already there
        path.shift();
        return path;
    }
}
