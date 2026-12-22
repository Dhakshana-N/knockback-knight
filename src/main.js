import * as THREE from 'three';
import { SceneManager } from './game/SceneManager.js';
import { Courtyard } from './game/Courtyard.js';
import { Knight } from './game/Knight.js';
import { KnightCamera } from './game/KnightCamera.js';
import { TargetDummy } from './game/TargetDummy.js';
import { Enemy } from './game/Enemy.js';
import { computePush } from './game/Knockback.js';
import { MovingHazard } from './game/MovingHazard.js';
import { SoundManager } from './game/SoundManager.js';
import { EffectsManager } from './game/EffectsManager.js';
import { LEVELS } from './game/levels.js';

const canvas = document.getElementById('game-canvas');
const levelLabelEl = document.getElementById('level-label');
const hpCountEl = document.getElementById('hp-count');
const waveCountEl = document.getElementById('wave-count');
const scoreEl = document.getElementById('score-count');
const bestScoreEl = document.getElementById('best-score');
const bannerTitleEl = document.getElementById('banner-title');
const bannerSubtitleEl = document.getElementById('banner-subtitle');
const finalScoreEl = document.getElementById('final-score');
const finalBestEl = document.getElementById('final-best');
const pitKoEl = document.getElementById('pit-ko-count');
const enemyCountEl = document.getElementById('enemy-count');
const chargeBarEl = document.getElementById('charge-bar');
const defeatToastEl = document.getElementById('defeat-toast');
const victoryBannerEl = document.getElementById('victory-banner');
const restartBtn = document.getElementById('restart-btn');
const gameoverBannerEl = document.getElementById('gameover-banner');
const gameoverSubtitleEl = document.getElementById('gameover-subtitle');
const retryBtn = document.getElementById('retry-btn');
const restartAllBtn = document.getElementById('restart-all-btn');
const soundStateEl = document.getElementById('sound-state');

const MAX_KNIGHT_HP = 3;

const BEST_SCORE_KEY = 'knockback-knight-best-score';
const BASE_PIT_KO_POINTS = 100;
const BASE_LAVA_KO_POINTS = 150;
const COMBO_WINDOW = 4.0;

let currentLevelIndex = 0;
let currentLevel = LEVELS[currentLevelIndex];

const sceneManager = new SceneManager(canvas);
const soundManager = new SoundManager();
const effectsManager = new EffectsManager(sceneManager.scene);
const courtyard = new Courtyard(sceneManager.scene, currentLevel.pits);
const knight = new Knight(sceneManager.scene, courtyard);
knight.position.set(currentLevel.knightSpawn.x, 0, currentLevel.knightSpawn.z);
const knightCamera = new KnightCamera(canvas, knight);

let dummies = [];
let enemies = [];
let movingHazards = [];
let currentWaveIndex = 0;
let knightHP = MAX_KNIGHT_HP;
let isGameOver = false;
let isVictory = false;
let pitKOs = 0;
let score = 0;
let bestScore = Number(localStorage.getItem(BEST_SCORE_KEY)) || 0;
let combo = 0;
let comboTimer = 0;
let toastTimer = 0;

function getLevelWaves(level) {
  if (Array.isArray(level.waves) && level.waves.length > 0) {
    return level.waves;
  }
  return [level.enemies ?? []];
}

function spawnWave(waveIndex) {
  const waves = getLevelWaves(currentLevel);
  currentWaveIndex = waveIndex;
  const waveSpecs = waves[waveIndex] ?? [];

  for (const enemy of enemies) {
    sceneManager.scene.remove(enemy.group);
  }
  enemies = waveSpecs.map((spec) => {
    const enemy = new Enemy(sceneManager.scene, courtyard, spec.x, spec.z, spec);
    enemy.falling = false;
    return enemy;
  });

  if (waveIndex > 0 && defeatToastEl) {
    soundManager.playWaveStart();
    defeatToastEl.textContent = `Wave ${waveIndex + 1} Incoming!`;
    defeatToastEl.style.background = 'rgba(246, 196, 83, 0.92)';
    defeatToastEl.style.color = '#141824';
    defeatToastEl.classList.add('show');
    toastTimer = 1.6;
  }
  updateHud();
}

