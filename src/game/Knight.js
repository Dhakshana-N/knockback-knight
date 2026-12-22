import * as THREE from 'three';

/**
 * Playable Knight character with articulated mesh, movement, jump, and animation.
 */
export class Knight {
  constructor(scene, courtyard) {
    this.scene = scene;
    this.courtyard = courtyard;

    this.group = new THREE.Group();
    this.group.position.set(0, 0, 10);
    this.radius = 0.55;

    this.velocity = new THREE.Vector3();
    this.facingDirection = new THREE.Vector3(0, 0, 1);
    this.isGrounded = true;
    this.isMoving = false;
    this.isSprinting = false;
    this.isDashing = false;

    this.walkSpeed = 6.5;
    this.sprintSpeed = 10.5;
    this.groundAccel = 48.0;
    this.groundDecel = 38.0;
    this.airAccel = 18.0;
    this.airDecel = 6.0;
    this.turnSpeed = 14.0;

    this.jumpSpeed = 8.4;
    this.gravity = 22.0;
    this.coyoteTime = 0.12;
    this.coyoteTimer = 0;
    this.jumpBufferTime = 0.12;
    this.jumpBufferTimer = 0;

    this.dashSpeed = 18.0;
    this.dashDuration = 0.18;
    this.dashCooldown = 0.7;
    this.dashTimer = 0;
    this.dashCooldownTimer = 0;
    this.dashDirection = new THREE.Vector3(0, 0, 1);

    this.attackRange = 3.2;
    this.attackHalfAngle = Math.PI * 0.48;
    this.attackForce = 15.5;
    this.attackUpForce = 5.2;
    this.attackDuration = 0.22;
    this.attackCooldown = 0.42;
    this.attackTimer = 0;
    this.attackCooldownTimer = 0;
    this.isAttacking = false;

    this.isCharging = false;
    this.chargeTime = 0;
    this.maxChargeTime = 0.85;
    this.chargeRatio = 0;
    this.attackChargeRatio = 0;
    this.onAttack = null;

    this.animTime = 0;
    this.keys = new Set();
    this.pointerDownPos = null;
    this.#buildMesh();
    this.#buildShockwaveMesh();
    this.#bindInput();

    this.scene.add(this.group);
  }

  #buildMesh() {
    const armorMat = new THREE.MeshStandardMaterial({
      color: 0xb8c0cc,
      roughness: 0.35,
      metalness: 0.75,
    });
    const darkArmorMat = new THREE.MeshStandardMaterial({
      color: 0x3b414d,
      roughness: 0.5,
      metalness: 0.6,
    });
    const plumeMat = new THREE.MeshStandardMaterial({
      color: 0xc93030,
      roughness: 0.7,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xe3b341,
      roughness: 0.3,
      metalness: 0.8,
    });

