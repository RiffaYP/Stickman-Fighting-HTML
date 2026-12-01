// Stage theme definitions.
export const STAGES = {
    neon: {
        name: "NEON CITY",
        skyColors: ["#0b0f1a", "#111827", "#030712"],
        groundColor: "#111827",
        neonColor: "#facc15",
        gridColor: "rgba(59, 130, 246, 0.06)",
        parallaxLayers: [
            { color: "rgba(59, 130, 246, 0.04)", speed: 0.05, yStart: 0.1 },
            { color: "rgba(168, 85, 247, 0.03)", speed: 0.1, yStart: 0.3 },
        ],
        ambientParticles: { color: "#60a5fa", count: 2 },
    },
    dojo: {
        name: "ANCIENT DOJO",
        skyColors: ["#1c1917", "#292524", "#1c1917"],
        groundColor: "#3d2f22",
        neonColor: "#f97316",
        gridColor: "rgba(245, 158, 11, 0.05)",
        parallaxLayers: [
            { color: "rgba(245, 158, 11, 0.04)", speed: 0.05, yStart: 0.1 },
            { color: "rgba(120, 53, 15, 0.03)", speed: 0.1, yStart: 0.4 },
        ],
        ambientParticles: { color: "#f97316", count: 3 },
    },
    void: {
        name: "VOID ARENA",
        skyColors: ["#050505", "#0f0f0f", "#000000"],
        groundColor: "#1a1a1a",
        neonColor: "#a855f7",
        gridColor: "rgba(168, 85, 247, 0.06)",
        parallaxLayers: [
            { color: "rgba(168, 85, 247, 0.06)", speed: 0.08, yStart: 0.05 },
            { color: "rgba(236, 72, 153, 0.04)", speed: 0.15, yStart: 0.25 },
        ],
        ambientParticles: { color: "#a855f7", count: 4 },
    },
    sunset: {
        name: "SUNSET ROOFTOP",
        skyColors: ["#7c2d12", "#9a3412", "#c2410c"],
        groundColor: "#3d2f22",
        neonColor: "#fbbf24",
        gridColor: "rgba(251, 191, 36, 0.05)",
        parallaxLayers: [
            { color: "rgba(251, 191, 36, 0.05)", speed: 0.04, yStart: 0.15 },
            { color: "rgba(234, 88, 12, 0.04)", speed: 0.08, yStart: 0.35 },
        ],
        ambientParticles: { color: "#fbbf24", count: 3 },
    }
};