function spawnLevelEntities() {
  for (const dummy of dummies) {
    sceneManager.scene.remove(dummy.group);
  }
  dummies = currentLevel.dummies.map((spec) => {
    const dummy = new TargetDummy(sceneManager.scene, courtyard, spec.x, spec.z, {
      mass: spec.mass,
    });
    dummy.spawn = dummy.position.clone();
    dummy.falling = false;
    return dummy;
  });

  spawnWave(0);

  for (const hazard of movingHazards) {
    hazard.dispose();
  }
  movingHazards = (currentLevel.movingHazards ?? []).map(
    (spec) => new MovingHazard(sceneManager.scene, { ...spec, theme: currentLevel.theme ?? 'courtyard' })
  );
}

function loadLevel(index, resetScore = false) {
  currentLevelIndex = index;
  currentLevel = LEVELS[currentLevelIndex];
  const theme = currentLevel.theme ?? 'courtyard';
  sceneManager.setTheme(theme);
  courtyard.setTheme(theme);
  courtyard.setPits(currentLevel.pits);
  knight.position.set(currentLevel.knightSpawn.x, 0, currentLevel.knightSpawn.z);
  knight.velocity.set(0, 0, 0);
  combo = 0;
  comboTimer = 0;
  knightHP = MAX_KNIGHT_HP;
  isGameOver = false;
  isVictory = false;
  if (resetScore) {
    pitKOs = 0;
    score = 0;
  }
  spawnLevelEntities();
  if (victoryBannerEl) victoryBannerEl.classList.remove('show');
  if (gameoverBannerEl) gameoverBannerEl.classList.remove('show');
  updateHud();
}

function updateHud() {
  const totalWaves = getLevelWaves(currentLevel).length;
  if (levelLabelEl) levelLabelEl.textContent = `Level ${currentLevel.id}: ${currentLevel.name}`;
  if (hpCountEl) hpCountEl.textContent = `${knightHP}/${MAX_KNIGHT_HP}`;
  if (waveCountEl) waveCountEl.textContent = `${currentWaveIndex + 1}/${totalWaves}`;
  if (scoreEl) scoreEl.textContent = String(score);
  if (bestScoreEl) bestScoreEl.textContent = String(bestScore);
  if (finalScoreEl) finalScoreEl.textContent = String(score);
  if (finalBestEl) finalBestEl.textContent = String(bestScore);
  if (pitKoEl) pitKoEl.textContent = String(pitKOs);
  if (enemyCountEl) enemyCountEl.textContent = String(enemies.length);
}

function showDefeatToast(points, currentCombo, hazardType = 'pit') {
  if (!defeatToastEl) return;
  const label = hazardType === 'lava' ? 'Lava KO!' : 'Pit KO!';
  defeatToastEl.textContent =
    currentCombo > 1
      ? `${label} +${points} (${currentCombo}x Combo)`
      : `${label} +${points}`;
  defeatToastEl.style.color = '#fff';
  defeatToastEl.style.background =
    hazardType === 'lava' ? 'rgba(235, 82, 24, 0.92)' : 'rgba(184, 56, 42, 0.9)';
  defeatToastEl.classList.add('show');
  toastTimer = 1.4;
}

function showLevelCompleteScreen() {
  isVictory = true;
  soundManager.playLevelComplete();
  const hasNextLevel = currentLevelIndex < LEVELS.length - 1;
  if (bannerTitleEl) {
    if (currentLevel.id === 2) {
      bannerTitleEl.textContent = 'LEVEL 2 VICTORY!';
    } else if (hasNextLevel) {
      bannerTitleEl.textContent = `LEVEL ${currentLevel.id} COMPLETE!`;
    } else {
      bannerTitleEl.textContent = 'FORTRESS CONQUERED!';
    }
  }
  if (bannerSubtitleEl) {
    const line = hasNextLevel
      ? `Prepare for Level ${LEVELS[currentLevelIndex + 1].id}: ${LEVELS[currentLevelIndex + 1].name}`
      : 'You conquered every level!';
    bannerSubtitleEl.innerHTML = `${line}<br />Score: <strong id="final-score">${score}</strong> &middot; Best: <strong id="final-best">${bestScore}</strong>`;
  }
  if (restartBtn) {
    restartBtn.textContent = hasNextLevel ? 'Next Level' : 'Play Again';
  }
  if (victoryBannerEl) victoryBannerEl.classList.add('show');
}

