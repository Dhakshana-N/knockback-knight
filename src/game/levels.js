/**
 * Level definitions for Knockback Knight.
 * Each level supports multiple enemy waves and tactical hazard placements.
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
    waves: [
      [
        { x: -6.5, z: -1.5, moveSpeed: 3.3, mass: 0.9, color: 0x4f3548 },
        { x: 6.5, z: -1.5, moveSpeed: 3.3, mass: 0.9, color: 0x4a3b52 },
        { x: 0, z: -7.5, moveSpeed: 3.1, mass: 1.0, color: 0x3b483d },
      ],
      [
        { x: -7.5, z: -5, moveSpeed: 3.6, mass: 0.85, color: 0x5c3832 },
        { x: 7.5, z: -5, moveSpeed: 3.6, mass: 0.85, color: 0x5c3832 },
        { x: 0, z: -9, moveSpeed: 3.4, mass: 1.0, color: 0x3b483d },
      ],
    ],
  },
  {
    id: 2,
    name: 'The Inner Gauntlet',
    knightSpawn: { x: 0, z: 14 },
    pits: [
      { x: -9.5, z: -7.5, radius: 2.6 },
      { x: 9.5, z: -7.5, radius: 2.6 },
      { x: -9.5, z: 5.5, radius: 2.6 },
      { x: 9.5, z: 5.5, radius: 2.6 },
    ],
    movingHazards: [
      { start: { x: -7, z: -1 }, end: { x: 7, z: -1 }, period: 4.4, phase: 0 },
    ],
    dummies: [
      { x: -3.5, z: 10.5, mass: 1.0 },
      { x: 3.5, z: 10.5, mass: 1.4 },
    ],
    waves: [
      [
        { x: -5, z: -3.5, moveSpeed: 3.8, mass: 0.9, color: 0x4f3548 },
        { x: 5, z: -3.5, moveSpeed: 3.8, mass: 0.9, color: 0x4a3b52 },
        { x: -13, z: -1, moveSpeed: 3.5, mass: 1.0, color: 0x3b483d },
        { x: 13, z: -1, moveSpeed: 3.5, mass: 1.0, color: 0x5c3832 },
      ],
      [
        { x: 0, z: -10, type: 'heavy', moveSpeed: 2.9, mass: 1.65, knockbackResistance: 0.65, color: 0x2f3b4a },
        { x: -6, z: -11, moveSpeed: 3.9, mass: 0.9, color: 0x6b2f2f },
        { x: 6, z: -11, moveSpeed: 3.9, mass: 0.9, color: 0x6b2f2f },
        { x: 0, z: -4.5, moveSpeed: 4.0, mass: 0.85, color: 0x4f3548 },
      ],
    ],
  },
  {
    id: 3,
    name: 'Lava Fortress',
    theme: 'lava',
    knightSpawn: { x: 0, z: 14 },
    pits: [
      { x: -10, z: -8, radius: 2.7 },
      { x: 10, z: -8, radius: 2.7 },
      { x: -10, z: 8, radius: 2.6 },
      { x: 10, z: 8, radius: 2.6 },
      { x: 0, z: -14, radius: 3.2 },
    ],
    movingHazards: [
      { start: { x: -8, z: -3 }, end: { x: 8, z: -3 }, period: 3.9, phase: 0 },
      { start: { x: -8, z: 4.5 }, end: { x: 8, z: 4.5 }, period: 3.9, phase: 0.5 },
    ],
    dummies: [],
    waves: [
      [
        { x: -5, z: -5, moveSpeed: 4.0, mass: 0.95, color: 0x6b241c },
        { x: 5, z: -5, moveSpeed: 4.0, mass: 0.95, color: 0x6b241c },
        { x: -14, z: 0, moveSpeed: 4.2, mass: 0.85, color: 0x8f341b },
        { x: 14, z: 0, moveSpeed: 4.2, mass: 0.85, color: 0x8f341b },
      ],
      [
        { x: 0, z: -9, type: 'heavy', moveSpeed: 3.0, mass: 1.75, knockbackResistance: 0.6, color: 0x2b2429 },
        { x: -6, z: -9, moveSpeed: 4.1, mass: 0.95, color: 0x6b241c },
        { x: 6, z: -9, moveSpeed: 4.1, mass: 0.95, color: 0x6b241c },
        { x: 0, z: 2, moveSpeed: 3.9, mass: 1.0, color: 0x542222 },
      ],
      [
        { x: -3, z: -9, type: 'heavy', moveSpeed: 3.1, mass: 1.75, knockbackResistance: 0.6, color: 0x2b2429 },
        { x: 3, z: -9, type: 'heavy', moveSpeed: 3.1, mass: 1.75, knockbackResistance: 0.6, color: 0x2b2429 },
        { x: -14, z: -4, moveSpeed: 4.3, mass: 0.85, color: 0x8f341b },
        { x: 14, z: -4, moveSpeed: 4.3, mass: 0.85, color: 0x8f341b },
        { x: 0, z: 5.5, moveSpeed: 4.0, mass: 1.0, color: 0x542222 },
      ],
    ],
  },
];
