// Default player / enemy fighter templates.
export const player = {
    x: 120,
    y: 0,
    width: 70,
    height: 130,
    speed: 5,
    velocityX: 0,
    velocityY: 0,
    jumpPower: 15,
    hp: 100,
    targetHp: 100,
    ex: 0,
    facing: 1,
    isJumping: false,
    isAttacking: false,
    attackCooldown: false,
    isBlocking: false,
    isShooting: false,
    hitTimer: 0,
    isHitstun: 0,
    isJuggling: false,
    juggleCount: 0,
    animTime: 0,
    attackStartTime: 0,
    swordTrail: [],
    isMoving: false,
    className: "striker",
    knockbackResistance: 1.0,
    juggleDecay: 0.92,
    blockHoldTime: 0,
    landingRecovery: 0
};

export const enemy = {
    x: 720,
    y: 0,
    width: 70,
    height: 130,
    speed: 2,
    velocityY: 0,
    hp: 100,
    targetHp: 100,
    ex: 0,
    facing: -1,
    isJumping: false,
    isAttacking: false,
    attackCooldown: false,
    isBlocking: false,
    isShooting: false,
    hitTimer: 0,
    isHitstun: 0,
    isJuggling: false,
    juggleCount: 0,
    animTime: 0,
    attackStartTime: 0,
    blockingTimer: 0,
    swordTrail: [],
    isMoving: false,
    className: "striker",
    aiState: "chase",
    aiStateTimer: 0,
    knockbackResistance: 1.0,
    juggleDecay: 0.92,
    blockHoldTime: 0,
    landingRecovery: 0
};

// Build a fresh fighter of a given class (name "player" | "enemy").
export function createFighter(className, side = "player") {
    const base = side === "player" ? { ...player } : { ...enemy };
    base.swordTrail = [];
    return base;
}
