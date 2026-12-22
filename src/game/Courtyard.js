import * as THREE from 'three';

/**
 * Builds the castle courtyard environment and exposes simple collision bounds.
 */
export class Courtyard {
  constructor(scene, pitSpecs = null, theme = 'courtyard') {
    this.scene = scene;
    this.group = new THREE.Group();
    this.halfSize = 22;
    this.obstacles = [];
    this.pits = [];
    this.pitGroup = new THREE.Group();
    this.flames = [];
    this.theme = theme;

    this.#buildFloor();
    this.#buildPerimeterWalls();
    this.#buildCornerTowers();
    this.#buildGatehouse();
    this.#buildCenterpiece();
    this.#buildBraziers();
    this.group.add(this.pitGroup);
    this.setPits(pitSpecs);

    this.scene.add(this.group);
  }

  setTheme(theme = 'courtyard') {
    this.theme = theme;
    const isLava = theme === 'lava';
    if (this.floorMat) {
      this.floorMat.color.setHex(isLava ? 0x2c2220 : 0x6f7378);
    }
    if (this.wallMat) {
      this.wallMat.color.setHex(isLava ? 0x3b2a27 : 0x7c8087);
    }
    if (this.trimMat) {
      this.trimMat.color.setHex(isLava ? 0x261a18 : 0x5e6268);
    }
    if (this.towerMat) {
      this.towerMat.color.setHex(isLava ? 0x332421 : 0x6c7078);
    }
    if (this.roofMat) {
      this.roofMat.color.setHex(isLava ? 0x591e14 : 0x3f4a5c);
    }
    if (this.waterMat) {
      this.waterMat.color.setHex(isLava ? 0xff4d14 : 0x3b82a6);
      this.waterMat.emissive.setHex(isLava ? 0xaa2405 : 0x000000);
    }
    this.#buildPits(this.pits.length ? [...this.pits] : null);
  }

  #buildFloor() {
    const size = this.halfSize * 2 + 4;
    const floorGeo = new THREE.PlaneGeometry(size, size);
    this.floorMat = new THREE.MeshStandardMaterial({
      color: 0x6f7378,
      roughness: 0.92,
      metalness: 0.05,
    });
    const floor = new THREE.Mesh(floorGeo, this.floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.group.add(floor);

    // Subtle stone tile grid lines
    const grid = new THREE.GridHelper(this.halfSize * 2, 22, 0x4b4e54, 0x585c62);
    grid.position.y = 0.01;
    this.group.add(grid);
  }

  #buildPerimeterWalls() {
    this.wallMat = new THREE.MeshStandardMaterial({
      color: 0x7c8087,
      roughness: 0.88,
    });
    this.trimMat = new THREE.MeshStandardMaterial({
      color: 0x5e6268,
      roughness: 0.9,
    });

    const wallHeight = 5.5;
    const wallThickness = 2.2;
    const span = this.halfSize * 2;
    const offset = this.halfSize + wallThickness / 2;

