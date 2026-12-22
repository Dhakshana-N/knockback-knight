import * as THREE from 'three';

const _toKnight = new THREE.Vector3();
const _sep = new THREE.Vector3();

/**
 * Basic enemy that pursues the knight and reacts to knockback impulses.
 */
export class Enemy {
  constructor(scene, courtyard, x, z, options = {}) {
    this.scene = scene;
    this.courtyard = courtyard;

    this.radius = options.radius ?? (options.isHeavy || (options.mass ?? 1) >= 1.35 ? 0.72 : 0.55);
    this.mass = options.mass ?? 1.0;
    this.isHeavy = options.isHeavy ?? options.type === 'heavy' ?? this.mass >= 1.35;
    this.knockbackResistance = options.knockbackResistance ?? (this.isHeavy ? 0.6 : 1.0);
    this.stunDuration = options.stunDuration ?? (this.isHeavy ? 0.28 : 0.42);
    this.drag = options.drag ?? 5.2;
    this.moveSpeed = options.moveSpeed ?? (this.isHeavy ? 2.8 : 3.6);
    this.stopDistance = options.stopDistance ?? 1.35;
    this.turnSpeed = this.isHeavy ? 6.5 : 9.0;

    this.group = new THREE.Group();
    this.group.position.set(x, 0, z);
    if (this.isHeavy) {
      this.group.scale.set(1.26, 1.2, 1.26);
    }

    this.velocity = new THREE.Vector3();
    this.gravity = 22.0;
    this.hitFlashTimer = 0;
    this.stunTimer = 0;
    this.animTime = Math.random() * Math.PI * 2;

    this.#buildMesh(options.color ?? 0x4f3548);
    this.scene.add(this.group);
  }

  #buildMesh(primaryColor) {
    this.bodyMat = new THREE.MeshStandardMaterial({
      color: primaryColor,
      roughness: 0.65,
      metalness: 0.25,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x26262c,
      roughness: 0.7,
      metalness: 0.4,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });

