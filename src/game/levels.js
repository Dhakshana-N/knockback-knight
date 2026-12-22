/**
 * Level definitions for Knockback Knight.
 * Level 1 uses generous, clearly visible pits positioned on the flanks and
 * north edge while keeping the spawn area and central lanes wide and safe.
 */
export const LEVELS = [
  {
    id: 1,
    name: 'Courtyard Grounds',
    knightSpawn: { x: 0, z: 11 },
    pits: [
      { x: -12, z: 0, radius: 3.0 },  // West flank pit
      { x: 12, z: 0, radius: 3.0 },   // East flank pit
      { x: 0, z: -13, radius: 3.2 },  // North edge pit
    ],
    dummies: [
      { x: -3.5, z: 6.5, mass: 0.8 },
      { x: 0, z: 6.0, mass: 1.0 },
      { x: 3.5, z: 6.5, mass: 1.5 },
    ],
    enemies: [
      // Positioned near the north and flank pits to teach knockback naturally
      { x: -6.5, z: -1.5, moveSpeed: 3.4, mass: 0.9, color: 0x4f3548 },
      { x: 6.5, z: -1.5, moveSpeed: 3.4, mass: 0.9, color: 0x4a3b52 },
      { x: -2.2, z: -7.5, moveSpeed: 3.1, mass: 1.0, color: 0x3b483d },
      { x: 2.2, z: -7.5, moveSpeed: 3.6, mass: 0.85, color: 0x5c3832 },
    ],
  },
];
