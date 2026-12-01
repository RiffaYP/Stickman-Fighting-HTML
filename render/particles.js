// Particle + floating damage number primitives and spawners.
export class Particle {
    constructor(x, y, color, vx, vy, size, life) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.vx = vx;
        this.vy = vy;
        this.size = size;
        this.life = life;
        this.maxLife = life;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += 0.15;
        this.vx *= 0.98;
        this.life--;
    }

    draw(ctx) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        ctx.globalAlpha = Math.max(0, this.life / this.maxLife);
        ctx.fill();
        ctx.restore();
    }
}

export class DamageNumber {
    constructor(x, y, value, isCrit = false, isHeal = false) {
        this.x = x;
        this.y = y;
        this.value = value;
        this.isCrit = isCrit;
        this.isHeal = isHeal;
        this.life = 60;
        this.maxLife = 60;
        this.vy = -1.5;
        this.scale = isCrit ? 1.5 : 1;
        this.alpha = 1;
    }

    update() {
        this.y += this.vy;
        this.vy *= 0.95;
        this.life--;
        this.alpha = this.life / this.maxLife;
        this.scale *= 0.99;
    }

    draw(ctx) {
        if (this.life <= 0) return;
        ctx.save();
        ctx.font = `bold ${Math.round(24 * this.scale)}px Orbitron`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        const color = this.isHeal ? "#22c55e" : (this.isCrit ? "#facc15" : "#ef4444");
        const glowColor = this.isHeal ? "#22c55e" : (this.isCrit ? "#facc15" : "#ef4444");

        ctx.shadowBlur = 10;
        ctx.shadowColor = glowColor;
        ctx.fillStyle = color;
        ctx.globalAlpha = this.alpha;

        const prefix = this.isHeal ? "+" : "-";
        ctx.fillText(`${prefix}${this.value}`, this.x, this.y);

        ctx.restore();
    }
}

export function spawnSparks(state, x, y, color) {
    for (let i = 0; i < 15; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.5 + Math.random() * 4.5;
        const vx = Math.cos(angle) * speed;
        const vy = Math.sin(angle) * speed - 1.5;
        const size = 1.5 + Math.random() * 2.5;
        const life = 15 + Math.random() * 20;
        state.particles.push(new Particle(x, y, color, vx, vy, size, life));
    }
}

export function spawnDust(state, x, y) {
    for (let i = 0; i < 8; i++) {
        const vx = (Math.random() - 0.5) * 3.5;
        const vy = -Math.random() * 2.5;
        const size = 2.5 + Math.random() * 4;
        const life = 12 + Math.random() * 18;
        state.particles.push(new Particle(x, y, "rgba(255, 255, 255, 0.4)", vx, vy, size, life));
    }
}

export function spawnImpactDust(state, x, y, color) {
    for (let i = 0; i < 12; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 2 + Math.random() * 5;
        const vx = Math.cos(angle) * speed;
        const vy = Math.sin(angle) * speed - 2;
        const size = 2 + Math.random() * 4;
        const life = 15 + Math.random() * 20;
        state.particles.push(new Particle(x, y, color || "rgba(255, 255, 255, 0.5)", vx, vy, size, life));
    }
}
