import * as THREE from 'three';

const _pushDir = new THREE.Vector3();

/**
 * Predictable sliding hazard that sweeps smoothly between two points on a visible track.
 */
export class MovingHazard {
  constructor(scene, spec) {
    this.scene = scene;
    this.start = new THREE.Vector3(spec.start.x, 0, spec.start.z);
    this.end = new THREE.Vector3(spec.end.x, 0, spec.end.z);
    this.period = spec.period ?? 4.0;
    this.phase = spec.phase ?? 0;
    this.radius = spec.radius ?? 1.15;
    this.knockbackForce = spec.knockbackForce ?? 14.0;
    this.hitCooldowns = new Map();

    this.group = new THREE.Group();
    this.trackGroup = new THREE.Group();
    this.#buildTrack(spec.theme === 'lava');
    this.#buildBlock(spec.theme === 'lava');

    this.scene.add(this.trackGroup);
    this.scene.add(this.group);
    this.update(0, 0);
  }

  #buildTrack(isLava) {
    const length = this.start.distanceTo(this.end);
    const mid = new THREE.Vector3().addVectors(this.start, this.end).multiplyScalar(0.5);
    const angle = Math.atan2(this.end.x - this.start.x, this.end.z - this.start.z);

    const railMat = new THREE.MeshStandardMaterial({
      color: isLava ? 0x4a2a24 : 0x454950,
      roughness: 0.85,
      metalness: 0.4,
    });
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, length), railMat);
    rail.position.set(mid.x, 0.04, mid.z);
    rail.rotation.y = angle;
    rail.receiveShadow = true;
    this.trackGroup.add(rail);

    // End bumpers to show the exact turning points
    const bumperGeo = new THREE.CylinderGeometry(0.32, 0.36, 0.4, 8);
    for (const pt of [this.start, this.end]) {
      const bumper = new THREE.Mesh(bumperGeo, railMat);
      bumper.position.set(pt.x, 0.2, pt.z);
      bumper.castShadow = true;
      this.trackGroup.add(bumper);
    }
  }

  #buildBlock(isLava) {
    const ironMat = new THREE.MeshStandardMaterial({
      color: isLava ? 0x3b2622 : 0x343842,
      roughness: 0.45,
      metalness: 0.78,
    });
    const accentMat = new THREE.MeshBasicMaterial({
      color: isLava ? 0xff5a1f : 0xf6c453,
    });

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(this.radius * 1.6, 1.8, this.radius * 1.6),
      ironMat
    );
    body.position.y = 0.9;
    body.castShadow = true;
    body.receiveShadow = true;
    this.group.add(body);

    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(this.radius * 1.66, 0.22, this.radius * 1.66),
      accentMat
    );
    stripe.position.y = 0.9;
    this.group.add(stripe);
  }

  update(elapsed, dt) {
    // Predictable smooth sinusoidal sweep between start and end
    const t = 0.5 - 0.5 * Math.cos(((elapsed / this.period) + this.phase) * Math.PI * 2);
    this.group.position.lerpVectors(this.start, this.end, t);

    // Decay per-entity hit cooldowns
    for (const [entity, remaining] of this.hitCooldowns.entries()) {
      const next = remaining - dt;
      if (next <= 0) {
        this.hitCooldowns.delete(entity);
      } else {
        this.hitCooldowns.set(entity, next);
      }
    }
  }

  applyHits(entities, isKnight = false) {
    for (const entity of entities) {
      if (entity.falling || this.hitCooldowns.has(entity)) continue;
      _pushDir.subVectors(entity.position, this.group.position);
      _pushDir.y = 0;
      const dist = _pushDir.length();
      const minDist = this.radius + (entity.radius ?? 0.55);
      if (dist < minDist && dist > 1e-4) {
        _pushDir.divideScalar(dist);
        const force = isKnight ? this.knockbackForce * 0.6 : this.knockbackForce;
        const impulse = new THREE.Vector3(
          _pushDir.x * force,
          isKnight ? 3.5 : 5.0,
          _pushDir.z * force
        );
        if (typeof entity.applyKnockback === 'function') {
          entity.applyKnockback(impulse);
        } else if (entity.velocity) {
          entity.velocity.add(impulse);
        }
        this.hitCooldowns.set(entity, 0.45);
      }
    }
  }

  dispose() {
    this.scene.remove(this.trackGroup);
    this.scene.remove(this.group);
  }
}
