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
    this.isGrounded = true;
    this.walkSpeed = 6.5;
    this.sprintSpeed = 10.5;
    this.jumpSpeed = 8.2;
    this.gravity = 22.0;
    this.animTime = 0;

    this.keys = new Set();
    this.#buildMesh();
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

  #bindInput() {
    window.addEventListener('keydown', this.#onKeyDown);
    window.addEventListener('keyup', this.#onKeyUp);
  }

  #onKeyDown = (e) => {
    this.keys.add(e.code);
  };

  #onKeyUp = (e) => {
    this.keys.delete(e.code);
  };

  update(dt, cameraYaw) {
    const moveInput = new THREE.Vector2(0, 0);
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveInput.y += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveInput.y -= 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveInput.x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveInput.x += 1;

    const isMoving = moveInput.lengthSq() > 0;
    const isSprinting = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const speed = isSprinting ? this.sprintSpeed : this.walkSpeed;

    if (isMoving) {
      moveInput.normalize();
      const forward = new THREE.Vector3(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw));
      const right = new THREE.Vector3(Math.cos(cameraYaw), 0, -Math.sin(cameraYaw));

      const moveDir = new THREE.Vector3()
        .addScaledVector(forward, moveInput.y)
        .addScaledVector(right, moveInput.x)
        .normalize();

      this.velocity.x = moveDir.x * speed;
      this.velocity.z = moveDir.z * speed;

      const targetYaw = Math.atan2(moveDir.x, moveDir.z);
      let diff = targetYaw - this.group.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.group.rotation.y += diff * Math.min(1, dt * 12);
    } else {
      this.velocity.x *= Math.max(0, 1 - dt * 12);
      this.velocity.z *= Math.max(0, 1 - dt * 12);
    }

    if (this.keys.has('Space') && this.isGrounded) {
      this.velocity.y = this.jumpSpeed;
      this.isGrounded = false;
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
    if (isMoving && this.isGrounded) {
      this.animTime += dt * (isSprinting ? 14 : 9);
      const swing = Math.sin(this.animTime) * 0.55;
      this.leftLeg.rotation.x = swing;
      this.rightLeg.rotation.x = -swing;
      this.leftArm.rotation.x = -swing * 0.5;
      this.rightArm.rotation.x = swing * 0.5;
    } else {
      this.leftLeg.rotation.x *= 0.85;
      this.rightLeg.rotation.x *= 0.85;
      this.leftArm.rotation.x *= 0.85;
      this.rightArm.rotation.x *= 0.85;
    }
  }

  get position() {
    return this.group.position;
  }

  dispose() {
    window.removeEventListener('keydown', this.#onKeyDown);
    window.removeEventListener('keyup', this.#onKeyUp);
  }
}
