// Single shared mutable game state. ES modules expose no shared mutable
// bindings, so every mutable value lives here as a property of one object.
// Modules mutate via api/state accessors; never reassign the state binding.

export const state = {
    // Canvas + arena globals
    ctx: null,            // current draw target (game or preview)
    gameCtx: null,
    arenaWidth: 950,
    arenaHeight: 450,

    // Live particle / effect arrays
    projectiles: [],
    particles: [],
    damageNumbers: [],

    // Frame effect counters
    hitStopFrames: 0,
    screenShake: 0,
    bgAnimTime: 0,
    koSlowMo: 0,
    koSlowMoTarget: null,

    // Match flow
    gameRunning: false,
    inMainMenu: true,
    isPaused: false,
    isCountingDown: false,
    roundOver: false,
    gameMode: "1P",
    selectingPlayer: 1,
    selectedPlayerClass: "striker",
    selectedEnemyClass: "striker",
    selectedStage: "neon",
    playerRoundsWon: 0,
    enemyRoundsWon: 0,
    currentRound: 1,
    roundEpoch: 0,
    roundTimer: 99,
    roundTimerInterval: null,
    activeTimeouts: [],

    // Input state
    keys: {},
    tapTracker: {
        p1: { key: null, time: 0 },
        p2: { key: null, time: 0 }
    },
    gamepads: [null, null],
    gamepadPrevState: [{}, {}],
    gpMenuPrev: {},
    touchState: {
        p1: { joystick: { active: false, startX: 0, startY: 0, currentX: 0, currentY: 0 }, buttons: {} },
        p2: { joystick: { active: false, startX: 0, startY: 0, currentX: 0, currentY: 0 }, buttons: {} }
    },
    touchControlsReady: false,

    // Character selection previews
    previewCanvases: [],
    previewAnimRAF: null,

    // Debug overlay
    showHitboxes: false,

    // Menu focus
    kbdFocusEl: null,
    statusBannerTimeout: null
};

export function sanitizePrefs(raw, validClasses, validStages) {
    const out = { playerClass: "striker", enemyClass: "striker", stage: "neon" };
    if (!raw || typeof raw !== "object") return out;
    if (validClasses[raw.playerClass]) out.playerClass = raw.playerClass;
    if (validClasses[raw.enemyClass]) out.enemyClass = raw.enemyClass;
    if (validStages[raw.stage]) out.stage = raw.stage;
    return out;
}
