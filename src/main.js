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
    const aspect = window.innerWidth / window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(aspect < 1 ? 85 : 75, aspect, 0.1, 1000);
    this.camera.position.z = aspect < 1 ? 40 : 35; // Pull back more for mobile
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    
    this.mouse = new THREE.Vector2();
    this.targetMouse = new THREE.Vector2();
    this.raycaster = new THREE.Raycaster();
    
    this.isVoidMode = false;
    this.focusedPlanet = null;
    this.init();
    this.initScrollReveal();
    this.initLoader();
  }

  init() {
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ReinhardToneMapping;
    this.renderer.setClearColor(0x050505, 1);
    this.container.appendChild(this.renderer.domElement);

    this.camera.position.z = 25;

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
    this.createSolarSystem();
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

  createSolarSystem() {
    this.solarSystem = new THREE.Group();
    this.scene.add(this.solarSystem);

    // 1. The Aether Sun
    const sunGeometry = new THREE.SphereGeometry(2, 64, 64);
    const sunMaterial = new THREE.MeshStandardMaterial({
      emissive: 0xffcc00,
      emissiveIntensity: 5,
      color: 0xffaa00,
    });
    this.sun = new THREE.Mesh(sunGeometry, sunMaterial);
    this.solarSystem.add(this.sun);

    // Sun Glow
    const sunLight = new THREE.PointLight(0xffaa00, 100, 100);
    this.sun.add(sunLight);

    // 2. Planets Data
    this.planets = [];
    const planetConfigs = [
      { name: 'NEURALIS', radius: 0.5, dist: 5, speed: 0.01, color: 0x00f2ff, ring: false },
      { name: 'VOID-X', radius: 0.8, dist: 8, speed: 0.007, color: 0x7000ff, ring: true },
      { name: 'CRYPTOS', radius: 0.6, dist: 12, speed: 0.005, color: 0xff00c8, ring: false },
      { name: 'AETHER-PRIME', radius: 1.2, dist: 18, speed: 0.003, color: 0x00ffaa, ring: true },
    ];

    planetConfigs.forEach((config, index) => {
      const orbitGroup = new THREE.Group();
      this.solarSystem.add(orbitGroup);

      // Orbit Path Visual (Glowing Line)
      const pathGeom = new THREE.RingGeometry(config.dist - 0.02, config.dist + 0.02, 128);
      const pathMat = new THREE.MeshBasicMaterial({ 
        color: config.color, 
        transparent: true, 
        opacity: 0.3, 
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending
      });
      const path = new THREE.Mesh(pathGeom, pathMat);
      path.rotation.x = Math.PI / 2;
      this.solarSystem.add(path);

      // Planet Mesh
      const geom = new THREE.SphereGeometry(config.radius, 32, 32);
      const mat = new THREE.MeshStandardMaterial({
        color: config.color,
        emissive: config.color,
        emissiveIntensity: 2,
        metalness: 0.8,
        roughness: 0.2
      });
      const planet = new THREE.Mesh(geom, mat);
      planet.position.x = config.dist;
      orbitGroup.add(planet);

      // Optional Ring
      if (config.ring) {
        const ringGeom = new THREE.TorusGeometry(config.radius * 1.8, 0.02, 2, 100);
        const ringMat = new THREE.MeshBasicMaterial({ color: config.color, transparent: true, opacity: 0.5 });
        const ring = new THREE.Mesh(ringGeom, ringMat);
        ring.rotation.x = Math.PI / 2;
        planet.add(ring);
      }

      this.planets.push({
        mesh: planet,
        orbit: orbitGroup,
        config: config,
        angle: Math.random() * Math.PI * 2
      });
    });
  }

  addEventListeners() {
    // Mouse Events
    window.addEventListener('mousemove', (e) => {
      this.targetMouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
      this.targetMouse.y = -(e.clientY / window.innerHeight - 0.5) * 2;
    });

    // Touch Events
    window.addEventListener('touchmove', (e) => {
      if (e.touches.length > 0) {
        this.targetMouse.x = (e.touches[0].clientX / window.innerWidth - 0.5) * 2;
        this.targetMouse.y = -(e.touches[0].clientY / window.innerHeight - 0.5) * 2;
      }
    });

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      
      // Adaptive FOV for vertical screens
      if (this.camera.aspect < 1) {
        this.camera.fov = 85; // Wider for vertical
      } else {
        this.camera.fov = 75;
      }
      
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.composer.setSize(window.innerWidth, window.innerHeight);
      this.adjustPerformance();
    });

    // Planet Click/Touch Interactivity
    const handleSelect = (clientX, clientY) => {
      if (this.isVoidMode) {
        this.mouse.x = (clientX / window.innerWidth) * 2 - 1;
        this.mouse.y = -(clientY / window.innerHeight) * 2 + 1;
        this.raycaster.setFromCamera(this.mouse, this.camera);
        
        const intersects = this.raycaster.intersectObjects(this.planets.map(p => p.mesh));
        if (intersects.length > 0) {
          const target = intersects[0].object;
          this.focusPlanet(target);
        } else {
          this.resetCamera();
        }
      }
    };

    window.addEventListener('click', (e) => handleSelect(e.clientX, e.clientY));
    window.addEventListener('touchstart', (e) => {
      if (e.touches.length > 0) handleSelect(e.touches[0].clientX, e.touches[0].clientY);
    });

    // Void Mode Buttons
    const setupExitBtn = () => {
      const exitBtn = document.getElementById('exit-void');
      if (exitBtn) {
        exitBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          this.exitVoid();
        });
      }
    };
    setupExitBtn();

    // Backup listener for global click capture
    window.addEventListener('click', (e) => {
      if (e.target && e.target.id === 'exit-void') {
        e.preventDefault();
        this.exitVoid();
      }
    });

    const enterBtn = document.getElementById('enter-void');
    if (enterBtn) enterBtn.addEventListener('click', (e) => {
      e.preventDefault();
      this.enterVoid();
    });

    // Smooth Scroll for Nav Links
    document.querySelectorAll('.nav-links a').forEach(anchor => {
      anchor.addEventListener('click', (e) => {
        e.preventDefault();
        const targetId = anchor.getAttribute('href');
        const targetElement = document.querySelector(targetId);
        if (targetElement) {
          window.scrollTo({
            top: targetElement.offsetTop,
            behavior: 'smooth'
          });
        }
      });
    });
  }

  initScrollReveal() {
    const sections = document.querySelectorAll('.info-section');
    const observerOptions = {
      threshold: 0.2
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          this.revealSection(entry.target);
        }
      });
    }, observerOptions);

    sections.forEach(section => {
      gsap.set(section, { opacity: 0, y: 50 });
      observer.observe(section);
    });
  }

  revealSection(section) {
    gsap.to(section, {
      opacity: 1,
      y: 0,
      duration: 1.2,
      ease: "power3.out",
      stagger: 0.2
    });

    // Update Status Panel based on section
    const statusLabel = document.querySelector('.glitch-text');
    const tag = section.querySelector('.section-tag');
    if (statusLabel && tag) {
      statusLabel.innerHTML = `ACCESSING: ${tag.innerText} <span>OK</span>`;
    }
  }

  adjustPerformance() {
    const isMobile = window.innerWidth < 768;
    this.renderer.setPixelRatio(isMobile ? 1 : Math.min(window.devicePixelRatio, 2));
    
    if (this.composer.passes[1]) { // Bloom pass
      this.composer.passes[1].strength = isMobile ? 0.8 : 1.2;
    }
  }

  initLoader() {
    const percentText = document.getElementById('progress-percent');
    const logText = document.getElementById('loader-log');
    const barFill = document.getElementById('loader-bar-fill');
    const loader = document.getElementById('loader');
    
    let progress = 0;
    const logs = [
      'INITIALIZING_AETHER_CORE...',
      'SYNCING_NEURAL_NODES...',
      'CALIBRATING_SPATIAL_ARRAYS...',
      'DECODING_AETHER_GEOMETRY...',
      'ESTABLISHING_LINK_STABILITY...',
      'NEURAL_SYNC_COMPLETE'
    ];

    const updateProgress = () => {
      // Check for network speed or fallback to standard 5s pace
      const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      const speedMult = connection ? Math.max(0.5, connection.downlink / 5) : 1;
      
      // Target: ~5 seconds baseline (5000ms / 50ms interval = 100 steps)
      // Increment roughly 1% per step, adjusted by speed
      const increment = (Math.random() * 1.5 + 0.5) * speedMult;
      progress += increment;
      
      if (progress > 100) progress = 100;

      if (percentText) percentText.innerText = Math.floor(progress);
      if (barFill) barFill.style.width = `${progress}%`;
      
      if (loader) loader.style.setProperty('--p', progress);
      
      const logIndex = Math.floor((progress / 100) * (logs.length - 1));
      if (logText) {
        if (logText.innerText !== logs[logIndex]) {
          logText.style.opacity = 0;
          setTimeout(() => {
            logText.innerText = logs[logIndex];
            logText.style.opacity = 0.8;
          }, 50);
        }
      }

      if (progress < 100) {
        setTimeout(updateProgress, 50); // Consistent 50ms interval
      } else {
        setTimeout(() => {
          gsap.to(loader, {
            opacity: 0,
            scale: 1.1,
            duration: 1.2,
            ease: "power2.inOut",
            onComplete: () => {
              loader.style.display = 'none';
              this.animateHero();
            }
          });
        }, 500);
      }
    };

    updateProgress();
  }

  animateHero() {
    gsap.from(['#hero-content h1 span', '#hero-content p', '.cta-group', 'nav'], {
      opacity: 0,
      y: 30,
      duration: 1.5,
      stagger: 0.2,
      ease: "power4.out"
    });
  }

  enterVoid() {
    this.isVoidMode = true;
    
    // 1. Fade out ALL Content UI
    gsap.to(['#hero-content', '.info-section', 'nav', '.scroll-indicator'], {
      opacity: 0,
      pointerEvents: 'none',
      duration: 1,
      stagger: 0.1
    });

    // 2. Camera Fly-through
    gsap.to(this.camera.position, {
      z: 15,
      y: 5,
      x: 0,
      duration: 2.5,
      ease: "expo.inOut",
      onComplete: () => {
        const exitBtn = document.getElementById('exit-void');
        if (exitBtn) {
          exitBtn.style.display = 'inline-block';
          exitBtn.style.pointerEvents = 'all';
          gsap.to(exitBtn, { opacity: 1, duration: 0.5 });
        }
      }
    });

    // 3. Update Status
    const statusLabel = document.querySelector('.glitch-text');
    if (statusLabel) statusLabel.innerHTML = `NEURAL LINK: <span>ACTIVE</span>`;
  }

  exitVoid() {
    window.location.reload();
  }

  focusPlanet(planet) {
    this.focusedPlanet = planet;
    const worldPos = new THREE.Vector3();
    planet.getWorldPosition(worldPos);

    gsap.to(this.camera.position, {
      x: worldPos.x + 2,
      y: worldPos.y + 1,
      z: worldPos.z + 5,
      duration: 2,
      ease: "power2.inOut",
      onUpdate: () => {
        this.camera.lookAt(worldPos);
      }
    });

    // Update UI Status & Telemetry
    const telemetryBox = document.getElementById('planet-telemetry');
    const planetName = document.getElementById('planet-name');
    const planetFreq = document.getElementById('planet-freq');
    const planetStab = document.getElementById('planet-stab');
    const planetPop = document.getElementById('planet-pop');

    const config = this.planets.find(p => p.mesh === planet).config;

    if (telemetryBox) {
      telemetryBox.style.display = 'block';
      planetName.innerText = config.name;
      planetName.style.color = `#${config.color.toString(16).padStart(6, '0')}`;
      planetFreq.innerText = `${(Math.random() * 500 + 100).toFixed(1)} Hz`;
      planetStab.innerText = Math.random() > 0.1 ? 'STABLE' : 'CRITICAL';
      planetPop.innerText = `${(Math.random() * 10).toFixed(1)}B`;
    }

    const statusLabel = document.querySelector('.glitch-text');
    if (statusLabel) {
      statusLabel.innerHTML = `TARGET: ${config.name} <span>LOCKED</span>`;
    }
  }

  resetCamera() {
    this.focusedPlanet = null;
    gsap.to(this.camera.position, {
      x: 0,
      y: 0,
      z: this.isVoidMode ? 15 : 25,
      duration: 2,
      ease: "power2.inOut",
      onUpdate: () => {
        this.camera.lookAt(0, 0, 0);
      }
    });

    const telemetryBox = document.getElementById('planet-telemetry');
    if (telemetryBox) telemetryBox.style.display = 'none';

    const statusLabel = document.querySelector('.glitch-text');
    if (statusLabel) statusLabel.innerHTML = `SYSTEM STATUS`;
  }

  animate() {
    requestAnimationFrame(this.animate.bind(this));
    const time = Date.now() * 0.001;

    // Smooth camera drift (only if not focused)
    if (!this.focusedPlanet) {
      const driftMult = this.isVoidMode ? 0.5 : 2;
      this.camera.position.x += (this.targetMouse.x * driftMult - this.camera.position.x) * 0.05;
      this.camera.position.y += (-this.targetMouse.y * driftMult - this.camera.position.y) * 0.05;
      this.camera.lookAt(0, 0, 0);
    } else {
      const worldPos = new THREE.Vector3();
      this.focusedPlanet.getWorldPosition(worldPos);
      this.camera.lookAt(worldPos);
    }

    // Solar System Rotations
    this.sun.rotation.y += 0.005;
    
    this.planets.forEach(p => {
      p.angle += p.config.speed;
      p.orbit.rotation.y = p.angle;
      p.mesh.rotation.y += 0.02; // Self-rotation
    });

    // Galaxy rotation
    if (this.galaxy) {
      this.galaxy.rotation.y += 0.0002;
    }

    // Particles anti-gravity
    const posAttr = this.mainParticles.geometry.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      posAttr.array[i * 3 + 1] += 0.02;
      if (posAttr.array[i * 3 + 1] > 20) posAttr.array[i * 3 + 1] = -20;
    }
    posAttr.needsUpdate = true;

    this.composer.render();
  }
}

new Experience();
