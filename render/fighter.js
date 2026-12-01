// Procedural vector fighter drawing. ctx = state.ctx.
// ponytail: procedural vector stickman rendering. Upgrade to sprite atlas if pixel art imported.
export function drawFighter(state, char, isPlayer, overrideCenterX = null, groundHeight = 45) {
    const ctx = state.ctx;
    const groundY = state.arenaHeight - groundHeight;
    const bottomY = groundY - char.y;
    const centerX = overrideCenterX != null ? overrideCenterX : char.x + char.width / 2;
    const armLength = 25;

    ctx.save();
    ctx.translate(centerX, bottomY);
    ctx.scale(char.facing, 1);

    const primaryColor = char.color;
    const lightColor = char.lightColor;
    const shadowColor = char.shadowColor;
    const isGrounded = char.y <= 0;
    const walkBob = (char.isMoving && isGrounded) ? -Math.abs(Math.sin(char.animTime)) * 2.5 : 0;
    const landingSquash = (char.landingRecovery > 0) ? char.landingRecovery * 1.5 : 0;
    const idleBreath = isGrounded && !char.isMoving ? Math.sin(char.animTime) * 1.8 : 0;
    const recoil = char.isHitstun > 0 ? 5 : 0;
    ctx.translate(-char.facing * recoil, idleBreath + walkBob + landingSquash);

    ctx.lineWidth = char.lineWidth;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.strokeStyle = primaryColor;
    ctx.shadowColor = shadowColor;
    ctx.shadowBlur = char.hitTimer > 0 ? 22 : 15;

    // 1. Energy shield if blocking
    if (char.isBlocking) {
        ctx.save();
        ctx.lineWidth = 4;
        const isCrushWarning = (char.blockHoldTime || 0) > 120;
        const shieldColor = isCrushWarning ? "#ef4444" : lightColor;
        ctx.shadowBlur = 15;
        ctx.shadowColor = isCrushWarning ? "#ef4444" : shadowColor;
        ctx.strokeStyle = shieldColor;

        const shieldRadius = char.height * 0.55;
        const shieldGrad = ctx.createRadialGradient(0, -char.height / 2, 10, 0, -char.height / 2, shieldRadius);
        shieldGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
        shieldGrad.addColorStop(1, isCrushWarning ? "rgba(239, 68, 68, 0.35)" : (isPlayer ? "rgba(59, 130, 246, 0.15)" : "rgba(239, 68, 68, 0.15)"));
        ctx.fillStyle = shieldGrad;

        ctx.beginPath();
        ctx.arc(0, -char.height / 2, shieldRadius, -Math.PI * 0.65, Math.PI * 0.65);
        ctx.lineTo(0, -char.height / 2);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.arc(0, -char.height / 2, shieldRadius, -Math.PI * 0.65, Math.PI * 0.65);
        ctx.stroke();
        ctx.restore();
    }

    const headRadius = 15;
    const neckY = -char.height + 2 * headRadius + 4;
    const pelvisY = -45;
    const shoulderY = neckY + 8;

    // A. Head
    ctx.beginPath();
    ctx.arc(0, -char.height + headRadius + 4, headRadius, 0, Math.PI * 2);
    ctx.stroke();

    // B. Spine
    ctx.beginPath();
    ctx.moveTo(0, neckY);
    ctx.lineTo(0, pelvisY);
    ctx.stroke();

    // C. Legs
    let leftLegX = -12;
    let rightLegX = 12;
    let leftLegY = 0;
    let rightLegY = 0;

    if (char.isAttacking) {
        leftLegX = -18;
        rightLegX = 16;
        leftLegY = -3;
        rightLegY = 0;
    } else if (char.isHitstun > 0) {
        leftLegX = -19;
        rightLegX = 18;
        leftLegY = -4;
        rightLegY = -2;
    } else if (char.isJumping || char.y > 0) {
        leftLegX = -8;
        rightLegX = 8;
        leftLegY = -12;
        rightLegY = -12;
    } else if (char.isBlocking) {
        leftLegX = -14;
        rightLegX = 10;
        leftLegY = -6;
        rightLegY = -6;
    } else if (char.isMoving) {
        const cycle = char.animTime;
        const swing = Math.sin(cycle);
        leftLegX = -12 - swing * 15;
        rightLegX = 12 + swing * 15;
        leftLegY = swing > 0 ? -swing * 9 : 0;
        rightLegY = swing < 0 ? swing * 9 : 0;
    }

    ctx.beginPath();
    ctx.moveTo(-3, pelvisY);
    ctx.lineTo(leftLegX, leftLegY);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(3, pelvisY);
    ctx.lineTo(rightLegX, rightLegY);
    ctx.stroke();

    // D. Back arm + off-hand weapons
    if (char.weaponType === "daggers") {
        const leftArmAngle = char.isBlocking ? 0.5 : (char.isShooting ? 0 : -1.8 + (char.isMoving ? Math.sin(char.animTime) * 0.3 : 0));
        const armLen = armLength - 4;
        const lhx = -4 + Math.cos(leftArmAngle) * armLen;
        const lhy = shoulderY + Math.sin(leftArmAngle) * armLen;

        ctx.beginPath();
        ctx.moveTo(-4, shoulderY);
        ctx.lineTo(lhx, lhy);
        ctx.stroke();

        const lbx = lhx + Math.cos(leftArmAngle) * 22;
        const lby = lhy + Math.sin(leftArmAngle) * 22;

        ctx.save();
        ctx.strokeStyle = lightColor;
        ctx.shadowColor = shadowColor;
        ctx.shadowBlur = 12;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(lhx, lhy);
        ctx.lineTo(lbx, lby);
        ctx.stroke();
        ctx.restore();
    } else if (char.weaponType === "claws") {
        const leftArmAngle = char.isBlocking ? -0.8 : (char.isAttacking ? 0.2 : -1.4 + Math.sin(char.animTime) * 0.2);
        const armLen = armLength - 3;
        const lhx = -4 + Math.cos(leftArmAngle) * armLen;
        const lhy = shoulderY + Math.sin(leftArmAngle) * armLen;

        ctx.beginPath();
        ctx.moveTo(-4, shoulderY);
        ctx.lineTo(lhx, lhy);
        ctx.stroke();

        ctx.save();
        ctx.strokeStyle = lightColor;
        ctx.shadowColor = shadowColor;
        ctx.shadowBlur = 10;
        ctx.lineWidth = 2.5;
        [-0.18, 0, 0.18].forEach(spread => {
            const cx = lhx + Math.cos(leftArmAngle + spread) * 20;
            const cy = lhy + Math.sin(leftArmAngle + spread) * 20;
            ctx.beginPath();
            ctx.moveTo(lhx, lhy);
            ctx.lineTo(cx, cy);
            ctx.stroke();
        });
        ctx.restore();
    } else if (char.weaponType === "gauntlets") {
        const leftArmAngle = char.isBlocking ? -1.0 : (char.isAttacking ? 0.1 : -0.6 + Math.sin(char.animTime) * 0.2);
        const armLen = armLength;
        const lhx = -4 + Math.cos(leftArmAngle) * armLen;
        const lhy = shoulderY + Math.sin(leftArmAngle) * armLen;

        ctx.beginPath();
        ctx.moveTo(-4, shoulderY);
        ctx.lineTo(lhx, lhy);
        ctx.stroke();

        ctx.save();
        ctx.strokeStyle = lightColor;
        ctx.fillStyle = shadowColor;
        ctx.shadowColor = shadowColor;
        ctx.shadowBlur = 12;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(lhx, lhy, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        [-0.2, 0.2].forEach(spread => {
            ctx.beginPath();
            ctx.moveTo(lhx, lhy);
            ctx.lineTo(lhx + Math.cos(leftArmAngle + spread) * 14, lhy + Math.sin(leftArmAngle + spread) * 14);
            ctx.stroke();
        });
        ctx.restore();
    } else {
        ctx.beginPath();
        ctx.moveTo(-4, shoulderY);
        if (char.isBlocking) {
            ctx.lineTo(10, -75);
        } else if (char.isShooting) {
            ctx.lineTo(25, shoulderY);
        } else if (char.isMoving) {
            ctx.lineTo(-12 + Math.sin(char.animTime) * 6, -70);
        } else {
            ctx.lineTo(-12, -72);
        }
        ctx.stroke();
    }

    // E. Front arm
    let armAngle = 0.3;
    if (char.isShooting) {
        armAngle = 0;
    } else if (char.isAttacking) {
        const attackProgress = Math.max(0, Math.min(1, (Date.now() - char.attackStartTime) / 180));
        const easedAttack = attackProgress * attackProgress * (3 - 2 * attackProgress);
        armAngle = -0.8 + easedAttack * 2.5;
    } else if (char.isBlocking) {
        armAngle = -1.2;
    } else if (char.isMoving) {
        armAngle = 0.3 + Math.sin(char.animTime) * 0.2;
    }

    const handX = 4 + Math.cos(armAngle) * armLength;
    const handY = shoulderY + Math.sin(armAngle) * armLength;

    ctx.beginPath();
    ctx.moveTo(4, shoulderY);
    ctx.lineTo(handX, handY);
    ctx.stroke();

    // F. Main weapon
    const handleLength = 8;
    const hx = handX + Math.cos(armAngle) * handleLength;
    const hy = handY + Math.sin(armAngle) * handleLength;
    const bx = hx + Math.cos(armAngle) * char.bladeLength;
    const by = hy + Math.sin(armAngle) * char.bladeLength;

    if (char.weaponType === "gauntlets") {
        ctx.save();
        ctx.strokeStyle = lightColor;
        ctx.fillStyle = shadowColor;
        ctx.shadowColor = shadowColor;
        ctx.shadowBlur = 16;
        ctx.lineWidth = 5;

        ctx.beginPath();
        ctx.arc(handX, handY, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        [-0.25, 0, 0.25].forEach(spread => {
            const sx = handX + Math.cos(armAngle + spread) * 18;
            const sy = handY + Math.sin(armAngle + spread) * 18;
            ctx.beginPath();
            ctx.moveTo(handX, handY);
            ctx.lineTo(sx, sy);
            ctx.stroke();
        });
        ctx.restore();
    } else if (char.weaponType === "claws") {
        ctx.save();
        ctx.strokeStyle = lightColor;
        ctx.shadowColor = shadowColor;
        ctx.shadowBlur = 14;
        ctx.lineWidth = 3;

        [-0.2, 0, 0.2].forEach(spread => {
            const cx = handX + Math.cos(armAngle + spread) * char.bladeLength;
            const cy = handY + Math.sin(armAngle + spread) * char.bladeLength;
            ctx.beginPath();
            ctx.moveTo(handX, handY);
            ctx.lineTo(cx, cy);
            ctx.stroke();
        });
        ctx.restore();
    } else if (char.weaponType === "staff") {
        const backX = handX - Math.cos(armAngle) * 22;
        const backY = handY - Math.sin(armAngle) * 22;

        ctx.save();
        ctx.strokeStyle = "#9ca3af";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(backX, backY);
        ctx.lineTo(bx, by);
        ctx.stroke();

        ctx.strokeStyle = lightColor;
        ctx.fillStyle = lightColor;
        ctx.shadowColor = shadowColor;
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(bx, by, 7, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(bx, by, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    } else {
        if (char.weaponType === "greatsword") {
            const guardLength = 12;
            const gx1 = hx + Math.cos(armAngle + Math.PI / 2) * guardLength;
            const gy1 = hy + Math.sin(armAngle + Math.PI / 2) * guardLength;
            const gx2 = hx - Math.cos(armAngle + Math.PI / 2) * guardLength;
            const gy2 = hy - Math.sin(armAngle + Math.PI / 2) * guardLength;

            ctx.save();
            ctx.shadowBlur = 0;
            ctx.strokeStyle = "#9ca3af";
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(gx1, gy1);
            ctx.lineTo(gx2, gy2);
            ctx.stroke();
            ctx.restore();
        }

        ctx.save();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "#9ca3af";
        ctx.lineWidth = char.lineWidth - 1;
        ctx.beginPath();
        ctx.moveTo(handX, handY);
        ctx.lineTo(hx, hy);
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.strokeStyle = lightColor;
        ctx.shadowColor = shadowColor;
        ctx.shadowBlur = 18;
        ctx.lineWidth = char.lineWidth;
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.restore();
    }

    ctx.restore();
}
