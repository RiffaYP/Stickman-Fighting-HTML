// CPU opponent state machine.
// ctx = engine callbacks the AI needs.
import { isGuardCrushed } from "../game/physics.js";

export function updateEnemyAI(state, enemy, player, settings, ctx) {
    if (!state.gameRunning) return;

    enemy.ex = Math.min(100, enemy.ex + 0.05);
    if (ctx.handleHitstunPhysics(enemy)) return;

    enemy.isMoving = false;
    const isGrounded = enemy.y <= 0;
    const distance = ctx.getDistance(player, enemy);
    const isEasyMode = settings.difficulty === "easy";

    const blockChance = isEasyMode ? 0.008 : 0.015;
    const blockDistance = isEasyMode ? 100 : 130;
    const blockTimer = isEasyMode ? 8 : 12;

    if (enemy.blockingTimer > 0) {
        enemy.blockingTimer--;
        enemy.isBlocking = true;
        enemy.blockHoldTime = (enemy.blockHoldTime || 0) + 1;
        if (isGuardCrushed(enemy.blockHoldTime)) {
            enemy.blockingTimer = 0;
            ctx.triggerGuardCrush(enemy);
        }
    } else {
        enemy.isBlocking = false;
        enemy.blockHoldTime = Math.max(0, (enemy.blockHoldTime || 0) - 2);
        if (player.isAttacking && distance < blockDistance && Math.random() < blockChance && !enemy.attackCooldown) {
            enemy.isBlocking = true;
            enemy.blockingTimer = blockTimer;
        }
    }

    if (enemy.aiStateTimer <= 0) {
        const rand = Math.random();

        if (distance > 220) {
            const chaseChance = isEasyMode ? 0.55 : 0.70;
            const shootChance = isEasyMode ? 0.70 : 0.85;
            if (rand < chaseChance) enemy.aiState = "chase";
            else if (rand < shootChance) enemy.aiState = "shoot";
            else enemy.aiState = "idle";
            enemy.aiStateTimer = 40 + Math.random() * 40;
        } else {
            if (enemy.attackCooldown) {
                const retreatChance = isEasyMode ? 0.60 : 0.50;
                const idleChance = isEasyMode ? 0.80 : 0.75;
                if (rand < retreatChance) enemy.aiState = "retreat";
                else if (rand < idleChance) enemy.aiState = "idle";
                else enemy.aiState = "chase";
            } else {
                const attackChance = isEasyMode ? 0.20 : 0.35;
                const defendChance = isEasyMode ? 0.30 : 0.50;
                if (rand < attackChance) enemy.aiState = "chase";
                else if (rand < defendChance) enemy.aiState = "defend";
                else enemy.aiState = "idle";
            }
            enemy.aiStateTimer = 45 + Math.random() * 50;
        }
    } else {
        enemy.aiStateTimer--;
    }

    if (enemy.aiState === "shoot") {
        if (enemy.ex >= 30 && Math.random() < (isEasyMode ? 0.5 : 0.8)) {
            ctx.enemyShoot();
        } else {
            enemy.aiState = "chase";
        }
    }

    if (player.x < enemy.x) enemy.facing = -1;
    else enemy.facing = 1;

    if (enemy.aiState === "defend") {
        enemy.isBlocking = true;
    } else if (enemy.aiState === "chase") {
        const chaseDistance = isEasyMode ? 130 : 110;
        const attackChance = isEasyMode ? 0.45 : 0.70;

        if (distance > chaseDistance) {
            enemy.isMoving = true;
            if (distance > 210 && Math.random() < 0.025 && isGrounded) {
                const dir = player.x < enemy.x ? -1 : 1;
                enemy.velocityX = dir * enemy.speed * 2.2;
                ctx.spawnDust(state, enemy.x + enemy.width / 2, state.arenaHeight - 45);
            } else {
                enemy.velocityX += (player.x < enemy.x ? -1 : 1) * enemy.speed * 0.18;
            }

            if (Math.random() < 0.02 && !enemy.isJumping && isGrounded) {
                ctx.spawnDust(state, enemy.x + enemy.width / 2, state.arenaHeight - 45);
            }
        } else if (Math.random() < attackChance) {
            ctx.enemyAttack();
        }
    } else if (enemy.aiState === "retreat") {
        enemy.isMoving = true;
        enemy.animTime += 0.15;
        const retreatSpeed = enemy.speed * 0.75;
        enemy.velocityX += (player.x < enemy.x ? 1 : -1) * retreatSpeed * 0.18;

        if (Math.random() < 0.03 && !enemy.isJumping && isGrounded) {
            ctx.spawnDust(state, enemy.x + enemy.width / 2, state.arenaHeight - 45);
        }
    } else if (enemy.aiState === "idle") {
        enemy.isMoving = false;
    }

    ctx.applyMovementPhysics(enemy);
}
