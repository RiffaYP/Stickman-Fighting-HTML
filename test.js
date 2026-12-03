// Assert-based self-check linked directly to the ES modules via dynamic import().
const assert = require("assert");

(async () => {
    const { CHARACTER_CLASSES, applyClassStats } = await import("./fighters/classes.js");
    const { STAGES } = await import("./fighters/stages.js");
    const { createFighter } = await import("./fighters/fighter.js");
    const {
        gravity, fallGravity, terminalVelocity, GUARD_CRUSH_FRAMES,
        isMatchWon, isGuardCrushed, calcDashVelocity, limitPosition, integrateMovement,
        getHurtbox, getAttackRangeBox
    } = await import("./game/physics.js");
    const { state, sanitizePrefs } = await import("./game/state.js");
    const { _moveFocus } = await import("./input/navigation.js");
    const { BGM_STEPS } = await import("./game/audio.js");

    // 1. Character classes, stages & fighter factory integrity
    assert.strictEqual(Object.keys(CHARACTER_CLASSES).length, 6, "Must have 6 playable classes");
    assert.strictEqual(CHARACTER_CLASSES.mage.weaponType, "staff", "Mage must use staff");
    assert.strictEqual(CHARACTER_CLASSES.wrestler.weaponType, "gauntlets", "Wrestler must use gauntlets");
    assert.strictEqual(CHARACTER_CLASSES.assassin.weaponType, "claws", "Assassin must use claws");

    const dummy = {};
    applyClassStats(dummy, "titan");
    assert.strictEqual(dummy.width, 70);
    assert.strictEqual(dummy.height, 130);
    assert.strictEqual(dummy.hp, 130);
    assert.strictEqual(dummy.weaponType, "greatsword");

    const f1 = createFighter("striker", "player");
    const f2 = createFighter("titan", "enemy");
    f1.swordTrail.push({ x: 1 });
    assert.strictEqual(f2.swordTrail.length, 0, "Fighters must not share swordTrail reference");

    assert.strictEqual(Object.keys(STAGES).length, 4, "Must have 4 stages");
    for (const s of Object.values(STAGES)) {
        assert(Array.isArray(s.skyColors) && s.skyColors.length >= 2, "Stage needs skyColors");
        assert(typeof s.neonColor === "string", "Stage needs neonColor");
    }

    // 2. Best of 3 Match Logic (from game/physics.js)
    assert.strictEqual(isMatchWon(0, 0), false);
    assert.strictEqual(isMatchWon(1, 0), false);
    assert.strictEqual(isMatchWon(1, 1), false);
    assert.strictEqual(isMatchWon(2, 0), true);
    assert.strictEqual(isMatchWon(1, 2), true);

    // 3. Guard Crush Threshold (from game/physics.js)
    assert.strictEqual(isGuardCrushed(GUARD_CRUSH_FRAMES - 1), false);
    assert.strictEqual(isGuardCrushed(GUARD_CRUSH_FRAMES), true);

    // 4. Dash calculation (from game/physics.js)
    assert.strictEqual(calcDashVelocity("a", 5), -11.5);
    assert.strictEqual(calcDashVelocity("d", 5), 11.5);
    assert.strictEqual(calcDashVelocity("arrowleft", 5), -11.5);

    // 5. Physics: asymmetric gravity, clamping & integrateMovement
    assert(fallGravity > gravity, "Falling gravity must be heavier than rising gravity");

    const jumper = createFighter("striker", "player");
    applyClassStats(jumper, "striker");
    jumper.x = 100;
    jumper.y = 5;
    jumper.velocityY = -10;
    jumper.isJumping = true;
    jumper.isJuggling = true;
    jumper.juggleCount = 2;
    let landed = false;
    integrateMovement(jumper, { arenaWidth: 950, onLand: () => { landed = true; } });
    assert.strictEqual(jumper.y, 0, "Fighter reaching ground snaps to y=0");
    assert.strictEqual(jumper.velocityY, 0);
    assert.strictEqual(jumper.isJumping, false);
    assert.strictEqual(jumper.isJuggling, false);
    assert.strictEqual(jumper.juggleCount, 0);
    assert.strictEqual(landed, true, "onLand callback fires on touchdown");

    // Falling terminal velocity clamp
    jumper.y = 100;
    jumper.velocityY = -50;
    integrateMovement(jumper, { arenaWidth: 950 });
    assert.strictEqual(jumper.velocityY, terminalVelocity);

    // Horizontal boundary clamping
    jumper.x = -25;
    limitPosition(jumper, 950);
    assert.strictEqual(jumper.x, 0);
    jumper.x = 999;
    limitPosition(jumper, 950);
    assert.strictEqual(jumper.x, 950 - jumper.width);

    // 6. Walk cycle invariant: alternating 180-deg leg lifts
    for (let t = 0; t < Math.PI * 2; t += 0.2) {
        const swing = Math.sin(t);
        const leftLift = swing > 0 ? -swing * 9 : 0;
        const rightLift = swing < 0 ? swing * 9 : 0;
        assert(!(leftLift < 0 && rightLift < 0), "Both feet must never lift simultaneously in walk cycle");
    }

    // 7. Grid-aware menu focus movement (live _moveFocus from input/navigation.js)
    const makeItem = (name, x, y) => ({
        name,
        getBoundingClientRect: () => ({ left: x, top: y, width: 0, height: 0 })
    });
    const grid = [
        makeItem("c0", 100, 300), makeItem("c1", 300, 300), makeItem("c2", 500, 300),
        makeItem("c3", 100, 500), makeItem("c4", 300, 500), makeItem("c5", 500, 500),
        makeItem("s0", 100, 700), makeItem("s1", 300, 700)
    ];
    const move = (name, dir) => {
        state.kbdFocusEl = grid.find(e => e.name === name);
        return _moveFocus(grid, dir).name;
    };
    assert.strictEqual(move("c0", "right"), "c1");
    assert.strictEqual(move("c1", "left"), "c0");
    assert.strictEqual(move("c0", "down"), "c3");
    assert.strictEqual(move("c5", "up"), "c2");
    assert.strictEqual(move("c3", "down"), "s0");
    assert.strictEqual(move("c4", "down"), "s1");
    assert.strictEqual(move("c2", "right"), "c2", "Right at edge stays put");
    assert.strictEqual(move("c0", "up"), "c0", "Up at top stays put");
    state.kbdFocusEl = null;

    // 8. Persisted selection sanitization
    assert.deepStrictEqual(
        sanitizePrefs({ playerClass: "mage", enemyClass: "bogus", stage: "dojo" }, CHARACTER_CLASSES, STAGES),
        { playerClass: "mage", enemyClass: "striker", stage: "dojo" }
    );
    assert.deepStrictEqual(
        sanitizePrefs(null, CHARACTER_CLASSES, STAGES),
        { playerClass: "striker", enemyClass: "striker", stage: "neon" }
    );

    // 9. BGM pattern integrity
    assert.strictEqual(BGM_STEPS.length, 16, "BGM loop must be 16 steps");
    for (const step of BGM_STEPS) {
        assert(step.bass > 0 && step.lead > 0, "BGM step frequencies must be positive");
    }

    // 10. Hitbox & hurtbox geometry (F1 debug overlay)
    const boxChar = { x: 100, y: 0, width: 70, height: 130, bladeLength: 45, facing: 1 };
    assert.deepStrictEqual(getHurtbox(boxChar, 450, 45), { x: 100, y: 275, w: 70, h: 130 });
    assert.deepStrictEqual(getAttackRangeBox(boxChar, 450, 45), { x: 135, y: 275, w: 115, h: 130 });
    boxChar.facing = -1;
    assert.deepStrictEqual(getAttackRangeBox(boxChar, 450, 45), { x: 20, y: 275, w: 115, h: 130 });

    console.log("All gameplay logic checks passed!");
})().catch(err => {
    console.error(err);
    process.exit(1);
});
