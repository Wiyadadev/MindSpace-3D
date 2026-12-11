
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  FilesetResolver,
  HandLandmarker
} from '@mediapipe/tasks-vision';

// ===============================
// MINDSPACE 3D - SCENE
// ===============================

document.body.style.margin = '0';
document.body.style.overflow = 'hidden';
document.body.style.background = '#050a10';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050510);

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);
camera.position.set(0, 2, 12);

const renderer = new THREE.WebGLRenderer({
  antialias: true
});
renderer.domElement.className = 'webgl';
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.minDistance = 4;
controls.maxDistance = 25;

// ===============================
// NODES
// ===============================

const nodes = [
  { name: 'MINDSPACE', pos: [0, 0, 0], color: 0x8beaf0 },
  { name: 'AI', pos: [-4, 2, 0], color: 0x9bd9ee },
  { name: 'CODING', pos: [4, 2, 0], color: 0x65d9d5 },
  { name: 'IDEAS', pos: [-3, -2, 2], color: 0x9cc9e8 },
  { name: 'PROJECTS', pos: [3, -2, -1], color: 0xe8b77a }
];

const nodeDetails = {
  MINDSPACE: {
    title: 'MINDSPACE 3D',
    description: 'Interactive 3D knowledge network',
    tags: ['THREE.JS', 'MEDIAPIPE', 'WEBGL']
  },
  AI: {
    title: 'ARTIFICIAL INTELLIGENCE',
    description: 'Explore machine learning and intelligent agents.',
    tags: ['AI', 'AUTOMATION', 'AGENTS']
  },
  CODING: {
    title: 'DEVELOPMENT',
    description: 'Build interactive applications and systems.',
    tags: ['JAVASCRIPT', 'PYTHON', 'WEB']
  },
  IDEAS: {
    title: 'CREATIVE IDEAS',
    description: 'Capture and connect new concepts.',
    tags: ['DESIGN', 'INNOVATION', 'RESEARCH']
  },
  PROJECTS: {
    title: 'PROJECT WORKSPACE',
    description: 'Organize and explore your projects.',
    tags: ['BUILD', 'TEST', 'DEPLOY']
  }
};

function createLabel(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;

  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'white';
  ctx.font = 'bold 42px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(text, 256, 75);

  const texture = new THREE.CanvasTexture(canvas);

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthWrite: false
    })
  );

  sprite.scale.set(2.8, 0.7, 1);
  sprite.position.y = 1;
  return sprite;
}

const draggableNodes = [];
const positions = [];

nodes.forEach((node, index) => {
  const mesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(
      index === 0 ? 0.9 : 0.55,
      2
    ),
    new THREE.MeshBasicMaterial({
      color: node.color,
      wireframe: true
    })
  );

  mesh.position.set(...node.pos);
  mesh.userData.nodeName = node.name;
  mesh.add(createLabel(node.name));

  scene.add(mesh);
  draggableNodes.push(mesh);
  positions.push(mesh.position);
});

// ===============================
// CONNECTIONS
// ===============================

const connections = [];

positions.slice(1).forEach(position => {
  const geometry = new THREE.BufferGeometry().setFromPoints([
    positions[0],
    position
  ]);

  const line = new THREE.Line(
    geometry,
    new THREE.LineBasicMaterial({
      color: 0x70dce7,
      transparent: true,
      opacity: 0.55
    })
  );

  scene.add(line);
  connections.push({ line, position });
});

function updateConnections() {
  connections.forEach(({ line, position }) => {
    const attribute = line.geometry.attributes.position;

    attribute.setXYZ(
      0,
      positions[0].x,
      positions[0].y,
      positions[0].z
    );

    attribute.setXYZ(
      1,
      position.x,
      position.y,
      position.z
    );

    attribute.needsUpdate = true;
    line.geometry.computeBoundingSphere();
  });
}

