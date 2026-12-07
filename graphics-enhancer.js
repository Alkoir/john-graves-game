import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { SSAOPass } from "three/addons/postprocessing/SSAOPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { SMAAPass } from "three/addons/postprocessing/SMAAPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { Sky } from "three/addons/objects/Sky.js";

const VignetteShader = {
  uniforms: {
    tDiffuse: { value: null },
    offset: { value: 0.34 },
    darkness: { value: 0.1 }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float offset;
    uniform float darkness;
    varying vec2 vUv;
    void main() {
      vec4 color = texture2D(tDiffuse, vUv);
      vec2 centered = (vUv - 0.5) * 1.4142;
      float vignette = smoothstep(offset, 1.08, length(centered));
      color.rgb *= 1.0 - vignette * darkness;
      gl_FragColor = color;
    }
  `
};

export class GraphicsEnhancer {
  constructor(THREE, renderer, scene, camera, { quality = "auto", isMobile = false } = {}) {
    this.THREE = THREE;
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.quality = quality;
    this.isMobile = isMobile;
    this.failed = false;
    this.composer = null;
    this.passes = [];

    this.setupSky();
    this.setupPostProcessing();
    this.setQuality(quality);
  }

  setupSky() {
    const sky = new Sky();
    sky.name = "Dead Angle atmospheric sky";
    sky.scale.setScalar(190);
    sky.renderOrder = -100;
    const uniforms = sky.material.uniforms;
    uniforms.turbidity.value = 11;
    uniforms.rayleigh.value = 0.72;
    uniforms.mieCoefficient.value = 0.006;
    uniforms.mieDirectionalG.value = 0.82;

    const sun = new this.THREE.Vector3();
    sun.setFromSphericalCoords(
      1,
      this.THREE.MathUtils.degToRad(83),
      this.THREE.MathUtils.degToRad(205)
    );
    uniforms.sunPosition.value.copy(sun);

    this.scene.background = null;
    this.scene.add(sky);
    this.sky = sky;
  }

  setupPostProcessing() {
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.ssaoPass = new SSAOPass(this.scene, this.camera, width, height);
    this.ssaoPass.kernelRadius = 9;
    this.ssaoPass.minDistance = 0.0015;
    this.ssaoPass.maxDistance = 0.085;

    const strength = this.quality === "low" ? 0.18 : 0.26;
    this.bloomPass = new UnrealBloomPass(
      new this.THREE.Vector2(width, height),
      strength,
      0.55,
      1.0
    );
    this.vignettePass = new ShaderPass(VignetteShader);
    this.smaaPass = new SMAAPass(width * this.renderer.getPixelRatio(), height * this.renderer.getPixelRatio());
    this.outputPass = new OutputPass();

    this.passes = [
      this.renderPass,
      this.ssaoPass,
      this.bloomPass,
      this.vignettePass,
      this.smaaPass,
      this.outputPass
    ];
    for (const pass of this.passes) this.composer.addPass(pass);
    this.composer.setPixelRatio(this.renderer.getPixelRatio());
    this.composer.setSize(width, height);
  }

  setQuality(quality = "auto") {
    this.quality = quality;
    if (!this.ssaoPass || !this.bloomPass) return;
    this.ssaoPass.enabled = quality !== "low" && !this.isMobile;
    this.smaaPass.enabled = !this.isMobile;
    this.bloomPass.strength = quality === "low" ? 0.16 : quality === "medium" ? 0.21 : 0.26;
    this.vignettePass.uniforms.darkness.value = quality === "low" ? 0.06 : 0.1;
  }

  setPixelRatio(ratio) {
    if (!this.composer || this.failed) return;
    this.composer.setPixelRatio(ratio);
  }

  resize(width, height) {
    if (!this.composer || this.failed) return;
    this.composer.setSize(Math.max(1, width), Math.max(1, height));
  }

  render() {
    if (!this.composer || this.failed) {
      this.renderer.render(this.scene, this.camera);
      return;
    }
    try {
      this.composer.render();
    } catch (error) {
      this.failed = true;
      console.error("[DEAD ANGLE GRAPHICS] Post-processing failed; reverting to direct rendering.", error);
      try { this.composer.dispose(); } catch (_) {}
      this.composer = null;
      this.renderer.render(this.scene, this.camera);
    }
  }

  dispose() {
    if (this.composer) this.composer.dispose();
    if (this.sky) {
      this.scene.remove(this.sky);
      this.sky.geometry.dispose();
      this.sky.material.dispose();
    }
    this.composer = null;
    this.sky = null;
  }
}
