// Weapon swing trail tracking + drawing.
export function updateSwordTrail(state, char, groundHeight) {
    const groundY = state.arenaHeight - groundHeight;
    const centerX = char.x + char.width / 2;
    const bottomY = groundY - char.y;

    const armLength = 25;
    const handleLength = 8;
    const bladeLength = char.bladeLength;

    let angle = 0.3;
    if (char.isAttacking) {
        const attackProgress = Math.max(0, Math.min(1, (Date.now() - char.attackStartTime) / 180));
        const easedAttack = attackProgress * attackProgress * (3 - 2 * attackProgress);
        angle = -0.8 + easedAttack * 2.5;
    } else if (char.isBlocking) {
        angle = -1.2;
    } else if (char.isHitstun > 0) {
        angle = 0.8;
    } else {
        angle = 0.3 + Math.sin(char.animTime) * (char.isMoving ? 0.2 : 0.06);
    }

    if (char.isAttacking) {
        const shoulderY = -88;
        const handX = 4 + Math.cos(angle) * armLength;
        const handY = shoulderY + Math.sin(angle) * armLength;

        const hx_local = handX + Math.cos(angle) * handleLength;
        const hy_local = handY + Math.sin(angle) * handleLength;

        const bx_local = hx_local + Math.cos(angle) * bladeLength;
        const by_local = hy_local + Math.sin(angle) * bladeLength;

        const hx_world = centerX + hx_local * char.facing;
        const hy_world = bottomY + hy_local;

        const bx_world = centerX + bx_local * char.facing;
        const by_world = bottomY + by_local;

        char.swordTrail.push({ hx: hx_world, hy: hy_world, bx: bx_world, by: by_world });
        if (char.swordTrail.length > 5) {
            char.swordTrail.shift();
        }
    } else {
        if (char.swordTrail.length > 0) {
            char.swordTrail.shift();
        }
    }
}

export function drawSwordTrail(state, char, isPlayer) {
    if (char.swordTrail.length < 2) return;
    const ctx = state.ctx;

    ctx.save();
    const color = isPlayer ? "rgba(96, 165, 250, " : "rgba(248, 113, 113, ";

    ctx.shadowBlur = 8;
    ctx.shadowColor = char.lightColor;

    for (let i = 0; i < char.swordTrail.length - 1; i++) {
        const p1 = char.swordTrail[i];
        const p2 = char.swordTrail[i + 1];

        const alpha = (i / char.swordTrail.length) * 0.35;

        ctx.beginPath();
        ctx.moveTo(p1.hx, p1.hy);
        ctx.lineTo(p1.bx, p1.by);
        ctx.lineTo(p2.bx, p2.by);
        ctx.lineTo(p2.hx, p2.hy);
        ctx.closePath();

        ctx.fillStyle = color + alpha + ")";
        ctx.fill();
    }
    ctx.restore();
}
