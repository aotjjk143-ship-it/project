// Three.js 3D Animation for Hero Section
function initThreeAnimation(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  // Scene setup
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(75, container.clientWidth / container.clientHeight, 0.1, 1000);
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setClearColor(0x000000, 0);
  container.appendChild(renderer.domElement);

  // Create particles
  const particlesGeometry = new THREE.BufferGeometry();
  const particlesCount = 1000;
  const posArray = new Float32Array(particlesCount * 3);

  for (let i = 0; i < particlesCount * 3; i++) {
    posArray[i] = (Math.random() - 0.5) * 10;
  }

  particlesGeometry.setAttribute('position', new THREE.BufferAttribute(posArray, 3));

  // Material
  const particlesMaterial = new THREE.PointsMaterial({
    size: 0.02,
    color: 0x3b82f6,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending
  });

  // Mesh
  const particlesMesh = new THREE.Points(particlesGeometry, particlesMaterial);
  scene.add(particlesMesh);

  // Create geometric shapes
  const geometries = [
    new THREE.TorusGeometry(0.7, 0.2, 16, 100),
    new THREE.OctahedronGeometry(0.8),
    new THREE.IcosahedronGeometry(0.8)
  ];

  const materials = [
    new THREE.MeshBasicMaterial({ color: 0x3b82f6, wireframe: true }),
    new THREE.MeshBasicMaterial({ color: 0x10b981, wireframe: true }),
    new THREE.MeshBasicMaterial({ color: 0x06b6d4, wireframe: true })
  ];

  const meshes = [];
  geometries.forEach((geometry, index) => {
    const mesh = new THREE.Mesh(geometry, materials[index]);
    mesh.position.x = (index - 1) * 2;
    mesh.position.z = -2;
    scene.add(mesh);
    meshes.push(mesh);
  });

  camera.position.z = 5;

  // Mouse movement
  let mouseX = 0;
  let mouseY = 0;

  document.addEventListener('mousemove', (event) => {
    mouseX = (event.clientX / window.innerWidth) * 2 - 1;
    mouseY = -(event.clientY / window.innerHeight) * 2 + 1;
  });

  // Animation loop
  function animate() {
    requestAnimationFrame(animate);

    // Rotate particles
    particlesMesh.rotation.y += 0.001;
    particlesMesh.rotation.x += 0.0005;

    // Rotate meshes
    meshes.forEach((mesh, index) => {
      mesh.rotation.x += 0.01;
      mesh.rotation.y += 0.01;
      mesh.position.y = Math.sin(Date.now() * 0.001 + index) * 0.5;
    });

    // Camera movement based on mouse
    camera.position.x += (mouseX * 0.5 - camera.position.x) * 0.05;
    camera.position.y += (mouseY * 0.5 - camera.position.y) * 0.05;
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
}