function showGameOverScreen() {
  isGameOver = true;
  if (gameoverSubtitleEl) {
    gameoverSubtitleEl.innerHTML = `You fell in Level ${currentLevel.id}: ${currentLevel.name}.<br />Score: <strong id="go-score">${score}</strong> &middot; Best: <strong id="go-best">${bestScore}</strong>`;
  }
  if (gameoverBannerEl) gameoverBannerEl.classList.add('show');
}

function awardHazardDefeat(hazardType = 'pit') {
  pitKOs++;
  combo = comboTimer > 0 ? combo + 1 : 1;
  comboTimer = COMBO_WINDOW;
  const basePoints = hazardType === 'lava' ? BASE_LAVA_KO_POINTS : BASE_PIT_KO_POINTS;
  const points = basePoints * combo;
  score += points;
  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem(BEST_SCORE_KEY, String(bestScore));
  }
  updateHud();
  showDefeatToast(points, combo, hazardType);
}

if (restartBtn) {
  restartBtn.addEventListener('click', () => {
    const hasNextLevel = currentLevelIndex < LEVELS.length - 1;
    if (hasNextLevel) {
      loadLevel(currentLevelIndex + 1, false);
    } else {
      loadLevel(0, true);
    }
  });
}

if (retryBtn) {
  retryBtn.addEventListener('click', () => {
    loadLevel(currentLevelIndex, false);
  });
}

if (restartAllBtn) {
  restartAllBtn.addEventListener('click', () => {
    loadLevel(0, true);
  });
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyM' && !e.repeat) {
    soundManager.enabled = !soundManager.enabled;
    if (soundStateEl) {
      soundStateEl.textContent = soundManager.enabled ? 'On' : 'Off';
    }
  }
});

loadLevel(0, true);

const toTarget = new THREE.Vector3();