// ===============================
// NODE DRAGGING
// ===============================

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const dragPlane = new THREE.Plane();
const dragOffset = new THREE.Vector3();

let selectedNode = null;

function setPointer(x, y) {
  pointer.set(x * 2 - 1, 1 - y * 2);
  raycaster.setFromCamera(pointer, camera);
}

function pickNode(x, y) {
  setPointer(x, y);

  const hits = raycaster.intersectObjects(
    draggableNodes,
    false
  );

  return hits.length ? hits[0].object : null;
}

function beginDrag(node, x, y) {
  selectedNode = node;

  const normal = new THREE.Vector3();
  camera.getWorldDirection(normal);

  dragPlane.setFromNormalAndCoplanarPoint(
    normal,
    node.position
  );

  setPointer(x, y);

  const hit = new THREE.Vector3();

  if (raycaster.ray.intersectPlane(dragPlane, hit)) {
    dragOffset.copy(node.position).sub(hit);
  } else {
    dragOffset.set(0, 0, 0);
  }
}

function moveDrag(x, y) {
  if (!selectedNode) return;

  setPointer(x, y);

  const hit = new THREE.Vector3();

  if (raycaster.ray.intersectPlane(dragPlane, hit)) {
    selectedNode.position.copy(hit.add(dragOffset));
  }
}

function endDrag() {
  selectedNode = null;
}

// ===============================
// CAMERA PREVIEW
// ===============================

const video = document.createElement('video');
video.autoplay = true;
video.muted = true;
video.playsInline = true;

video.style.cssText = `
  display: block;
`;

video.className = 'camera-card';
const cameraMount = document.getElementById('camera-mount');
cameraMount.appendChild(video);
const cameraCaption = document.createElement('div');
cameraCaption.className = 'camera-caption';
cameraCaption.innerHTML = '<span>Hand tracking</span><span>01 / 01</span>';
cameraMount.appendChild(cameraCaption);

// ===============================
// STATUS + HAND CURSOR
// ===============================

const status = document.getElementById('hand-status');
status.innerHTML = '<span class="live-dot"></span>Initializing vision system…';

const cursor = document.createElement('div');

cursor.className = 'cursor';
cursor.style.cssText = 'position:fixed;border-radius:50%;transform:translate(-50%,-50%);pointer-events:none;display:none;';

document.body.appendChild(cursor);

const infoPanel = document.createElement('div');

infoPanel.className = 'node-info';
infoPanel.style.display = 'none';

document.body.appendChild(infoPanel);

function showNodeInfo(nodeName) {
  const data = nodeDetails[nodeName];
  if (!data) return;

  infoPanel.replaceChildren();

  const heading = document.createElement('h2');
  heading.textContent = data.title;
  heading.style.cssText = 'font-size:18px;margin:0 0 12px';

  const description = document.createElement('p');
  description.textContent = data.description;
  description.style.cssText = 'font-size:13px;line-height:1.6';

  const tags = document.createElement('p');
  tags.textContent = data.tags.join('  •  ');
  tags.style.cssText = 'font-size:11px;color:#a8bfff;line-height:1.8';

  const close = document.createElement('button');
  close.textContent = 'CLOSE ×';
  close.style.cssText = `
    margin-top:12px;
    padding:8px 14px;
    color:#76e4ee;
    background:rgba(118,228,238,.06);
    border:1px solid rgba(118,228,238,.4);
    border-radius:8px;
    cursor:pointer;
  `;
  close.onclick = () => {
    infoPanel.style.display = 'none';
  };

  infoPanel.append(heading, description, tags, close);
  infoPanel.style.display = 'block';
}

// ===============================
// MEDIAPIPE HAND TRACKING
// ===============================

let handLandmarker = null;
let lastVideoTime = -1;
let previousHand = null;
let wasPinching = false;

