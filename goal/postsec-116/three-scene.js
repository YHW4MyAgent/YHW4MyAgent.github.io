// Cold Hard-Sci-Fi Precision Orbital Astrolabe (Three.js + Canvas 2D Fallback)

export class KnowledgeConstellation {
  constructor(canvas, tooltipEl, subjects, onSelectSubject) {
    this.canvas = canvas;
    this.tooltipEl = tooltipEl;
    this.subjects = subjects;
    this.onSelectSubject = onSelectSubject;
    this.enabled = true;
    this.animId = null;
    this.nodes = [];
    this.isDragging = false;
    this.prevPointer = { x: 0, y: 0 };
    this.targetRot = { x: 0.3, y: 0.2 };
    this.currentRot = { x: 0.3, y: 0.2 };
    this.hoveredNode = null;
  }

  async init() {
    if (!this.canvas || !this.enabled) return;
    try {
      const THREE = await import('three');
      this.THREE = THREE;
      this.setupThree();
    } catch (err) {
      console.warn('Three.js CDN unavailable, using 2D telemetry fallback:', err);
      this.setupFallback2D();
    }
  }

  setupThree() {
    const THREE = this.THREE;
    const width = this.canvas.clientWidth || 420;
    const height = this.canvas.clientHeight || 320;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    this.camera.position.set(0, 0.8, 8.6);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height, false);

