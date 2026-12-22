import * as THREE from 'three';

const _radial = new THREE.Vector3();
const _blendedDir = new THREE.Vector3();

/**
 * Computes a normalized horizontal push direction and an initial speed
 * calibrated so an entity with exponential ground drag travels `distance` units.
 *
 * For exponential decay v(t) = v0 * exp(-drag * t):
 *   total distance = integral(v(t) dt, 0..inf) = v0 / drag  =>  v0 = distance * drag
 */
export function computePush({
  origin,
  facingDirection,
  targetPosition,
  range,
  minDistance = 2.0,
  maxDistance = 6.5,
  facingWeight = 0.35,
  drag = 5.2,
  mass = 1.0,
  upForce = 5.0,
}) {
  _radial.subVectors(targetPosition, origin);
  _radial.y = 0;
  const distFromAttacker = _radial.length();

  if (distFromAttacker > 1e-4) {
    _radial.divideScalar(distFromAttacker);
  } else {
    _radial.copy(facingDirection).setY(0).normalize();
  }

  // Blend radial (origin -> target) with attacker's facing direction
  _blendedDir
    .copy(_radial)
    .multiplyScalar(1 - facingWeight)
    .addScaledVector(facingDirection, facingWeight);
  _blendedDir.y = 0;
  if (_blendedDir.lengthSq() > 1e-6) {
    _blendedDir.normalize();
  } else {
    _blendedDir.copy(_radial);
  }

  // Distance falloff: closer targets are pushed farther than edge hits
  const t = THREE.MathUtils.clamp(distFromAttacker / Math.max(0.01, range), 0, 1);
  const pushDistance = THREE.MathUtils.lerp(maxDistance, minDistance, t * 0.65);

  const safeMass = Math.max(0.25, mass);
  const effectiveDistance = pushDistance / safeMass;
  const speed = effectiveDistance * drag;

  return {
    direction: _blendedDir.clone(),
    distance: effectiveDistance,
    impulse: new THREE.Vector3(_blendedDir.x * speed, upForce / safeMass, _blendedDir.z * speed),
  };
}
