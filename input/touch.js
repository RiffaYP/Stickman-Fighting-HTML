// Mobile virtual joystick + action buttons. Mutates state.keys / state.touchState.
export function initTouchControls(state, ctx) {
    const touchControls = document.getElementById('touchControls');
    const isMobile = /Mobi|Android/i.test(navigator.userAgent) || window.innerWidth <= 768;

    if (isMobile && !ctx.inMainMenu) {
        touchControls.classList.remove('hidden');
        const showP2 = ctx.gameMode === "2P";
        document.getElementById('p2Joystick').style.display = showP2 ? "" : "none";
        document.querySelector('.p2-buttons').style.display = showP2 ? "" : "none";

        if (!state.touchControlsReady) {
            setupJoystick(state, 'p1Joystick', 'p1');
            setupJoystick(state, 'p2Joystick', 'p2');
            setupTouchButtons(state);
            state.touchControlsReady = true;
        }
    } else {
        touchControls.classList.add('hidden');
    }
}

function setupJoystick(state, joystickId, player) {
    const joystick = document.getElementById(joystickId);
    const stick = joystick.querySelector('.joystick-stick');

    function updateStick(clientX, clientY) {
        const rect = joystick.getBoundingClientRect();
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        const maxDist = 45;
        const dx = clientX - rect.left - centerX;
        const dy = clientY - rect.top - centerY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const angle = Math.atan2(dy, dx);
        const clampedDist = Math.min(dist, maxDist);
        const stickX = centerX + Math.cos(angle) * clampedDist - 20;
        const stickY = centerY + Math.sin(angle) * clampedDist - 20;

        stick.style.transform = `translate(${stickX}px, ${stickY}px)`;

        const deadzone = 0.3;
        const normX = Math.cos(angle) * (clampedDist / maxDist);
        const normY = Math.sin(angle) * (clampedDist / maxDist);

        if (player === 'p1') {
            state.keys['a'] = normX < -deadzone;
            state.keys['d'] = normX > deadzone;
            state.keys['w'] = normY < -deadzone;
            state.keys['s'] = normY > deadzone;
        } else {
            state.keys['arrowleft'] = normX < -deadzone;
            state.keys['arrowright'] = normX > deadzone;
            state.keys['arrowup'] = normY < -deadzone;
            state.keys['arrowdown'] = normY > deadzone;
        }
    }

    function resetStick() {
        stick.style.transform = 'translate(30px, 30px)';
        if (player === 'p1') {
            state.keys['a'] = state.keys['d'] = state.keys['w'] = state.keys['s'] = false;
        } else {
            state.keys['arrowleft'] = state.keys['arrowright'] = state.keys['arrowup'] = state.keys['arrowdown'] = false;
        }
    }

    joystick.addEventListener('touchstart', (e) => {
        e.preventDefault();
        state.touchState[player].joystick.active = true;
        const touch = e.touches[0];
        updateStick(touch.clientX, touch.clientY);
    }, { passive: false });

    joystick.addEventListener('touchmove', (e) => {
        e.preventDefault();
        if (!state.touchState[player].joystick.active) return;
        const touch = e.touches[0];
        updateStick(touch.clientX, touch.clientY);
    }, { passive: false });

    joystick.addEventListener('touchend', (e) => {
        e.preventDefault();
        state.touchState[player].joystick.active = false;
        resetStick();
    }, { passive: false });

    joystick.addEventListener('touchcancel', (e) => {
        state.touchState[player].joystick.active = false;
        resetStick();
    }, { passive: false });
}

function setupTouchButtons(state) {
    document.querySelectorAll('.touch-btn').forEach(btn => {
        const key = btn.dataset.key;

        btn.addEventListener('touchstart', (e) => {
            e.preventDefault();
            state.keys[key] = true;
            btn.classList.add('active');
        }, { passive: false });

        btn.addEventListener('touchend', (e) => {
            e.preventDefault();
            state.keys[key] = false;
            btn.classList.remove('active');
        }, { passive: false });

        btn.addEventListener('touchcancel', (e) => {
            state.keys[key] = false;
            btn.classList.remove('active');
        }, { passive: false });
    });
}
