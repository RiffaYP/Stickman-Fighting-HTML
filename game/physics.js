// Shared physics & combat rule constants.
export const groundHeight = 45;
export const gravity = 0.95;
export const fallGravity = 1.30 * gravity;
export const terminalVelocity = -16;
export const airDrag = 0.97;
export const groundMoveFriction = 0.86;
export const groundStopFriction = 0.45;

export const GUARD_CRUSH_FRAMES = 180;
export const DASH_SPEED_MULT = 2.3;
export const ROUNDS_TO_WIN = 2;

export function isMatchWon(playerWins, enemyWins) {
    return playerWins >= ROUNDS_TO_WIN || enemyWins >= ROUNDS_TO_WIN;
}

export function isGuardCrushed(blockHoldTime) {
    return (blockHoldTime || 0) >= GUARD_CRUSH_FRAMES;
}

export function calcDashVelocity(keyOrDir, speed) {
    const dir = typeof keyOrDir === "number"
        ? keyOrDir
        : (keyOrDir === "a" || keyOrDir === "arrowleft" ? -1 : 1);
    return dir * speed * DASH_SPEED_MULT;
}

export function getHurtbox(char, arenaHeight, gHeight = groundHeight) {
    const bottom = (arenaHeight - gHeight) - char.y;
    return { x: char.x, y: bottom - char.height, w: char.width, h: char.height };
}

export function getAttackRangeBox(char, arenaHeight, gHeight = groundHeight) {
    const bottom = (arenaHeight - gHeight) - char.y;
    const cx = char.x + char.width / 2;
    const reach = (char.bladeLength || 45) + 70;
    const x = char.facing === 1 ? cx : cx - reach;
    return { x, y: bottom - char.height, w: reach, h: char.height };
}

// Clamp a fighter horizontally inside the arena.
export function limitPosition(character, arenaWidth) {
    if (character.x < 0) character.x = 0;
    if (character.x + character.width > arenaWidth) {
        character.x = arenaWidth - character.width;
    }
}

// Ground / air movement integration. Calls opts.onLand(char) when landing.
export function integrateMovement(char, opts) {
    const isGrounded = char.y <= 0;
    const wasInAir = char.y > 0;
    if (char.isBlocking) char.velocityX = 0;

    if (isGrounded) {
        char.velocityX *= char.isMoving ? groundMoveFriction : groundStopFriction;
        if (!char.isMoving && Math.abs(char.velocityX) < 0.2) char.velocityX = 0;
        if (char.landingRecovery > 0) char.landingRecovery--;
    } else {
        char.velocityX *= airDrag;
    }

    char.velocityX = Math.max(-char.speed, Math.min(char.speed, char.velocityX));
    char.x += char.velocityX;
    char.animTime += char.isMoving ? Math.abs(char.velocityX) * 0.045 : (char.isJuggling ? 0.02 : 0.035);
    char.y += char.velocityY;

    const currentGravity = char.velocityY < 0 ? fallGravity : gravity;
    char.velocityY = Math.max(terminalVelocity, char.velocityY - currentGravity);

    if (char.y <= 0) {
        char.y = 0;
        char.velocityY = 0;
        if (wasInAir) {
            char.isJumping = false;
            char.isJuggling = false;
            char.juggleCount = 0;
            char.landingRecovery = 4;
            if (opts && opts.onLand) opts.onLand(char);
        }
    }
    limitPosition(char, opts.arenaWidth);
}
