import * as THREE from 'three';
import { SceneManager } from './game/SceneManager.js';
import { Courtyard } from './game/Courtyard.js';
import { Knight } from './game/Knight.js';
import { KnightCamera } from './game/KnightCamera.js';
import { TargetDummy } from './game/TargetDummy.js';
import { Enemy } from './game/Enemy.js';
import { computePush } from './game/Knockback.js';

const canvas = document.getElementById('game-canvas');
const scoreEl = document.getElementById('score-count');
const bestScoreEl = document.getElementById('best-score');
const finalScoreEl = document.getElementById('final-score');
const finalBestEl = document.getElementById('final-best');
const pitKoEl = document.getElementById('pit-ko-count');
const enemyCountEl = document.getElementById('enemy-count');
const defeatToastEl = document.getElementById('defeat-toast');
const victoryBannerEl = document.getElementById('victory-banner');
const restartBtn = document.getElementById('restart-btn');

const BEST_SCORE_KEY = 'knockback-knight-best-score';
const BASE_PIT_KO_POINTS = 100;
const COMBO_WINDOW = 4.0;

const sceneManager = new SceneManager(canvas);
const courtyard = new Courtyard(sceneManager.scene);
const knight = new Knight(sceneManager.scene, courtyard);
const knightCamera = new KnightCamera(canvas, knight);

// Training dummies with varied masses (remember spawn positions to reset after pit falls)
const dummies = [
  new TargetDummy(sceneManager.scene, courtyard, -3.5, 6, { mass: 0.8 }),
  new TargetDummy(sceneManager.scene, courtyard, 0, 5.5, { mass: 1.0 }),
  new TargetDummy(sceneManager.scene, courtyard, 3.5, 6, { mass: 1.5 }),
];
for (const dummy of dummies) {
  dummy.spawn = dummy.position.clone();
  dummy.falling = false;
}

const enemySpawns = [
  { x: -12, z: -10, moveSpeed: 3.8, mass: 0.9, color: 0x4f3548 },
  { x: 12, z: -10, moveSpeed: 3.5, mass: 1.0, color: 0x4a3b52 },
  { x: -14, z: 4, moveSpeed: 3.2, mass: 1.2, color: 0x3b483d },
  { x: 14, z: 4, moveSpeed: 4.0, mass: 0.85, color: 0x5c3832 },
];

let enemies = [];
let pitKOs = 0;
let score = 0;
let bestScore = Number(localStorage.getItem(BEST_SCORE_KEY)) || 0;
let combo = 0;
let comboTimer = 0;
let toastTimer = 0;

function spawnEnemies() {
  for (const enemy of enemies) {
    sceneManager.scene.remove(enemy.group);
  }
  enemies = enemySpawns.map((spec) => {
    const enemy = new Enemy(sceneManager.scene, courtyard, spec.x, spec.z, spec);
    enemy.falling = false;
    return enemy;
  });
}

function updateHud() {
  if (scoreEl) scoreEl.textContent = String(score);
  if (bestScoreEl) bestScoreEl.textContent = String(bestScore);
  if (finalScoreEl) finalScoreEl.textContent = String(score);
  if (finalBestEl) finalBestEl.textContent = String(bestScore);
  if (pitKoEl) pitKoEl.textContent = String(pitKOs);
  if (enemyCountEl) enemyCountEl.textContent = String(enemies.length);
}

function showDefeatToast(points, currentCombo) {
  if (!defeatToastEl) return;
  defeatToastEl.textContent =
    currentCombo > 1
      ? `Pit KO! +${points} (${currentCombo}x Combo)`
      : `Pit KO! +${points}`;
  defeatToastEl.classList.add('show');
  toastTimer = 1.4;
}

function awardHazardDefeat() {
  pitKOs++;
  combo = comboTimer > 0 ? combo + 1 : 1;
  comboTimer = COMBO_WINDOW;
  const points = BASE_PIT_KO_POINTS * combo;
  score += points;
  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem(BEST_SCORE_KEY, String(bestScore));
  }
  updateHud();
  showDefeatToast(points, combo);
}

function resetGame() {
  pitKOs = 0;
  score = 0;
  combo = 0;
  comboTimer = 0;
  knight.position.set(0, 0, 10);
  knight.velocity.set(0, 0, 0);
  for (const dummy of dummies) {
    dummy.falling = false;
    dummy.position.copy(dummy.spawn);
    dummy.velocity.set(0, 0, 0);
    dummy.group.scale.set(1, 1, 1);
  }
  spawnEnemies();
  if (victoryBannerEl) victoryBannerEl.classList.remove('show');
  updateHud();
}

if (restartBtn) {
  restartBtn.addEventListener('click', resetGame);
}

spawnEnemies();
updateHud();

const toTarget = new THREE.Vector3();

knight.onAttack = (origin, direction, range, halfAngle, _force, upForce) => {
  const cosLimit = Math.cos(halfAngle);
  const targets = [...dummies, ...enemies];
  for (const target of targets) {
    if (target.falling) continue;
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

  if (toastTimer > 0) {
    toastTimer -= dt;
    if (toastTimer <= 0 && defeatToastEl) {
      defeatToastEl.classList.remove('show');
    }
  }
  if (comboTimer > 0) {
    comboTimer = Math.max(0, comboTimer - dt);
    if (comboTimer === 0) combo = 0;
  }

  knight.update(dt, knightCamera.yaw);

  // Knight pit hazard: respawn safely at courtyard start if stepping into a pit
  if (knight.isGrounded && courtyard.getPitAt(knight.position, 0.35)) {
    knight.position.set(0, 0, 10);
    knight.velocity.set(0, 0, 0);
  }

  // Training dummies pit handling (fall and reset to spawn)
  for (const dummy of dummies) {
    if (dummy.falling) {
      dummy.position.y -= 14 * dt;
      dummy.group.scale.multiplyScalar(Math.max(0.01, 1 - dt * 2.5));
      if (dummy.position.y < -5) {
        dummy.falling = false;
        dummy.position.copy(dummy.spawn);
        dummy.velocity.set(0, 0, 0);
        dummy.group.scale.set(1, 1, 1);
      }
      continue;
    }
    dummy.update(dt);
    if (dummy.position.y <= 0.05 && courtyard.getPitAt(dummy.position, 0.15)) {
      dummy.falling = true;
    }
  }

  // Enemies pit handling (fall into abyss and get defeated)
  for (let i = enemies.length - 1; i >= 0; i--) {
    const enemy = enemies[i];
    if (enemy.falling) {
      enemy.position.y -= 14 * dt;
      enemy.group.rotation.y += 6 * dt;
      enemy.group.scale.multiplyScalar(Math.max(0.01, 1 - dt * 2.5));
      if (enemy.position.y < -5) {
        sceneManager.scene.remove(enemy.group);
        enemies.splice(i, 1);
        awardHazardDefeat();
        if (enemies.length === 0 && victoryBannerEl) {
          victoryBannerEl.classList.add('show');
        }
      }
      continue;
    }
    enemy.update(dt, knight.position, enemies);
    if (enemy.position.y <= 0.05 && courtyard.getPitAt(enemy.position, 0.15)) {
      enemy.falling = true;
    }
  }

  courtyard.update(elapsed);
  knightCamera.update(dt);
  sceneManager.render(knightCamera.camera);
}

animate();
