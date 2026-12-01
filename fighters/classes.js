// Playable character class specifications.
export const CHARACTER_CLASSES = {
    striker: {
        name: "Striker",
        maxHp: 100,
        speed: 5,
        jumpPower: 16,
        damage: 10,
        color: "#3b82f6",
        lightColor: "#60a5fa",
        shadowColor: "#2563eb",
        weaponType: "saber",
        bladeLength: 45,
        lineWidth: 5,
        projectileColor: "#60a5fa",
        knockbackResistance: 1.0,
        juggleDecay: 0.92
    },
    titan: {
        name: "Titan",
        maxHp: 130,
        speed: 3.5,
        jumpPower: 14,
        damage: 16,
        color: "#22c55e",
        lightColor: "#86efac",
        shadowColor: "#15803d",
        weaponType: "greatsword",
        bladeLength: 60,
        lineWidth: 8,
        projectileColor: "#22c55e",
        knockbackResistance: 1.4,
        juggleDecay: 0.88
    },
    shadow: {
        name: "Shadow",
        maxHp: 85,
        speed: 6.8,
        jumpPower: 18,
        damage: 6.5,
        color: "#a855f7",
        lightColor: "#d8b4fe",
        shadowColor: "#7e22ce",
        weaponType: "daggers",
        bladeLength: 32,
        lineWidth: 4,
        projectileColor: "#a855f7",
        knockbackResistance: 0.8,
        juggleDecay: 0.95
    },
    mage: {
        name: "Mage",
        maxHp: 80,
        speed: 4,
        jumpPower: 15,
        damage: 8,
        color: "#f97316",
        lightColor: "#fb923c",
        shadowColor: "#c2410c",
        weaponType: "staff",
        bladeLength: 50,
        lineWidth: 4,
        projectileColor: "#f97316",
        knockbackResistance: 0.9,
        juggleDecay: 0.9
    },
    wrestler: {
        name: "Wrestler",
        maxHp: 150,
        speed: 3,
        jumpPower: 12,
        damage: 22,
        color: "#84cc16",
        lightColor: "#bef264",
        shadowColor: "#4d7c0f",
        weaponType: "gauntlets",
        bladeLength: 28,
        lineWidth: 6,
        projectileColor: "#84cc16",
        knockbackResistance: 1.6,
        juggleDecay: 0.85
    },
    assassin: {
        name: "Assassin",
        maxHp: 70,
        speed: 8,
        jumpPower: 20,
        damage: 9,
        color: "#ec4899",
        lightColor: "#f472b6",
        shadowColor: "#be185d",
        weaponType: "claws",
        bladeLength: 30,
        lineWidth: 3,
        projectileColor: "#ec4899",
        knockbackResistance: 0.7,
        juggleDecay: 0.98
    }
};

// Copy class stats onto a live fighter object.
export function applyClassStats(char, className) {
    char.className = className;
    const info = CHARACTER_CLASSES[className];
    if (char.width == null) char.width = 70;
    if (char.height == null) char.height = 130;
    char.maxHp = info.maxHp;
    char.hp = info.maxHp;
    char.targetHp = info.maxHp;
    char.speed = info.speed;
    char.jumpPower = info.jumpPower;
    char.damage = info.damage;
    char.color = info.color;
    char.lightColor = info.lightColor;
    char.shadowColor = info.shadowColor;
    char.weaponType = info.weaponType;
    char.bladeLength = info.bladeLength;
    char.lineWidth = info.lineWidth;
    char.projectileColor = info.projectileColor;
    char.knockbackResistance = info.knockbackResistance;
    char.juggleDecay = info.juggleDecay;
}
