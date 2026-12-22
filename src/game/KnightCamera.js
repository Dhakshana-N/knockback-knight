import * as THREE from 'three';

/**
 * Third-person follow camera for the Knight with mouse-drag orbit and scroll zoom.
 */
export class KnightCamera {
  constructor(domElement, target) {
    this.domElement = domElement;
    this.target = target;

    this.camera = new THREE.PerspectiveCamera(
      55,
      window.innerWidth / window.innerHeight,
      0.1,
      160
    );

    this.yaw = 0;
    this.pitch = 0.42;
    this.distance = 8.5;
    this.minDistance = 4.5;
    this.maxDistance = 16;

    this.isDragging = false;
    this.lastPointer = { x: 0, y: 0 };
    this.keys = new Set();
    this.keyOrbitSpeed = 2.0;
    this.shakeIntensity = 0;
    this.smoothedTarget = new THREE.Vector3().copy(target.position);

    this.#bindEvents();
    this.update(1);
  }

  #bindEvents() {
    this.domElement.addEventListener('pointerdown', this.#onPointerDown);
    window.addEventListener('pointermove', this.#onPointerMove);
    window.addEventListener('pointerup', this.#onPointerUp);
    this.domElement.addEventListener('wheel', this.#onWheel, { passive: true });
    window.addEventListener('keydown', this.#onKeyDown);
    window.addEventListener('keyup', this.#onKeyUp);
    window.addEventListener('resize', this.#onResize);
  }

  #onPointerDown = (e) => {
    this.isDragging = true;
    this.lastPointer.x = e.clientX;
    this.lastPointer.y = e.clientY;
  };

  #onPointerMove = (e) => {
    if (!this.isDragging) return;
    const dx = e.clientX - this.lastPointer.x;
    const dy = e.clientY - this.lastPointer.y;
    this.lastPointer.x = e.clientX;
    this.lastPointer.y = e.clientY;

    this.yaw -= dx * 0.0065;
    this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.0055, 0.12, 1.25);
  };

  #onPointerUp = () => {
    this.isDragging = false;
  };

  #onWheel = (e) => {
    this.distance = THREE.MathUtils.clamp(
      this.distance + e.deltaY * 0.005,
      this.minDistance,
      this.maxDistance
    );
  };

  #onKeyDown = (e) => {
    this.keys.add(e.code);
  };

  #onKeyUp = (e) => {
    this.keys.delete(e.code);
  };

  #onResize = () => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
  };

  addShake(amount = 0.25) {
    this.shakeIntensity = Math.min(0.8, Math.max(this.shakeIntensity, amount));
  }

  update(dt) {
    if (this.keys.has('KeyQ')) this.yaw += this.keyOrbitSpeed * dt;
    if (this.keys.has('KeyE')) this.yaw -= this.keyOrbitSpeed * dt;

    const lookTarget = new THREE.Vector3(
      this.target.position.x,
      this.target.position.y + 1.4,
      this.target.position.z
    );

    this.smoothedTarget.lerp(lookTarget, Math.min(1, dt * 10));

    const horizDist = Math.cos(this.pitch) * this.distance;
    const vertDist = Math.sin(this.pitch) * this.distance;

    let camX = this.smoothedTarget.x + Math.sin(this.yaw) * horizDist;
    let camZ = this.smoothedTarget.z + Math.cos(this.yaw) * horizDist;
    let camY = Math.max(0.6, this.smoothedTarget.y + vertDist);

    if (this.shakeIntensity > 0.005) {
      camX += (Math.random() - 0.5) * this.shakeIntensity;
      camY += (Math.random() - 0.5) * this.shakeIntensity;
      camZ += (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 2.2);
    }

    this.camera.position.set(camX, camY, camZ);
    this.camera.lookAt(this.smoothedTarget);
  }

  dispose() {
    this.domElement.removeEventListener('pointerdown', this.#onPointerDown);
    window.removeEventListener('pointermove', this.#onPointerMove);
    window.removeEventListener('pointerup', this.#onPointerUp);
    this.domElement.removeEventListener('wheel', this.#onWheel);
    window.removeEventListener('keydown', this.#onKeyDown);
    window.removeEventListener('keyup', this.#onKeyUp);
    window.removeEventListener('resize', this.#onResize);
  }
}
