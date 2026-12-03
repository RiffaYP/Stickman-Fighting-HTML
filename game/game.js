// Game engine entry. Ports the original script.js body into an init function.
// All mutable globals live on `state`; cross-module calls go through `api`.
import { state, sanitizePrefs } from "./state.js";
import {
    groundHeight, gravity, fallGravity, terminalVelocity, airDrag,
    limitPosition, integrateMovement, isMatchWon, isGuardCrushed
} from "./physics.js";
import {
    initAudio, playSound as synth, playCountdownSound as synthCountdown,
    playCountdownFinalSound as synthCountdownFinal, setMasterGain, startBgm
} from "./audio.js";
import { CHARACTER_CLASSES, applyClassStats } from "../fighters/classes.js";
import { STAGES } from "../fighters/stages.js";
import { player, enemy } from "../fighters/fighter.js";
import { pollGamepads, getGamepadInput, pollGamepadMenu } from "../input/gamepad.js";
import {
    navApi, activeNavLayer as navActiveLayer, refreshNav as navRefreshNav,
    resetNavFocus as navResetNavFocus, setKbdFocus as navSetKbdFocus,
    handleMenuInput as navHandleMenuInput
} from "../input/navigation.js";
import { initTouchControls as touchInit } from "../input/touch.js";
import { bindKeyboard } from "../input/keyboard.js";
import { Particle, DamageNumber, spawnSparks, spawnDust, spawnImpactDust } from "../render/particles.js";
import { renderFighterPreview } from "../render/preview.js";
import { drawFighter } from "../render/fighter.js";
import { drawBackground } from "../render/background.js";
import { updateProjectiles, drawProjectiles } from "../render/projectiles.js";
import { updateSwordTrail, drawSwordTrail } from "../render/trail.js";
import { drawDebugHitboxes } from "../render/debug.js";
import { updateEnemyAI } from "../ai/enemy.js";

