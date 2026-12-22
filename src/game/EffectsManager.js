import * as THREE from 'three';

/**
 * Lightweight particle burst manager for knockback impacts and hazard defeats.
 */
export class EffectsManager {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.geo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
  }

  spawnBurst(position, colorHex = 0xf6c453, count = 10, speed = 7.0) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.geo, mat);
      mesh.position.set(position.x, position.y + 0.85, position.z);
      const angle = Math.random() * Math.PI * 2;
      const spread = 0.4 + Math.random() * 0.9;
      const velocity = new THREE.Vector3(
        Math.cos(angle) * speed * spread,
        3.5 + Math.random() * 4.5,
        Math.sin(angle) * speed * spread
      );
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        velocity,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
      });
    }
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.velocity.y -= 18 * dt;
      p.mesh.position.addScaledVector(p.velocity, dt);
      p.mesh.rotation.x += 8 * dt;
      p.mesh.rotation.y += 6 * dt;
      const s = Math.max(0.01, p.life / p.maxLife);
      p.mesh.scale.set(s, s, s);
    }
  }
}
