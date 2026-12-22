import * as THREE from 'three';

/**
 * Manages the Three.js renderer, scene, sky/fog, and lighting.
 */
export class SceneManager {
  constructor(canvas) {
    this.canvas = canvas;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87a8c8);
    this.scene.fog = new THREE.FogExp2(0x87a8c8, 0.011);

    this.#setupLighting();
    window.addEventListener('resize', this.handleResize);
  }

  #setupLighting() {
    this.hemiLight = new THREE.HemisphereLight(0xdceeff, 0x4b463d, 0.75);
    this.hemiLight.position.set(0, 40, 0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 2.0);
    this.sunLight.position.set(22, 34, 18);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 100;
    const shadowExtent = 34;
    this.sunLight.shadow.camera.left = -shadowExtent;
    this.sunLight.shadow.camera.right = shadowExtent;
    this.sunLight.shadow.camera.top = shadowExtent;
    this.sunLight.shadow.camera.bottom = -shadowExtent;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);
  }

  setTheme(theme = 'courtyard') {
    if (theme === 'lava') {
      this.scene.background.setHex(0x24100d);
      this.scene.fog.color.setHex(0x24100d);
      this.scene.fog.density = 0.016;
      this.hemiLight.color.setHex(0xff8c5a);
      this.hemiLight.groundColor.setHex(0x3a1208);
      this.hemiLight.intensity = 0.9;
      this.sunLight.color.setHex(0xffa066);
      this.sunLight.intensity = 1.6;
    } else {
      this.scene.background.setHex(0x87a8c8);
      this.scene.fog.color.setHex(0x87a8c8);
      this.scene.fog.density = 0.011;
      this.hemiLight.color.setHex(0xdceeff);
      this.hemiLight.groundColor.setHex(0x4b463d);
      this.hemiLight.intensity = 0.75;
      this.sunLight.color.setHex(0xfff1d6);
      this.sunLight.intensity = 2.0;
    }
  }

  handleResize = () => {
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  };

  render(camera) {
    this.renderer.render(this.scene, camera);
  }

  dispose() {
    window.removeEventListener('resize', this.handleResize);
    this.renderer.dispose();
  }
}