knight.onAttack = (origin, direction, range, halfAngle, _force, upForce, chargeRatio = 0) => {
  const isCharged = chargeRatio >= 0.85;
  soundManager.playAttack(chargeRatio);
  const cosLimit = Math.cos(halfAngle);
  const chargeBoost = 1 + chargeRatio * 0.85;
  const targets = [...dummies, ...enemies];
  let hitAny = false;
  for (const target of targets) {
    if (target.falling) continue;
    toTarget.subVectors(target.position, origin);
    toTarget.y = 0;
    const dist = toTarget.length();
    if (dist > range + target.radius || dist < 1e-4) continue;

    toTarget.normalize();
    if (toTarget.dot(direction) >= cosLimit) {
      hitAny = true;
      const push = computePush({
        origin,
        facingDirection: direction,
        targetPosition: target.position,
        range: range + target.radius,
        minDistance: 2.2 * chargeBoost,
        maxDistance: 6.5 * chargeBoost,
        facingWeight: 0.35,
        drag: target.drag,
        mass: target.mass,
        upForce,
      });
      target.applyKnockback(push.impulse);
      effectsManager.spawnBurst(
        target.position,
        isCharged ? 0xff6e1f : 0xf6c453,
        isCharged ? 14 : 8,
        isCharged ? 8.5 : 6.0
      );
      soundManager.playHit(Boolean(target.isHeavy), isCharged);
    }
  }
  if (hitAny) {
    knightCamera.addShake(isCharged ? 0.38 : 0.18);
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

  if (!isGameOver && !isVictory) {
    knight.update(dt, knightCamera.yaw);
  }
  if (chargeBarEl) {
    chargeBarEl.style.width = `${Math.round(knight.chargeRatio * 100)}%`;
    chargeBarEl.style.background = knight.chargeRatio >= 0.85 ? '#ff6e1f' : '#f6c453';
  }

  // Knight pit/lava hazard: lose 1 HP and respawn, or trigger Game Over at 0 HP
  if (!isGameOver && !isVictory && knight.isGrounded) {
    const knightHazard = courtyard.getHazardTypeAt(knight.position, 0.35);
    if (knightHazard) {
      knightHP = Math.max(0, knightHP - 1);
      soundManager.playHazardKO(knightHazard);
      knightCamera.addShake(0.32);
      effectsManager.spawnBurst(
        knight.position,
        knightHazard === 'lava' ? 0xff4d14 : 0xd94336,
        12,
        6.5
      );
      knight.position.set(currentLevel.knightSpawn.x, 0, currentLevel.knightSpawn.z);
      knight.velocity.set(0, 0, 0);
      updateHud();
      if (knightHP <= 0) {
        showGameOverScreen();
      }
    }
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

  // Enemies pit/lava handling (fall into hazard and get defeated)
  for (let i = enemies.length - 1; i >= 0; i--) {
    const enemy = enemies[i];
    if (enemy.falling) {
      enemy.position.y -= 14 * dt;
      enemy.group.rotation.y += 6 * dt;
      enemy.group.scale.multiplyScalar(Math.max(0.01, 1 - dt * 2.5));
      if (enemy.hazardType === 'lava' && enemy.bodyMat) {
        enemy.bodyMat.emissive.setHex(0xff4d14);
        enemy.bodyMat.emissiveIntensity = 1.4;
      }
      if (enemy.position.y < -5) {
        sceneManager.scene.remove(enemy.group);
        enemies.splice(i, 1);
        const hType = enemy.hazardType ?? 'pit';
        soundManager.playHazardKO(hType);
        effectsManager.spawnBurst(
          new THREE.Vector3(enemy.position.x, 0, enemy.position.z),
          hType === 'lava' ? 0xff4d14 : 0x8fa3bf,
          14,
          7.5
        );
        knightCamera.addShake(0.24);
        awardHazardDefeat(hType);
        if (enemies.length === 0) {
          const waves = getLevelWaves(currentLevel);
          if (currentWaveIndex < waves.length - 1) {
            spawnWave(currentWaveIndex + 1);
          } else {
            showLevelCompleteScreen();
          }
        }
      }
      continue;
    }
    if (!isGameOver && !isVictory) {
      enemy.update(dt, knight.position, enemies);
    }
    if (enemy.chainCooldown > 0) {
      enemy.chainCooldown -= dt;
    }
    const hazard = enemy.position.y <= 0.05 ? courtyard.getHazardTypeAt(enemy.position, 0.15) : null;
    if (hazard) {
      enemy.falling = true;
      enemy.hazardType = hazard;
    }
  }

  // Chain knockback: stunned fast-moving enemies bowl into other enemies
  for (let i = 0; i < enemies.length; i++) {
    const a = enemies[i];
    if (a.falling || a.stunTimer <= 0) continue;
    const speedA = Math.hypot(a.velocity.x, a.velocity.z);
    if (speedA < 6.0) continue;

    for (let j = 0; j < enemies.length; j++) {
      if (i === j) continue;
      const b = enemies[j];
      if (b.falling || b.chainCooldown > 0) continue;

      const dx = b.position.x - a.position.x;
      const dz = b.position.z - a.position.z;
      const minDist = a.radius + b.radius + 0.12;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDist * minDist && distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const nx = dx / dist;
        const nz = dz / dist;

        // Separate slightly so they don't stick together
        const overlap = (minDist - dist) * 0.5;
        a.position.x -= nx * overlap;
        a.position.z -= nz * overlap;
        b.position.x += nx * overlap;
        b.position.z += nz * overlap;

        // Transfer knockback momentum to the struck enemy
        const transferSpeed = Math.max(8.5, speedA * 0.85) * (a.mass / Math.max(0.5, b.mass));
        const chainImpulse = new THREE.Vector3(nx * transferSpeed, 3.6, nz * transferSpeed);
        b.applyKnockback(chainImpulse);
        b.chainCooldown = 0.25;
        effectsManager.spawnBurst(b.position, 0xffffff, 7, 5.5);
        soundManager.playChainHit();
        knightCamera.addShake(0.14);

        // Dampen striker slightly on impact
        a.velocity.x *= 0.55;
        a.velocity.z *= 0.55;
      }
    }
  }

  if (!isGameOver && !isVictory) {
    for (const hazard of movingHazards) {
      hazard.update(elapsed, dt);
      hazard.applyHits(dummies, false);
      hazard.applyHits(enemies, false);
      hazard.applyHits([knight], true);
    }
  }

  effectsManager.update(dt);
  courtyard.update(elapsed);
  knightCamera.update(dt);
  sceneManager.render(knightCamera.camera);
}

animate();
