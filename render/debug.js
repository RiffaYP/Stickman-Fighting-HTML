// Debug hitbox/hurtbox overlay toggled with F1.
import { getHurtbox, getAttackRangeBox } from "../game/physics.js";

function drawBox(ctx, box, stroke, fill, dashed = false) {
    ctx.save();
    if (dashed) ctx.setLineDash([4, 4]);
    if (fill) {
        ctx.fillStyle = fill;
        ctx.fillRect(box.x, box.y, box.w, box.h);
    }
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(box.x, box.y, box.w, box.h);
    ctx.restore();
}

export function drawDebugHitboxes(state, player, enemy, groundHeight) {
    const ctx = state.ctx;
    for (const char of [player, enemy]) {
        const hurt = getHurtbox(char, state.arenaHeight, groundHeight);
        const hurtStroke = char.isHitstun > 0 ? "#fb923c" : (char.isBlocking ? "#facc15" : "#22c55e");
        const hurtFill = char.isHitstun > 0
            ? "rgba(251, 146, 60, 0.16)"
            : (char.isBlocking ? "rgba(250, 204, 21, 0.14)" : "rgba(34, 197, 94, 0.12)");
        drawBox(ctx, hurt, hurtStroke, hurtFill);

        const reach = getAttackRangeBox(char, state.arenaHeight, groundHeight);
        if (char.isAttacking) {
            drawBox(ctx, reach, "#ef4444", "rgba(239, 68, 68, 0.22)");
        } else {
            drawBox(ctx, reach, "rgba(250, 204, 21, 0.35)", null, true);
        }
    }

    for (const p of state.projectiles) {
        drawBox(
            ctx,
            { x: p.x - p.radius, y: p.y - p.radius, w: p.radius * 2, h: p.radius * 2 },
            "#e879f9",
            "rgba(232, 121, 249, 0.2)"
        );
    }

    ctx.save();
    ctx.font = "11px monospace";
    ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
    ctx.fillRect(8, 8, 370, 22);
    ctx.fillStyle = "#facc15";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(
        `HITBOX [F1] | P1 stun:${player.isHitstun} jug:${player.juggleCount} | P2 stun:${enemy.isHitstun} jug:${enemy.juggleCount}`,
        14, 19
    );
    ctx.restore();
}
