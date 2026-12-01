// Shared physics tuning constants.
export const groundHeight = 45;
export const gravity = 0.95;
export const fallGravity = 1.30 * gravity;
export const terminalVelocity = -16;
export const airDrag = 0.97;
export const groundMoveFriction = 0.86;
export const groundStopFriction = 0.45;

// Clamp a fighter horizontally inside the arena.
export function limitPosition(character, arenaWidth) {
    if (character.x < 0) character.x = 0;
    if (character.x + character.width > arenaWidth) {
        character.x = arenaWidth - character.width;
    }
}

// Ground / air movement integration shared by hitstun and normal movement.
// Calls the injected dust spawner when a landing occurs.
export function integrateMovement(char, opts) {
    const { isGrounded, wasInAir } = char;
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
