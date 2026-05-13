import './style.css';
import * as THREE from 'three';
import { gsap } from 'gsap';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';

class Experience {
  constructor() {
    this.container = document.getElementById('canvas-container');
    
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    
    this.mouse = new THREE.Vector2();
    this.targetMouse = new THREE.Vector2();
    this.raycaster = new THREE.Raycaster();
    
    this.init();
  }

  init() {
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ReinhardToneMapping;
    this.renderer.setClearColor(0x050505, 1);
    this.container.appendChild(this.renderer.domElement);

    this.camera.position.z = 8;

    // Post processing setup
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      1.2, 0.4, 0.85
    );
    this.composer.addPass(bloomPass);

    this.bokehPass = new BokehPass(this.scene, this.camera, {
      focus: 8.0,
      aperture: 0.001,
      maxblur: 0.01,
      width: window.innerWidth,
      height: window.innerHeight
    });
    this.composer.addPass(this.bokehPass);

    this.createLights();
    this.createGalaxy();
    this.createParticles();
    this.createSpheres();
    this.addEventListeners();
    this.animate();
  }

  createLights() {
    this.scene.add(new THREE.AmbientLight(0x404040, 0.5));

    const purpleLight = new THREE.PointLight(0x7000ff, 20, 30);
    purpleLight.position.set(-10, 5, 5);
    this.scene.add(purpleLight);

    const blueLight = new THREE.PointLight(0x00f2ff, 20, 30);
    blueLight.position.set(10, -5, 5);
    this.scene.add(blueLight);

    // Volumetric-like "God Ray" light
    const spotLight = new THREE.SpotLight(0x00f2ff, 50);
    spotLight.position.set(0, 10, 0);
    spotLight.angle = Math.PI / 6;
    spotLight.penumbra = 1;
    spotLight.decay = 2;
    spotLight.distance = 50;
    this.scene.add(spotLight);
  }

  createGalaxy() {
    this.galaxy = new THREE.Group();
    const starCount = 10000;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);
    const sizes = new Float32Array(starCount);

    for (let i = 0; i < starCount; i++) {
      const r = Math.random() * 50;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 2;
      
      positions[i * 3] = r * Math.sin(theta) * Math.cos(phi);
      positions[i * 3 + 1] = r * Math.sin(theta) * Math.sin(phi);
      positions[i * 3 + 2] = r * Math.cos(theta);

      const color = new THREE.Color();
      color.setHSL(Math.random() * 0.2 + 0.5, 0.8, 0.8);
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;

      sizes[i] = Math.random() * 0.1;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    const material = new THREE.PointsMaterial({
      size: 0.05,
      vertexColors: true,
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending
    });

    this.galaxyPoints = new THREE.Points(geometry, material);
    this.galaxy.add(this.galaxyPoints);
    this.scene.add(this.galaxy);
  }

  createParticles() {
    const particleCount = 2000;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const velocities = new Float32Array(particleCount * 3);
    const twinkles = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = THREE.MathUtils.randFloatSpread(40);
      positions[i * 3 + 1] = THREE.MathUtils.randFloatSpread(40);
      positions[i * 3 + 2] = THREE.MathUtils.randFloatSpread(20) - 10;
      
      velocities[i * 3] = (Math.random() - 0.5) * 0.02;
      velocities[i * 3 + 1] = Math.random() * 0.05 + 0.02; // Upward anti-gravity
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.02;

      twinkles[i] = Math.random() * Math.PI * 2;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.particleTwinkles = twinkles;
    this.particleVelocities = velocities;

    const material = new THREE.PointsMaterial({
      size: 0.08,
      color: 0x00f2ff,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.mainParticles = new THREE.Points(geometry, material);
    this.scene.add(this.mainParticles);
  }

  createSpheres() {
    this.spheres = new THREE.Group();
    const geometry = new THREE.SphereGeometry(1, 64, 64);
    const colors = [0x00f2ff, 0x7000ff, 0xff00c8];

    for (let i = 0; i < 15; i++) {
      const material = new THREE.MeshStandardMaterial({
        color: colors[i % colors.length],
        emissive: colors[i % colors.length],
        emissiveIntensity: 3,
        metalness: 1,
        roughness: 0.05
      });

      const mesh = new THREE.Mesh(geometry, material);
      const scale = Math.random() * 0.5 + 0.2;
      mesh.scale.set(scale, scale, scale);
      
      mesh.position.set(
        THREE.MathUtils.randFloatSpread(20),
        THREE.MathUtils.randFloatSpread(20),
        THREE.MathUtils.randFloatSpread(10) - 5
      );

      mesh.userData = {
        originalPos: mesh.position.clone(),
        velocity: new THREE.Vector3(0, Math.random() * 0.01 + 0.005, 0),
        phase: Math.random() * Math.PI * 2
      };

      this.spheres.add(mesh);
    }
    this.scene.add(this.spheres);
  }

  addEventListeners() {
    window.addEventListener('mousemove', (e) => {
      this.targetMouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
      this.targetMouse.y = -(e.clientY / window.innerHeight - 0.5) * 2;
    });

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.composer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  animate() {
    requestAnimationFrame(this.animate.bind(this));
    const time = Date.now() * 0.001;

    // Smooth camera drift
    this.mouse.x += (this.targetMouse.x - this.mouse.x) * 0.05;
    this.mouse.y += (this.targetMouse.y - this.mouse.y) * 0.05;
    
    this.camera.position.x += (this.mouse.x * 2 - this.camera.position.x) * 0.05;
    this.camera.position.y += (-this.mouse.y * 2 - this.camera.position.y) * 0.05;
    this.camera.lookAt(0, 0, 0);

    // Galaxy rotation
    this.galaxy.rotation.y += 0.0005;
    this.galaxy.rotation.z += 0.0002;

    // Particles twinkle and anti-gravity
    const posAttr = this.mainParticles.geometry.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      posAttr.array[i * 3] += this.particleVelocities[i * 3];
      posAttr.array[i * 3 + 1] += this.particleVelocities[i * 3 + 1];
      posAttr.array[i * 3 + 2] += this.particleVelocities[i * 3 + 2];

      // Reset if out of bounds
      if (posAttr.array[i * 3 + 1] > 20) posAttr.array[i * 3 + 1] = -20;
    }
    posAttr.needsUpdate = true;
    this.mainParticles.material.opacity = 0.5 + Math.sin(time * 2) * 0.3;

    // Spheres anti-gravity and mouse repulsion
    this.spheres.children.forEach((sphere) => {
      // Anti-gravity float
      sphere.position.y += sphere.userData.velocity.y;
      sphere.position.x += Math.sin(time + sphere.userData.phase) * 0.005;
      
      if (sphere.position.y > 15) sphere.position.y = -15;

      // Mouse repulsion
      const dist = sphere.position.distanceTo(new THREE.Vector3(this.mouse.x * 5, this.mouse.y * 5, 0));
      if (dist < 4) {
        const dir = sphere.position.clone().sub(new THREE.Vector3(this.mouse.x * 5, this.mouse.y * 5, 0)).normalize();
        sphere.position.addScaledVector(dir, (4 - dist) * 0.1);
      }

      sphere.rotation.x += 0.01;
      sphere.rotation.z += 0.01;
    });

    this.composer.render();
  }
}

new Experience();
