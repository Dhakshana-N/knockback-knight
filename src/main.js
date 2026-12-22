import * as THREE from 'three';
import { SceneManager } from './game/SceneManager.js';
import { Courtyard } from './game/Courtyard.js';
import { Knight } from './game/Knight.js';
import { KnightCamera } from './game/KnightCamera.js';
import { TargetDummy } from './game/TargetDummy.js';
import { Enemy } from './game/Enemy.js';
import { computePush } from './game/Knockback.js';

const canvas = document.getElementById('game-canvas');
const sceneManager = new SceneManager(canvas);
const courtyard = new Courtyard(sceneManager.scene);
const knight = new Knight(sceneManager.scene, courtyard);
const knightCamera = new KnightCamera(canvas, knight);

// Training dummies with varied masses
const dummies = [
  new TargetDummy(sceneManager.scene, courtyard, -3.5, 6, { mass: 0.8 }),
  new TargetDummy(sceneManager.scene, courtyard, 0, 5.5, { mass: 1.0 }),
  new TargetDummy(sceneManager.scene, courtyard, 3.5, 6, { mass: 1.5 }),
];

// Basic enemies that pursue the knight
const enemies = [
  new Enemy(sceneManager.scene, courtyard, -12, -10, { moveSpeed: 3.8, mass: 0.9, color: 0x4f3548 }),
  new Enemy(sceneManager.scene, courtyard, 12, -10, { moveSpeed: 3.5, mass: 1.0, color: 0x4a3b52 }),
  new Enemy(sceneManager.scene, courtyard, -14, 4, { moveSpeed: 3.2, mass: 1.2, color: 0x3b483d }),
  new Enemy(sceneManager.scene, courtyard, 14, 4, { moveSpeed: 4.0, mass: 0.85, color: 0x5c3832 }),
];

const knockbackTargets = [...dummies, ...enemies];
const toTarget = new THREE.Vector3();

knight.onAttack = (origin, direction, range, halfAngle, _force, upForce) => {
  const cosLimit = Math.cos(halfAngle);
  for (const target of knockbackTargets) {
    toTarget.subVectors(target.position, origin);
    toTarget.y = 0;
    const dist = toTarget.length();
    if (dist > range + target.radius || dist < 1e-4) continue;

    toTarget.normalize();
    if (toTarget.dot(direction) >= cosLimit) {
      const push = computePush({
        origin,
        facingDirection: direction,
        targetPosition: target.position,
        range: range + target.radius,
        minDistance: 2.2,
        maxDistance: 6.5,
        facingWeight: 0.35,
        drag: target.drag,
        mass: target.mass,
        upForce,
      });
      target.applyKnockback(push.impulse);
    }
  }
};

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  knight.update(dt, knightCamera.yaw);
  for (const dummy of dummies) {
    dummy.update(dt);
  }
  for (const enemy of enemies) {
    enemy.update(dt, knight.position, enemies);
  }
  courtyard.update(elapsed);
  knightCamera.update(dt);
  sceneManager.render(knightCamera.camera);
}

animate();
