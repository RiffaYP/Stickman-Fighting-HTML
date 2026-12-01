// Grid-aware keyboard / gamepad menu navigation.
// DOM overlays and the active-focus element are injected via `navApi`.
import { state } from "../game/state.js";

export const navApi = {
    layers: [],
    settingsModal: null,
    howToPlayModal: null,
    pauseMenu: null,
    charSelectMenu: null,
    gameOverMenu: null,
    btnCloseSettings: null,
    btnCloseModal: null,
    btnResume: null,
    btnBackToMenu: null,
    btnGameOverMainMenu: null
};

function isOverlayOpen(el) {
    return el && !el.classList.contains("hidden");
}

export function activeNavLayer() {
    for (const layer of navApi.layers) {
        const el = layer.el();
        if (isOverlayOpen(el)) return layer;
    }
    return null;
}

function getNavItems(layer) {
    const root = layer.el();
    if (!root) return [];
    return Array.from(root.querySelectorAll(layer.selector)).filter(el => {
        if (el.closest(".hidden")) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
    });
}

function getCenter(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, rect: r };
}

function moveFocus(items, dir) {
    if (!items.length) return null;
    const cur = state.kbdFocusEl && items.includes(state.kbdFocusEl) ? state.kbdFocusEl : null;
    if (!cur) return items[0];

    const c = getCenter(cur);
    let best = null;
    let bestScore = Infinity;
    for (const el of items) {
        if (el === cur) continue;
        const t = getCenter(el);
        const dx = t.x - c.x;
        const dy = t.y - c.y;
        let primary, secondary;
        if (dir === "left") { if (dx >= -1) continue; primary = -dx; secondary = Math.abs(dy); }
        else if (dir === "right") { if (dx <= 1) continue; primary = dx; secondary = Math.abs(dy); }
        else if (dir === "up") { if (dy >= -1) continue; primary = -dy; secondary = Math.abs(dx); }
        else { if (dy <= 1) continue; primary = dy; secondary = Math.abs(dx); }
        const score = primary + secondary * 2;
        if (score < bestScore) { bestScore = score; best = el; }
    }
    return best || cur;
}

export function setKbdFocus(el) {
    if (state.kbdFocusEl && state.kbdFocusEl !== el) state.kbdFocusEl.classList.remove("kbd-active");
    state.kbdFocusEl = el;
    if (el) el.classList.add("kbd-active");
}

export function resetNavFocus(layer) {
    if (!layer) { setKbdFocus(null); return; }
    const items = getNavItems(layer);
    setKbdFocus(items[0] || null);
}

export function refreshNav() {
    const layer = activeNavLayer();
    if (!layer) { setKbdFocus(null); return; }
    const items = getNavItems(layer);
    if (!state.kbdFocusEl || !items.includes(state.kbdFocusEl)) {
        setKbdFocus(items[0] || null);
    }
}

function activateFocused() {
    if (!state.kbdFocusEl) return false;
    state.kbdFocusEl.click();
    return true;
}

export function handleMenuInput(dir) {
    const layer = activeNavLayer();
    if (!layer) return false;
    const items = getNavItems(layer);
    if (!items.length) return false;
    if (dir === "confirm") {
        if (!state.kbdFocusEl || !items.includes(state.kbdFocusEl)) setKbdFocus(items[0]);
        activateFocused();
        return true;
    }
    if (dir === "back") {
        if (layer.el() === navApi.settingsModal) navApi.btnCloseSettings.click();
        else if (layer.el() === navApi.howToPlayModal) navApi.btnCloseModal.click();
        else if (layer.el() === navApi.pauseMenu) navApi.btnResume.click();
        else if (layer.el() === navApi.charSelectMenu) navApi.btnBackToMenu.click();
        else if (layer.el() === navApi.gameOverMenu) navApi.btnGameOverMainMenu.click();
        return true;
    }
    const next = moveFocus(items, dir);
    if (next) setKbdFocus(next);
    return true;
}

// Test-only export so unit checks can mirror the scoring logic.
export { moveFocus as _moveFocus, getCenter as _getCenter };
