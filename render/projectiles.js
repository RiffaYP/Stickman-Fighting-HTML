// Projectile updates (collision + damage) and drawing.
// ctx = callbacks the projectile resolution needs.
export function updateProjectiles(state, ctx) {
    const { player, enemy, groundHeight, playSound, updateHealthBars, checkWinner, spawnSparks, spawnImpactDust, DamageNumber } = ctx;
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
        const p = state.projectiles[i];
        p.x += p.vx;

        if (p.x < -40 || p.x > state.arenaWidth + 40) {
            state.projectiles.splice(i, 1);
            continue;
        }

        const target = (p.owner === player) ? enemy : player;
        const groundY = state.arenaHeight - groundHeight;

        const targetLeft = target.x;
        const targetRight = target.x + target.width;
        const targetBottom = groundY - target.y;
        const targetTop = targetBottom - target.height;

        if (p.x + p.radius > targetLeft && p.x - p.radius < targetRight &&
            p.y + p.radius > targetTop && p.y - p.radius < targetBottom) {

            const dmg = p.damage || 12;

            if (target.isBlocking && target.facing === -p.owner.facing) {
                const chipDmg = p.type === "shockwave" ? 4 : 1;
                target.hp -= chipDmg;
                target.hp = Math.max(target.hp, 0);
                target.ex = Math.min(100, target.ex + 10);

                const pushForce = p.type === "shockwave" ? 14 : 8;
                target.velocityX += p.owner.facing * pushForce / (target.knockbackResistance || 1);
                playSound('block');

                spawnSparks(state, p.x, p.y, "#facc15");
                spawnImpactDust(state, p.x, p.y, "#facc15");
            } else {
                target.hp -= dmg;
                target.hp = Math.max(target.hp, 0);
                target.hitTimer = 14;

                const kbResist = target.knockbackResistance || 1;
                const baseKnockbackX = (p.type === "shockwave" ? 9 : 6) / kbResist;
                const baseKnockbackY = (p.type === "shockwave" ? 11 : 9) / kbResist;

                const wasGrounded = target.y <= 0;
                const isJuggle = target.isJuggling || (!wasGrounded && target.juggleCount < 3);

                if (isJuggle || !wasGrounded) {
                    target.isJuggling = true;
                    target.juggleCount++;
                    target.velocityY = baseKnockbackY * (1.1 - target.juggleCount * 0.15);
                    target.velocityX += p.owner.facing * baseKnockbackX * 0.7;
                    target.isHitstun = 18 + target.juggleCount * 2;
                    state.hitStopFrames = 6;
                    state.screenShake = 10;
                } else {
                    target.velocityX += p.owner.facing * baseKnockbackX * 1.3;
                    target.velocityY = baseKnockbackY * 0.5;
                    target.isHitstun = 15;
                    state.hitStopFrames = 5;
                    state.screenShake = 8;
                    target.isJuggling = true;
                    target.juggleCount = 1;
                }

                p.owner.ex = Math.min(100, p.owner.ex + 15);
                target.ex = Math.min(100, target.ex + 6);

                playSound('hit');

                const isCrit = target.isJuggling;
                state.damageNumbers.push(new DamageNumber(p.x, p.y, dmg, isCrit));

                spawnSparks(state, p.x, p.y, target.lightColor);
                spawnImpactDust(state, p.x, p.y, target.lightColor);
            }

            updateHealthBars();
            checkWinner();
            state.projectiles.splice(i, 1);
        }
    }
}

export function drawProjectiles(state) {
    const ctx = state.ctx;
    for (const p of state.projectiles) {
        ctx.save();
        ctx.shadowBlur = 16;
        ctx.shadowColor = p.shadowColor || p.color;

        if (p.type === "shockwave") {
            ctx.fillStyle = p.color;
            ctx.beginPath();
            const h = p.radius * 1.8;
            ctx.moveTo(p.x, p.y + h / 2);
            ctx.lineTo(p.x + (p.vx > 0 ? 16 : -16), p.y - h / 2);
            ctx.lineTo(p.x, p.y - h * 0.4);
            ctx.lineTo(p.x - (p.vx > 0 ? 10 : -10), p.y + h / 2);
            ctx.closePath();
            ctx.fill();
        } else if (p.type === "wave") {
            ctx.strokeStyle = p.color;
            ctx.lineWidth = 5;
            ctx.beginPath();
            const startA = p.vx > 0 ? -Math.PI * 0.45 : Math.PI * 0.55;
            const endA = p.vx > 0 ? Math.PI * 0.45 : Math.PI * 1.45;
            ctx.arc(p.x, p.y, p.radius, startA, endA);
            ctx.stroke();

            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius * 0.7, startA, endA);
            ctx.stroke();
        } else {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            ctx.fillStyle = p.color;
            ctx.fill();

            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius * 0.45, 0, Math.PI * 2);
            ctx.fillStyle = "#ffffff";
            ctx.fill();
        }
        ctx.restore();
    }
}
