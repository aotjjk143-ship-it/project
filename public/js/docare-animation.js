// DOCARE 3D Background Animation - Donation Theme
function initDOCAREAnimation(containerId, options = {}) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const {
    particleColor = 0x3b82f6,
    particleCount = 800,
    enableShapes = true,
    enableHearts = true,
    speed = 1
  } = options;

  // Scene setup
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(75, container.clientWidth / container.clientHeight, 0.1, 1000);
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setClearColor(0x000000, 0);
  container.appendChild(renderer.domElement);

  // Create floating particles (representing care and giving)
  const particlesGeometry = new THREE.BufferGeometry();
  const posArray = new Float32Array(particleCount * 3);
  const colorArray = new Float32Array(particleCount * 3);

  for (let i = 0; i < particleCount * 3; i += 3) {
    posArray[i] = (Math.random() - 0.5) * 15;
    posArray[i + 1] = (Math.random() - 0.5) * 15;
    posArray[i + 2] = (Math.random() - 0.5) * 15;

    // Mix of blue, green, and cyan colors
    const colorChoice = Math.random();
    if (colorChoice < 0.33) {
      colorArray[i] = 0.23; colorArray[i + 1] = 0.51; colorArray[i + 2] = 0.96; // Blue
    } else if (colorChoice < 0.66) {
      colorArray[i] = 0.06; colorArray[i + 1] = 0.73; colorArray[i + 2] = 0.51; // Green
    } else {
      colorArray[i] = 0.02; colorArray[i + 1] = 0.71; colorArray[i + 2] = 0.83; // Cyan
    }
  }

  particlesGeometry.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
  particlesGeometry.setAttribute('color', new THREE.BufferAttribute(colorArray, 3));

  const particlesMaterial = new THREE.PointsMaterial({
    size: 0.03,
    vertexColors: true,
    transparent: true,
    opacity: 0.7,
    blending: THREE.AdditiveBlending
  });

  const particlesMesh = new THREE.Points(particlesGeometry, particlesMaterial);
  scene.add(particlesMesh);

  // Create heart shapes (representing care and love)
  const hearts = [];
  if (enableHearts) {
    for (let i = 0; i < 5; i++) {
      const heartShape = new THREE.Shape();
      const x = 0, y = 0;
      heartShape.moveTo(x + 0.5, y + 0.5);
      heartShape.bezierCurveTo(x + 0.5, y + 0.5, x + 0.4, y, x, y);
      heartShape.bezierCurveTo(x - 0.6, y, x - 0.6, y + 0.7, x - 0.6, y + 0.7);
      heartShape.bezierCurveTo(x - 0.6, y + 1.1, x - 0.3, y + 1.54, x + 0.5, y + 1.9);
      heartShape.bezierCurveTo(x + 1.2, y + 1.54, x + 1.6, y + 1.1, x + 1.6, y + 0.7);
      heartShape.bezierCurveTo(x + 1.6, y + 0.7, x + 1.6, y, x + 1, y);
      heartShape.bezierCurveTo(x + 0.7, y, x + 0.5, y + 0.5, x + 0.5, y + 0.5);

      const geometry = new THREE.ShapeGeometry(heartShape);
      const material = new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide
      });

      const heart = new THREE.Mesh(geometry, material);
      heart.position.set(
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 10
      );
      heart.scale.set(0.15, 0.15, 0.15);
      heart.rotation.z = Math.random() * Math.PI;
      scene.add(heart);
      hearts.push(heart);
    }
  }

  // Create geometric shapes (representing structure and organization)
  const shapes = [];
  if (enableShapes) {
    const geometries = [
      new THREE.TorusGeometry(0.6, 0.15, 16, 100),
      new THREE.OctahedronGeometry(0.7),
      new THREE.IcosahedronGeometry(0.7),
      new THREE.TetrahedronGeometry(0.8)
    ];

    const colors = [0x3b82f6, 0x10b981, 0x06b6d4, 0x8b5cf6];

    geometries.forEach((geometry, index) => {
      const material = new THREE.MeshBasicMaterial({
        color: colors[index],
        wireframe: true,
        transparent: true,
        opacity: 0.4
      });

      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.x = (index - 1.5) * 2.5;
      mesh.position.z = -3;
      scene.add(mesh);
      shapes.push(mesh);
    });
  }

  // Create connecting lines (representing community connection)
  const linesMaterial = new THREE.LineBasicMaterial({
    color: 0x3b82f6,
    transparent: true,
    opacity: 0.2
  });

  const linesGeometry = new THREE.BufferGeometry();
  const linePositions = [];
  for (let i = 0; i < 50; i++) {
    linePositions.push(
      (Math.random() - 0.5) * 10,
      (Math.random() - 0.5) * 10,
      (Math.random() - 0.5) * 10,
      (Math.random() - 0.5) * 10,
      (Math.random() - 0.5) * 10,
      (Math.random() - 0.5) * 10
    );
  }
  linesGeometry.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
  const lines = new THREE.LineSegments(linesGeometry, linesMaterial);
  scene.add(lines);

  camera.position.z = 6;

  // Mouse movement for interactive experience
  let mouseX = 0;
  let mouseY = 0;
  let targetX = 0;
  let targetY = 0;

  document.addEventListener('mousemove', (event) => {
    mouseX = (event.clientX / window.innerWidth) * 2 - 1;
    mouseY = -(event.clientY / window.innerHeight) * 2 + 1;
  });

  // Animation loop
  let time = 0;
  function animate() {
    requestAnimationFrame(animate);
    time += 0.01 * speed;

    // Rotate and move particles
    particlesMesh.rotation.y += 0.0005 * speed;
    particlesMesh.rotation.x += 0.0003 * speed;

    // Animate hearts (floating and rotating)
    hearts.forEach((heart, index) => {
      heart.rotation.y += 0.01 * speed;
      heart.rotation.z += 0.005 * speed;
      heart.position.y += Math.sin(time + index) * 0.002;
      heart.position.x += Math.cos(time + index * 0.5) * 0.002;
    });

    // Animate geometric shapes
    shapes.forEach((shape, index) => {
      shape.rotation.x += 0.008 * speed;
      shape.rotation.y += 0.012 * speed;
      shape.position.y = Math.sin(time + index * 0.5) * 0.5;
      shape.position.x = (index - 1.5) * 2.5 + Math.cos(time + index) * 0.3;
    });

    // Animate connecting lines
    lines.rotation.y += 0.0002 * speed;

    // Smooth camera movement based on mouse
    targetX = mouseX * 0.5;
    targetY = mouseY * 0.5;
    camera.position.x += (targetX - camera.position.x) * 0.05;
    camera.position.y += (targetY - camera.position.y) * 0.05;
    camera.lookAt(scene.position);

    renderer.render(scene, camera);
  }

  animate();

  // Handle window resize
  window.addEventListener('resize', () => {
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
  });

  // Return cleanup function
  return () => {
    window.removeEventListener('resize', null);
    renderer.dispose();
    container.removeChild(renderer.domElement);
  };
}

// Initialize on page load
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('three-bg')) {
      initDOCAREAnimation('three-bg');
    }
  });
} else {
  if (document.getElementById('three-bg')) {
    initDOCAREAnimation('three-bg');
  }
}
