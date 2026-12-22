import * as THREE from 'three';
import { SceneManager } from './game/SceneManager.js';
import { Courtyard } from './game/Courtyard.js';
import { Knight } from './game/Knight.js';
import { KnightCamera } from './game/KnightCamera.js';
import { TargetDummy } from './game/TargetDummy.js';
import { computePush } from './game/Knockback.js';

const canvas = document.getElementById('game-canvas');
const sceneManager = new SceneManager(canvas);
const courtyard = new Courtyard(sceneManager.scene);
const knight = new Knight(sceneManager.scene, courtyard);
const knightCamera = new KnightCamera(canvas, knight);

// Place training dummies with varied masses to showcase push direction & distance
const dummies = [
  new TargetDummy(sceneManager.scene, courtyard, -3.5, 6, { mass: 0.8 }), // lighter, pushed farther
  new TargetDummy(sceneManager.scene, courtyard, 0, 5.5, { mass: 1.0 }),  // standard
  new TargetDummy(sceneManager.scene, courtyard, 3.5, 6, { mass: 1.5 }),  // heavier, shorter push
];

const toTarget = new THREE.Vector3();

knight.onAttack = (origin, direction, range, halfAngle, _force, upForce) => {
  const cosLimit = Math.cos(halfAngle);
  for (const dummy of dummies) {
    toTarget.subVectors(dummy.position, origin);
    toTarget.y = 0;
    const dist = toTarget.length();
    if (dist > range + dummy.radius || dist < 1e-4) continue;

    toTarget.normalize();
    if (toTarget.dot(direction) >= cosLimit) {
      const push = computePush({
        origin,
        facingDirection: direction,
        targetPosition: dummy.position,
        range: range + dummy.radius,
        minDistance: 2.2,
        maxDistance: 6.5,
        facingWeight: 0.35,
        drag: dummy.drag,
        mass: dummy.mass,
        upForce,
      });
      dummy.applyKnockback(push.impulse);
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
  courtyard.update(elapsed);
  knightCamera.update(dt);
  sceneManager.render(knightCamera.camera);
}

animate();
