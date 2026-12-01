// Render a fighter into a small preview canvas by swapping state.ctx.
export function renderFighterPreview(state, previewCtx, char, t, drawFighter) {
    const w = 90;
    const h = 130;
    previewCtx.clearRect(0, 0, w, h);
    char.animTime = t;
    char.isMoving = false;
    char.isAttacking = false;
    char.isBlocking = false;
    char.isShooting = false;
    char.isHitstun = 0;
    char.hitTimer = 0;
    char.isJumping = false;
    char.y = 0;
    char.facing = 1;

    const prevCtx = state.ctx;
    const prevW = state.arenaWidth;
    const prevH = state.arenaHeight;
    state.ctx = previewCtx;
    previewCtx.save();
    const reach = 4 + 25 + 8 + (char.bladeLength || 45) + 12;
    const bodyH = (char.height || 130) + 12;
    const scale = Math.min((w - 6) / reach, (h - 8) / (bodyH + 40));
    previewCtx.scale(scale, scale);
    const scaledW = w / scale;
    const scaledH = h / scale;
    state.arenaWidth = scaledW;
    state.arenaHeight = scaledH;
    const centerOffset = reach / 2 - 20;
    drawFighter(state, char, true, scaledW / 2 - centerOffset);
    previewCtx.restore();
    state.ctx = prevCtx;
    state.arenaWidth = prevW;
    state.arenaHeight = prevH;
}