async function startHandTracking() {
  try {
    // ใช้ WASM ที่คัดลอกไว้ใน public/wasm
    const vision = await FilesetResolver.forVisionTasks('/wasm');

    handLandmarker = await HandLandmarker.createFromOptions(
      vision,
      {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
          delegate: 'GPU'
        },
        runningMode: 'VIDEO',
        numHands: 1
      }
    );

    const stream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: false
    });

    video.srcObject = stream;
    await video.play();

    status.textContent = 'HAND TRACKING ACTIVE';
    requestAnimationFrame(trackHands);

  } catch (error) {
    console.error('MediaPipe / Camera:', error);
    status.textContent = 'Camera / MediaPipe error';
  }
}

function trackHands() {
  requestAnimationFrame(trackHands);

  if (!handLandmarker || video.readyState < 2) return;
  if (video.currentTime === lastVideoTime) return;

  lastVideoTime = video.currentTime;

  const result = handLandmarker.detectForVideo(
    video,
    performance.now()
  );

  if (!result.landmarks.length) {
    endDrag();
    previousHand = null;
    wasPinching = false;
    cursor.style.display = 'none';
    status.textContent = 'SHOW YOUR HAND';
    return;
  }

  const hand = result.landmarks[0];

  const thumb = hand[4];
  const index = hand[8];

  const distance = Math.hypot(
    thumb.x - index.x,
    thumb.y - index.y
  );

  const pinching = wasPinching
    ? distance < 0.075
    : distance < 0.05;

  // Mirror X to match camera preview
  const x = 1 - index.x;
  const y = index.y;

  cursor.style.display = 'block';
  cursor.style.left = `${x * window.innerWidth}px`;
  cursor.style.top = `${y * window.innerHeight}px`;

  cursor.style.background = pinching
    ? 'rgba(255, 0, 200, 0.4)'
    : 'rgba(0, 255, 255, 0.15)';

  if (pinching) {
    if (!wasPinching) {
      const target = pickNode(x, y);

      if (target) {
        beginDrag(target, x, y);
        showNodeInfo(target.userData.nodeName);
      }
    }

    if (selectedNode) {
      moveDrag(x, y);
      status.textContent = 'DRAGGING NODE';
    } else {
      if (previousHand) {
        const dx = x - previousHand.x;
        const dy = y - previousHand.y;

        controls.rotateLeft(dx * 3);
        controls.rotateUp(-dy * 3);
      }

      status.textContent = 'PINCH → ROTATE';
    }

    previousHand = { x, y };

  } else {
    if (wasPinching) endDrag();

    previousHand = null;
    status.textContent = 'HAND DETECTED';
  }

  wasPinching = pinching;
}

renderer.domElement.addEventListener('click', event => {
  const rect = renderer.domElement.getBoundingClientRect();

  const x = (event.clientX - rect.left) / rect.width;
  const y = (event.clientY - rect.top) / rect.height;

  const target = pickNode(x, y);

  if (target) {
    showNodeInfo(target.userData.nodeName);
  }
});

// ===============================
// ANIMATION LOOP
// ===============================

const particleCount = 600;
const particlePositions = new Float32Array(particleCount * 3);

for (let i = 0; i < particleCount; i++) {
  particlePositions[i * 3] = (Math.random() - 0.5) * 35;
  particlePositions[i * 3 + 1] = (Math.random() - 0.5) * 25;
  particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 25;
}

const particleGeometry = new THREE.BufferGeometry();
particleGeometry.setAttribute(
  'position',
  new THREE.BufferAttribute(particlePositions, 3)
);

const particles = new THREE.Points(
  particleGeometry,
  new THREE.PointsMaterial({
    color: 0x55ddff,
    size: 0.045,
    transparent: true,
    opacity: 0.65,
    depthWrite: false
  })
);

scene.add(particles);

function animate() {
  requestAnimationFrame(animate);

  updateConnections();
  controls.update();
  renderer.render(scene, camera);
}

animate();

// ===============================
// RESIZE
// ===============================

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ===============================
// START
// ===============================

startHandTracking();