    // Cold Architectural Studio Lighting (no neon pink/purple)
    const ambient = new THREE.AmbientLight(0xcbd5e1, 0.65);
    this.scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0xe0f2fe, 1.5);
    keyLight.position.set(6, 8, 7);
    this.scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.9);
    rimLight.position.set(-6, -3, -5);
    this.scene.add(rimLight);

    this.rootGroup = new THREE.Group();
    this.scene.add(this.rootGroup);

    // Matte Dark Titanium Geodesic Core
    const coreGeo = new THREE.IcosahedronGeometry(0.72, 1);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.45,
      metalness: 0.8,
      flatShading: true,
    });
    this.coreMesh = new THREE.Mesh(coreGeo, coreMat);
    this.rootGroup.add(this.coreMesh);

    // Crisp Ice-Steel Wireframe Shell
    const wireGeo = new THREE.IcosahedronGeometry(0.95, 2);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      wireframe: true,
      transparent: true,
      opacity: 0.22,
    });
    this.wireMesh = new THREE.Mesh(wireGeo, wireMat);
    this.rootGroup.add(this.wireMesh);

    // Calibrated Gyroscopic Rings (Astrolabe)
    const makeRing = (r, tube, color, opacity, rx, ry) => {
      const mesh = new THREE.Mesh(
        new THREE.TorusGeometry(r, tube, 8, 128),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity })
      );
      mesh.rotation.x = rx;
      mesh.rotation.y = ry;
      return mesh;
    };

    this.ringOuter = makeRing(2.85, 0.008, 0x7dd3fc, 0.34, Math.PI / 2, 0);
    this.ringMid = makeRing(2.15, 0.006, 0x64748b, 0.28, Math.PI / 2.6, 0.4);
    this.ringInner = makeRing(1.5, 0.006, 0x38bdf8, 0.24, Math.PI / 1.7, -0.5);
    this.rootGroup.add(this.ringOuter, this.ringMid, this.ringInner);

    // Precision Radial Tick Marks on Outer Ring
    const tickPoints = [];
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const r1 = 2.85;
      const r2 = i % 3 === 0 ? 3.05 : 2.95;
      tickPoints.push(
        new THREE.Vector3(Math.cos(a) * r1, 0, Math.sin(a) * r1),
        new THREE.Vector3(Math.cos(a) * r2, 0, Math.sin(a) * r2)
      );
    }
    const tickGeo = new THREE.BufferGeometry().setFromPoints(tickPoints);
    const tickMat = new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.4 });
    this.rootGroup.add(new THREE.LineSegments(tickGeo, tickMat));

    // Crystalline Tactical Beacon Nodes (Octahedra)
    const count = this.subjects.length;
    const radius = 2.85;
    this.nodes = [];

    this.subjects.forEach((subj, i) => {
      const angle = (i / count) * Math.PI * 2;
      const yOffset = Math.sin(angle * 2) * 0.55;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;

      const progress = subj.progress || 0;
      const size = 0.24 + (progress / 100) * 0.1;
      const color = new THREE.Color(subj.color || '#7dd3fc');

      const geo = new THREE.OctahedronGeometry(size, 0);
      const mat = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.18 + (progress / 100) * 0.3,
        roughness: 0.28,
        metalness: 0.65,
        flatShading: true,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, yOffset, z);
      mesh.userData = { subject: subj };
      this.rootGroup.add(mesh);
      this.nodes.push(mesh);

      // Subtle Halo Ring around each node
      const halo = new THREE.Mesh(
        new THREE.RingGeometry(size * 1.35, size * 1.48, 24),
        new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.35 })
      );
      halo.rotation.x = Math.PI / 2;
      mesh.add(halo);

      // Hairline Telemetry Vector to Core
      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(x, yOffset, z),
      ]);
      const lineMat = new THREE.LineBasicMaterial({
        color: 0x64748b,
        transparent: true,
        opacity: 0.32,
      });
      this.rootGroup.add(new THREE.Line(lineGeo, lineMat));
    });

    // Sparse Cold-White Deep Space Dust
    const isMobile = window.innerWidth < 768;
    const particleCount = isMobile ? 70 : 160;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 16;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 10;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 12;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0x94a3b8,
      size: 0.032,
      transparent: true,
      opacity: 0.5,
    });
    this.stars = new THREE.Points(pGeo, pMat);
    this.scene.add(this.stars);

    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2(-99, -99);
    this.bindEvents();
    this.animateThree();
  }

  bindEvents() {
    const el = this.canvas;
    const onDown = (e) => {
      this.isDragging = true;
      const pt = e.touches ? e.touches[0] : e;
      this.prevPointer = { x: pt.clientX, y: pt.clientY };
      this.dragDist = 0;
    };
    const onMove = (e) => {
      const rect = el.getBoundingClientRect();
      const pt = e.touches ? e.touches[0] : e;
      this.mouse.x = ((pt.clientX - rect.left) / rect.width) * 2 - 1;
      this.mouse.y = -((pt.clientY - rect.top) / rect.height) * 2 + 1;
      if (this.isDragging) {
        const dx = pt.clientX - this.prevPointer.x;
        const dy = pt.clientY - this.prevPointer.y;
        this.dragDist += Math.abs(dx) + Math.abs(dy);
        this.targetRot.y += dx * 0.007;
        this.targetRot.x = Math.max(-0.85, Math.min(0.85, this.targetRot.x + dy * 0.007));
        this.prevPointer = { x: pt.clientX, y: pt.clientY };
      }
    };
    const onUp = () => {
      if (this.isDragging && this.dragDist < 6 && this.hoveredNode) {
        const subj = this.hoveredNode.userData.subject;
        if (this.onSelectSubject) this.onSelectSubject(subj.id);
      }
      this.isDragging = false;
    };

    el.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    el.addEventListener('touchstart', onDown, { passive: true });
    el.addEventListener('touchmove', onMove, { passive: true });
    el.addEventListener('touchend', onUp);

    this.resizeHandler = () => {
      if (!this.renderer || !this.canvas) return;
      const w = this.canvas.clientWidth || 400;
      const h = this.canvas.clientHeight || 300;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', this.resizeHandler);
  }

  animateThree() {
    if (!this.enabled || !this.renderer) return;
    this.animId = requestAnimationFrame(() => this.animateThree());

    if (!this.isDragging) {
      this.targetRot.y += 0.0022;
    }
    this.currentRot.x += (this.targetRot.x - this.currentRot.x) * 0.07;
    this.currentRot.y += (this.targetRot.y - this.currentRot.y) * 0.07;

    this.rootGroup.rotation.x = this.currentRot.x;
    this.rootGroup.rotation.y = this.currentRot.y;
    this.coreMesh.rotation.y -= 0.004;
    this.wireMesh.rotation.x += 0.002;
    this.ringMid.rotation.z += 0.0025;
    this.ringInner.rotation.z -= 0.003;
    this.stars.rotation.y += 0.0003;

    this.nodes.forEach((n) => {
      n.rotation.y += 0.01;
    });

    this.raycaster.setFromCamera(this.mouse, this.camera);
    const hits = this.raycaster.intersectObjects(this.nodes, false);
    if (hits.length > 0) {
      const hit = hits[0].object;
      this.hoveredNode = hit;
      this.canvas.style.cursor = 'pointer';
      const s = hit.userData.subject;
      if (this.tooltipEl) {
        this.tooltipEl.innerHTML = `NODE // <strong>${s.name}</strong><br/>SYNC ${s.progress || 0}% · CLICK TO OPEN`;
        this.tooltipEl.classList.add('visible');
      }
      this.nodes.forEach((n) => {
        const target = n === hit ? 1.35 : 1.0;
        n.scale.lerp(new this.THREE.Vector3(target, target, target), 0.14);
      });
    } else {
      this.hoveredNode = null;
      this.canvas.style.cursor = this.isDragging ? 'grabbing' : 'grab';
      if (this.tooltipEl) this.tooltipEl.classList.remove('visible');
      this.nodes.forEach((n) => {
        n.scale.lerp(new this.THREE.Vector3(1, 1, 1), 0.12);
      });
    }

    this.renderer.render(this.scene, this.camera);
  }

  setupFallback2D() {
    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;
    let t = 0;
    const draw = () => {
      if (!this.enabled) return;
      this.animId = requestAnimationFrame(draw);
      const w = (this.canvas.width = this.canvas.clientWidth || 400);
      const h = (this.canvas.height = this.canvas.clientHeight || 280);
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h / 2;
      const rx = Math.min(w, h) * 0.36;
      const ry = rx * 0.5;

      ctx.strokeStyle = 'rgba(125,211,252,0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(148,163,184,0.2)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 0.65, ry * 0.65, 0.25, 0, Math.PI * 2);
      ctx.stroke();

      // Core diamond
      ctx.strokeStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 16);
      ctx.lineTo(cx + 16, cy);
      ctx.lineTo(cx, cy + 16);
      ctx.lineTo(cx - 16, cy);
      ctx.closePath();
      ctx.stroke();

      this.subjects.forEach((s, i) => {
        const a = t + (i / this.subjects.length) * Math.PI * 2;
        const x = cx + Math.cos(a) * rx;
        const y = cy + Math.sin(a) * ry;
        ctx.strokeStyle = 'rgba(100,116,139,0.28)';
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(x, y);
        ctx.stroke();

        ctx.fillStyle = s.color || '#7dd3fc';
        ctx.fillRect(x - 4, y - 4, 8, 8);
      });
      t += 0.005;
    };
    draw();
  }

  destroy() {
    this.enabled = false;
    if (this.animId) cancelAnimationFrame(this.animId);
    if (this.resizeHandler) window.removeEventListener('resize', this.resizeHandler);
    if (this.renderer) this.renderer.dispose();
  }
}