    const addWallSegment = (x, z, width, depth) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(width, wallHeight, depth), this.wallMat);
      wall.position.set(x, wallHeight / 2, z);
      wall.castShadow = true;
      wall.receiveShadow = true;
      this.group.add(wall);

      // Battlements (crenellations)
      const isHorizontal = width > depth;
      const length = isHorizontal ? width : depth;
      const count = Math.floor(length / 2.6);
      for (let i = 0; i < count; i++) {
        const t = -length / 2 + 1.3 + i * 2.6;
        const merlon = new THREE.Mesh(
          new THREE.BoxGeometry(isHorizontal ? 1.4 : wallThickness * 0.85, 1.1, isHorizontal ? wallThickness * 0.85 : 1.4),
          this.trimMat
        );
        merlon.position.set(
          isHorizontal ? x + t : x,
          wallHeight + 0.55,
          isHorizontal ? z : z + t
        );
        merlon.castShadow = true;
        merlon.receiveShadow = true;
        this.group.add(merlon);
      }
    };

    // North, East, West full walls
    addWallSegment(0, -offset, span, wallThickness);
    addWallSegment(offset, 0, wallThickness, span);
    addWallSegment(-offset, 0, wallThickness, span);

    // South wall split around gatehouse
    const sideWidth = (span - 8) / 2;
    addWallSegment(-this.halfSize + sideWidth / 2, offset, sideWidth, wallThickness);
    addWallSegment(this.halfSize - sideWidth / 2, offset, sideWidth, wallThickness);
  }

  #buildCornerTowers() {
    this.towerMat = new THREE.MeshStandardMaterial({ color: 0x6c7078, roughness: 0.86 });
    this.roofMat = new THREE.MeshStandardMaterial({ color: 0x3f4a5c, roughness: 0.7 });
    const offset = this.halfSize + 1.1;

    const corners = [
      [-offset, -offset],
      [offset, -offset],
      [-offset, offset],
      [offset, offset],
    ];

    for (const [x, z] of corners) {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.1, 10, 12), this.towerMat);
      tower.position.set(x, 5, z);
      tower.castShadow = true;
      tower.receiveShadow = true;
      this.group.add(tower);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 3.6, 12), this.roofMat);
      roof.position.set(x, 11.8, z);
      roof.castShadow = true;
      this.group.add(roof);
    }
  }

  #buildGatehouse() {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x646870, roughness: 0.88 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x4e3524, roughness: 0.9 });
    const z = this.halfSize + 1.1;

    // Gate pillars
    for (const x of [-4.2, 4.2]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 8, 2.8), stoneMat);
      pillar.position.set(x, 4, z);
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      this.group.add(pillar);
    }

    // Gate lintel
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(10.8, 2.4, 2.8), stoneMat);
    lintel.position.set(0, 7.2, z);
    lintel.castShadow = true;
    lintel.receiveShadow = true;
    this.group.add(lintel);

    // Closed portcullis / heavy gate doors
    const gate = new THREE.Mesh(new THREE.BoxGeometry(6.2, 6, 0.5), woodMat);
    gate.position.set(0, 3, z);
    gate.castShadow = true;
    gate.receiveShadow = true;
    this.group.add(gate);
  }

  #buildCenterpiece() {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x858990, roughness: 0.8 });
    this.waterMat = new THREE.MeshStandardMaterial({
      color: 0x3b82a6,
      roughness: 0.15,
      metalness: 0.25,
    });

    const basin = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 0.9, 16), stoneMat);
    basin.position.set(0, 0.45, 0);
    basin.castShadow = true;
    basin.receiveShadow = true;
    this.group.add(basin);

    const water = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.7, 0.78, 16), this.waterMat);
    water.position.set(0, 0.52, 0);
    water.receiveShadow = true;
    this.group.add(water);

    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, 2.4, 12), stoneMat);
    spire.position.set(0, 1.5, 0);
    spire.castShadow = true;
    this.group.add(spire);

    this.obstacles.push({ x: 0, z: 0, radius: 3.6 });
  }

  #buildBraziers() {
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x2a2d34,
      roughness: 0.5,
      metalness: 0.7,
    });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xff8c2b });

    const positions = [
      [-8, -8],
      [8, -8],
      [-8, 8],
      [8, 8],
    ];

    for (const [x, z] of positions) {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 1.2, 8), ironMat);
      stand.position.set(x, 0.6, z);
      stand.castShadow = true;
      stand.receiveShadow = true;
      this.group.add(stand);

      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.7, 6), flameMat);
      flame.position.set(x, 1.45, z);
      this.group.add(flame);
      this.flames.push(flame);

      const light = new THREE.PointLight(0xff8a33, 4.5, 14, 1.8);
      light.position.set(x, 1.8, z);
      this.group.add(light);

      this.obstacles.push({ x, z, radius: 0.75 });
    }
  }

  setPits(customSpecs) {
    while (this.pitGroup.children.length > 0) {
      this.pitGroup.remove(this.pitGroup.children[0]);
    }
    this.pits = [];
    this.#buildPits(customSpecs);
  }

  #buildPits(customSpecs) {
    while (this.pitGroup.children.length > 0) {
      this.pitGroup.remove(this.pitGroup.children[0]);
    }
    this.pits = [];

    const isLava = this.theme === 'lava';
    this.lavaMat = new THREE.MeshBasicMaterial({
      color: isLava ? 0xff4d14 : 0x090b10,
    });
    const rimMat = new THREE.MeshStandardMaterial({
      color: isLava ? 0x261714 : 0x3e4249,
      roughness: 0.92,
    });
    this.warningMat = new THREE.MeshBasicMaterial({
      color: isLava ? 0xffb347 : 0xb8382a,
      transparent: true,
      opacity: isLava ? 0.75 : 0.45,
      side: THREE.DoubleSide,
    });

    const pitSpecs = customSpecs ?? [
      { x: -12, z: 0, radius: 3.0 },
      { x: 12, z: 0, radius: 3.0 },
      { x: 0, z: -13, radius: 3.2 },
    ];

    for (const spec of pitSpecs) {
      this.pits.push(spec);

      // Dark abyssal hole or molten lava pool
      const hole = new THREE.Mesh(
        new THREE.CircleGeometry(spec.radius, 24),
        this.lavaMat
      );
      hole.rotation.x = -Math.PI / 2;
      hole.position.set(spec.x, 0.02, spec.z);
      this.pitGroup.add(hole);

      // Stone rim around the pit edge
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(spec.radius + 0.12, 0.24, 8, 28),
        rimMat
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.set(spec.x, 0.06, spec.z);
      rim.receiveShadow = true;
      this.pitGroup.add(rim);

      // Subtle inner warning ring
      const warning = new THREE.Mesh(
        new THREE.RingGeometry(spec.radius - 0.35, spec.radius - 0.15, 24),
        this.warningMat
      );
      warning.rotation.x = -Math.PI / 2;
      warning.position.set(spec.x, 0.03, spec.z);
      this.pitGroup.add(warning);
    }
  }

  /**
   * Returns the pit containing the given position, or null if safe ground.
   */
  getPitAt(position, margin = 0.25) {
    for (const pit of this.pits) {
      const dx = position.x - pit.x;
      const dz = position.z - pit.z;
      const r = Math.max(0.1, pit.radius - margin);
      if (dx * dx + dz * dz <= r * r) {
        return pit;
      }
    }
    return null;
  }

  /**
   * Returns the hazard type ('lava' or 'pit') at the given position, or null.
   */
  getHazardTypeAt(position, margin = 0.25) {
    if (!this.getPitAt(position, margin)) return null;
    return this.theme === 'lava' ? 'lava' : 'pit';
  }

  update(elapsedTime) {
    for (let i = 0; i < this.flames.length; i++) {
      const flicker = 0.9 + Math.sin(elapsedTime * 10 + i * 1.7) * 0.14;
      this.flames[i].scale.set(1, flicker, 1);
    }
    if (this.theme === 'lava' && this.warningMat) {
      this.warningMat.opacity = 0.6 + Math.sin(elapsedTime * 4.5) * 0.2;
    }
  }

  /**
   * Keeps an entity inside the courtyard walls and outside solid obstacles.
   */
  resolveCollision(position, entityRadius) {
    const limit = this.halfSize - entityRadius;
    position.x = Math.max(-limit, Math.min(limit, position.x));
    position.z = Math.max(-limit, Math.min(limit, position.z));

    for (const obs of this.obstacles) {
      const dx = position.x - obs.x;
      const dz = position.z - obs.z;
      const minDist = obs.radius + entityRadius;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDist * minDist && distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const push = (minDist - dist) / dist;
        position.x += dx * push;
        position.z += dz * push;
      }
    }
  }
}