    // Legs
    this.leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.7, 0.26), darkArmorMat);
    this.leftLeg.position.set(-0.18, 0.35, 0);
    this.leftLeg.castShadow = true;
    this.group.add(this.leftLeg);

    this.rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.7, 0.26), darkArmorMat);
    this.rightLeg.position.set(0.18, 0.35, 0);
    this.rightLeg.castShadow = true;
    this.group.add(this.rightLeg);

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.82, 0.44), armorMat);
    torso.position.set(0, 1.1, 0);
    torso.castShadow = true;
    this.group.add(torso);

    // Cape
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.9, 0.08), plumeMat);
    cape.position.set(0, 1.0, -0.26);
    cape.rotation.x = 0.12;
    cape.castShadow = true;
    this.group.add(cape);

    // Helmet
    const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 0.46), armorMat);
    helmet.position.set(0, 1.76, 0);
    helmet.castShadow = true;
    this.group.add(helmet);

    // Visor slit
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.06), darkArmorMat);
    visor.position.set(0, 1.76, 0.23);
    this.group.add(visor);

    // Plume
    const plume = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.38), plumeMat);
    plume.position.set(0, 2.08, -0.04);
    plume.castShadow = true;
    this.group.add(plume);

    // Left Arm + Shield
    this.leftArm = new THREE.Group();
    this.leftArm.position.set(-0.48, 1.38, 0);
    const leftArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.62, 0.22), armorMat);
    leftArmMesh.position.y = -0.24;
    leftArmMesh.castShadow = true;
    this.leftArm.add(leftArmMesh);

    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 0.56), darkArmorMat);
    shield.position.set(-0.14, -0.28, 0.12);
    shield.castShadow = true;
    this.leftArm.add(shield);

    const shieldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.2), goldMat);
    shieldTrim.position.set(-0.14, -0.28, 0.12);
    this.leftArm.add(shieldTrim);
    this.group.add(this.leftArm);

    // Right Arm + Sword
    this.rightArm = new THREE.Group();
    this.rightArm.position.set(0.48, 1.38, 0);
    const rightArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.62, 0.22), armorMat);
    rightArmMesh.position.y = -0.24;
    rightArmMesh.castShadow = true;
    this.rightArm.add(rightArmMesh);

    const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.08), goldMat);
    hilt.position.set(0, -0.52, 0.14);
    this.rightArm.add(hilt);

    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.95), armorMat);
    blade.position.set(0, -0.52, 0.62);
    blade.castShadow = true;
    this.rightArm.add(blade);
    this.group.add(this.rightArm);
  }

  #buildShockwaveMesh() {
    const geo = new THREE.RingGeometry(0.6, 1.0, 24, 1, -this.attackHalfAngle, this.attackHalfAngle * 2);
    geo.rotateX(-Math.PI / 2);
    this.shockwaveMat = new THREE.MeshBasicMaterial({
      color: 0xf6c453,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.shockwaveMesh = new THREE.Mesh(geo, this.shockwaveMat);
    this.shockwaveMesh.position.y = 0.25;
    this.shockwaveMesh.visible = false;
    this.scene.add(this.shockwaveMesh);
  }

  #bindInput() {
    window.addEventListener('keydown', this.#onKeyDown);
    window.addEventListener('keyup', this.#onKeyUp);
    window.addEventListener('pointerdown', this.#onPointerDown);
    window.addEventListener('pointerup', this.#onPointerUp);
  }

  #onPointerDown = (e) => {
    if (e.button !== 0) return;
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
    this.#startCharge();
  };

  #onPointerUp = (e) => {
    if (e.button !== 0 || !this.pointerDownPos) return;
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    this.pointerDownPos = null;
    // If the user dragged to orbit the camera, cancel the charge
    if (dx * dx + dy * dy >= 36) {
      this.#cancelCharge();
      return;
    }
    this.#releaseCharge();
  };

  #onKeyDown = (e) => {
    if (e.code === 'Space' && !e.repeat) {
      this.jumpBufferTimer = this.jumpBufferTime;
    }
    if ((e.code === 'ControlLeft' || e.code === 'KeyF') && !e.repeat) {
      this.#tryDash();
    }
    if ((e.code === 'KeyJ' || e.code === 'KeyK' || e.code === 'Enter') && !e.repeat) {
      this.#startCharge();
    }
    this.keys.add(e.code);
  };

  #onKeyUp = (e) => {
    if (e.code === 'KeyJ' || e.code === 'KeyK' || e.code === 'Enter') {
      this.#releaseCharge();
    }
    this.keys.delete(e.code);
  };

  #startCharge() {
    if (this.attackCooldownTimer > 0 || this.isAttacking) return;
    this.isCharging = true;
    this.chargeTime = 0;
    this.chargeRatio = 0;
  }

  #cancelCharge() {
    this.isCharging = false;
    this.chargeTime = 0;
    this.chargeRatio = 0;
    if (!this.isAttacking) {
      this.shockwaveMesh.visible = false;
    }
  }

  #releaseCharge() {
    if (!this.isCharging) return;
    const ratio = this.chargeRatio;
    this.isCharging = false;
    this.chargeTime = 0;
    this.chargeRatio = 0;
    this.#tryAttack(ratio);
  }

  #tryAttack(chargeRatio = 0) {
    if (this.attackCooldownTimer > 0 || this.isAttacking) return;
    this.isAttacking = true;
    this.attackChargeRatio = chargeRatio;
    this.attackTimer = this.attackDuration;
    this.attackCooldownTimer = this.attackCooldown;

    const effectiveRange = this.attackRange + chargeRatio * 1.4;
    const isFullCharge = chargeRatio >= 0.85;

    // Position and align shockwave ring in front of the knight
    this.shockwaveMesh.visible = true;
    this.shockwaveMesh.position.set(this.group.position.x, this.group.position.y + 0.3, this.group.position.z);
    // Align local +X (center of RingGeometry arc) to knight's facingDirection
    const yaw = Math.atan2(-this.facingDirection.z, this.facingDirection.x);
    this.shockwaveMesh.rotation.y = yaw;
    this.shockwaveMesh.scale.set(0.6, 0.6, 0.6);
    this.shockwaveMat.color.setHex(isFullCharge ? 0xff6e1f : 0xf6c453);
    this.shockwaveMat.opacity = isFullCharge ? 1.0 : 0.85;

    if (typeof this.onAttack === 'function') {
      this.onAttack(
        this.group.position,
        this.facingDirection,
        effectiveRange,
        this.attackHalfAngle,
        this.attackForce * (1 + chargeRatio * 0.85),
        this.attackUpForce * (1 + chargeRatio * 0.5),
        chargeRatio
      );
    }
  }

  #tryDash() {
    if (this.dashCooldownTimer > 0 || this.isDashing) return;
    this.isDashing = true;
    this.dashTimer = this.dashDuration;
    this.dashCooldownTimer = this.dashCooldown;
    this.dashDirection.copy(this.facingDirection).normalize();
  }

  update(dt, cameraYaw) {
    const moveInput = new THREE.Vector2(0, 0);
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveInput.y += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveInput.y -= 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveInput.x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveInput.x += 1;

    this.isMoving = moveInput.lengthSq() > 0;
    this.isSprinting =
      this.isMoving && (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'));
    const targetSpeed = this.isSprinting ? this.sprintSpeed : this.walkSpeed;

    // Timers
    if (this.isGrounded) {
      this.coyoteTimer = this.coyoteTime;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    this.dashCooldownTimer = Math.max(0, this.dashCooldownTimer - dt);
    this.attackCooldownTimer = Math.max(0, this.attackCooldownTimer - dt);

    if (this.isCharging) {
      this.chargeTime = Math.min(this.maxChargeTime, this.chargeTime + dt);
      this.chargeRatio = this.chargeTime / this.maxChargeTime;
      const previewScale = 0.8 + this.chargeRatio * 1.4;
      this.shockwaveMesh.visible = true;
      this.shockwaveMesh.position.set(this.group.position.x, this.group.position.y + 0.25, this.group.position.z);
      this.shockwaveMesh.rotation.y = Math.atan2(-this.facingDirection.z, this.facingDirection.x);
      this.shockwaveMesh.scale.set(previewScale, previewScale, previewScale);
      this.shockwaveMat.color.setHex(this.chargeRatio >= 0.85 ? 0xff6e1f : 0xf6c453);
      this.shockwaveMat.opacity = 0.3 + this.chargeRatio * 0.4;
    }

    if (this.isAttacking) {
      this.attackTimer -= dt;
      const progress = 1 - Math.max(0, this.attackTimer) / this.attackDuration;
      const effectiveRange = this.attackRange + this.attackChargeRatio * 1.4;
      const scale = 0.6 + progress * (effectiveRange - 0.3);
      this.shockwaveMesh.scale.set(scale, scale, scale);
      this.shockwaveMat.opacity = (1 - progress) * 0.9;
      if (this.attackTimer <= 0) {
        this.isAttacking = false;
        this.shockwaveMesh.visible = false;
      }
    }

    // Camera-relative horizontal movement vector
    const moveDir = new THREE.Vector3();
    if (this.isMoving) {
      moveInput.normalize();
      const forward = new THREE.Vector3(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw));
      const right = new THREE.Vector3(Math.cos(cameraYaw), 0, -Math.sin(cameraYaw));

      moveDir
        .addScaledVector(forward, moveInput.y)
        .addScaledVector(right, moveInput.x)
        .normalize();

      this.facingDirection.copy(moveDir);

      const targetYaw = Math.atan2(moveDir.x, moveDir.z);
      let diff = targetYaw - this.group.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.group.rotation.y += diff * Math.min(1, dt * this.turnSpeed);
    }

    // Horizontal velocity: dash impulse vs normal acceleration/deceleration
    if (this.isDashing) {
      this.dashTimer -= dt;
      this.velocity.x = this.dashDirection.x * this.dashSpeed;
      this.velocity.z = this.dashDirection.z * this.dashSpeed;
      if (this.dashTimer <= 0) {
        this.isDashing = false;
      }
    } else {
      const accel = this.isGrounded ? this.groundAccel : this.airAccel;
      const decel = this.isGrounded ? this.groundDecel : this.airDecel;
      const desiredX = this.isMoving ? moveDir.x * targetSpeed : 0;
      const desiredZ = this.isMoving ? moveDir.z * targetSpeed : 0;
      const rate = this.isMoving ? accel : decel;
      const step = Math.min(1, rate * dt / Math.max(1, targetSpeed));

      this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, desiredX, step);
      this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, desiredZ, step);
    }

    // Jump with coyote time & jump buffer
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.velocity.y = this.jumpSpeed;
      this.isGrounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
    }

    this.velocity.y -= this.gravity * dt;
    this.group.position.addScaledVector(this.velocity, dt);

    if (this.group.position.y <= 0) {
      this.group.position.y = 0;
      this.velocity.y = 0;
      this.isGrounded = true;
    }

    this.courtyard.resolveCollision(this.group.position, this.radius);

    // Procedural limb animation
    if (this.isAttacking) {
      const progress = 1 - Math.max(0, this.attackTimer) / this.attackDuration;
      const swingArc = Math.sin(progress * Math.PI);
      this.rightArm.rotation.x = -0.35 - swingArc * 1.1;
      this.rightArm.rotation.y = -0.6 + progress * 1.8;
      this.leftArm.rotation.x = -0.3;
    } else if (this.isDashing) {
      this.leftLeg.rotation.x = 0.65;
      this.rightLeg.rotation.x = -0.65;
      this.leftArm.rotation.x = -0.4;
      this.rightArm.rotation.x = -0.5;
      this.rightArm.rotation.y *= 0.8;
    } else if (this.isMoving && this.isGrounded) {
      this.animTime += dt * (this.isSprinting ? 14 : 9);
      const swing = Math.sin(this.animTime) * (this.isSprinting ? 0.68 : 0.5);
      this.leftLeg.rotation.x = swing;
      this.rightLeg.rotation.x = -swing;
      this.leftArm.rotation.x = -swing * 0.5;
      this.rightArm.rotation.x = swing * 0.5;
      this.rightArm.rotation.y *= 0.8;
    } else {
      this.leftLeg.rotation.x *= 0.85;
      this.rightLeg.rotation.x *= 0.85;
      this.leftArm.rotation.x *= 0.85;
      this.rightArm.rotation.x *= 0.85;
      this.rightArm.rotation.y *= 0.8;
    }
  }

  get position() {
    return this.group.position;
  }

  dispose() {
    window.removeEventListener('keydown', this.#onKeyDown);
    window.removeEventListener('keyup', this.#onKeyUp);
    window.removeEventListener('pointerdown', this.#onPointerDown);
    window.removeEventListener('pointerup', this.#onPointerUp);
  }
}