    // Legs
    this.leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.58, 0.22), darkMat);
    this.leftLeg.position.set(-0.16, 0.29, 0);
    this.leftLeg.castShadow = true;
    this.group.add(this.leftLeg);

    this.rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.58, 0.22), darkMat);
    this.rightLeg.position.set(0.16, 0.29, 0);
    this.rightLeg.castShadow = true;
    this.group.add(this.rightLeg);

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.72, 0.4), this.bodyMat);
    torso.position.set(0, 0.96, 0);
    torso.castShadow = true;
    this.group.add(torso);

    // Head
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), this.bodyMat);
    head.position.set(0, 1.54, 0);
    head.castShadow = true;
    this.group.add(head);

    // Glowing eyes
    const leftEye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.04), eyeMat);
    leftEye.position.set(-0.1, 1.56, 0.21);
    this.group.add(leftEye);

    const rightEye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.04), eyeMat);
    rightEye.position.set(0.1, 1.56, 0.21);
    this.group.add(rightEye);

    // Arms
    this.leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.54, 0.18), darkMat);
    this.leftArm.position.set(-0.42, 1.0, 0);
    this.leftArm.castShadow = true;
    this.group.add(this.leftArm);

    this.rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.54, 0.18), darkMat);
    this.rightArm.position.set(0.42, 1.0, 0);
    this.rightArm.castShadow = true;
    this.group.add(this.rightArm);

    if (this.isHeavy) {
      const armorMat = new THREE.MeshStandardMaterial({
        color: 0x3b3f4a,
        roughness: 0.4,
        metalness: 0.75,
      });
      // Thick shoulder pauldrons
      const leftPauldron = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.38), armorMat);
      leftPauldron.position.set(-0.46, 1.3, 0);
      leftPauldron.castShadow = true;
      this.group.add(leftPauldron);

      const rightPauldron = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.38), armorMat);
      rightPauldron.position.set(0.46, 1.3, 0);
      rightPauldron.castShadow = true;
      this.group.add(rightPauldron);

      // Heavy iron crown/helm crest
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.5), armorMat);
      crest.position.set(0, 1.8, 0);
      crest.castShadow = true;
      this.group.add(crest);
    }
  }

  applyKnockback(impulse) {
    this.velocity.addScaledVector(impulse, this.knockbackResistance);
    this.hitFlashTimer = 0.2;
    this.stunTimer = this.stunDuration;
  }

  update(dt, knightPosition, otherEnemies = []) {
    if (this.stunTimer > 0) {
      this.stunTimer -= dt;
    }

    // Pursue AI when not stunned by knockback
    if (this.stunTimer <= 0) {
      _toKnight.subVectors(knightPosition, this.group.position);
      _toKnight.y = 0;
      const dist = _toKnight.length();

      if (dist > 1e-4) {
        _toKnight.divideScalar(dist);

        // Rotate smoothly toward the knight
        const targetYaw = Math.atan2(_toKnight.x, _toKnight.z);
        let diff = targetYaw - this.group.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.group.rotation.y += diff * Math.min(1, dt * this.turnSpeed);
      }

      let desiredX = 0;
      let desiredZ = 0;
      if (dist > this.stopDistance) {
        desiredX = _toKnight.x * this.moveSpeed;
        desiredZ = _toKnight.z * this.moveSpeed;
      }

      // Soft separation from other enemies
      for (const other of otherEnemies) {
        if (other === this) continue;
        _sep.subVectors(this.group.position, other.group.position);
        _sep.y = 0;
        const dSq = _sep.lengthSq();
        const minSep = this.radius + other.radius + 0.35;
        if (dSq > 1e-5 && dSq < minSep * minSep) {
          const d = Math.sqrt(dSq);
          const strength = ((minSep - d) / minSep) * 3.0;
          desiredX += (_sep.x / d) * strength;
          desiredZ += (_sep.z / d) * strength;
        }
      }

      const steer = Math.min(1, dt * 8.0);
      this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, desiredX, steer);
      this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, desiredZ, steer);

      // Simple walk animation
      const speed = Math.hypot(this.velocity.x, this.velocity.z);
      if (speed > 0.35) {
        this.animTime += dt * 9;
        const swing = Math.sin(this.animTime) * 0.45;
        this.leftLeg.rotation.x = swing;
        this.rightLeg.rotation.x = -swing;
        this.leftArm.rotation.x = -swing * 0.6;
        this.rightArm.rotation.x = swing * 0.6;
      }
    } else {
      // Knockback sliding friction
      const damping = Math.exp(-this.drag * dt);
      this.velocity.x *= damping;
      this.velocity.z *= damping;
    }

    // Gravity & ground bounce
    this.velocity.y -= this.gravity * dt;
    this.group.position.addScaledVector(this.velocity, dt);

    if (this.group.position.y <= 0) {
      this.group.position.y = 0;
      if (Math.abs(this.velocity.y) > 1.5) {
        this.velocity.y *= -0.2;
      } else {
        this.velocity.y = 0;
      }
    }

    // Courtyard walls and obstacles
    const prevX = this.group.position.x;
    const prevZ = this.group.position.z;
    this.courtyard.resolveCollision(this.group.position, this.radius);
    if (this.group.position.x !== prevX) this.velocity.x *= -0.45;
    if (this.group.position.z !== prevZ) this.velocity.z *= -0.45;

    // Slight knockback tilt
    this.group.rotation.z = THREE.MathUtils.clamp(-this.velocity.x * 0.025, -0.3, 0.3);
    this.group.rotation.x = THREE.MathUtils.clamp(this.velocity.z * 0.025, -0.3, 0.3);

    // Hit flash
    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer -= dt;
      this.bodyMat.emissive.setHex(0x8a1c1c);
      this.bodyMat.emissiveIntensity = this.hitFlashTimer > 0 ? 1 : 0;
    } else {
      this.bodyMat.emissiveIntensity = 0;
    }
  }

  get position() {
    return this.group.position;
  }
}