export function initGame(gameCtx) {
    state.gameCtx = gameCtx;
    state.ctx = gameCtx;

    // ---------- DOM refs ----------
    const arena = document.getElementById("arena");
    const gameCanvas = document.getElementById("gameCanvas");

    const playerHealthElement = document.getElementById("playerHealth");
    const enemyHealthElement = document.getElementById("enemyHealth");
    const playerExElement = document.getElementById("playerEx");
    const enemyExElement = document.getElementById("enemyEx");
    const playerClassNameElement = document.getElementById("playerClassName");
    const enemyClassNameElement = document.getElementById("enemyClassName");
    const playerRoundsContainer = document.getElementById("playerRounds");
    const enemyRoundsContainer = document.getElementById("enemyRounds");
    const timerDisplay = document.getElementById("timerDisplay");
    const statusBanner = document.getElementById("statusBanner");

    function setStatus(message, duration = 1600) {
        if (!statusBanner) return;
        statusBanner.textContent = message;
        statusBanner.classList.remove("hidden");
        statusBanner.classList.remove("status-banner-show");
        void statusBanner.offsetWidth;
        statusBanner.classList.add("status-banner-show");
        if (state.statusBannerTimeout) clearTimeout(state.statusBannerTimeout);
        if (duration > 0) {
            state.statusBannerTimeout = setTimeout(() => {
                statusBanner.classList.add("hidden");
            }, duration);
        }
    }
    function clearStatus() {
        if (state.statusBannerTimeout) clearTimeout(state.statusBannerTimeout);
        state.statusBannerTimeout = null;
        if (statusBanner) statusBanner.classList.add("hidden");
    }

    const mainMenu = document.getElementById("mainMenu");
    const btnStart1P = document.getElementById("btnStart1P");
    const btnStart2P = document.getElementById("btnStart2P");
    const charSelectTitle = document.getElementById("charSelectTitle");
    const charSelectSubtitle = document.getElementById("charSelectSubtitle");
    const btnHowToPlay = document.getElementById("btnHowToPlay");
    const howToPlayModal = document.getElementById("howToPlayModal");
    const btnCloseModal = document.getElementById("btnCloseModal");
    const pauseMenu = document.getElementById("pauseMenu");
    const btnResume = document.getElementById("btnResume");
    const btnRestart = document.getElementById("btnRestart");
    const btnMainMenu = document.getElementById("btnMainMenu");
    const btnPause = document.getElementById("btnPause");

    const charSelectMenu = document.getElementById("charSelectMenu");
    const btnBackToMenu = document.getElementById("btnBackToMenu");

    const countdownOverlay = document.getElementById("countdownOverlay");
    const countdownText = document.getElementById("countdownText");
    const gameOverMenu = document.getElementById("gameOverMenu");
    const gameOverTitle = document.getElementById("gameOverTitle");
    const gameOverResult = document.getElementById("gameOverResult");
    const btnGameOverRestart = document.getElementById("btnGameOverRestart");
    const btnGameOverMainMenu = document.getElementById("btnGameOverMainMenu");

    const settingsModal = document.getElementById("settingsModal");
    const btnSettings = document.getElementById("btnSettings");
    const btnPauseSettings = document.getElementById("btnPauseSettings");
    const btnCloseSettings = document.getElementById("btnCloseSettings");
    const settingVolume = document.getElementById("settingVolume");
    const settingMute = document.getElementById("settingMute");
    const settingBgm = document.getElementById("settingBgm");
    const settingShake = document.getElementById("settingShake");
    const settingRoundTime = document.getElementById("settingRoundTime");
    const settingDifficulty = document.getElementById("settingDifficulty");
    const btnChangeChar = document.getElementById("btnChangeChar");

    // ---------- Settings ----------
    const SETTINGS_KEY = "neonFighter.settings";
    const DEFAULT_SETTINGS = { volume: 0.8, muted: false, bgm: true, screenShake: true, roundTime: 99, difficulty: "easy" };
    function loadSettings() {
        try {
            const raw = localStorage.getItem(SETTINGS_KEY);
            if (!raw) return { ...DEFAULT_SETTINGS };
            return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
        } catch (e) {
            return { ...DEFAULT_SETTINGS };
        }
    }
    const settings = loadSettings();  // ponytail: never reassigned; mutate fields in place
    function saveSettings() {
        try {
            localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
        } catch (e) { /* storage unavailable (private mode) — settings stay in memory */ }
    }
    function applySettings() {
        setMasterGain(settings);
    }

    // ---------- Last-selected character & stage (persisted) ----------
    const PREFS_KEY = "neonFighter.prefs";
    function loadPrefs() {
        try {
            const raw = localStorage.getItem(PREFS_KEY);
            if (!raw) return;
            const prefs = sanitizePrefs(JSON.parse(raw), CHARACTER_CLASSES, STAGES);
            state.selectedPlayerClass = prefs.playerClass;
            state.selectedEnemyClass = prefs.enemyClass;
            state.selectedStage = prefs.stage;
        } catch (e) { /* ponytail: storage unavailable or corrupt JSON — defaults hold */ }
    }
    function savePrefs() {
        try {
            localStorage.setItem(PREFS_KEY, JSON.stringify({
                playerClass: state.selectedPlayerClass,
                enemyClass: state.selectedEnemyClass,
                stage: state.selectedStage
            }));
        } catch (e) { /* storage unavailable (private mode) */ }
    }
    function syncSelectionHighlights() {
        const activeClass = state.selectingPlayer === 2 ? state.selectedEnemyClass : state.selectedPlayerClass;
        document.querySelectorAll(".char-card").forEach(card => {
            card.classList.toggle("selected", card.dataset.class === activeClass);
        });
        document.querySelectorAll(".stage-card").forEach(card => {
            card.classList.toggle("selected", card.dataset.stage === state.selectedStage);
        });
    }

    // ---------- Audio (thin wrappers threading settings) ----------
    const playSound = (type) => synth(type, settings);
    const playCountdownSound = () => synthCountdown();
    const playCountdownFinalSound = () => synthCountdownFinal();

    initAudio();

    // ---------- Navigation wiring ----------
    // NAV_LAYERS resolves the DOM overlays; navigation.js holds the focus logic.
    const NAV_LAYERS = [
        { el: () => howToPlayModal, selector: "#howToPlayModal button" },
        { el: () => settingsModal, selector: "#settingsModal button, #settingsModal input, #settingsModal select" },
        { el: () => gameOverMenu, selector: "#gameOverMenu button" },
        { el: () => pauseMenu, selector: "#pauseMenu button" },
        { el: () => charSelectMenu, selector: "#charSelectMenu .char-card, #charSelectMenu .stage-card, #btnBackToMenu" },
        { el: () => mainMenu, selector: "#mainMenu button" },
    ];
    navApi.layers = NAV_LAYERS;
    navApi.settingsModal = settingsModal;
    navApi.howToPlayModal = howToPlayModal;
    navApi.pauseMenu = pauseMenu;
    navApi.charSelectMenu = charSelectMenu;
    navApi.gameOverMenu = gameOverMenu;
    navApi.btnCloseSettings = btnCloseSettings;
    navApi.btnCloseModal = btnCloseModal;
    navApi.btnResume = btnResume;
    navApi.btnBackToMenu = btnBackToMenu;
    navApi.btnGameOverMainMenu = btnGameOverMainMenu;

    const activeNavLayer = navActiveLayer;
    const refreshNav = navRefreshNav;
    const resetNavFocus = navResetNavFocus;
    const setKbdFocus = navSetKbdFocus;
    const handleMenuInput = navHandleMenuInput;

    // ---------- Preview canvases ----------
    function initPreviews() {
        if (state.previewCanvases.length) return;
        document.querySelectorAll(".char-preview-canvas").forEach(canvas => {
            const className = canvas.dataset.class;
            const pctx = canvas.getContext("2d");
            const dpr = window.devicePixelRatio || 1;
            const w = 90, h = 130;
            canvas.width = w * dpr;
            canvas.height = h * dpr;
            pctx.scale(dpr, dpr);
            const dummy = {};
            applyClassStats(dummy, className);
            state.previewCanvases.push({ ctx: pctx, char: dummy, w, h });
        });
    }
    function stopPreviews() {
        if (state.previewAnimRAF) {
            cancelAnimationFrame(state.previewAnimRAF);
            state.previewAnimRAF = null;
        }
    }
    function startPreviews() {
        if (!state.previewCanvases.length || state.previewAnimRAF) return;
        let t = 0;
        function loop() {
            t += 0.06;
            state.previewCanvases.forEach(p => {
                renderFighterPreview(state, p.ctx, p.char, t, drawFighter);
            });
            state.previewAnimRAF = requestAnimationFrame(loop);
        }
        loop();
    }
    function showCharSelect() {
        charSelectMenu.classList.remove("hidden");
        syncSelectionHighlights();
        initPreviews();
        startPreviews();
    }
    function hideCharSelect() {
        charSelectMenu.classList.add("hidden");
        stopPreviews();
    }

    // ---------- Timeouts ----------
    function scheduleTimeout(fn, delay) {
        const id = setTimeout(() => {
            const idx = state.activeTimeouts.indexOf(id);
            if (idx !== -1) state.activeTimeouts.splice(idx, 1);
            fn();
        }, delay);
        state.activeTimeouts.push(id);
        return id;
    }
    function clearAllTimeouts() {
        state.activeTimeouts.forEach(id => clearTimeout(id));
        state.activeTimeouts = [];
    }

    // ---------- Canvas ----------
    function resizeCanvas() {
        const rect = arena.getBoundingClientRect();
        state.arenaWidth = rect.width || 950;
        state.arenaHeight = rect.height || 450;

        const dpr = window.devicePixelRatio || 1;
        gameCanvas.width = state.arenaWidth * dpr;
        gameCanvas.height = state.arenaHeight * dpr;

        gameCtx.resetTransform();
        gameCtx.scale(dpr, dpr);
    }
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    function clearKeys() {
        for (const key in state.keys) {
            state.keys[key] = false;
        }
    }

    // ---------- Pause ----------
    function togglePause() {
        state.isPaused = !state.isPaused;
        if (state.isPaused) {
            pauseMenu.classList.remove("hidden");
            clearKeys();
            refreshNav();
        } else {
            pauseMenu.classList.add("hidden");
            setKbdFocus(null);
        }
    }

    // ---------- Round dots ----------
    function updateRoundDots() {
        if (playerRoundsContainer) {
            const pDots = playerRoundsContainer.querySelectorAll(".round-dot");
            pDots.forEach((dot, idx) => {
                dot.classList.toggle("won", idx < state.playerRoundsWon);
            });
        }
        if (enemyRoundsContainer) {
            const eDots = enemyRoundsContainer.querySelectorAll(".round-dot");
            eDots.forEach((dot, idx) => {
                dot.classList.toggle("won", idx < state.enemyRoundsWon);
            });
        }
    }

    // ---------- Countdown ----------
    function startCountdown(callback, roundTitle) {
        state.isCountingDown = true;
        clearKeys();
        countdownOverlay.classList.remove("hidden");

        let count = 3;
        function runNumbers() {
            if (count > 0) {
                countdownText.textContent = count;
                playCountdownSound();
                countdownText.style.animation = 'none';
                countdownText.offsetHeight;
                countdownText.style.animation = null;
                count--;
                scheduleTimeout(runNumbers, 850);
            } else {
                countdownText.textContent = "MULAI!";
                playCountdownFinalSound();
                countdownText.style.animation = 'none';
                countdownText.offsetHeight;
                countdownText.style.animation = null;
                scheduleTimeout(() => {
                    countdownOverlay.classList.add("hidden");
                    state.isCountingDown = false;
                    if (callback) callback();
                }, 600);
            }
        }

        if (roundTitle) {
            countdownText.textContent = roundTitle;
            playCountdownSound();
            scheduleTimeout(runNumbers, 900);
        } else {
            runNumbers();
        }
    }

    // ---------- Hitstun / movement physics ----------
    function handleHitstunPhysics(char) {
        if (char.isHitstun <= 0 && !char.isJuggling) return false;
        char.isHitstun = Math.max(0, char.isHitstun - 1);
        char.isBlocking = false;
        char.isMoving = false;

        const wasInAir = char.y > 0;
        char.velocityX *= airDrag;
        char.x += char.velocityX;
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
                spawnImpactDust(state, char.x + char.width / 2, state.arenaHeight - groundHeight, char.color);
            }
        }
        limitPosition(char, state.arenaWidth);
        return true;
    }

    function applyMovementPhysics(char) {
        integrateMovement(char, {
            arenaWidth: state.arenaWidth,
            onLand: (c) => spawnImpactDust(state, c.x + c.width / 2, state.arenaHeight - groundHeight, c.color)
        });
    }

    function triggerGuardCrush(char) {
        char.isBlocking = false;
        char.blockHoldTime = 0;
        char.isHitstun = 75;
        char.hitTimer = 25;
        playSound('hit');
        const sparkX = char.x + char.width / 2;
        const sparkY = (state.arenaHeight - groundHeight) - char.y - char.height / 2;
        spawnSparks(state, sparkX, sparkY, "#ef4444");
        spawnImpactDust(state, sparkX, sparkY, "#ef4444");
        state.screenShake = 16;
        state.damageNumbers.push(new DamageNumber(sparkX, sparkY - 30, "CRUSH!", true));
        setStatus("GUARD CRUSH!", 1200);
    }

    // ---------- Player movement ----------
    function updatePlayerMovement() {
        if (!state.gameRunning) return;

        player.ex = Math.min(100, player.ex + 0.05);
        if (handleHitstunPhysics(player)) return;

        player.isMoving = false;
        const isGrounded = player.y <= 0;

        if (state.keys["s"] && isGrounded) {
            player.isBlocking = true;
            player.blockHoldTime = (player.blockHoldTime || 0) + 1;
            if (isGuardCrushed(player.blockHoldTime)) {
                triggerGuardCrush(player);
            }
        } else {
            player.isBlocking = false;
            player.blockHoldTime = Math.max(0, (player.blockHoldTime || 0) - 2);

            if (isGrounded) {
                if (state.keys["a"]) {
                    player.velocityX -= player.speed * 0.22;
                    player.facing = -1;
                    player.isMoving = true;
                    if (Math.random() < 0.2) spawnDust(state, player.x + player.width / 2, state.arenaHeight - groundHeight);
                }
                if (state.keys["d"]) {
                    player.velocityX += player.speed * 0.22;
                    player.facing = 1;
                    player.isMoving = true;
                    if (Math.random() < 0.2) spawnDust(state, player.x + player.width / 2, state.arenaHeight - groundHeight);
                }
                if (state.keys["w"] && !player.isJumping) {
                    player.velocityY = player.jumpPower;
                    player.isJumping = true;
                    playSound('jump');
                    spawnDust(state, player.x + player.width / 2, state.arenaHeight - groundHeight);
                }
            } else {
                if (state.keys["a"]) {
                    player.velocityX -= player.speed * 0.08;
                    player.facing = -1;
                }
                if (state.keys["d"]) {
                    player.velocityX += player.speed * 0.08;
                    player.facing = 1;
                }
            }
        }

        applyMovementPhysics(player);

        if (state.keys["j"]) {
            playerAttack();
            state.keys["j"] = false;
        }
        if (state.keys["k"]) {
            playerShoot();
            state.keys["k"] = false;
        }
    }

    // ---------- Enemy (2P) movement ----------
    function updateEnemyPlayerMovement() {
        if (!state.gameRunning) return;

        enemy.ex = Math.min(100, enemy.ex + 0.05);
        if (handleHitstunPhysics(enemy)) return;

        enemy.isMoving = false;
        const isGrounded = enemy.y <= 0;

        if (state.keys["arrowdown"] && isGrounded) {
            enemy.isBlocking = true;
            enemy.blockHoldTime = (enemy.blockHoldTime || 0) + 1;
            if (isGuardCrushed(enemy.blockHoldTime)) {
                triggerGuardCrush(enemy);
            }
        } else {
            enemy.isBlocking = false;
            enemy.blockHoldTime = Math.max(0, (enemy.blockHoldTime || 0) - 2);

            if (isGrounded) {
                if (state.keys["arrowleft"]) {
                    enemy.velocityX -= enemy.speed * 0.22;
                    enemy.facing = -1;
                    enemy.isMoving = true;
                    if (Math.random() < 0.2) spawnDust(state, enemy.x + enemy.width / 2, state.arenaHeight - groundHeight);
                }
                if (state.keys["arrowright"]) {
                    enemy.velocityX += enemy.speed * 0.22;
                    enemy.facing = 1;
                    enemy.isMoving = true;
                    if (Math.random() < 0.2) spawnDust(state, enemy.x + enemy.width / 2, state.arenaHeight - groundHeight);
                }
                if (state.keys["arrowup"] && !enemy.isJumping) {
                    enemy.velocityY = enemy.jumpPower;
                    enemy.isJumping = true;
                    playSound('jump');
                    spawnDust(state, enemy.x + enemy.width / 2, state.arenaHeight - groundHeight);
                }
            } else {
                if (state.keys["arrowleft"]) {
                    enemy.velocityX -= enemy.speed * 0.08;
                    enemy.facing = -1;
                }
                if (state.keys["arrowright"]) {
                    enemy.velocityX += enemy.speed * 0.08;
                    enemy.facing = 1;
                }
            }
        }

        applyMovementPhysics(enemy);

        if (state.keys["0"]) {
            enemyAttack();
            state.keys["0"] = false;
        }
        if (state.keys["1"]) {
            enemyShoot();
            state.keys["1"] = false;
        }
    }

    // ---------- Helpers ----------
    function getDistance(char1, char2) {
        const center1 = char1.x + char1.width / 2;
        const center2 = char2.x + char2.width / 2;
        return Math.abs(center1 - center2);
    }
    function isTargetInFront(attacker, target) {
        if (attacker.facing === 1) {
            return target.x > attacker.x;
        } else {
            return target.x < attacker.x;
        }
    }

    // ---------- Attacks ----------
    function playerAttack() {
        if (!state.gameRunning) return;
        if (player.attackCooldown) return;
        if (player.isBlocking || player.isShooting) return;

        player.isAttacking = true;
        player.attackCooldown = true;
        player.attackStartTime = Date.now();

        playSound('slash');
        spawnDust(state, player.x + player.width / 2, state.arenaHeight - groundHeight);

        const distance = getDistance(player, enemy);
        const enemyIsInFront = isTargetInFront(player, enemy);

        if (distance < (player.bladeLength + 70) && enemyIsInFront) {
            if (enemy.isBlocking && enemy.facing === -player.facing) {
                enemy.hp -= 1;
                enemy.hp = Math.max(enemy.hp, 0);
                enemy.ex = Math.min(100, enemy.ex + 10);
                enemy.velocityX += player.facing * 8 / (enemy.knockbackResistance || 1);
                playSound('block');
                const sparkX = enemy.x + (enemy.width / 2) - player.facing * 20;
                const sparkY = (state.arenaHeight - groundHeight) - enemy.y - enemy.height / 2;
                spawnSparks(state, sparkX, sparkY, "#facc15");
                spawnImpactDust(state, sparkX, sparkY, "#facc15");
            } else {
                enemy.hp -= player.damage;
                enemy.hp = Math.max(enemy.hp, 0);
                enemy.hitTimer = 12;

                const kbResist = enemy.knockbackResistance || 1;
                const baseKnockbackX = 8 / kbResist;
                const baseKnockbackY = 10 / kbResist;

                const wasGrounded = enemy.y <= 0;
                const isJuggle = enemy.isJuggling || (!wasGrounded && enemy.juggleCount < 3);

                if (isJuggle || !wasGrounded) {
                    enemy.isJuggling = true;
                    enemy.juggleCount++;
                    enemy.velocityY = baseKnockbackY * (1.2 - enemy.juggleCount * 0.15);
                    enemy.velocityX += player.facing * baseKnockbackX * 0.8;
                    enemy.isHitstun = 18 + enemy.juggleCount * 3;
                    state.hitStopFrames = 8;
                    state.screenShake = 10;
                } else {
                    enemy.velocityX += player.facing * baseKnockbackX * 1.5;
                    enemy.velocityY = baseKnockbackY * 0.6;
                    enemy.isHitstun = 16;
                    state.hitStopFrames = 6;
                    state.screenShake = 8;
                    enemy.isJuggling = true;
                    enemy.juggleCount = 1;
                }

                player.ex = Math.min(100, player.ex + 15);
                enemy.ex = Math.min(100, enemy.ex + 6);

                playSound('hit');

                const dmgX = enemy.x + enemy.width / 2;
                const dmgY = (state.arenaHeight - groundHeight) - enemy.y - enemy.height / 2;
                const isCrit = enemy.isJuggling;
                state.damageNumbers.push(new DamageNumber(dmgX, dmgY, Math.round(player.damage), isCrit));

                const sparkX = enemy.x + enemy.width / 2;
                const sparkY = (state.arenaHeight - groundHeight) - enemy.y - enemy.height / 2;
                spawnSparks(state, sparkX, sparkY, enemy.lightColor);
                spawnImpactDust(state, sparkX, sparkY, enemy.lightColor);
            }

            updateHealthBars();
            checkWinner();
        }

        scheduleTimeout(() => { player.isAttacking = false; }, 180);
        scheduleTimeout(() => { player.attackCooldown = false; }, 450);
    }

    function enemyAttack() {
        if (!state.gameRunning) return;
        if (enemy.attackCooldown) return;
        if (enemy.isBlocking || enemy.isShooting) return;

        enemy.isAttacking = true;
        enemy.attackCooldown = true;
        enemy.attackStartTime = Date.now();

        playSound('slash');
        spawnDust(state, enemy.x + enemy.width / 2, state.arenaHeight - groundHeight);

        const distance = getDistance(enemy, player);
        const playerIsInFront = isTargetInFront(enemy, player);

        if (distance < (enemy.bladeLength + 70) && playerIsInFront) {
            if (player.isBlocking && player.facing === -enemy.facing) {
                player.hp -= 1;
                player.hp = Math.max(player.hp, 0);
                player.ex = Math.min(100, player.ex + 10);
                player.velocityX += enemy.facing * 8 / (player.knockbackResistance || 1);
                playSound('block');
                const sparkX = player.x + (player.width / 2) - enemy.facing * 20;
                const sparkY = (state.arenaHeight - groundHeight) - player.y - player.height / 2;
                spawnSparks(state, sparkX, sparkY, "#facc15");
                spawnImpactDust(state, sparkX, sparkY, "#facc15");
            } else {
                player.hp -= enemy.damage;
                player.hp = Math.max(player.hp, 0);
                player.hitTimer = 12;

                const kbResist = player.knockbackResistance || 1;
                const baseKnockbackX = 8 / kbResist;
                const baseKnockbackY = 10 / kbResist;

                const wasGrounded = player.y <= 0;
                const isJuggle = player.isJuggling || (!wasGrounded && player.juggleCount < 3);

                if (isJuggle || !wasGrounded) {
                    player.isJuggling = true;
                    player.juggleCount++;
                    player.velocityY = baseKnockbackY * (1.2 - player.juggleCount * 0.15);
                    player.velocityX += enemy.facing * baseKnockbackX * 0.8;
                    player.isHitstun = 18 + player.juggleCount * 3;
                    state.hitStopFrames = 8;
                    state.screenShake = 10;
                } else {
                    player.velocityX += enemy.facing * baseKnockbackX * 1.5;
                    player.velocityY = baseKnockbackY * 0.6;
                    player.isHitstun = 16;
                    state.hitStopFrames = 6;
                    state.screenShake = 8;
                    player.isJuggling = true;
                    player.juggleCount = 1;
                }

                enemy.ex = Math.min(100, enemy.ex + 15);
                player.ex = Math.min(100, player.ex + 6);

                playSound('hit');

                const dmgX = player.x + player.width / 2;
                const dmgY = (state.arenaHeight - groundHeight) - player.y - player.height / 2;
                const isCrit = player.isJuggling;
                state.damageNumbers.push(new DamageNumber(dmgX, dmgY, Math.round(enemy.damage), isCrit));

                const sparkX = player.x + player.width / 2;
                const sparkY = (state.arenaHeight - groundHeight) - player.y - player.height / 2;
                spawnSparks(state, sparkX, sparkY, player.lightColor);
                spawnImpactDust(state, sparkX, sparkY, player.lightColor);
            }

            updateHealthBars();
            checkWinner();
        }

        const duration = state.gameMode === "2P" ? 180 : 200;
        const cooldown = state.gameMode === "2P" ? 450 : 900;

        scheduleTimeout(() => { enemy.isAttacking = false; }, duration);
        scheduleTimeout(() => { enemy.attackCooldown = false; }, cooldown);
    }

    // ---------- EX skills ----------
    function executeExSkill(user, target) {
        if (!state.gameRunning || state.roundOver) return;
        if (user.ex < 30) return;
        if (user.isBlocking || user.isAttacking || user.attackCooldown || user.isShooting || user.isHitstun > 0) return;

        user.isShooting = true;
        user.ex -= 30;
        updateHealthBars();

        const wType = user.weaponType;
        const myEpoch = state.roundEpoch;
        const stillValid = () => state.gameRunning && !state.roundOver && myEpoch === state.roundEpoch;

        if (wType === "saber") {
            playSound('projectile');
            spawnDust(state, user.x + user.width / 2, state.arenaHeight - groundHeight);
            const pX = user.x + (user.facing === 1 ? user.width + 10 : -20);
            const pY = (state.arenaHeight - groundHeight) - user.y - user.height * 0.65;
            state.projectiles.push({
                x: pX, y: pY, vx: user.facing * 13, radius: 18,
                owner: user, color: user.lightColor, shadowColor: user.shadowColor,
                damage: 18, type: "wave"
            });
        } else if (wType === "greatsword") {
            playSound('slash');
            state.screenShake = 12;
            spawnImpactDust(state, user.x + user.width / 2, state.arenaHeight - groundHeight, user.lightColor);
            const pX = user.x + (user.facing === 1 ? user.width + 10 : -30);
            const groundY = state.arenaHeight - groundHeight;
            state.projectiles.push({
                x: pX, y: groundY - 25, vx: user.facing * 7.5, radius: 24,
                owner: user, color: user.lightColor, shadowColor: user.shadowColor,
                damage: 22, type: "shockwave"
            });
        } else if (wType === "daggers") {
            playSound('slash');
            spawnSparks(state, user.x + user.width / 2, (state.arenaHeight - groundHeight) - 50, user.color);
            user.x = target.x - user.facing * 65;
            limitPosition(user, state.arenaWidth);
            user.facing = target.x >= user.x ? 1 : -1;
            spawnSparks(state, user.x + user.width / 2, (state.arenaHeight - groundHeight) - 50, user.lightColor);

            target.hp = Math.max(0, target.hp - 18);
            target.hitTimer = 16;
            target.isHitstun = 28;
            state.screenShake = 10;
            playSound('hit');
            const dmgX = target.x + target.width / 2;
            const dmgY = (state.arenaHeight - groundHeight) - target.height * 0.6;
            state.damageNumbers.push(new DamageNumber(dmgX, dmgY, 18, true));
            spawnImpactDust(state, dmgX, state.arenaHeight - groundHeight, user.lightColor);
            updateHealthBars();
            checkWinner();
        } else if (wType === "staff") {
            spawnDust(state, user.x + user.width / 2, state.arenaHeight - groundHeight);
            for (let b = 0; b < 3; b++) {
                scheduleTimeout(() => {
                    if (!stillValid()) return;
                    const pX = user.x + (user.facing === 1 ? user.width + 10 : -20);
                    const pY = (state.arenaHeight - groundHeight) - user.y - user.height * (0.45 + (b - 1) * 0.18);
                    state.projectiles.push({
                        x: pX, y: pY, vx: user.facing * 10, radius: 10,
                        owner: user, color: user.lightColor, shadowColor: user.shadowColor,
                        damage: 8, type: "orb"
                    });
                    playSound('projectile');
                }, b * 100);
            }
        } else if (wType === "gauntlets") {
            playSound('jump');
            user.velocityX = user.facing * 15;
            state.screenShake = 8;
            spawnDust(state, user.x + user.width / 2, state.arenaHeight - groundHeight);

            scheduleTimeout(() => {
                if (!stillValid()) return;
                const dist = getDistance(user, target);
                if (dist < 100) {
                    target.hp = Math.max(0, target.hp - 24);
                    target.isHitstun = 35;
                    target.hitTimer = 18;
                    target.y = 0;
                    target.velocityY = 0;
                    target.velocityX = user.facing * 8;
                    playSound('hit');
                    state.screenShake = 18;
                    const dmgX = target.x + target.width / 2;
                    state.damageNumbers.push(new DamageNumber(dmgX, (state.arenaHeight - groundHeight) - 60, 24, true));
                    spawnImpactDust(state, dmgX, state.arenaHeight - groundHeight, user.lightColor);
                    updateHealthBars();
                    checkWinner();
                }
            }, 120);
        } else if (wType === "claws") {
            playSound('slash');
            user.velocityX = user.facing * 18;
            spawnImpactDust(state, user.x + user.width / 2, state.arenaHeight - groundHeight, user.lightColor);

            scheduleTimeout(() => {
                if (!stillValid()) return;
                const dist = getDistance(user, target);
                if (dist < 110) {
                    target.hp = Math.max(0, target.hp - 20);
                    target.hitTimer = 18;
                    target.isHitstun = 24;
                    target.isJuggling = true;
                    target.juggleCount = 1;
                    target.velocityY = 11;
                    target.velocityX = user.facing * 4;
                    playSound('hit');
                    state.screenShake = 12;
                    const dmgX = target.x + target.width / 2;
                    state.damageNumbers.push(new DamageNumber(dmgX, (state.arenaHeight - groundHeight) - 60, 20, true));
                    spawnSparks(state, dmgX, (state.arenaHeight - groundHeight) - 50, user.lightColor);
                    updateHealthBars();
                    checkWinner();
                }
            }, 100);
        }

        scheduleTimeout(() => {
            if (!stillValid()) return;
            user.isShooting = false;
        }, 260);
    }

    function playerShoot() { executeExSkill(player, enemy); }
    function enemyShoot() { executeExSkill(enemy, player); }

    // ---------- Health bars ----------
    function updateHealthBars() {
        player.targetHp = player.hp;
        enemy.targetHp = enemy.hp;

        const pMaxHp = CHARACTER_CLASSES[player.className].maxHp;
        const eMaxHp = CHARACTER_CLASSES[enemy.className].maxHp;

        if (!player.displayHp) player.displayHp = player.hp;
        if (!enemy.displayHp) enemy.displayHp = enemy.hp;

        if (player.hp <= 0) player.displayHp = 0;
        if (enemy.hp <= 0) enemy.displayHp = 0;
        else {
            player.displayHp += (player.targetHp - player.displayHp) * 0.15;
            enemy.displayHp += (enemy.targetHp - enemy.displayHp) * 0.15;
        }

        const pHPPercent = Math.max(0, (player.displayHp / pMaxHp) * 100);
        const eHPPercent = Math.max(0, (enemy.displayHp / eMaxHp) * 100);

        playerHealthElement.style.width = pHPPercent + "%";
        enemyHealthElement.style.width = eHPPercent + "%";

        if (pHPPercent < 25) {
            playerHealthElement.style.boxShadow = "0 0 15px rgba(239, 68, 68, 0.8)";
            playerHealthElement.style.animation = "hpPulse 0.5s infinite";
        } else {
            playerHealthElement.style.boxShadow = "0 0 12px rgba(34, 197, 94, 0.5)";
            playerHealthElement.style.animation = "none";
        }
        if (eHPPercent < 25) {
            enemyHealthElement.style.boxShadow = "0 0 15px rgba(239, 68, 68, 0.8)";
            enemyHealthElement.style.animation = "hpPulse 0.5s infinite";
        } else {
            enemyHealthElement.style.boxShadow = "0 0 12px rgba(239, 68, 68, 0.5)";
            enemyHealthElement.style.animation = "none";
        }

        if (!player.displayEx) player.displayEx = player.ex;
        if (!enemy.displayEx) enemy.displayEx = enemy.ex;

        player.displayEx += (player.ex - player.displayEx) * 0.2;
        enemy.displayEx += (enemy.ex - enemy.displayEx) * 0.2;

        playerExElement.style.width = player.displayEx + "%";
        enemyExElement.style.width = enemy.displayEx + "%";

        if (player.displayEx >= 100) {
            playerExElement.style.boxShadow = "0 0 20px rgba(6, 182, 212, 1), 0 0 40px rgba(168, 85, 247, 0.5)";
        } else {
            playerExElement.style.boxShadow = "0 0 8px rgba(6, 182, 212, 0.6)";
        }
        if (enemy.displayEx >= 100) {
            enemyExElement.style.boxShadow = "0 0 20px rgba(249, 115, 22, 1), 0 0 40px rgba(168, 85, 247, 0.5)";
        } else {
            enemyExElement.style.boxShadow = "0 0 8px rgba(249, 115, 22, 0.6)";
        }

        playerClassNameElement.textContent = CHARACTER_CLASSES[player.className].name;
        enemyClassNameElement.textContent = CHARACTER_CLASSES[enemy.className].name;
    }

    // ---------- Game over ----------
    function showGameOver(message) {
        gameOverResult.textContent = message;
        if (message.includes("PLAYER")) {
            gameOverTitle.textContent = "VICTORY!";
            gameOverTitle.style.background = "linear-gradient(90deg, #60a5fa, #3b82f6, #2563eb)";
            gameOverTitle.style.webkitBackgroundClip = "text";
            gameOverTitle.style.webkitTextFillColor = "transparent";
            playSound('win');
            spawnVictoryBurst();
        } else {
            gameOverTitle.textContent = "DEFEAT";
            gameOverTitle.style.background = "linear-gradient(90deg, #ef4444, #dc2626, #b91c1c)";
            gameOverTitle.style.webkitBackgroundClip = "text";
            gameOverTitle.style.webkitTextFillColor = "transparent";
        }
        scheduleTimeout(() => {
            gameOverMenu.classList.remove("hidden");
            clearKeys();
            refreshNav();
        }, 1000);
    }

    function spawnVictoryBurst() {
        const centerX = state.arenaWidth / 2;
        const groundY = state.arenaHeight - groundHeight;
        for (let i = 0; i < 60; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 3 + Math.random() * 8;
            const vx = Math.cos(angle) * speed;
            const vy = Math.sin(angle) * speed - 4;
            const size = 3 + Math.random() * 5;
            const life = 40 + Math.random() * 40;
            const color = Math.random() < 0.5 ? "#facc15" : "#60a5fa";
            state.particles.push(new Particle(centerX, groundY, color, vx, vy, size, life));
        }
    }

    // ---------- Round flow ----------
    function handleRoundEnd() {
        const playerWon = state.koSlowMoTarget === enemy;
        state.koSlowMoTarget = null;

        if (playerWon) {
            state.playerRoundsWon++;
        } else {
            state.enemyRoundsWon++;
        }
        updateRoundDots();

        const winnerLabel = playerWon
            ? (state.gameMode === "1P" ? "PLAYER" : "PLAYER 1")
            : (state.gameMode === "1P" ? "ENEMY" : "PLAYER 2");

        if (isMatchWon(state.playerRoundsWon, state.enemyRoundsWon)) {
            const msg = `${winnerLabel} WINS MATCH!`;
            setStatus(msg, 0);
            showGameOver(msg);
        } else {
            const msg = `${winnerLabel} WINS ROUND ${state.currentRound}!`;
            setStatus(msg, 1500);
            scheduleTimeout(() => {
                startNextRound();
            }, 1500);
        }
    }

    function startNextRound() {
        state.currentRound++;
        state.roundEpoch++;
        clearAllTimeouts();

        player.hp = player.maxHp;
        player.targetHp = player.maxHp;
        player.displayHp = player.maxHp;
        player.ex = 0;
        player.displayEx = 0;
        enemy.hp = enemy.maxHp;
        enemy.targetHp = enemy.maxHp;
        enemy.displayHp = enemy.maxHp;
        enemy.ex = 0;
        enemy.displayEx = 0;

        player.x = 120;
        player.y = 0;
        player.velocityX = 0;
        player.velocityY = 0;
        player.facing = 1;
        player.isHitstun = 0;
        player.isJuggling = false;
        player.juggleCount = 0;
        player.isBlocking = false;
        player.blockHoldTime = 0;
        player.isAttacking = false;
        player.isShooting = false;
        player.isJumping = false;
        player.attackCooldown = false;
        player.hitTimer = 0;
        player.landingRecovery = 0;
        player.swordTrail = [];
        player.isMoving = false;

        enemy.x = state.arenaWidth - 160;
        enemy.y = 0;
        enemy.velocityX = 0;
        enemy.velocityY = 0;
        enemy.facing = -1;
        enemy.isHitstun = 0;
        enemy.isJuggling = false;
        enemy.juggleCount = 0;
        enemy.isBlocking = false;
        enemy.blockHoldTime = 0;
        enemy.isAttacking = false;
        enemy.isShooting = false;
        enemy.isJumping = false;
        enemy.attackCooldown = false;
        enemy.blockingTimer = 0;
        enemy.hitTimer = 0;
        enemy.landingRecovery = 0;
        enemy.swordTrail = [];
        enemy.isMoving = false;
        enemy.aiState = "chase";
        enemy.aiStateTimer = 0;

        state.projectiles = [];
        state.particles = [];
        state.damageNumbers = [];
        state.hitStopFrames = 0;
        state.screenShake = 0;
        state.roundOver = false;
        state.roundTimer = settings.roundTime;

        updateHealthBars();
        startRoundTimer();

        startCountdown(() => {
            state.gameRunning = true;
        }, `ROUND ${state.currentRound}`);
    }

    function updateTimerDisplay() {
        if (!timerDisplay) return;
        timerDisplay.textContent = state.roundTimer;
        timerDisplay.classList.toggle("timer-low", state.roundTimer <= 10);
    }

    function startRoundTimer() {
        if (state.roundTimerInterval) { clearInterval(state.roundTimerInterval); state.roundTimerInterval = null; }
        updateTimerDisplay();
        state.roundTimerInterval = setInterval(() => {
            if (state.gameRunning && !state.roundOver && !state.isPaused && !state.isCountingDown && state.roundTimer > 0) {
                state.roundTimer--;
                updateTimerDisplay();
                if (state.roundTimer <= 0) checkWinner();
            }
        }, 1000);
    }

    function checkWinner() {
        if (state.roundOver) return;
        if (enemy.hp <= 0) {
            state.gameRunning = false;
            state.roundOver = true;
            if (state.roundTimerInterval) { clearInterval(state.roundTimerInterval); state.roundTimerInterval = null; }
            state.koSlowMo = 80;
            state.koSlowMoTarget = enemy;
            state.screenShake = 20;
            state.hitStopFrames = 30;
        } else if (player.hp <= 0) {
            state.gameRunning = false;
            state.roundOver = true;
            if (state.roundTimerInterval) { clearInterval(state.roundTimerInterval); state.roundTimerInterval = null; }
            state.koSlowMo = 80;
            state.koSlowMoTarget = player;
            state.screenShake = 20;
            state.hitStopFrames = 30;
        } else if (state.roundTimer <= 0) {
            state.gameRunning = false;
            state.roundOver = true;
            if (state.roundTimerInterval) { clearInterval(state.roundTimerInterval); state.roundTimerInterval = null; }
            state.koSlowMoTarget = player.hp >= enemy.hp ? enemy : player;
            handleRoundEnd();
        }
    }

    // ---------- Render ----------
    function render() {
        const ctx = state.ctx;
        ctx.clearRect(0, 0, state.arenaWidth, state.arenaHeight);
        ctx.save();
        if (state.screenShake > 0) {
            if (settings.screenShake) {
                ctx.translate((Math.random() - 0.5) * state.screenShake, (Math.random() - 0.5) * state.screenShake);
            }
            state.screenShake *= 0.78;
            if (state.screenShake < 0.4) state.screenShake = 0;
        }

        drawBackground(state, STAGES, groundHeight);

        updateSwordTrail(state, player, groundHeight);
        updateSwordTrail(state, enemy, groundHeight);

        drawSwordTrail(state, player, true);
        drawSwordTrail(state, enemy, false);

        drawProjectiles(state);

        drawFighter(state, player, true, null, groundHeight);
        drawFighter(state, enemy, false, null, groundHeight);

        for (let i = state.particles.length - 1; i >= 0; i--) {
            state.particles[i].update();
            if (state.particles[i].life <= 0) {
                state.particles.splice(i, 1);
            } else {
                state.particles[i].draw(ctx);
            }
        }

        for (let i = state.damageNumbers.length - 1; i >= 0; i--) {
            state.damageNumbers[i].update();
            if (state.damageNumbers[i].life <= 0) {
                state.damageNumbers.splice(i, 1);
            } else {
                state.damageNumbers[i].draw(ctx);
            }
        }
        if (state.showHitboxes) {
            drawDebugHitboxes(state, player, enemy, groundHeight);
        }
        ctx.restore();
    }

    // ---------- Loop ----------
    function gameLoop() {
        pollGamepads(state);
        pollGamepadMenu(state, settings, { activeNavLayer, togglePause, pauseMenu });
        refreshNav();

        if (!state.inMainMenu && !state.isPaused && !state.isCountingDown && !activeNavLayer()) {
            const gp0 = getGamepadInput(state, 0);
            const gp1 = getGamepadInput(state, 1);

            if (gp0) {
                if (gp0.left) state.keys['a'] = true; else state.keys['a'] = false;
                if (gp0.right) state.keys['d'] = true; else state.keys['d'] = false;
                if (gp0.up) state.keys['w'] = true; else state.keys['w'] = false;
                if (gp0.down) state.keys['s'] = true; else state.keys['s'] = false;
                if (gp0.attack) { state.keys['j'] = true; setTimeout(() => state.keys['j'] = false, 0); }
                if (gp0.special) { state.keys['k'] = true; setTimeout(() => state.keys['k'] = false, 0); }
                if (gp0.restart) { restartGame(); }
            }

            if (gp1 && state.gameMode === "2P") {
                if (gp1.left) state.keys['arrowleft'] = true; else state.keys['arrowleft'] = false;
                if (gp1.right) state.keys['arrowright'] = true; else state.keys['arrowright'] = false;
                if (gp1.up) state.keys['arrowup'] = true; else state.keys['arrowup'] = false;
                if (gp1.down) state.keys['arrowdown'] = true; else state.keys['arrowdown'] = false;
                if (gp1.attack) { state.keys['0'] = true; setTimeout(() => state.keys['0'] = false, 0); }
                if (gp1.special) { state.keys['1'] = true; setTimeout(() => state.keys['1'] = false, 0); }
                if (gp1.restart) { restartGame(); }
            }
        }

        if (state.koSlowMo > 0) {
            state.koSlowMo--;
            if (state.koSlowMo <= 0 && state.koSlowMoTarget) {
                handleRoundEnd();
            }
        }

        if (!state.inMainMenu && !state.isPaused && !state.isCountingDown) {
            if (state.hitStopFrames > 0) {
                state.hitStopFrames--;
            } else {
                updatePlayerMovement();
                if (state.gameMode === "1P") {
                    updateEnemyAI(state, enemy, player, settings, {
                        handleHitstunPhysics, enemyShoot, enemyAttack, triggerGuardCrush,
                        applyMovementPhysics, getDistance, spawnDust
                    });
                } else {
                    updateEnemyPlayerMovement();
                }
                updateProjectiles(state, {
                    player, enemy, groundHeight,
                    playSound, updateHealthBars, checkWinner,
                    spawnSparks, spawnImpactDust, DamageNumber
                });
            }
        }

        if (player.hitTimer > 0) player.hitTimer--;
        if (enemy.hitTimer > 0) enemy.hitTimer--;

        render();
        requestAnimationFrame(gameLoop);
    }

    // ---------- Restart ----------
    function restartGame() {
        state.playerRoundsWon = 0;
        state.enemyRoundsWon = 0;
        state.currentRound = 1;
        state.roundEpoch++;
        clearAllTimeouts();
        updateRoundDots();

        applyClassStats(player, state.selectedPlayerClass);

        if (state.gameMode === "1P") {
            const classes = Object.keys(CHARACTER_CLASSES);
            const randomClass = classes[Math.floor(Math.random() * classes.length)];
            applyClassStats(enemy, randomClass);
        } else {
            applyClassStats(enemy, state.selectedEnemyClass);
        }

        player.x = 120;
        player.y = 0;
        player.velocityX = 0;
        player.velocityY = 0;
        player.hp = player.maxHp;
        player.targetHp = player.maxHp;
        player.displayHp = player.maxHp;
        player.ex = 0;
        player.displayEx = 0;
        player.facing = 1;
        player.isJumping = false;
        player.isAttacking = false;
        player.attackCooldown = false;
        player.isBlocking = false;
        player.blockHoldTime = 0;
        player.isShooting = false;
        player.hitTimer = 0;
        player.isHitstun = 0;
        player.isJuggling = false;
        player.juggleCount = 0;
        player.animTime = 0;
        player.landingRecovery = 0;
        player.swordTrail = [];
        player.isMoving = false;

        resizeCanvas();

        enemy.x = state.arenaWidth - 160;
        enemy.y = 0;
        enemy.velocityX = 0;
        enemy.velocityY = 0;
        enemy.hp = enemy.maxHp;
        enemy.targetHp = enemy.maxHp;
        enemy.displayHp = enemy.maxHp;
        enemy.ex = 0;
        enemy.displayEx = 0;
        enemy.facing = -1;
        enemy.isJumping = false;
        enemy.isAttacking = false;
        enemy.attackCooldown = false;
        enemy.isBlocking = false;
        enemy.blockHoldTime = 0;
        enemy.isShooting = false;
        enemy.hitTimer = 0;
        enemy.isHitstun = 0;
        enemy.isJuggling = false;
        enemy.juggleCount = 0;
        enemy.animTime = 0;
        enemy.landingRecovery = 0;
        enemy.blockingTimer = 0;
        enemy.swordTrail = [];
        enemy.isMoving = false;
        enemy.aiState = "chase";
        enemy.aiStateTimer = 0;

        state.projectiles = [];
        state.particles = [];
        state.damageNumbers = [];
        state.hitStopFrames = 0;
        state.screenShake = 0;
        state.roundOver = false;
        state.roundTimer = settings.roundTime;
        state.koSlowMo = 0;
        state.koSlowMoTarget = null;
        clearStatus();
        startRoundTimer();

        state.gameRunning = true;

        updateHealthBars();

        if (!state.inMainMenu) {
            startCountdown(() => { state.gameRunning = true; }, "ROUND 1");
        }
    }

    // ---------- Settings UI ----------
    function syncSettingsUI() {
        settingVolume.value = Math.round(settings.volume * 100);
        settingMute.checked = settings.muted;
        if (settingBgm) settingBgm.checked = settings.bgm !== false;
        settingShake.checked = settings.screenShake;
        settingRoundTime.value = String(settings.roundTime);
        settingDifficulty.value = settings.difficulty;
    }
    function openSettings() {
        syncSettingsUI();
        settingsModal.classList.remove("hidden");
        refreshNav();
    }

    // ---------- Character / stage select ----------
    function openCharSelect() {
        pauseMenu.classList.add("hidden");
        state.isPaused = false;
        state.inMainMenu = false;
        state.selectingPlayer = 1;
        charSelectTitle.textContent = "PLAYER 1: SELECT CHARACTER";
        charSelectSubtitle.textContent = "Pilih Kelas Pertarungan Player 1";
        showCharSelect();
        resetNavFocus(activeNavLayer());
    }
    function selectChar(className) {
        if (state.selectingPlayer === 1) {
            state.selectedPlayerClass = className;
            savePrefs();
            if (state.gameMode === "1P") {
                hideCharSelect();
                state.inMainMenu = false;
                initTouchControls();
                restartGame();
                setKbdFocus(null);
            } else {
                state.selectingPlayer = 2;
                charSelectTitle.textContent = "PLAYER 2: SELECT CHARACTER";
                charSelectSubtitle.textContent = "Pilih Kelas Pertarungan Player 2";
                syncSelectionHighlights();
                resetNavFocus(activeNavLayer());
            }
        } else if (state.selectingPlayer === 2) {
            state.selectedEnemyClass = className;
            savePrefs();
            hideCharSelect();
            state.inMainMenu = false;
            initTouchControls();
            restartGame();
            setKbdFocus(null);
        }
    }
    function selectStage(stageName) {
        state.selectedStage = stageName;
        savePrefs();
        syncSelectionHighlights();
    }

    // ---------- Touch controls ----------
    function initTouchControls() {
        touchInit(state, { inMainMenu: state.inMainMenu, gameMode: state.gameMode });
    }

    // ---------- Keyboard + buttons ----------
    bindKeyboard(state, settings, {
        fighters: { player, enemy },
        activeNavLayer, togglePause, handleMenuInput, restartGame,
        playSound, spawnDust, arenaHeight: () => state.arenaHeight,
        groundHeight, pauseMenu
    });

    // UI Menu buttons
    btnStart1P.addEventListener("click", function () {
        mainMenu.classList.add("hidden");
        state.gameMode = "1P";
        state.selectingPlayer = 1;
        charSelectTitle.textContent = "PLAYER 1: SELECT CHARACTER";
        charSelectSubtitle.textContent = "Pilih Kelas Pertarungan Player 1";
        showCharSelect();
        resetNavFocus(activeNavLayer());
    });
    btnStart2P.addEventListener("click", function () {
        mainMenu.classList.add("hidden");
        state.gameMode = "2P";
        state.selectingPlayer = 1;
        charSelectTitle.textContent = "PLAYER 1: SELECT CHARACTER";
        charSelectSubtitle.textContent = "Pilih Kelas Pertarungan Player 1";
        showCharSelect();
        resetNavFocus(activeNavLayer());
    });
    btnHowToPlay.addEventListener("click", function () {
        howToPlayModal.classList.remove("hidden");
        refreshNav();
    });
    btnCloseModal.addEventListener("click", function () {
        howToPlayModal.classList.add("hidden");
        refreshNav();
    });
    btnResume.addEventListener("click", function () { togglePause(); });
    btnPause.addEventListener("click", function () {
        if (state.gameRunning && !state.isCountingDown) {
            togglePause();
        }
    });
    btnRestart.addEventListener("click", function () {
        state.isPaused = false;
        pauseMenu.classList.add("hidden");
        restartGame();
        setKbdFocus(null);
    });
    btnMainMenu.addEventListener("click", function () {
        state.isPaused = false;
        pauseMenu.classList.add("hidden");
        state.inMainMenu = true;
        mainMenu.classList.remove("hidden");
        document.getElementById('touchControls').classList.add('hidden');
        restartGame();
        refreshNav();
    });
    btnGameOverRestart.addEventListener("click", function () {
        gameOverMenu.classList.add("hidden");
        restartGame();
        setKbdFocus(null);
    });
    btnGameOverMainMenu.addEventListener("click", function () {
        gameOverMenu.classList.add("hidden");
        state.inMainMenu = true;
        mainMenu.classList.remove("hidden");
        document.getElementById('touchControls').classList.add('hidden');
        restartGame();
        refreshNav();
    });

    document.getElementById("cardStriker").addEventListener("click", () => selectChar("striker"));
    document.getElementById("cardTitan").addEventListener("click", () => selectChar("titan"));
    document.getElementById("cardShadow").addEventListener("click", () => selectChar("shadow"));
    document.getElementById("cardMage").addEventListener("click", () => selectChar("mage"));
    document.getElementById("cardWrestler").addEventListener("click", () => selectChar("wrestler"));
    document.getElementById("cardAssassin").addEventListener("click", () => selectChar("assassin"));

    document.getElementById("cardStageNeon").addEventListener("click", () => selectStage("neon"));
    document.getElementById("cardStageDojo").addEventListener("click", () => selectStage("dojo"));
    document.getElementById("cardStageVoid").addEventListener("click", () => selectStage("void"));
    document.getElementById("cardStageSunset").addEventListener("click", () => selectStage("sunset"));

    btnBackToMenu.addEventListener("click", () => {
        hideCharSelect();
        mainMenu.classList.remove("hidden");
        state.inMainMenu = true;
        refreshNav();
    });

    btnSettings.addEventListener("click", openSettings);
    btnPauseSettings.addEventListener("click", openSettings);
    btnCloseSettings.addEventListener("click", () => {
        settingsModal.classList.add("hidden");
        applySettings();
        saveSettings();
        refreshNav();
    });

    settingVolume.addEventListener("input", () => {
        settings.volume = Number(settingVolume.value) / 100;
        if (settings.muted && settings.volume > 0) {
            settings.muted = false;
            settingMute.checked = false;
        }
        applySettings();
    });
    settingMute.addEventListener("change", () => {
        settings.muted = settingMute.checked;
        applySettings();
    });
    if (settingBgm) {
        settingBgm.addEventListener("change", () => {
            settings.bgm = settingBgm.checked;
            applySettings();
        });
    }
    settingShake.addEventListener("change", () => {
        settings.screenShake = settingShake.checked;
    });
    settingRoundTime.addEventListener("change", () => {
        settings.roundTime = Number(settingRoundTime.value);
    });
    settingDifficulty.addEventListener("change", () => {
        settings.difficulty = settingDifficulty.value;
    });

    btnChangeChar.addEventListener("click", openCharSelect);

    // Touch controls resize (original behavior preserved)
    window.addEventListener('resize', () => {
        initTouchControls();
    });

    // ---------- Boot ----------
    loadPrefs();
    syncSelectionHighlights();
    applySettings();
    syncSettingsUI();
    startBgm(() => settings);
    restartGame();
    refreshNav();
    gameLoop();
}
