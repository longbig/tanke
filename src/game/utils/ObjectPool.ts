import { Tank } from '../entities';
import { EntityType } from '../types';
import { GameConfig } from '../config';

export class EnemyPool {
    private pool: Tank[] = [];
    private active: Tank[] = [];

    public get(id: string, x: number, y: number, isBoss: boolean, level: number): Tank {
        let enemy = this.pool.pop();
        if (!enemy) {
            enemy = new Tank(id, EntityType.ENEMY, x, y, isBoss, level);
        } else {
            // Reset existing
            enemy.id = id;
            enemy.rect.x = x;
            enemy.rect.y = y;
            enemy.isDestroyed = false;
            enemy.cooldown = 0;
            enemy.isBoss = isBoss;
            enemy.level = level;
            
            // Update Size if Boss changed
            const size = isBoss ? GameConfig.tank.size * GameConfig.boss.sizeMultiplier : GameConfig.tank.size;
            enemy.rect.width = size;
            enemy.rect.height = size;
            
            if (isBoss) {
                 enemy.maxHealth = GameConfig.boss.baseHealth + (level * GameConfig.boss.healthPerLevel);
                 enemy.health = enemy.maxHealth;
                 enemy.shieldActive = false;
                 enemy.shieldTimer = 0;
                 enemy.shieldCooldownTimer = 0;
                 enemy.aoeCooldownTimer = 0;
            } else {
                enemy.health = 1;
                enemy.maxHealth = 1;
            }
        }
        this.active.push(enemy);
        return enemy;
    }

    public release(enemy: Tank) {
        const index = this.active.indexOf(enemy);
        if (index > -1) {
            this.active.splice(index, 1);
            this.pool.push(enemy);
        }
    }

    public clear() {
        this.pool = [...this.pool, ...this.active];
        this.active = [];
    }
}