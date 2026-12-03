// Keyboard input: keydown/keyup, double-tap dash, menu routing.
// ctx = engine callbacks the handlers need.
import { calcDashVelocity } from "../game/physics.js";

export function bindKeyboard(state, settings, ctx) {
    const { player, enemy } = ctx.fighters;

    document.addEventListener("keydown", function (event) {
        const key = event.key.toLowerCase();
        const code = event.code;

        if (code === "F1" || key === "f1") {
            event.preventDefault();
            state.showHitboxes = !state.showHitboxes;
            return;
        }

        const navLayer = ctx.activeNavLayer();
        if (navLayer) {
            if (navLayer.el() === ctx.pauseMenu && key === "p") {
                event.preventDefault();
                ctx.togglePause();
                return;
            }
            let dir = null;
            if (code === "ArrowLeft") dir = "left";
            else if (code === "ArrowRight") dir = "right";
            else if (code === "ArrowUp") dir = "up";
            else if (code === "ArrowDown") dir = "down";
            else if (key === "enter" || key === " ") dir = "confirm";
            else if (key === "escape") dir = "back";

            if (dir) {
                event.preventDefault();
                ctx.handleMenuInput(dir);
                return;
            }
            return;
        }

        if (state.inMainMenu) return;

        if (key === "p" || key === "escape") {
            event.preventDefault();
            if (state.gameRunning && !state.isCountingDown) {
                ctx.togglePause();
            }
            return;
        }

        if (state.isPaused || state.isCountingDown) return;

        // Dash via double tap
        const now = Date.now();
        if (key === "a" || key === "d") {
            const last = state.tapTracker.p1;
            if (last.key === key && (now - last.time) < 260 && player.y <= 0 && player.isHitstun <= 0 && !player.isBlocking) {
                const dir = key === "a" ? -1 : 1;
                player.velocityX = calcDashVelocity(key, player.speed);
                player.facing = dir;
                ctx.playSound('jump');
                ctx.spawnDust(player.x + player.width / 2, ctx.arenaHeight() - ctx.groundHeight);
                state.tapTracker.p1 = { key: null, time: 0 };
            } else {
                state.tapTracker.p1 = { key, time: now };
            }
        } else if (state.gameMode === "2P" && (code === "ArrowLeft" || code === "ArrowRight")) {
            const k = code === "ArrowLeft" ? "arrowleft" : "arrowright";
            const last = state.tapTracker.p2;
            if (last.key === k && (now - last.time) < 260 && enemy.y <= 0 && enemy.isHitstun <= 0 && !enemy.isBlocking) {
                const dir = k === "arrowleft" ? -1 : 1;
                enemy.velocityX = calcDashVelocity(k, enemy.speed);
                enemy.facing = dir;
                ctx.playSound('jump');
                ctx.spawnDust(enemy.x + enemy.width / 2, ctx.arenaHeight() - ctx.groundHeight);
                state.tapTracker.p2 = { key: null, time: 0 };
            } else {
                state.tapTracker.p2 = { key: k, time: now };
            }
        }

        if (key === "0" || code === "Numpad0") {
            state.keys["0"] = true;
        } else if (key === "1" || code === "Numpad1") {
            state.keys["1"] = true;
        } else if (code === "ArrowLeft") {
            state.keys["arrowleft"] = true;
        } else if (code === "ArrowRight") {
            state.keys["arrowright"] = true;
        } else if (code === "ArrowUp") {
            state.keys["arrowup"] = true;
        } else if (code === "ArrowDown") {
            state.keys["arrowdown"] = true;
        } else {
            state.keys[key] = true;
        }

        if (key === "r") {
            ctx.restartGame();
        }
    });

    document.addEventListener("keyup", function (event) {
        if (state.inMainMenu || state.isPaused || state.isCountingDown) return;
        const key = event.key.toLowerCase();
        const code = event.code;

        if (key === "0" || code === "Numpad0") {
            state.keys["0"] = false;
        } else if (key === "1" || code === "Numpad1") {
            state.keys["1"] = false;
        } else if (code === "ArrowLeft") {
            state.keys["arrowleft"] = false;
        } else if (code === "ArrowRight") {
            state.keys["arrowright"] = false;
        } else if (code === "ArrowUp") {
            state.keys["arrowup"] = false;
        } else if (code === "ArrowDown") {
            state.keys["arrowdown"] = false;
        } else {
            state.keys[key] = false;
        }
    });
}
