export const GameConfig = {
    canvas: {
        width: 800,
        height: 600,
        backgroundColor: '#000000',
    },
    tile: {
        size: 40, // Size of each grid tile (800/20 = 40, 600/15 = 40)
    },
    tank: {
        size: 36, // Slightly smaller than tile for better movement
        playerSpeed: 150, // Pixels per second
        enemySpeed: 100,
        bulletSpeed: 300,
        shootCooldown: 500, // ms
    },
    boss: {
        sizeMultiplier: 1.5,
        baseHealth: 10, // Base HP (hits needed)
        healthPerLevel: 2, // Extra HP per level
        shieldCooldown: 30000,
        shieldDuration: 5000,
        aoeCooldown: 20000,
        aoeRadius: 120, // ~3 tiles/meters
        aoeBaseDamage: 200,
        aoeDamagePerLevel: 50,
        moveIntervalMin: 2000,
        moveIntervalMax: 5000,
        attackChance: 0.4,
    },
    bullet: {
        size: 6,
    },
    scoring: {
        enemyKill: 100,
        levelComplete: 1000,
    }
};

export const TILE_SIZE = GameConfig.tile.size;
