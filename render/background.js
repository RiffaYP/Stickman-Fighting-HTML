// Stage background: sky gradient, parallax, grid, ground, neon lines, ambient particles.
import { Particle } from "./particles.js";

export function drawBackground(state, STAGES, groundHeight) {
    const ctx = state.ctx;
    const arenaWidth = state.arenaWidth;
    const arenaHeight = state.arenaHeight;
    const stage = STAGES[state.selectedStage];
    const groundY = arenaHeight - groundHeight;

    const skyGrad = ctx.createLinearGradient(0, 0, 0, arenaHeight);
    stage.skyColors.forEach((color, i) => {
        skyGrad.addColorStop(i / (stage.skyColors.length - 1), color);
    });
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, arenaWidth, arenaHeight);

    state.bgAnimTime += 0.008;
    const bgAnimTime = state.bgAnimTime;
    stage.parallaxLayers.forEach(layer => {
        const layerY = arenaHeight * layer.yStart + Math.sin(bgAnimTime * layer.speed + layer.yStart * 10) * 30;
        const layerGrad = ctx.createRadialGradient(
            arenaWidth / 2, layerY, 0,
            arenaWidth / 2, layerY, arenaWidth * 0.8
        );
        layerGrad.addColorStop(0, layer.color);
        layerGrad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = layerGrad;
        ctx.fillRect(0, 0, arenaWidth, arenaHeight);
    });

    ctx.save();
    ctx.strokeStyle = stage.gridColor;
    ctx.lineWidth = 1;

    for (let y = 60; y < groundY; y += 45) {
        const offset = Math.sin(bgAnimTime * 0.5 + y * 0.02) * 5;
        ctx.beginPath();
        ctx.moveTo(0, y + offset);
        ctx.lineTo(arenaWidth, y + offset);
        ctx.stroke();
    }

    ctx.font = "bold 28px Orbitron";
    ctx.fillStyle = stage.neonColor + "33";
    ctx.textAlign = "center";
    ctx.fillText(stage.name, arenaWidth / 2, 70);

    if (Math.random() < 0.03 * stage.ambientParticles.count) {
        const x = Math.random() * arenaWidth;
        const y = Math.random() * (groundY - 50);
        const size = 1 + Math.random() * 2;
        const life = 60 + Math.random() * 60;
        state.particles.push(new Particle(x, y, stage.ambientParticles.color, 0, -0.2, size, life));
    }

    const groundGrad = ctx.createLinearGradient(0, groundY, 0, arenaHeight);
    groundGrad.addColorStop(0, stage.groundColor);
    groundGrad.addColorStop(1, "#070b12");
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, groundY, arenaWidth, groundHeight);

    ctx.strokeStyle = stage.neonColor;
    ctx.shadowBlur = 12;
    ctx.shadowColor = stage.neonColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(arenaWidth, groundY);
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = stage.neonColor + "33";
    ctx.lineWidth = 1;
    const gridSpacing = 60;
    for (let x = -120; x < arenaWidth + 120; x += gridSpacing) {
        ctx.beginPath();
        ctx.moveTo(x, groundY);
        ctx.lineTo(x - 40, arenaHeight);
        ctx.stroke();
    }

    ctx.restore();
}
