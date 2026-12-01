// Gamepad polling + edge-detected input + menu navigation.
const GAMEPAD_MAP = {
    left: { axis: 0, threshold: -0.3, button: 14 },
    right: { axis: 0, threshold: 0.3, button: 15 },
    up: { axis: 1, threshold: -0.3, button: 12 },
    down: { axis: 1, threshold: 0.3, button: 13 },
    attack: { button: 0 },
    special: { button: 1 },
    back: { button: 1 },
    block: { button: 6 },
    pause: { button: 9 },
    restart: { button: 8 }
};

export function pollGamepads(state) {
    const gpList = navigator.getGamepads();
    state.gamepads[0] = gpList[0] || null;
    state.gamepads[1] = gpList[1] || null;
}

export function getGamepadInput(state, playerIndex) {
    const gp = state.gamepads[playerIndex];
    if (!gp) return null;

    const prev = state.gamepadPrevState[playerIndex] || {};
    const curr = {};

    ['left', 'right', 'up', 'down'].forEach(dir => {
        const map = GAMEPAD_MAP[dir];
        const val = gp.axes[map.axis] || 0;
        const axisActive = val * (dir === 'left' || dir === 'up' ? -1 : 1) > Math.abs(map.threshold);
        const btnActive = gp.buttons[map.button]?.pressed || false;
        curr[dir] = axisActive || btnActive;
    });

    ['attack', 'special', 'block', 'pause', 'restart'].forEach(btn => {
        const map = GAMEPAD_MAP[btn];
        const pressed = gp.buttons[map.button]?.pressed || false;
        curr[btn] = pressed && !prev[btn];
    });

    state.gamepadPrevState[playerIndex] = curr;
    return curr;
}

// ctx = { activeNavLayer, togglePause, pauseMenu }
export function pollGamepadMenu(state, settings, ctx) {
    const gp = navigator.getGamepads()[0];
    const prev = state.gpMenuPrev;

    if (gp && state.gameRunning && !state.isCountingDown && !state.roundOver) {
        const startPressed = gp.buttons[9]?.pressed;
        const layer = ctx.activeNavLayer();
        const onlyPauseOpen = layer && layer.el() === ctx.pauseMenu;
        if (startPressed && !prev.start && (!layer || onlyPauseOpen)) {
            ctx.togglePause();
            prev.start = true;
            return;
        }
        prev.start = startPressed;
    }

    if (!ctx.activeNavLayer()) { state.gpMenuPrev = { start: prev.start }; return; }
    if (!gp) return;

    const dirs = {
        left: (gp.buttons[14]?.pressed) || (gp.axes[0] < -0.5),
        right: (gp.buttons[15]?.pressed) || (gp.axes[0] > 0.5),
        up: (gp.buttons[12]?.pressed) || (gp.axes[1] < -0.5),
        down: (gp.buttons[13]?.pressed) || (gp.axes[1] > 0.5),
        confirm: gp.buttons[0]?.pressed,
        back: gp.buttons[1]?.pressed
    };

    for (const k of Object.keys(dirs)) {
        const pressed = dirs[k];
        const wasPressed = prev[k];
        if (pressed && !wasPressed) {
            ctx.handleMenuInput(k);
        }
        prev[k] = pressed;
    }
}
