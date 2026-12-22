import * as THREE from 'three';

/**
 * Simple courtyard training dummy that reacts to knockback impulses.
 */
export class TargetDummy {
  constructor(scene, courtyard, x, z, options = {}) {
    this.scene = scene;
    this.courtyard = courtyard;
    this.radius = options.radius ?? 0.55;
    this.mass = options.mass ?? 1.0;
    this.drag = options.drag ?? 5.2;

    this.group = new THREE.Group();
    this.group.position.set(x, 0, z);

    this.velocity = new THREE.Vector3();
    this.gravity = 22.0;
    this.hitFlashTimer = 0;

    this.#buildMesh();
    this.scene.add(this.group);
  }

  #buildMesh() {
    this.bodyMat = new THREE.MeshStandardMaterial({
      color: 0xa67c52,
      roughness: 0.85,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x4b3828,
      roughness: 0.9,
    });
    const targetMat = new THREE.MeshStandardMaterial({
      color: 0xd94336,
      roughness: 0.7,
    });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.25, 10), trimMat);
    base.position.y = 0.125;
    base.castShadow = true;
    base.receiveShadow = true;
    this.group.add(base);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.5, 8), trimMat);
    post.position.y = 0.9;
    post.castShadow = true;
    this.group.add(post);

    this.torso = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.9, 10), this.bodyMat);
    this.torso.position.y = 1.15;
    this.torso.castShadow = true;
    this.group.add(this.torso);

    const bullseye = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 12), targetMat);
    bullseye.rotation.x = Math.PI / 2;
    bullseye.position.set(0, 1.2, 0.32);
    this.group.add(bullseye);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), this.bodyMat);
    head.position.y = 1.82;
    head.castShadow = true;
    this.group.add(head);
  }

  applyKnockback(impulse) {
    this.velocity.add(impulse);
    this.hitFlashTimer = 0.18;
  }

  update(dt) {
    // Ground friction
    const damping = Math.exp(-this.drag * dt);
    this.velocity.x *= damping;
    this.velocity.z *= damping;

    this.velocity.y -= this.gravity * dt;
    this.group.position.addScaledVector(this.velocity, dt);

    if (this.group.position.y <= 0) {
      this.group.position.y = 0;
      if (Math.abs(this.velocity.y) > 1.5) {
        this.velocity.y *= -0.25;
      } else {
        this.velocity.y = 0;
      }
    }

    // Bounce lightly off courtyard boundaries and obstacles
    const prevX = this.group.position.x;
    const prevZ = this.group.position.z;
    this.courtyard.resolveCollision(this.group.position, this.radius);
    if (this.group.position.x !== prevX) this.velocity.x *= -0.5;
    if (this.group.position.z !== prevZ) this.velocity.z *= -0.5;

    // Slight tilt in the direction of travel
    this.group.rotation.z = THREE.MathUtils.clamp(-this.velocity.x * 0.03, -0.35, 0.35);
    this.group.rotation.x = THREE.MathUtils.clamp(this.velocity.z * 0.03, -0.35, 0.35);

    // Hit flash
    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer -= dt;
      this.bodyMat.emissive.setHex(0x6b1d1d);
      this.bodyMat.emissiveIntensity = this.hitFlashTimer > 0 ? 1 : 0;
    } else {
      this.bodyMat.emissiveIntensity = 0;
    }
  }

  get position() {
    return this.group.position;
  }
}
