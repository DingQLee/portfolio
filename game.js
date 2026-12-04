import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { projectDetails } from "./portfolio-data.js";

const assetUrl = (src) => new URL(src, import.meta.url).href;

const canvas = document.getElementById("scene");
const stage = canvas && canvas.parentElement;
const hint = document.getElementById("playgroundHint");
const fallback = document.getElementById("playgroundFallback");

let renderer = null;

if (canvas && stage) {
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false });
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
  } catch (error) {
    renderer = null;
  }
}

function showFallback() {
  if (fallback) fallback.hidden = false;
  if (hint) hint.classList.add("is-hidden");
  if (canvas) canvas.style.display = "none";
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function approachAngle(current, target, t) {
  let d = (target - current) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return current + d * t;
}

if (renderer && stage) {
  boot();
} else {
  showFallback();
}

function boot() {
  const random = mulberry32(20261201);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a0f0d);
  scene.fog = new THREE.Fog(0x0a0f0d, 18, 40);

  const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 200);

  let camX = 0;
  let camY = 10.5;
  let camZ = 8.8;
  let renderHeight = 230;
  let lookY = 0.9;

  const frameAspect = (stage.clientWidth || 1) / (stage.clientHeight || 1);
  {
    const s = frameAspect < 1 ? 1.45 : 1;
    camY = 10.5 * s;
    camZ = 8.8 * s;
  }
  const _d = Math.hypot(camY - lookY, camZ);
  const _halfH = Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * frameAspect);
  const visibleWidth = 2 * _d * Math.tan(_halfH);
  const BIOME_WIDTH = Math.max(10, visibleWidth * 0.52);
  const HALF = BIOME_WIDTH / 2;
  const colliders = [];

  const hemi = new THREE.HemisphereLight(0x4a5a6c, 0x18201a, 1.15);
  scene.add(hemi);

  const moon = new THREE.DirectionalLight(0xaac4ff, 2.5);
  moon.position.set(-9, 15, 7);
  moon.castShadow = true;
  moon.shadow.mapSize.set(1024, 1024);
  moon.shadow.camera.near = 1;
  moon.shadow.camera.far = 60;
  moon.shadow.camera.left = -22;
  moon.shadow.camera.right = 22;
  moon.shadow.camera.top = 22;
  moon.shadow.camera.bottom = -22;
  moon.shadow.bias = -0.0005;
  moon.shadow.normalBias = 0.02;
  scene.add(moon);
  scene.add(moon.target);

  const fireGlow = new THREE.AmbientLight(0xff8a3d, 0.18);
  scene.add(fireGlow);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(500, 140, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0x0a0f0d, roughness: 1, metalness: 0 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(120, -0.02, 0);
  ground.receiveShadow = true;
  scene.add(ground);

  const patchColors = [0x37492f, 0x28341f, 0x3f5231, 0x314226];
  for (let i = 0; i < 16; i++) {
    const radius = 1.6 + random() * 3.2;
    const patch = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 12),
      new THREE.MeshStandardMaterial({
        color: patchColors[Math.floor(random() * patchColors.length)],
        roughness: 1,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1
      })
    );
    const px = (random() - 0.5) * (BIOME_WIDTH - 2);
    const pz = (random() - 0.5) * 16;
    patch.rotation.x = -Math.PI / 2;
    patch.rotation.z = random() * Math.PI;
    patch.position.set(px, 0.012, pz);
    patch.receiveShadow = true;
    scene.add(patch);
  }

  const moundGeo = new THREE.IcosahedronGeometry(1, 0);
  const moundMat = new THREE.MeshStandardMaterial({ color: 0x2a3824, flatShading: true, roughness: 1 });
  for (let i = 0; i < 6; i++) {
    const mound = new THREE.Mesh(moundGeo, moundMat);
    const s = 2 + random() * 3;
    mound.scale.set(s, 0.7 + random() * 0.7, s);
    mound.position.set((random() - 0.5) * (BIOME_WIDTH - 2), -0.2, -13 - random() * 6);
    mound.rotation.y = random() * Math.PI;
    mound.receiveShadow = true;
    scene.add(mound);
  }

  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.24, 1.5, 6);
  const coneGeoA = new THREE.ConeGeometry(1.25, 2.2, 7);
  const coneGeoB = new THREE.ConeGeometry(0.95, 1.8, 7);
  const coneGeoC = new THREE.ConeGeometry(0.62, 1.4, 7);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3524, flatShading: true, roughness: 1 });
  const foliageMats = [0x2e4a2b, 0x35562f, 0x26401f, 0x3a5a31].map(
    (c) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 1 })
  );

  const treeHitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    colorWrite: false
  });

  function makeTree(x, z, s) {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    tree.scale.setScalar(s);

    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 0.75;
    trunk.castShadow = true;
    tree.add(trunk);

    const mat = foliageMats[Math.floor(random() * foliageMats.length)];
    const tiers = [
      [coneGeoA, 2.2],
      [coneGeoB, 3.2],
      [coneGeoC, 4.1]
    ];
    for (let i = 0; i < tiers.length; i++) {
      const cone = new THREE.Mesh(tiers[i][0], mat);
      cone.position.y = tiers[i][1];
      cone.rotation.y = random() * Math.PI;
      cone.castShadow = true;
      tree.add(cone);
    }

    const hitbox = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 2.6, 6), treeHitMat);
    hitbox.position.y = 1.3;
    tree.add(hitbox);

    return tree;
  }

  const trees = [];

  function spawnTree(x, z, s) {
    const group = makeTree(x, z, s);
    const entry = { group, chopped: false, fall: 0 };
    group.userData.tree = entry;
    scene.add(group);
    trees.push(entry);
    colliders.push({ x: x, z: z, r: 0.6 * s + 0.2 });
    return entry;
  }

  const fireX = -2.6;
  const fireZ = 1.0;
  let placed = 0;
  let guard = 0;
  while (placed < 14 && guard < 500) {
    guard++;
    const x = (random() - 0.5) * (BIOME_WIDTH - 2.5);
    const z = -1.2 - random() * 7.5;
    if (Math.hypot(x - fireX, z - fireZ) < 2.6) continue;
    spawnTree(x, z, 0.7 + random() * 0.7);
    placed++;
  }

  function updateTrees(dt) {
    for (let i = trees.length - 1; i >= 0; i--) {
      const tree = trees[i];
      if (!tree.chopped) continue;

      tree.fall = Math.min(1, tree.fall + dt / 0.7);
      const f = tree.fall;
      tree.group.rotation.z = -f * 1.4;
      tree.group.position.y = -f * 0.5;

      if (f >= 1) {
        scene.remove(tree.group);
        trees.splice(i, 1);
      }
    }
  }

  const rockGeo = new THREE.IcosahedronGeometry(1, 0);
  const rockMats = [0x565b5a, 0x494e4c, 0x5f6462].map(
    (c) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 1 })
  );
  let rocks = 0;
  let rockGuard = 0;
  while (rocks < 9 && rockGuard < 300) {
    rockGuard++;
    const x = (random() - 0.5) * (BIOME_WIDTH - 2);
    const z = -1.2 - random() * 6.5;
    if (Math.hypot(x - fireX, z - fireZ) < 2.4) continue;
    const s = 0.35 + random() * 0.9;
    const rock = new THREE.Mesh(rockGeo, rockMats[Math.floor(random() * rockMats.length)]);
    rock.scale.set(s * (0.8 + random() * 0.6), s * (0.6 + random() * 0.4), s * (0.8 + random() * 0.6));
    rock.position.set(x, s * 0.15, z);
    rock.rotation.set(random() * 3, random() * Math.PI, random() * 3);
    rock.castShadow = true;
    rock.receiveShadow = true;
    scene.add(rock);
    colliders.push({ x: x, z: z, r: s * 0.9 });
    rocks++;
  }

  const stoneGeo = new THREE.IcosahedronGeometry(0.22, 0);
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x4a4f4d, flatShading: true, roughness: 1 });
  const fireLogGeo = new THREE.CylinderGeometry(0.09, 0.11, 1.1, 6);
  const fireLogMat = new THREE.MeshStandardMaterial({ color: 0x3a2a1c, flatShading: true, roughness: 1 });
  const flameMat = new THREE.MeshStandardMaterial({
    color: 0xff8a2a,
    emissive: 0xff6a12,
    emissiveIntensity: 1.6,
    flatShading: true,
    transparent: true,
    opacity: 0.92
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xffd36b,
    emissive: 0xffb43a,
    emissiveIntensity: 2,
    flatShading: true
  });

  const fires = [];

  function createCampfire(x, z) {
    const fire = new THREE.Group();
    fire.position.set(x, 0, z);

    for (let i = 0; i < 9; i++) {
      const angle = (i / 9) * Math.PI * 2;
      const stone = new THREE.Mesh(stoneGeo, stoneMat);
      stone.position.set(Math.cos(angle) * 0.85, 0.1, Math.sin(angle) * 0.85);
      stone.rotation.set(random() * 3, random() * 3, random() * 3);
      stone.scale.setScalar(0.8 + random() * 0.6);
      stone.castShadow = true;
      stone.receiveShadow = true;
      fire.add(stone);
    }

    for (let i = 0; i < 3; i++) {
      const log = new THREE.Mesh(fireLogGeo, fireLogMat);
      log.rotation.z = Math.PI / 2;
      log.rotation.y = (i / 3) * Math.PI;
      log.position.y = 0.16;
      log.castShadow = true;
      fire.add(log);
    }

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.05, 6), flameMat);
    flame.position.y = 0.72;
    fire.add(flame);

    const core = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.6, 6), coreMat);
    core.position.y = 0.55;
    fire.add(core);

    const light = new THREE.PointLight(0xff8a3d, 28, 24, 2);
    light.position.set(0, 1.15, 0);
    fire.add(light);

    scene.add(fire);
    colliders.push({ x: x, z: z, r: 0.9 });
    const entry = { group: fire, flame, core, light, phase: random() * 10 };
    fires.push(entry);
    return entry;
  }

  createCampfire(fireX, fireZ);

  function flickerFires(t) {
    for (let i = 0; i < fires.length; i++) {
      const f = fires[i];
      const p = t + f.phase;
      const flick = Math.sin(p * 12.3) * 0.06 + Math.sin(p * 7.7 + 1.3) * 0.05 + Math.sin(p * 19.1) * 0.03;

      f.flame.scale.set(1 + flick, 1 + flick * 1.4, 1 + flick);
      f.core.scale.set(1 - flick * 0.5, 1 + flick, 1 - flick * 0.5);
      f.flame.rotation.y = p * 1.4;
      f.core.rotation.y = -p * 2.1;
      f.light.intensity = 28 + Math.sin(p * 13) * 2.5 + Math.sin(p * 6.3) * 1.5;
      f.light.position.x = Math.sin(p * 9) * 0.05;
      f.light.position.z = Math.cos(p * 8) * 0.05;
    }
  }

  // ---------- Biome prop helpers ----------
  function bmat(c) {
    return new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.85 });
  }
  function addBox(parent, w, h, d, color, x, y, z, ry) {
    const material = typeof color === "number" ? bmat(color) : color;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z);
    if (ry) m.rotation.y = ry;
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function addCyl(parent, rt, rb, h, seg, color, x, y, z, rx) {
    const material = typeof color === "number" ? bmat(color) : color;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material);
    m.position.set(x, y, z);
    if (rx) m.rotation.x = rx;
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function addBall(parent, r, color, x, y, z, sx, sy, sz) {
    const material = typeof color === "number" ? bmat(color) : color;
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), material);
    m.position.set(x, y, z);
    m.scale.set(sx || 1, sy || 1, sz || 1);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  const labState = {
    parent: null,
    tableWorld: new THREE.Vector3(),
    flask: null,
    flaskState: "empty",
    restLocal: new THREE.Vector3()
  };
  const effectMats = [];
  const interactables = [];
  let pendingGrab = false;
  let pendingGive = false;

  const cinematic = {
    phase: "idle",
    key: null,
    config: null,
    pending: null,
    t: 0,
    poseT: 0,
    jumpT: 0,
    allowExit: false,
    duration: 0.25,
    baseFacing: 0,
    faceFacing: 0,
    fromPos: new THREE.Vector3(),
    toPos: new THREE.Vector3(),
    fromLook: new THREE.Vector3(),
    toLook: new THREE.Vector3()
  };

  const cinematicConfigs = {
    lop: {
      anim: "jump",
      kicker: "Bunny Bun",
      title: "Demo Live on Steam!",
      comment: "My first 3d gama!",
      cam: { forward: 2.1, right: 2.1, y: 0.42, lookY: 1.28 }
    },
    bball: {
      anim: "jump",
      kicker: "BBallNote",
      title: "Now on the App Store!",
      comment: "Team sports help you think better!",
      cam: { forward: 2.1, right: 2.1, y: 0.42, lookY: 1.28 }
    },
    dit: {
      anim: "jump",
      kicker: "DIT",
      title: "Play at deadinternettheory.online",
      comment: "I can type 100wpm. How fast can you type?",
      faceCamera: true,
      camYaw: 0,
      cam: { forward: 2.4, right: 0.8, y: 0.45, lookY: 1.28 }
    },
    cardso: {
      anim: "helpless",
      kicker: "Cardso",
      title: "Play free at cardso.net",
      comment: "Think twice, if you don't wanna get deceived!",
      faceCamera: true,
      camYaw: 0,
      cam: { forward: 2.6, right: 1.0, y: 0.45, lookY: 1.28 }
    },
    choice: {
      anim: "jump",
      kicker: "ChoiceN",
      title: "Now on the App Store!",
      comment: "I am happy if you put your coin in my piggy bank!",
      camYaw: 0,
      cam: { forward: 1.6, right: 1.8, y: 0.42, lookY: 1.28 }
    },
    "weird-phone": {
      anim: "confused",
      kicker: "Weird Co.",
      title: "Now on the App Store!",
      comment: "Will we have wfh construction work in 10 years?",
      faceCamera: true,
      camYaw: 0,
      cam: { forward: 2.3, right: 0.7, y: 0.8, lookY: 1.22 }
    },
    "weird-mop": {
      anim: "helpless",
      kicker: "Weird Co.",
      title: "Now on the App Store!",
      comment: "What does it cost to be nice?",
      faceCamera: true,
      camYaw: 0,
      cam: { forward: 2.4, right: 0.8, y: 0.45, lookY: 1.28 }
    },
    truck: {
      anim: "byebye",
      kicker: "EP-Truck",
      title: "Now on the App Store!",
      comment: "Effort is never wasted. Keep going.",
      cam: { forward: 0.8, right: 2.4, y: 0.42, lookY: 1.28 }
    }
  };

  const ballState = {
    mesh: null,
    mat: null,
    state: "floor",
    fieldMin: 0,
    fieldMax: 0,
    rest: new THREE.Vector3(),
    center: new THREE.Vector3(),
    rim: new THREE.Vector3(),
    dribblePhase: 0,
    flight: null,
    fall: null,
    bounce: null,
    returnAnim: null
  };
  let pendingBallGrab = false;

  let grabSeq = null;
  let grabBaseFacing = 0;
  let flaskReturn = null;
  let flaskArmRaise = 0;
  let shootRaise = 0;
  let jumpActive = false;
  let jumpV = 0;
  let shotReleased = true;

  const biomeGrounds = [];
  const biomeAccents = [];
  const floorTweens = [];
  const choice = {
    coin: null,
    pig: null,
    light: null,
    coinState: "desk",
    activated: false,
    lightT: 0,
    lamp: null,
    coinHome: new THREE.Vector3(),
    deskWorld: new THREE.Vector3(),
    pigWorld: new THREE.Vector3(),
    pigAnchor: new THREE.Vector3()
  };
  const bedState = { on: false, center: new THREE.Vector3(), anchor: new THREE.Vector3(), topY: 0.78, jump: null, pending: false, bounceT: 0 };
  let pendingCoinGrab = false;
  let pendingCoinPut = false;
  let coinGrabSeq = null;
  let coinPutSeq = null;
  let coinRaise = 0;
  let coinBaseFacing = 0;
  let coinPopup = null;

  const alleyTalkers = [];
  const talk = { active: false, pending: null, key: null, npc: null, lines: null, index: 0, playerFirst: true, arrive: new THREE.Vector3() };
  let alleyMop = null;
  let alleyPhone = null;
  let alleyPhoneGuy = null;
  const alleyPhoneWorld = new THREE.Vector3();

  const truckState = {
    truck: null,
    box: null,
    boxState: "ground",
    boxHome: new THREE.Vector3(),
    boxAnchor: new THREE.Vector3(),
    anchor: new THREE.Vector3(),
    cargoLocal: new THREE.Vector3(),
    worldCenter: new THREE.Vector3(),
    driving: false,
    driveT: 0,
    colliderIndex: -1,
    boxColliderIndex: -1,
    flight: null,
    jiggleT: 0
  };
  let pendingBoxGrab = false;
  let pendingBoxLoad = false;
  let boxGrabSeq = null;
  let boxThrowSeq = null;

  const dit = {
    ready: false,
    cw: 2048,
    ch: 700,
    padX: 56,
    textY: 360,
    lineH: 190,
    font: "110px 'Courier New', monospace",
    canvas: null,
    ctx: null,
    texture: null,
    full: "",
    lines: [],
    typed: 0,
    cycleLen: 0,
    cycleDone: false,
    anchor: new THREE.Vector3(),
    atDesk: false,
    hitT: 0,
    hitSide: 1,
    wrongT: 0
  };

  function blocked(x, z) {
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (Math.hypot(x - c.x, z - c.z) < c.r) return true;
    }
    return false;
  }

  function clampTargetOutsideColliders(x, z) {
    const pad = 0.45;
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      const d = Math.hypot(x - c.x, z - c.z);
      if (d < c.r + pad) {
        const ang = d > 0.0001 ? Math.atan2(z - c.z, x - c.x) : 0;
        x = c.x + Math.cos(ang) * (c.r + pad);
        z = c.z + Math.sin(ang) * (c.r + pad);
      }
    }
    return { x: x, z: z };
  }

  const court = {
    phase: "idle",
    npcs: [],
    judgeAnchor: new THREE.Vector3(),
    tableWorld: new THREE.Vector3(),
    gavel: null,
    dialogIndex: 0,
    knockT: 0,
    endingT: 0,
    bubble: null,
    cx: 0,
    benchZ: 0,
    rightLandX: 0,
    finalHold: 0,
    talkAnim: null
  };
  let courtSmashSeq = null;

  const courtLines = [
    { speaker: "judge", text: "Who is guilty?" },
    { speaker: 0, text: "I am not guilty" },
    { speaker: 1, text: "I am the victim." },
    { speaker: 2, text: "They are both guilty" },
    { speaker: "judge", text: "ENOUGH!" },
    { speaker: "judge", text: "All of you are guilty!" }
  ];

  const tmpVec = new THREE.Vector3();

  {
    const bc = document.createElement("canvas");
    bc.width = 900;
    bc.height = 480;
    const bctx = bc.getContext("2d");
    const btex = new THREE.CanvasTexture(bc);
    btex.colorSpace = THREE.SRGBColorSpace;
    const bsprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: btex, transparent: true, depthTest: false, depthWrite: false })
    );
    bsprite.scale.set(4.2, 2.24, 1);
    bsprite.renderOrder = 999;
    bsprite.visible = false;
    scene.add(bsprite);
    court.bubble = { canvas: bc, ctx: bctx, texture: btex, sprite: bsprite, head: null };
  }

  function poseSit(r) {
    r.legL.rotation.x = -1.5;
    r.legR.rotation.x = -1.5;
    r.torso.rotation.x = 0.08;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawBubbleText(text) {
    const b = court.bubble;
    if (!b) return;
    const ctx = b.ctx;
    const w = b.canvas.width;
    const h = b.canvas.height;
    ctx.clearRect(0, 0, w, h);
    const pad = 30;
    const boxH = h - 100;
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#111111";
    ctx.lineWidth = 11;
    roundRectPath(ctx, pad, pad, w - pad * 2, boxH - pad, 40);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w / 2 - 38, boxH);
    ctx.lineTo(w / 2, boxH + 58);
    ctx.lineTo(w / 2 + 38, boxH);
    ctx.closePath();
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(w / 2 - 40, boxH - 12, 80, 16);

    ctx.fillStyle = "#111111";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 66px 'Courier New', monospace";
    const maxW = w - pad * 2 - 50;
    const words = text.split(" ");
    const lines = [];
    let line = "";
    for (let i = 0; i < words.length; i++) {
      const cand = line ? line + " " + words[i] : words[i];
      if (ctx.measureText(cand).width > maxW && line) {
        lines.push(line);
        line = words[i];
      } else {
        line = cand;
      }
    }
    if (line) lines.push(line);
    const lh = 76;
    const cy = pad + (boxH - pad) / 2;
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], w / 2, cy + (i - (lines.length - 1) / 2) * lh);
    }
    b.texture.needsUpdate = true;
  }

  function showBubble(headObj, text) {
    if (!court.bubble) return;
    drawBubbleText(text);
    court.bubble.head = headObj;
    court.bubble.sprite.visible = true;
  }

  function hideBubble() {
    if (!court.bubble) return;
    court.bubble.sprite.visible = false;
    court.bubble.head = null;
  }

  function startCourt() {
    if (court.phase !== "idle") return;
    court.phase = "walk";
    motion.target = court.judgeAnchor.clone();
    if (court.gavel) court.gavel.visible = true;
  }

  function resetCourtTalk() {
    if (!court.talkAnim) return;
    const r = court.talkAnim.rig;
    r.armR.rotation.x = 0;
    r.armR.rotation.z = -0.16;
    r.armL.rotation.x = 0;
    r.armL.rotation.z = 0.16;
    r.head.rotation.x = 0;
    r.head.rotation.z = 0;
    r.torso.rotation.z = 0;
    court.talkAnim = null;
  }

  function showCourtLine() {
    const line = courtLines[court.dialogIndex];
    if (!line) return;
    resetCourtTalk();
    if (line.speaker === "judge") {
      showBubble(rig.head, line.text);
      courtSmashSeq = { t: 0, dur: 0.8 };
    } else {
      const npc = court.npcs[line.speaker];
      showBubble(npc.head, line.text);
      court.talkAnim = { rig: npc, t: 0, dur: 1.05, side: line.speaker % 2 === 0 ? 1 : -1 };
    }
  }

  function courtAdvance() {
    if (court.phase !== "dialog") return;
    court.dialogIndex++;
    if (court.dialogIndex >= courtLines.length) {
      hideBubble();
      if (court.gavel) court.gavel.visible = false;
      court.phase = "done";
      court.endingT = 0;
      return;
    }
    showCourtLine();
    if (court.dialogIndex === courtLines.length - 1) {
      court.phase = "done";
      court.endingT = 0;
      court.finalHold = 1.4;
    }
  }

  function animateCourtEnding(t, et) {
    const left = court.npcs[0];
    const mid = court.npcs[1];
    const right = court.npcs[2];
    if (!left || !mid || !right) return;

    left.head.rotation.x = 0.5 + Math.sin(t * 16) * 0.08;
    left.head.rotation.z = Math.sin(t * 12) * 0.12;
    left.armR.rotation.x = -2.0 + Math.sin(t * 9) * 0.05;
    left.armR.rotation.z = 0.7;
    left.armL.rotation.x = -1.6;
    left.armL.rotation.z = -0.5;

    const landed = et > 0.6;
    const landZ = court.benchZ + 1.3;

    if (!landed) {
      const k = Math.min(1, et / 0.6);
      const jy = Math.sin(k * Math.PI) * 0.45;
      mid.group.position.set(0, 0.24 * (1 - k) + jy, court.benchZ + k * 1.3);
      mid.legL.rotation.x = -1.5 * (1 - k);
      mid.legR.rotation.x = -1.5 * (1 - k);
      mid.torso.rotation.x = 0.08 * (1 - k);
      right.group.position.set(court.rightLandX, 0.24 * (1 - k) + jy, court.benchZ + k * 1.3);
      right.legL.rotation.x = -1.5 * (1 - k);
      right.legR.rotation.x = -1.5 * (1 - k);
      right.torso.rotation.x = 0.08 * (1 - k);
      return;
    }

    const lpx = character.position.x - court.cx;
    const lpz = character.position.z;
    mid.group.position.set(0, 0, landZ);
    mid.group.rotation.y = Math.atan2(lpx, lpz - landZ);
    mid.legL.rotation.x = 0;
    mid.legR.rotation.x = 0;
    mid.torso.rotation.x = 0;
    mid.armL.rotation.x = -1.2;
    mid.armL.rotation.z = 0.6;
    mid.armR.rotation.x = -1.2;
    mid.armR.rotation.z = -0.6;

    right.legL.rotation.x = 0;
    right.legR.rotation.x = 0;
    right.torso.rotation.x = 0;
    right.group.position.set(court.rightLandX, Math.abs(Math.sin(et * 8)) * 0.3, landZ);
    right.group.rotation.y = et * 8;
    right.group.rotation.z = Math.sin(et * 5) * 0.5;
    right.armL.rotation.x = -1.8 + Math.sin(et * 10) * 0.4;
    right.armR.rotation.x = -1.8 + Math.cos(et * 10) * 0.4;
  }

  function updateCourt(dt, t) {
    if (court.talkAnim) {
      const a = court.talkAnim;
      a.t += dt;
      const p = Math.min(1, a.t / a.dur);
      const e = Math.sin(Math.PI * p);
      const r = a.rig;
      r.armR.rotation.x = -1.55 * e;
      r.armR.rotation.z = -0.16 - 0.45 * e;
      r.armL.rotation.x = -0.9 * e;
      r.armL.rotation.z = 0.16 + 0.35 * e;
      r.head.rotation.x = Math.sin(p * Math.PI * 5) * 0.13 * e;
      r.head.rotation.z = Math.sin(p * Math.PI * 3) * 0.1 * e;
      r.torso.rotation.z = a.side * 0.07 * e;
      if (p >= 1) resetCourtTalk();
    }

    if (courtSmashSeq) {
      courtSmashSeq.t += dt;
      const p = Math.min(1, courtSmashSeq.t / courtSmashSeq.dur);
      character.position.y = Math.sin(Math.PI * p) * 0.55;
      const wind = p < 0.5;
      const armX = wind ? -2.0 : 0.1;
      const armZ = wind ? 0.9 : 0.12;
      rig.armL.rotation.x = armX;
      rig.armR.rotation.x = armX;
      rig.armL.rotation.z = armZ;
      rig.armR.rotation.z = -armZ;
      rig.legL.rotation.z = 0.35;
      rig.legR.rotation.z = -0.35;
      if (p >= 1) {
        character.position.y = 0;
        rig.legL.rotation.z = 0;
        rig.legR.rotation.z = 0;
        courtSmashSeq = null;
      }
    }
    if (court.phase === "walk") {
      const d = Math.hypot(character.position.x - court.judgeAnchor.x, character.position.z - court.judgeAnchor.z);
      if (d < 0.6) {
        motion.target = null;
        motion.facing = Math.PI;
        character.rotation.y = Math.PI;
        character.position.y = 0;
        court.phase = "knock";
        court.knockT = 0;
      }
    } else if (court.phase === "knock") {
      court.knockT += dt;
      const kp = Math.min(1, court.knockT / 0.7);
      rig.armR.rotation.x = -1.9 * Math.sin(kp * Math.PI);
      if (court.knockT > 0.7) {
        court.phase = "dialog";
        court.dialogIndex = 0;
        showCourtLine();
      }
    } else if (court.phase === "ending" || court.phase === "done") {
      if (court.finalHold > 0) {
        court.finalHold -= dt;
        if (court.finalHold <= 0) {
          hideBubble();
          if (court.gavel) court.gavel.visible = false;
          scheduleCinematic("cardso", 1.0);
        }
      } else {
        court.endingT += dt;
        animateCourtEnding(t, court.endingT);
      }
      if (court.phase === "ending" && court.endingT > 7) court.phase = "done";
    }
  }
  const giveAnchor = new THREE.Vector3();

  function buildBrewer(g) {
    const brewer = new THREE.Group();
    brewer.position.set(-HALF * 0.75, 0, -1.9);
    colliders.push({ x: g.position.x + brewer.position.x, z: brewer.position.z, r: 1.15 });

    const metal = new THREE.MeshStandardMaterial({ color: 0x3a4148, metalness: 0.6, roughness: 0.4, flatShading: true });
    const potMat = new THREE.MeshStandardMaterial({ color: 0x24282d, metalness: 0.3, roughness: 0.6, flatShading: true });

    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.5, 6), metal);
      leg.position.set(Math.cos(a) * 0.35, 0.25, Math.sin(a) * 0.35);
      leg.castShadow = true;
      brewer.add(leg);
    }

    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.46, 0.7, 18, 1, true), potMat);
    pot.position.y = 0.85;
    pot.castShadow = true;
    pot.receiveShadow = true;
    brewer.add(pot);

    const potBottom = new THREE.Mesh(new THREE.CircleGeometry(0.47, 18), potMat);
    potBottom.rotation.x = -Math.PI / 2;
    potBottom.position.y = 0.52;
    brewer.add(potBottom);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.06, 8, 22), metal);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 1.2;
    brewer.add(rim);

    const liquidMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      transparent: true,
      depthWrite: false,
      vertexShader:
        "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader:
        "varying vec2 vUv; uniform float uTime;\n" +
        "float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }\n" +
        "float noise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f);\n" +
        "  return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),u.x), mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),u.x), u.y); }\n" +
        "float fbm(vec2 p){ float v=0.0, a=0.5; for(int k=0;k<4;k++){ v+=a*noise(p); p*=2.02; a*=0.5; } return v; }\n" +
        "void main(){\n" +
        "  vec2 uv = vUv*6.0; float t = uTime*0.6;\n" +
        "  float n = fbm(uv + vec2(t, -t*0.7));\n" +
        "  float n2 = fbm(uv*1.7 + vec2(-t*1.2, t*0.9));\n" +
        "  float bubbles = smoothstep(0.55, 0.95, n*0.7 + n2*0.5);\n" +
        "  vec3 col = mix(vec3(0.10,0.32,0.12), vec3(0.40,0.95,0.35), n);\n" +
        "  col += bubbles*vec3(0.7,1.0,0.5);\n" +
        "  float r = distance(vUv, vec2(0.5));\n" +
        "  float edge = smoothstep(0.5, 0.40, r);\n" +
        "  gl_FragColor = vec4(col, edge);\n" +
        "}"
    });
    effectMats.push(liquidMat);

    const liquid = new THREE.Mesh(new THREE.CircleGeometry(0.56, 40), liquidMat);
    liquid.rotation.x = -Math.PI / 2;
    liquid.position.y = 1.18;
    brewer.add(liquid);

    const glow = new THREE.PointLight(0x6cff8a, 8, 8, 2);
    glow.position.set(0, 1.05, 0);
    brewer.add(glow);

    const smokeCount = 60;
    const smokeGeo = new THREE.BufferGeometry();
    const pos = new Float32Array(smokeCount * 3);
    const seed = new Float32Array(smokeCount);
    for (let i = 0; i < smokeCount; i++) {
      const a = random() * Math.PI * 2;
      const rr = random() * 0.35;
      pos[i * 3] = Math.cos(a) * rr;
      pos[i * 3 + 1] = 0;
      pos[i * 3 + 2] = Math.sin(a) * rr;
      seed[i] = random();
    }
    smokeGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    smokeGeo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));

    const smokeMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      transparent: true,
      depthWrite: false,
      vertexShader:
        "attribute float aSeed; uniform float uTime; varying float vAlpha;\n" +
        "void main(){\n" +
        "  vec3 p = position;\n" +
        "  float life = fract(uTime*0.12 + aSeed);\n" +
        "  p.y += life*2.4;\n" +
        "  p.x += sin(aSeed*6.28 + uTime*1.5)*0.25*life;\n" +
        "  p.z += cos(aSeed*6.28 + uTime*1.3)*0.25*life;\n" +
        "  vec4 mv = modelViewMatrix * vec4(p,1.0);\n" +
        "  gl_PointSize = (16.0 + life*40.0) * (10.0 / max(0.001, -mv.z));\n" +
        "  gl_Position = projectionMatrix * mv;\n" +
        "  vAlpha = (1.0-life)*smoothstep(0.0,0.12,life);\n" +
        "}",
      fragmentShader:
        "varying float vAlpha;\n" +
        "void main(){\n" +
        "  vec2 c = gl_PointCoord - 0.5; float d = length(c);\n" +
        "  float a = smoothstep(0.5,0.1,d) * vAlpha * 0.5;\n" +
        "  if (a <= 0.002) discard;\n" +
        "  gl_FragColor = vec4(vec3(0.82,0.86,0.88), a);\n" +
        "}"
    });
    effectMats.push(smokeMat);

    const smoke = new THREE.Points(smokeGeo, smokeMat);
    smoke.position.y = 1.25;
    smoke.frustumCulled = false;
    brewer.add(smoke);

    g.add(brewer);
  }

  function buildLab(g) {
    const lx = -HALF * 0.3;

    const tableSize = 2.2;
    addBox(g, tableSize, 0.16, tableSize, 0x9fb3bb, lx, 0.9, -0.6);
    for (const dx of [-0.85, 0.85]) for (const dz of [-0.85, 0.85]) addBox(g, 0.14, 0.9, 0.14, 0x5d6b72, lx + dx, 0.45, -0.6 + dz);

    const hitbox = new THREE.Mesh(
      new THREE.BoxGeometry(tableSize + 0.3, 1.5, tableSize + 0.3),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false })
    );
    hitbox.position.set(lx, 0.9, -0.6);
    hitbox.userData.interact = "table";
    g.add(hitbox);
    interactables.push(hitbox);

    labState.parent = g;
    labState.tableWorld.set(BIOME_WIDTH + lx, 0, -0.6);
    colliders.push({ x: BIOME_WIDTH + lx, z: -0.6, r: 1.35 });

    const glassMat = new THREE.MeshStandardMaterial({ color: 0xcfe8ee, transparent: true, opacity: 0.4, roughness: 0.15, metalness: 0 });
    const flask = new THREE.Group();
    const fbody = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.16, 0.34, 14), glassMat);
    fbody.position.y = 0.17;
    flask.add(fbody);
    const fneck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.12, 12), glassMat);
    fneck.position.y = 0.4;
    flask.add(fneck);
    const fliquid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.14, 0.18, 14),
      new THREE.MeshStandardMaterial({ color: 0x66e07a, emissive: 0x2f9a44, emissiveIntensity: 0.6, roughness: 0.4 })
    );
    fliquid.position.y = 0.13;
    flask.add(fliquid);
    const fcork = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 10), bmat(0x8a5a3a));
    fcork.position.y = 0.485;
    flask.add(fcork);
    flask.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });

    const restLocal = new THREE.Vector3(lx, 0.98, -0.6);
    flask.position.copy(restLocal);
    g.add(flask);

    labState.flask = flask;
    labState.restLocal = restLocal.clone();
    labState.flaskState = "table";

    buildBrewer(g);
  }

  function buildBall(g) {
    const gx = g.position.x;
    const hx = 0;

    addCyl(g, 0.12, 0.14, 3.2, 8, 0x3a3f45, hx, 1.6, -3.0);
    addBox(g, 0.06, 1.0, 1.6, 0xcfd6dc, hx, 3.1, -2.4, Math.PI / 2);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 8, 18), bmat(0xff6a12));
    rim.rotation.x = Math.PI / 2;
    rim.position.set(hx, 2.65, -2.05);
    g.add(rim);

    const net = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.22, 0.42, 10, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, side: THREE.DoubleSide, roughness: 0.8 })
    );
    net.position.set(hx, 2.4, -2.05);
    g.add(net);

    const hoopHit = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 2.6, 1.9),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false })
    );
    hoopHit.position.set(hx, 2.4, -2.3);
    hoopHit.userData.interact = "rim";
    g.add(hoopHit);
    interactables.push(hoopHit);
    colliders.push({ x: gx, z: -2.9, r: 0.8 });

    const ballMat = new THREE.MeshStandardMaterial({ color: 0xd6642a, roughness: 0.6, flatShading: true, transparent: true, opacity: 1 });
    const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), ballMat);
    ballMesh.castShadow = true;
    ballMesh.receiveShadow = true;
    ballMesh.userData.interact = "ball";

    const rest = new THREE.Vector3(gx, 0.28, 1.6);
    ballMesh.position.copy(rest);
    scene.add(ballMesh);
    interactables.push(ballMesh);

    ballState.mesh = ballMesh;
    ballState.mat = ballMat;
    ballState.state = "floor";
    ballState.rest = rest.clone();
    ballState.center = rest.clone();
    ballState.rim.set(gx + hx, 2.65, -2.05);
    ballState.fieldMin = gx - HALF;
    ballState.fieldMax = gx + HALF;
  }

  function buildDitLines() {
    const ctx = dit.ctx;
    ctx.font = dit.font;
    const maxW = dit.cw - dit.padX * 2;
    const text = dit.full;
    const lines = [];
    let i = 0;
    while (i < text.length) {
      let line = "";
      let j = i;
      while (j < text.length) {
        let k = j;
        while (k < text.length && text[k] !== " ") k++;
        const word = text.slice(j, k);
        const candidate = line ? line + " " + word : word;
        if (line && ctx.measureText(candidate).width > maxW) break;
        line = candidate;
        j = k + 1;
      }
      lines.push({ text: line, start: i });
      i = j;
    }
    dit.lines = lines;
  }

  function ditCurrentLine() {
    let ci = 0;
    for (let i = 0; i < dit.lines.length; i++) {
      if (dit.typed >= dit.lines[i].start) ci = i;
      else break;
    }
    return ci;
  }

  function renderDIT() {
    const ctx = dit.ctx;
    const cw = dit.cw;
    const ch = dit.ch;
    if (!ctx) return;

    ctx.clearRect(0, 0, cw, ch);
    ctx.fillStyle = "#030d08";
    ctx.fillRect(0, 0, cw, ch);

    const grad = ctx.createRadialGradient(cw / 2, ch / 2, 120, cw / 2, ch / 2, cw * 0.72);
    grad.addColorStop(0, "rgba(20,90,55,0.30)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);

    ctx.fillStyle = "rgba(0,0,0,0.16)";
    for (let y = 0; y < ch; y += 4) ctx.fillRect(0, y, cw, 1);

    ctx.strokeStyle = dit.wrongT > 0 ? "#ff4444" : "#1f7a4d";
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, cw - 12, ch - 12);

    ctx.fillStyle = "#0a2116";
    ctx.fillRect(20, 20, cw - 40, 100);
    ctx.fillStyle = "#3dff9a";
    ctx.font = "bold 52px 'Courier New', monospace";
    ctx.textBaseline = "middle";
    ctx.fillText("DEAD_INTERNET_THEORY", 44, 72);
    ctx.fillStyle = "#2f9d68";
    ctx.font = "30px 'Courier New', monospace";
    ctx.fillText("2086 // NODE: HONG_KONG", cw - 600, 72);

    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#2f9d68";
    ctx.font = "40px 'Courier New', monospace";
    ctx.fillText("root@dit:~$ ./type_test --start", 52, 200);

    ctx.font = dit.font;
    const ci = ditCurrentLine();
    const shown = [dit.lines[ci], dit.lines[ci + 1]];
    let caret = null;
    for (let li = 0; li < shown.length; li++) {
      const ln = shown[li];
      if (!ln) continue;
      const baseY = dit.textY + li * dit.lineH;
      let cx = dit.padX;
      for (let c = 0; c < ln.text.length; c++) {
        const gidx = ln.start + c;
        const ch2 = ln.text[c];
        if (gidx < dit.typed) ctx.fillStyle = "#a8ffcf";
        else if (gidx === dit.typed) ctx.fillStyle = "#ffffff";
        else ctx.fillStyle = "#2f6e4e";
        ctx.fillText(ch2, cx, baseY);
        if (li === 0 && gidx === dit.typed) caret = { x: cx, y: baseY };
        cx += ctx.measureText(ch2).width;
      }
      if (li === 0 && !caret && dit.typed >= ln.start + ln.text.length) {
        caret = { x: cx, y: baseY };
      }
    }
    if (!caret) caret = { x: dit.padX, y: dit.textY };
    ctx.fillStyle = "#a8ffcf";
    ctx.fillRect(caret.x, caret.y - 86, 12, 106);

    ctx.fillStyle = "#1f6b45";
    ctx.font = "32px 'Courier New', monospace";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("WPM 087", 52, ch - 26);
    ctx.fillText("ACC 98%", 260, ch - 26);
    ctx.fillStyle = "#2f9d68";
    ctx.fillText(dit.atDesk ? "[ type the highlighted key ]" : "[ tap the desk to sit ]", cw - 720, ch - 26);

    if (dit.texture) dit.texture.needsUpdate = true;
  }

  function checkDitCycle() {
    if (dit.cycleDone || !dit.cycleLen) return;
    if (dit.typed >= dit.cycleLen) {
      dit.cycleDone = true;
      scheduleCinematic("dit", 0);
    }
  }

  function ditAdvanceTap() {
    if (!dit.ready || !dit.atDesk) return;
    if (dit.typed < dit.full.length - 2) {
      dit.typed++;
      dit.hitT = 0.14;
      dit.hitSide = 1 - dit.hitSide;
      renderDIT();
      checkDitCycle();
    }
  }

  function ditKey(k) {
    if (!dit.ready || !dit.atDesk) return;
    const expected = dit.full[dit.typed];
    if (!expected) return;
    const ok = k === expected || (k.length === 1 && expected.toLowerCase() === k.toLowerCase());
    if (ok) {
      dit.typed++;
      dit.hitT = 0.14;
      dit.hitSide = 1 - dit.hitSide;
      renderDIT();
      checkDitCycle();
    } else {
      dit.wrongT = 0.25;
      renderDIT();
    }
  }

  function handlePcTap() {
    if (!dit.atDesk) {
      motion.target = dit.anchor.clone();
    } else {
      ditAdvanceTap();
    }
  }

  function updateDit(dt) {
    if (!dit.ready) return;
    const d = Math.hypot(character.position.x - dit.anchor.x, character.position.z - dit.anchor.z);
    const was = dit.atDesk;
    dit.atDesk = d < 0.6;
    if (dit.atDesk && !was) {
      motion.facing = Math.PI;
      character.rotation.y = Math.PI;
    }
    if (dit.hitT > 0) dit.hitT = Math.max(0, dit.hitT - dt);
    if (dit.wrongT > 0) {
      dit.wrongT = Math.max(0, dit.wrongT - dt);
      if (dit.wrongT === 0) renderDIT();
    }
    if (dit.atDesk) {
      const dip = dit.hitT > 0 ? 0.55 : 0;
      if (dit.hitSide === 0) {
        rig.armL.rotation.x = -1.15 + dip;
        rig.armR.rotation.x = -1.15;
      } else {
        rig.armR.rotation.x = -1.15 + dip;
        rig.armL.rotation.x = -1.15;
      }
      rig.armR.rotation.z = -0.1;
      rig.armL.rotation.z = 0.1;
    }
  }

  function buildOffice(g) {
    const lx = 0;
    const gx = g.position.x;

    const deskG = new THREE.Group();
    deskG.position.set(-0.45, 0, -0.5);
    deskG.rotation.y = -Math.PI / 9;
    g.add(deskG);

    addBox(deskG, 2.8, 0.14, 1.3, 0xccc6b8, 0, 0.95, 0);
    for (const dx of [-1.2, 1.2]) for (const dz of [-0.5, 0.35]) addBox(deskG, 0.12, 0.95, 0.12, 0x2c3b4a, dx, 0.47, dz);
    addBox(deskG, 1.1, 0.7, 0.08, 0x2c3b4a, 0, 1.5, -0.1);
    const monitor = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 0.6, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x2a4a6a, emissive: 0x3aa0ff, emissiveIntensity: 0.9, flatShading: true })
    );
    monitor.position.set(0, 1.5, -0.05);
    deskG.add(monitor);
    addBox(deskG, 0.12, 0.3, 0.12, 0x2c3b4a, 0, 1.15, -0.1);
    addBox(deskG, 0.9, 0.05, 0.34, 0x22262b, 0, 1.04, 0.3);

    colliders.push({ x: gx - 0.45, z: -0.5, r: 1.15 });
    const deskRotY = -Math.PI / 9;
    const deskCos = Math.cos(deskRotY);
    const deskSin = Math.sin(deskRotY);
    const standZ = 1.35;
    dit.anchor.set(gx - 0.45 + deskSin * standZ, 0, -0.5 + deskCos * standZ);

    const pcHit = new THREE.Mesh(
      new THREE.BoxGeometry(2.9, 1.8, 1.5),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false })
    );
    pcHit.position.set(0, 1.1, 0);
    pcHit.userData.interact = "pc";
    deskG.add(pcHit);
    interactables.push(pcHit);

    const intro =
      "It's 2086 and the internet is flooded with bots and AIs. Use your hacking and typing skills to take control: type to defeat bots and breach security as you hack schools, banks, AI-company servers, and even the satellite network. Can you conquer the future?";
    dit.canvas = document.createElement("canvas");
    dit.canvas.width = dit.cw;
    dit.canvas.height = dit.ch;
    dit.ctx = dit.canvas.getContext("2d");
    dit.full = (intro + " ").repeat(40);
    dit.typed = 0;
    dit.cycleLen = intro.length + 1;
    dit.cycleDone = false;
    buildDitLines();
    dit.texture = new THREE.CanvasTexture(dit.canvas);
    dit.texture.colorSpace = THREE.SRGBColorSpace;
    dit.texture.anisotropy = 16;
    dit.ready = true;
    renderDIT();

    const screenGroup = new THREE.Group();
    screenGroup.position.set(lx, 0.7, -3.2);
    screenGroup.rotation.x = -Math.PI / 2 + 0.5;
    g.add(screenGroup);

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(8.3, 3.03, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x0a1510, roughness: 0.7, metalness: 0.2, flatShading: true })
    );
    frame.castShadow = true;
    screenGroup.add(frame);

    const ditScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(8.0, 2.734),
      new THREE.MeshBasicMaterial({ map: dit.texture, toneMapped: false })
    );
    ditScreen.position.z = 0.09;
    screenGroup.add(ditScreen);

    const glow = new THREE.PointLight(0x39ff9a, 8, 10, 2);
    glow.position.set(lx, 1.6, -2.2);
    g.add(glow);

    for (const sx of [-3, -1, 1, 3]) {
      for (const sz of [-2.4, -3.2, -4.0]) colliders.push({ x: gx + sx, z: sz, r: 0.7 });
    }
  }

  function buildCourt(g) {
    const tableZ = 1.8;
    const judgeZ = tableZ + 1.2;
    const benchZ = tableZ - 3.4;
    const gx = g.position.x;

    court.cx = gx;
    court.benchZ = benchZ;
    court.rightLandX = 1.5;

    addBox(g, 3.0, 0.16, 1.2, 0x6b4a2e, 0, 1.05, tableZ);
    for (const dx of [-1.3, 1.3]) for (const dz of [-0.45, 0.45]) addBox(g, 0.14, 1.0, 0.14, 0x4d3520, dx, 0.5, tableZ + dz);
    addBox(g, 3.0, 0.9, 0.12, 0x4d3520, 0, 0.55, tableZ + 0.6);

    addBox(g, 4.8, 0.16, 0.7, 0x5a3f28, 0, 0.5, benchZ);
    for (const dx of [-2.1, 2.1]) addBox(g, 0.2, 0.5, 0.5, 0x4d3520, dx, 0.25, benchZ);
    addBox(g, 4.8, 0.5, 0.14, 0x4d3520, 0, 0.8, benchZ - 0.3);

    for (const tx of [-1.0, 0, 1.0]) colliders.push({ x: gx + tx, z: tableZ, r: 0.8 });
    for (const bx of [-1.8, -0.6, 0.6, 1.8]) colliders.push({ x: gx + bx, z: benchZ, r: 0.5 });

    court.tableWorld.set(gx, 0, tableZ);
    court.judgeAnchor.set(gx, 0, judgeZ);

    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 1.6, 1.6),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false })
    );
    hit.position.set(0, 1.0, tableZ);
    hit.userData.interact = "court";
    g.add(hit);
    interactables.push(hit);

    const xs = [-1.5, 0, 1.5];
    const npcOpts = [
      { hairColor: 0x14131a, hairStyle: 1 },
      { hairColor: 0xc9a24a, hairStyle: 2 },
      { hairColor: 0x8a2f1f, hairStyle: 3 }
    ];
    for (let i = 0; i < 3; i++) {
      const npc = createCharacter(npcOpts[i]);
      npc.group.position.set(xs[i], 0.24, benchZ);
      npc.group.rotation.y = 0;
      poseSit(npc);
      g.add(npc.group);
      court.npcs.push(npc);
      colliders.push({ x: gx + xs[i], z: benchZ, r: 0.45 });
    }
  }

  function buildBedroom(g) {
    const lx = -HALF * 0.28;
    const gx = g.position.x;
    const dx = HALF * 0.62;
    const bed = new THREE.Group();
    bed.position.set(lx, 0, -3.6);
    bed.rotation.y = Math.PI / 2;
    g.add(bed);
    addBox(bed, 2.2, 0.4, 3.0, 0x86566b, 0, 0.35, 0);
    addBox(bed, 2.2, 0.5, 0.3, 0x5a3a4a, 0, 0.75, -1.4);
    addBox(bed, 1.2, 0.25, 0.5, 0xf3ead6, 0, 0.6, -0.9);
    addBox(bed, 2.2, 0.25, 2.2, 0x9c6f86, 0, 0.62, 0.4);
    colliders.push({ x: gx + lx, z: -3.6, r: 1.8 });
    bed.userData.interact = "bed";
    interactables.push(bed);
    bedState.center.set(gx + lx, 0, -3.6);
    bedState.anchor.set(gx + lx, 0, -1.6);
    bedState.topY = 0.78;

    const tx = lx + 1.8;
    const pigX = dx;
    const pigZ = -0.6;
    const pig = new THREE.Group();
    pig.position.set(pigX, 0, pigZ);
    pig.scale.setScalar(3);
    const pink = 0xff9db8;
    const pinkDark = 0xcf6f8f;
    addBall(pig, 0.28, pink, 0, 0.28, 0, 1.05, 1.12, 1.0);
    for (const sx of [-0.17, 0.17]) for (const sz of [-0.15, 0.18]) {
      addCyl(pig, 0.05, 0.05, 0.16, 8, pinkDark, sx, 0.08, sz);
    }
    addBall(pig, 0.19, pink, 0, 0.4, 0.24);
    addBall(pig, 0.09, pinkDark, 0, 0.37, 0.4, 1.3, 1, 0.9);
    addBall(pig, 0.025, 0x7a3348, 0.045, 0.37, 0.47);
    addBall(pig, 0.025, 0x7a3348, -0.045, 0.37, 0.47);
    addBall(pig, 0.03, 0x241a20, 0.08, 0.45, 0.37);
    addBall(pig, 0.03, 0x241a20, -0.08, 0.45, 0.37);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.17, 4), bmat(pinkDark));
      ear.position.set(0.13 * s, 0.56, 0.22);
      ear.rotation.z = s * 0.3;
      ear.rotation.x = -0.2;
      ear.castShadow = true;
      pig.add(ear);
    }
    addBox(pig, 0.18, 0.02, 0.05, 0x5a2a3a, 0, 0.5, -0.02);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.12, 18), bmat(0x2a121f));
    hole.position.set(0, 0.28, -0.286);
    hole.rotation.y = Math.PI;
    pig.add(hole);
    const holeRim = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.02, 6, 18), bmat(pinkDark));
    holeRim.position.set(0, 0.28, -0.286);
    pig.add(holeRim);
    addBall(pig, 0.045, pinkDark, -0.36, 0.33, -0.14);
    pig.userData.interact = "pig";
    g.add(pig);
    interactables.push(pig);
    choice.pig = pig;
    choice.pigWorld.set(gx + pigX, 0, pigZ);
    choice.pigAnchor.set(gx + pigX + 2.2, 0, pigZ);
    colliders.push({ x: gx + pigX, z: pigZ, r: 1.0 });

    addCyl(g, 0.05, 0.05, 0.6, 6, 0x5a4a3a, HALF * 0.62, 0.3, 1.4);
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.3, 10), new THREE.MeshStandardMaterial({ color: 0xffe9b0, emissive: 0xffd27a, emissiveIntensity: 0.8, flatShading: true }));
    lamp.position.set(HALF * 0.62, 0.75, 1.4);
    g.add(lamp);
    choice.lamp = lamp;
    colliders.push({ x: gx + HALF * 0.62, z: 1.4, r: 0.35 });

    const deskX = tx;
    const deskZ = 0.6;
    const deskTop = 0.9;
    addBox(g, 1.3, 0.14, 1.3, 0x8a6a46, deskX, deskTop, deskZ);
    for (const ddx of [-0.5, 0.5]) for (const ddz of [-0.5, 0.5]) addBox(g, 0.12, deskTop, 0.12, 0x5a4327, deskX + ddx, deskTop / 2, deskZ + ddz);
    colliders.push({ x: gx + deskX, z: deskZ, r: 0.7 });
    choice.deskWorld.set(gx + deskX, 0, deskZ);

    const deskHit = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 1.5, 1.8),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false })
    );
    deskHit.position.set(deskX, 0.9, deskZ);
    deskHit.userData.interact = "coin";
    g.add(deskHit);
    interactables.push(deskHit);

    const coin = new THREE.Group();
    const coinMat = new THREE.MeshStandardMaterial({ color: 0xf6c945, metalness: 0.6, roughness: 0.3, emissive: 0x5a4708, emissiveIntensity: 0.25, flatShading: true });
    const coinDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 24), coinMat);
    coinDisc.rotation.x = Math.PI / 2;
    coinDisc.castShadow = true;
    coin.add(coinDisc);
    coin.position.set(deskX, deskTop + 0.07 + 0.32, deskZ);
    g.add(coin);
    choice.coin = coin;
    choice.coinHome.set(gx + deskX, 0, deskZ);

    const glow = new THREE.PointLight(0xffffff, 0, 20, 2);
    glow.position.set(0, 3, 0);
    g.add(glow);
    choice.light = glow;
  }

  function buildAlley(g) {
    addBox(g, BIOME_WIDTH + 2, 5, 0.8, 0x241b33, 0, 2.5, -4.6);
    const neon = new THREE.MeshStandardMaterial({ color: 0x7a3cff, emissive: 0x9a5cff, emissiveIntensity: 1.6, flatShading: true });
    addBox(g, 2.0, 0.5, 0.14, neon, -HALF * 0.2, 3.4, -4.1);
    addBox(g, 0.14, 1.6, 0.14, neon, -HALF * 0.2 - 0.9, 3.4, -4.1);
    const pl1 = new THREE.PointLight(0x9a5cff, 16, 20, 2);
    pl1.position.set(-HALF * 0.3, 3.2, -1.5);
    g.add(pl1);
    const pl2 = new THREE.PointLight(0x5a3cd8, 10, 16, 2);
    pl2.position.set(HALF * 0.3, 3.0, -2.5);
    g.add(pl2);
    for (let i = 0; i < 3; i++) {
      const cx = (random() - 0.5) * BIOME_WIDTH * 0.7;
      const cz = i % 2 ? 3.0 : -3.4;
      addCyl(g, 0.3, 0.26, 0.8, 8, 0x2e2a3a, cx, 0.4, cz);
      colliders.push({ x: g.position.x + cx, z: cz, r: 0.4 });
    }
    const pud = new THREE.Mesh(new THREE.CircleGeometry(0.9, 16), new THREE.MeshStandardMaterial({ color: 0x1a1426, roughness: 0.2, metalness: 0.6 }));
    pud.rotation.x = -Math.PI / 2;
    pud.position.set(HALF * 0.3, 0.03, 1.0);
    g.add(pud);

    const mopWorker = createCharacter({ hairColor: 0x2a2530, hairStyle: 1 });
    mopWorker.group.position.set(1.4, 0, -3.4);
    mopWorker.group.rotation.y = -Math.PI * 0.75;
    g.add(mopWorker.group);
    colliders.push({ x: g.position.x + 1.4, z: -3.4, r: 0.5 });
    const mop = new THREE.Group();
    const mopStick = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), new THREE.MeshStandardMaterial({ color: 0x8a6a3a, flatShading: true }));
    mopStick.position.y = 0.75;
    mop.add(mopStick);
    const mopHead = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.22), new THREE.MeshStandardMaterial({ color: 0xcfd6dc, flatShading: true }));
    mopHead.position.y = 0.02;
    mop.add(mopHead);
    mop.position.set(0.4, 0, 0.35);
    mop.rotation.z = -0.35;
    mopWorker.group.add(mop);
    mopWorker.group.userData.interact = "talk";
    mopWorker.group.userData.talk = "mop";
    interactables.push(mopWorker.group);
    alleyTalkers.push({
      key: "mop",
      rig: mopWorker,
      playerFirst: true,
      world: new THREE.Vector3(g.position.x + 1.4, 0, -3.4),
      lines: ["Don't be late.", "Get off me or I resign."]
    });
    alleyMop = { worker: mopWorker, mop: mop };

    const smoker = createCharacter({ hairColor: 0x141018, hairStyle: 3 });
    smoker.group.position.set(-1.4, 0, 2.6);
    smoker.head.rotation.x = 0.3;
    smoker.armR.rotation.x = -1.3;
    smoker.armR.rotation.z = -0.2;
    g.add(smoker.group);
    colliders.push({ x: g.position.x - 1.4, z: 2.6, r: 0.5 });

    const phone = new THREE.Group();
    const phoneBody = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.3, 0.03), new THREE.MeshStandardMaterial({ color: 0x1b1b22, flatShading: true }));
    phone.add(phoneBody);
    const phoneScreenMat = new THREE.MeshStandardMaterial({ color: 0x39ff9a, emissive: 0x39ff9a, emissiveIntensity: 1.8, flatShading: true });
    const phoneScreen = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.01), phoneScreenMat);
    phoneScreen.position.z = 0.02;
    phone.add(phoneScreen);
    phone.position.set(0.02, -0.34, 0.1);
    phone.rotation.set(-1.2, 0, 0.15);
    smoker.armR.add(phone);
    alleyPhone = phoneScreenMat;
    alleyPhoneGuy = smoker;
    alleyPhoneWorld.set(g.position.x - 1.4, 0, 2.6);

    smoker.group.userData.interact = "talk";
    smoker.group.userData.talk = "smoke";
    interactables.push(smoker.group);
    alleyTalkers.push({
      key: "smoke",
      rig: smoker,
      playerFirst: false,
      sideAnchor: true,
      world: new THREE.Vector3(g.position.x - 1.4, 0, 2.6),
      lines: ["Can I work from home tomorrow?", "Bro you are a construction worker."]
    });
  }

  function buildTruck(g) {
    const gx = g.position.x;
    const tLocalX = -HALF * 0.2;
    const tLocalZ = -0.9;

    addBox(g, BIOME_WIDTH, 0.02, 3.4, 0x2f3033, 0, 0.04, 1.6);
    for (let i = 0; i < 6; i++) addBox(g, 1.0, 0.02, 0.14, 0xf2d24a, -HALF + 1.2 + i * 1.9, 0.06, 1.6);

    const truck = new THREE.Group();
    truck.position.set(tLocalX, 0, tLocalZ);
    truck.rotation.y = Math.PI / 4;
    g.add(truck);

    const blue = 0x2b6cff;
    addBox(truck, 3.4, 0.2, 1.9, blue, -0.6, 0.55, 0);
    addBox(truck, 3.4, 0.15, 1.9, blue, -0.6, 2.5, 0);
    addBox(truck, 3.4, 1.95, 0.15, blue, -0.6, 1.52, 0.875);
    addBox(truck, 3.4, 1.95, 0.15, blue, -0.6, 1.52, -0.875);
    addBox(truck, 0.15, 1.95, 1.9, blue, 1.05, 1.52, 0);

    addBox(truck, 1.6, 1.5, 1.9, 0xff7a3a, 2.0, 1.0, 0);
    const win = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.55, 1.7),
      new THREE.MeshStandardMaterial({ color: 0x9ad0ff, transparent: true, opacity: 0.7, flatShading: true })
    );
    win.position.set(2.82, 1.35, 0);
    truck.add(win);

    for (const x of [-1.6, 0.6, 1.8]) for (const z of [-0.95, 0.95]) addCyl(truck, 0.6, 0.6, 0.4, 12, 0x1a1a1e, x, 0.6, z, Math.PI / 2);

    const truckHit = new THREE.Mesh(
      new THREE.BoxGeometry(5.4, 3.2, 2.6),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false })
    );
    truckHit.position.set(-0.6, 1.4, 0);
    truckHit.userData.interact = "truck";
    truck.add(truckHit);
    interactables.push(truckHit);

    truckState.truck = truck;
    truckState.cargoLocal.set(-0.6, 1.1, 0);
    const truckRot = Math.PI / 4;
    const tc = Math.cos(truckRot);
    const ts = Math.sin(truckRot);
    truckState.worldCenter.set(gx + tLocalX + -0.6 * tc, 0, tLocalZ - -0.6 * ts);
    truckState.colliderIndex = colliders.push({ x: gx + tLocalX, z: tLocalZ, r: 1.9 }) - 1;
    truckState.anchor.set(gx + tLocalX + -2.7 * tc, 0, tLocalZ - -2.7 * ts);

    const box = new THREE.Group();
    const crateMat = bmat(0xc98a4a);
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), crateMat);
    crate.castShadow = true;
    crate.receiveShadow = true;
    box.add(crate);
    for (const yy of [-0.29, 0.29]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.1, 0.94), bmat(0x6a4a2a));
      band.position.y = yy;
      band.castShadow = true;
      box.add(band);
    }
    box.position.set(HALF * 0.35, 0.45, 1.2);
    box.userData.interact = "box";
    g.add(box);
    interactables.push(box);
    truckState.box = box;
    truckState.boxState = "ground";
    truckState.boxHome.set(gx + HALF * 0.35, 0, 1.2);
    truckState.boxAnchor.set(gx + HALF * 0.35 - 1.1, 0, 1.2);
    truckState.boxColliderIndex = colliders.push({ x: gx + HALF * 0.35, z: 1.2, r: 0.7 }) - 1;
  }

  function buildNightmare(g) {
    for (let i = 0; i < 8; i++) {
      const h = 1.5 + random() * 2.5;
      const shardR = 0.4 + random() * 0.4;
      const shard = new THREE.Mesh(
        new THREE.ConeGeometry(shardR, h, 5),
        new THREE.MeshStandardMaterial({ color: 0x241a2e, emissive: 0x3a1030, emissiveIntensity: 0.5, flatShading: true })
      );
      const sx = (random() - 0.5) * (BIOME_WIDTH - 3);
      const sz = -4 + random() * 5;
      shard.position.set(sx, h / 2, sz);
      shard.rotation.set((random() - 0.5) * 0.4, random() * Math.PI, (random() - 0.5) * 0.4);
      shard.castShadow = true;
      g.add(shard);
      colliders.push({ x: g.position.x + sx, z: sz, r: shardR + 0.1 });
    }
    const l1 = new THREE.PointLight(0xff3355, 14, 18, 2);
    l1.position.set(-HALF * 0.3, 2.5, -1);
    g.add(l1);
    const l2 = new THREE.PointLight(0x7a3cff, 12, 18, 2);
    l2.position.set(HALF * 0.3, 2.2, -2);
    g.add(l2);
  }

  const DEFAULT_FLOOR_COLOR = 0xdfe7ea;

  const biomeDefs = [
    { name: "About", theme: "The Forest", ground: 0x2f3d2c, build: null },
    { name: "Bunny Bun", theme: "Laboratory", ground: 0xdfe7ea, build: buildLab, accent: 0x5fe6d6, accentPos: [-HALF * 0.3, 3, -0.6] },
    { name: "BBallNote", theme: "Basketball Court", ground: 0xa9602e, build: buildBall, accent: 0xffb05a, accentPos: [HALF * 0.4, 3.4, -2.4] },
    { name: "DIT", theme: "Office", ground: 0x16351f, build: buildOffice },
    { name: "Cardso", theme: "Courtroom", ground: 0x5a4229, build: buildCourt, accent: 0xffd88a, accentPos: [-HALF * 0.3, 3, -2.8] },
    { name: "ChoiceN", theme: "Bedroom", ground: 0x8a6e86, build: buildBedroom, accent: 0xffb0d0, accentPos: [HALF * 0.5, 2.4, -1.0] },
    { name: "Weird Co.", theme: "Purple Alley", ground: 0x1c1626, build: buildAlley },
    { name: "EP-Truck", theme: "3D Puzzle", ground: 0x3a3d42, build: buildTruck, accent: 0x5aa6ff, accentPos: [-HALF * 0.25, 3, -0.8] },
    { name: "Nightmare", theme: "2D Combat", ground: 0x1a1420, build: buildNightmare, accent: 0xff3355, accentPos: [0, 3, -1] }
  ];

  const grounds = [ground];
  const biomeGroups = [];
  for (let i = 0; i < biomeDefs.length; i++) {
    const def = biomeDefs[i];
    const g = new THREE.Group();
    g.position.set(i * BIOME_WIDTH, 0, 0);
    scene.add(g);
    biomeGroups.push(g);

    const gm = new THREE.MeshStandardMaterial({
      color: i === 0 ? def.ground : DEFAULT_FLOOR_COLOR,
      roughness: 1,
      metalness: 0
    });
    const gp = new THREE.Mesh(new THREE.PlaneGeometry(BIOME_WIDTH, 40), gm);
    gp.rotation.x = -Math.PI / 2;
    gp.position.y = 0.004;
    gp.receiveShadow = true;
    g.add(gp);
    grounds.push(gp);
    biomeGrounds.push(gp);

    if (def.build) def.build(g);

    if (def.accent) {
      const pl = new THREE.PointLight(def.accent, 14, 22, 2);
      pl.position.set(def.accentPos[0], def.accentPos[1], def.accentPos[2]);
      g.add(pl);
      biomeAccents[i] = pl;
    } else {
      biomeAccents[i] = null;
    }
  }

  const bunnyHome = new THREE.Vector3(BIOME_WIDTH + HALF * 0.3, 0, 1.0);
  const rabbit = {
    ready: false,
    mixer: null,
    idleAction: null,
    nodAction: null,
    drinkAction: null,
    busy: false,
    cooldown: 0,
    wasNear: false,
    seq: false,
    drinkCount: 0,
    nodCount: 0,
    waitTimer: 0
  };

  const gltfLoader = new GLTFLoader();
  gltfLoader.load(
    assetUrl("lop.glb"),
    (gltf) => {
      const model = gltf.scene;

      function skinnedBox() {
        model.updateMatrixWorld(true);
        const box = new THREE.Box3();
        const tmp = new THREE.Box3();
        model.traverse((o) => {
          if (!o.isMesh) return;
          if (o.isSkinnedMesh && o.computeBoundingBox) {
            o.computeBoundingBox();
            tmp.copy(o.boundingBox).applyMatrix4(o.matrixWorld);
          } else {
            tmp.setFromObject(o);
          }
          box.union(tmp);
        });
        return box;
      }

      const box0 = skinnedBox();
      const height0 = box0.max.y - box0.min.y || 1;
      const scale = 1.8 / height0;
      model.scale.setScalar(scale);

      const box1 = skinnedBox();
      const center = new THREE.Vector3();
      box1.getCenter(center);
      model.position.x -= center.x;
      model.position.z -= center.z;
      model.position.y -= box1.min.y;

      model.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });

      const host = new THREE.Group();
      host.position.set(HALF * 0.3, 0, 1.0);
      host.add(model);
      host.userData.interact = "lop";
      biomeGroups[1].add(host);
      interactables.push(host);
      colliders.push({ x: biomeGroups[1].position.x + host.position.x, z: host.position.z, r: 0.55 });

      const mixer = new THREE.AnimationMixer(model);
      const clips = gltf.animations || [];
      const idleClip = THREE.AnimationClip.findByName(clips, "idle_loop") || clips[0];
      const nodClip =
        THREE.AnimationClip.findByName(clips, "nod") ||
        THREE.AnimationClip.findByName(clips, "talk1") ||
        THREE.AnimationClip.findByName(clips, "idk") ||
        clips[1] ||
        clips[0];

      const idleAction = mixer.clipAction(idleClip);
      idleAction.setLoop(THREE.LoopRepeat, Infinity);
      idleAction.play();

      const nodAction = mixer.clipAction(nodClip);
      nodAction.setLoop(THREE.LoopOnce, 1);
      nodAction.clampWhenFinished = true;

      const drinkClip = THREE.AnimationClip.findByName(clips, "drink") || nodClip;
      const drinkAction = mixer.clipAction(drinkClip);
      drinkAction.setLoop(THREE.LoopOnce, 1);
      drinkAction.clampWhenFinished = true;

      mixer.addEventListener("finished", (e) => {
        if (e.action === drinkAction) {
          if (!rabbit.seq) return;
          rabbit.drinkCount++;
          if (rabbit.drinkCount < 4) {
            drinkAction.reset().play();
          } else {
            rabbit.waitTimer = 0.5;
          }
        } else if (e.action === nodAction) {
          if (rabbit.seq) {
            rabbit.nodCount++;
            if (rabbit.nodCount < 1) {
              nodAction.reset().play();
            } else {
              rabbit.seq = false;
              rabbit.busy = false;
              nodAction.fadeOut(0.25);
              idleAction.reset().fadeIn(0.25).play();
              if (labState.flaskState === "given") returnFlaskToTable();
            }
          } else {
            rabbit.busy = false;
            nodAction.fadeOut(0.25);
            idleAction.reset().fadeIn(0.25).play();
          }
        }
      });

      rabbit.ready = true;
      rabbit.mixer = mixer;
      rabbit.idleAction = idleAction;
      rabbit.nodAction = nodAction;
      rabbit.drinkAction = drinkAction;
    },
    undefined,
    (error) => {
      console.warn("Failed to load lop.glb", error);
    }
  );

  const rig = createCharacter();
  const character = rig.group;
  character.position.set(0, 0, 2.4);
  scene.add(character);

  const gavel = new THREE.Group();
  const gavelHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 6), new THREE.MeshStandardMaterial({ color: 0x7a4f2c, flatShading: true }));
  gavelHandle.position.y = -0.13;
  gavelHandle.castShadow = true;
  gavel.add(gavelHandle);
  const gavelHead = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.22), new THREE.MeshStandardMaterial({ color: 0x5a3a22, flatShading: true }));
  gavelHead.position.y = 0.12;
  gavelHead.castShadow = true;
  gavel.add(gavelHead);
  gavel.position.set(0, -0.36, 0.06);
  gavel.rotation.set(Math.PI / 2, 0, -0.3);
  gavel.scale.setScalar(1.8);
  gavel.visible = false;
  rig.armR.add(gavel);
  court.gavel = gavel;

  const motion = {
    target: null,
    facing: 0,
    moving: false,
    speed: 5.4,
    collect: null,
    chop: null,
    lastTarget: null,
    detour: null
  };
  const walk = { phase: 0, blend: 0, from: 0, target: 0, t: 0, duration: 0.5 };

  const intro = { phase: "seated", t: 0, wait: 0 };
  motion.facing = Math.atan2(fireX - character.position.x, fireZ - character.position.z);
  character.rotation.y = motion.facing;
  character.position.y = -0.16;

  const markers = [];
  const markerMat = new THREE.MeshStandardMaterial({
    color: 0xffd24a,
    emissive: 0xff9a1f,
    emissiveIntensity: 1.5,
    roughness: 0.4,
    metalness: 0.2,
    flatShading: true
  });
  const markerShaftGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.28, 6);
  const markerHeadGeo = new THREE.ConeGeometry(0.16, 0.3, 6);
  const markerWorld = new THREE.Vector3();

  function addMarker(opts) {
    const group = new THREE.Group();
    const shaft = new THREE.Mesh(markerShaftGeo, markerMat);
    shaft.position.y = 0.4;
    const head = new THREE.Mesh(markerHeadGeo, markerMat);
    head.position.y = 0.14;
    head.rotation.z = Math.PI;
    group.add(shaft, head);
    group.scale.setScalar(1.25);
    group.visible = false;
    scene.add(group);
    markers.push({
      group,
      base: opts.base ? opts.base.clone() : new THREE.Vector3(),
      target: opts.target || null,
      yOffset: opts.yOffset || 0,
      active: opts.active,
      phase: markers.length * 1.7
    });
  }

  addMarker({
    base: new THREE.Vector3(labState.tableWorld.x, 1.65, labState.tableWorld.z),
    active: () => labState.flaskState === "table" && ballState.state !== "carried"
  });
  addMarker({
    base: new THREE.Vector3(bunnyHome.x, 2.3, bunnyHome.z),
    active: () => labState.flaskState === "carried"
  });
  addMarker({
    target: ballState.mesh,
    yOffset: 0.9,
    active: () => ballState.state === "floor" && labState.flaskState !== "carried"
  });
  addMarker({
    base: new THREE.Vector3(ballState.rim.x, ballState.rim.y + 0.9, ballState.rim.z),
    active: () => ballState.state === "carried" || ballState.state === "aiming"
  });
  addMarker({
    base: new THREE.Vector3(3 * BIOME_WIDTH - 0.45, 2.4, -0.5),
    active: () => dit.ready && !dit.atDesk
  });
  addMarker({
    base: new THREE.Vector3(court.tableWorld.x, 2.0, court.tableWorld.z),
    active: () => court.phase === "idle"
  });
  addMarker({
    base: new THREE.Vector3(choice.coinHome.x, 1.7, choice.coinHome.z),
    active: () => choice.coinState === "desk"
  });
  addMarker({
    base: new THREE.Vector3(choice.pigWorld.x, 2.1, choice.pigWorld.z),
    active: () => choice.coinState === "carried"
  });
  addMarker({
    base: new THREE.Vector3(bedState.center.x, 1.65, bedState.center.z),
    active: () => !bedState.on && !bedState.jump
  });
  for (let i = 0; i < alleyTalkers.length; i++) {
    const talker = alleyTalkers[i];
    addMarker({
      base: new THREE.Vector3(talker.world.x, 2.1, talker.world.z),
      active: () => !talk.active && !talk.pending
    });
  }
  addMarker({
    base: new THREE.Vector3(truckState.boxHome.x, 1.4, truckState.boxHome.z),
    active: () => truckState.boxState === "ground"
  });
  addMarker({
    base: new THREE.Vector3(truckState.worldCenter.x, 3.0, truckState.worldCenter.z),
    active: () => truckState.boxState === "carried" && !truckState.driving
  });

  function updateMarkers(t) {
    const locked = intro.phase !== "done";
    for (let i = 0; i < markers.length; i++) {
      const m = markers[i];
      const active = !locked && m.active();
      m.group.visible = active;
      if (!active) continue;

      let x;
      let y;
      let z;
      if (m.target) {
        m.target.getWorldPosition(markerWorld);
        x = markerWorld.x;
        y = markerWorld.y + m.yOffset;
        z = markerWorld.z;
      } else {
        x = m.base.x;
        y = m.base.y;
        z = m.base.z;
      }

      m.group.position.set(x, y + Math.sin(t * 2.6 + m.phase) * 0.12, z);
      m.group.rotation.y = t * 2.4 + m.phase;
    }
  }

  function segmentHitsCircle(x0, z0, x1, z1, collider, pad) {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len2 = dx * dx + dz * dz;
    if (len2 < 1e-6) return false;
    let t = ((collider.x - x0) * dx + (collider.z - z0) * dz) / len2;
    if (t < 0 || t > 1) return false;
    const px = x0 + dx * t;
    const pz = z0 + dz * t;
    return Math.hypot(px - collider.x, pz - collider.z) < collider.r + pad;
  }

  function segmentBlockedByAny(x0, z0, x1, z1, pad, ignore) {
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (c === ignore || c.r <= 0) continue;
      if (segmentHitsCircle(x0, z0, x1, z1, c, pad)) return true;
    }
    return false;
  }

  function firstBlockerOnSegment(x0, z0, x1, z1, pad) {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len2 = dx * dx + dz * dz;
    if (len2 < 1e-6) return null;
    let best = null;
    let bestT = Infinity;
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (c.r <= 0) continue;
      let t = ((c.x - x0) * dx + (c.z - z0) * dz) / len2;
      if (t < 0 || t > 1) continue;
      const px = x0 + dx * t;
      const pz = z0 + dz * t;
      if (Math.hypot(px - c.x, pz - c.z) >= c.r + pad) continue;
      if (t < bestT) {
        bestT = t;
        best = c;
      }
    }
    return best;
  }

  function computeDetour(goalX, goalZ) {
    const sx = character.position.x;
    const sz = character.position.z;
    const blocker = firstBlockerOnSegment(sx, sz, goalX, goalZ, 0.25);
    if (!blocker) return null;

    const radius = blocker.r + 0.42;
    const base = Math.atan2(sz - blocker.z, sx - blocker.x);
    const targetAngle = Math.atan2(goalZ - blocker.z, goalX - blocker.x);
    let diff = targetAngle - base;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    const sign = diff >= 0 ? 1 : -1;
    const step = Math.min(Math.abs(diff), Math.PI / 3);
    const offsets = [
      sign * step,
      -sign * step,
      sign * (Math.PI / 3),
      -sign * (Math.PI / 3),
      sign * (Math.PI / 2),
      -sign * (Math.PI / 2)
    ];

    for (let i = 0; i < offsets.length; i++) {
      const angle = base + offsets[i];
      const wx = blocker.x + Math.cos(angle) * radius;
      const wz = blocker.z + Math.sin(angle) * radius;
      if (blocked(wx, wz)) continue;
      if (segmentBlockedByAny(sx, sz, wx, wz, 0.05, blocker)) continue;
      return { x: wx, z: wz };
    }
    return null;
  }

  function updateMotion(dt) {
    let moving = false;

    if (motion.collect) {
      if (motion.collect.collected) {
        motion.collect = null;
      } else {
        const res = motion.collect;
        const gap = Math.hypot(
          res.group.position.x - character.position.x,
          res.group.position.z - character.position.z
        );
        if (gap < 1.15) {
          collectResource(res);
          motion.collect = null;
          motion.target = null;
        }
      }
    }

    if (motion.chop) {
      if (motion.chop.chopped) {
        motion.chop = null;
      } else {
        const gap = Math.hypot(
          motion.chop.group.position.x - character.position.x,
          motion.chop.group.position.z - character.position.z
        );
        if (gap < 1.6) {
          chopTree(motion.chop);
          motion.chop = null;
          motion.target = null;
        }
      }
    }

    if (motion.target) {
      if (!motion.lastTarget) {
        motion.lastTarget = new THREE.Vector2(motion.target.x, motion.target.z);
      } else if (
        Math.abs(motion.target.x - motion.lastTarget.x) > 0.001 ||
        Math.abs(motion.target.z - motion.lastTarget.y) > 0.001
      ) {
        motion.lastTarget.set(motion.target.x, motion.target.z);
        motion.detour = null;
      }

      if (motion.detour) {
        const dd = Math.hypot(
          motion.detour.x - character.position.x,
          motion.detour.z - character.position.z
        );
        if (dd < 0.1) motion.detour = null;
      }
      if (!motion.detour) {
        const detour = computeDetour(motion.target.x, motion.target.z);
        if (detour) motion.detour = new THREE.Vector3(detour.x, 0, detour.z);
      }

      const moveGoal = motion.detour || motion.target;
      const dx = moveGoal.x - character.position.x;
      const dz = moveGoal.z - character.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist > 0.06) {
        const step = Math.min(motion.speed * dt, dist);
        const nx = dx / dist;
        const nz = dz / dist;
        const angles = [0];
        for (let i = 1; i <= 8; i++) {
          const a = (i * Math.PI) / 8;
          angles.push(a, -a);
        }
        let moved = false;
        for (let i = 0; i < angles.length; i++) {
          const a = angles[i];
          const ca = Math.cos(a);
          const sa = Math.sin(a);
          const rnx = nx * ca + nz * sa;
          const rnz = -nx * sa + nz * ca;
          const cx = character.position.x + rnx * step;
          const cz = character.position.z + rnz * step;
          if (!blocked(cx, cz)) {
            character.position.x = cx;
            character.position.z = cz;
            const desired = Math.atan2(rnx, rnz);
            const k = 1 - Math.exp(-12 * dt);
            motion.facing = approachAngle(motion.facing, desired, k);
            character.rotation.y = motion.facing;
            walk.phase += dt * 26;
            moved = true;
            break;
          }
        }
        if (!moved) {
          motion.target = null;
          motion.detour = null;
          motion.lastTarget = null;
          moving = false;
        } else {
          moving = true;
        }
      } else if (motion.detour) {
        motion.detour = null;
      } else {
        motion.target = null;
        motion.lastTarget = null;
      }
    } else {
      motion.detour = null;
      motion.lastTarget = null;
    }

    motion.moving = moving;
    return moving;
  }

  function updateWalkBlend(dt, moving) {
    const target = moving ? 1 : 0;

    if (target !== walk.target) {
      walk.from = walk.blend;
      walk.target = target;
      walk.t = 0;
    }

    if (walk.blend === walk.target) return;

    walk.t = Math.min(1, walk.t + dt / walk.duration);
    const eased = 0.5 - 0.5 * Math.cos(Math.PI * walk.t);
    walk.blend = walk.from + (walk.target - walk.from) * eased;

    if (walk.t >= 1) walk.blend = walk.target;
  }

  function applyAnimation(t, dt) {
    const a = walk.blend;
    const idle = 1 - a;
    const swing = Math.sin(walk.phase) * 0.9 * a;

    rig.legL.rotation.x = swing;
    rig.legR.rotation.x = -swing;
    rig.armL.rotation.x = -swing * 1.0 - 1.9 * shootRaise;
    rig.armR.rotation.x = swing * 1.0 - 1.5 * flaskArmRaise - 1.9 * shootRaise - 1.5 * coinRaise;
    if (ballState.state === "carried") {
      rig.armR.rotation.x -= 0.7 * Math.abs(Math.sin(ballState.dribblePhase));
    }

    const bounce = Math.abs(Math.sin(walk.phase)) * 0.13 * a;
    const breathe = Math.sin(t * 1.7) * 0.02 * idle;
    rig.torso.position.y = rig.hipY + bounce + breathe;
    rig.torso.rotation.x = 0.1 * a + Math.sin(t * 1.3) * 0.01 * idle;
    rig.torso.rotation.z = Math.sin(walk.phase) * 0.07 * a;

    const headSway = Math.sin(walk.phase) * 0.18 * a;
    rig.head.rotation.z = headSway + Math.sin(t * 1.1) * 0.05 * idle;
    rig.head.rotation.y = Math.sin(t * 0.55) * 0.16 * idle;
    rig.head.rotation.x = -0.06 * a + Math.sin(t * 1.7) * 0.02 * idle;

    if (gatherTime > 0) {
      gatherTime = Math.max(0, gatherTime - dt);
      const g = Math.sin((1 - gatherTime / 0.45) * Math.PI);
      rig.torso.rotation.x += 0.32 * g;
      rig.armL.rotation.x -= 1.25 * g;
      rig.armR.rotation.x -= 1.25 * g;
    }
  }

  function applyIntroPose(dt, t) {
    if (intro.phase === "seated") {
      character.position.y = -0.16;
      character.rotation.z = 0;
      rig.legL.rotation.x = -1.35;
      rig.legR.rotation.x = -1.35;
      rig.legL.rotation.z = -0.16;
      rig.legR.rotation.z = 0.16;
      rig.torso.rotation.x = 0.06;
      rig.torso.rotation.z = 0;
      rig.torso.position.y = rig.hipY + Math.sin(t * 1.6) * 0.012;
      rig.armL.rotation.x = 0.2;
      rig.armL.rotation.z = 0.32;
      rig.armR.rotation.x = 0.2;
      rig.armR.rotation.z = -0.32;
      rig.head.rotation.set(0, 0, 0);
      return;
    }

    if (intro.phase !== "rising") return;

    intro.t += dt;
    const p = Math.min(1, intro.t / 1.9);
    const smooth = (x) => x * x * (3 - 2 * x);

    let lean;
    let rise;
    if (p < 0.3) {
      lean = smooth(p / 0.3);
      rise = 0;
    } else if (p < 0.46) {
      lean = 1;
      rise = 0;
    } else {
      lean = 1;
      rise = smooth((p - 0.46) / 0.54);
    }

    const hold = 1 - rise;
    character.rotation.z = 0.6 * lean * hold;
    character.position.y = -0.16 * hold;
    rig.legL.rotation.x = -1.35 * hold;
    rig.legR.rotation.x = -1.35 * hold;
    rig.legL.rotation.z = -0.16 * hold;
    rig.legR.rotation.z = 0.16 * hold;
    rig.torso.rotation.x = 0.06 * hold + 0.6 * lean * hold;
    rig.torso.rotation.z = 0;
    rig.torso.position.y = rig.hipY;
    rig.armR.rotation.x = 0.2 * hold - 0.7 * lean * hold;
    rig.armR.rotation.z = -0.32 * hold - 0.55 * lean * hold;
    rig.armL.rotation.x = 0.2 * hold - 0.3 * lean * hold;
    rig.armL.rotation.z = 0.32 * hold + 0.2 * lean * hold;
    rig.head.rotation.z = -0.25 * lean * hold;
    rig.head.rotation.x = 0.1 * lean * hold;

    if (p >= 1) {
      intro.phase = "wait";
      intro.wait = 0;
      character.rotation.z = 0;
      character.position.y = 0;
      rig.legL.rotation.set(0, 0, 0);
      rig.legR.rotation.set(0, 0, 0);
      rig.torso.rotation.set(0, 0, 0);
      rig.torso.position.y = rig.hipY;
      rig.head.rotation.set(0, 0, 0);
      rig.armL.rotation.set(0, 0, 0.16);
      rig.armR.rotation.set(0, 0, -0.16);
    }
  }

  const rippleMat = new THREE.MeshBasicMaterial({
    color: 0xc6ff4a,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const ripple = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.4, 28), rippleMat);
  ripple.rotation.x = -Math.PI / 2;
  ripple.position.y = 0.03;
  scene.add(ripple);
  let rippleLife = 0;

  function spawnRipple(point) {
    ripple.position.x = point.x;
    ripple.position.z = point.z;
    rippleLife = 1;
  }

  function updateRipple(dt) {
    if (rippleLife <= 0) {
      rippleMat.opacity = 0;
      return;
    }
    rippleLife = Math.max(0, rippleLife - dt / 0.62);
    const grow = 1 + (1 - rippleLife) * 1.8;
    ripple.scale.setScalar(grow);
    rippleMat.opacity = rippleLife * 0.75;
  }

  const RESOURCE_DEFS = {
    wood: { label: "Wood", color: 0x9c6b3f },
    flint: { label: "Flint", color: 0xa4abb0 },
    berries: { label: "Berries", color: 0xd94f4f },
    grass: { label: "Grass", color: 0x7fb84a }
  };

  const inventory = { wood: 0, flint: 0, berries: 0, grass: 0 };
  const inventoryEl = document.getElementById("playgroundInventory");
  const slots = {};
  let gatherTime = 0;

  function buildInventory() {
    if (!inventoryEl) return;

    for (const id of Object.keys(RESOURCE_DEFS)) {
      const def = RESOURCE_DEFS[id];

      const slot = document.createElement("div");
      slot.className = "inv-slot";
      slot.setAttribute("aria-label", def.label + ": 0");

      const icon = document.createElement("span");
      icon.className = "inv-icon";
      icon.style.setProperty("--c", "#" + def.color.toString(16).padStart(6, "0"));

      const label = document.createElement("span");
      label.className = "inv-label";
      label.textContent = def.label;

      const count = document.createElement("span");
      count.className = "inv-count";
      count.textContent = "0";

      slot.append(icon, label, count);
      inventoryEl.appendChild(slot);
      slots[id] = { slot, count };
    }
  }

  function renderInventory() {
    for (const id of Object.keys(RESOURCE_DEFS)) {
      const s = slots[id];
      if (!s) continue;
      s.count.textContent = String(inventory[id]);
      s.slot.setAttribute("aria-label", RESOURCE_DEFS[id].label + ": " + inventory[id]);
    }
  }

  function bumpSlot(id) {
    const s = slots[id];
    if (!s) return;
    s.slot.classList.remove("is-bump");
    void s.slot.offsetWidth;
    s.slot.classList.add("is-bump");
    clearTimeout(s.bumpTimer);
    s.bumpTimer = setTimeout(() => s.slot.classList.remove("is-bump"), 340);
  }

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7a4f2c, flatShading: true, roughness: 1 });
  const flintMat = new THREE.MeshStandardMaterial({ color: 0x8b9195, flatShading: true, roughness: 0.9 });
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x33502c, flatShading: true, roughness: 1 });
  const berryMat = new THREE.MeshStandardMaterial({ color: 0xd94f4f, flatShading: true, roughness: 0.7 });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x7fb84a, flatShading: true, roughness: 0.9 });
  const hitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    colorWrite: false
  });

  function makeResource(type) {
    const group = new THREE.Group();

    if (type === "wood") {
      const logGeo = new THREE.CylinderGeometry(0.22, 0.22, 1.1, 7);
      for (let i = 0; i < 2; i++) {
        const log = new THREE.Mesh(logGeo, woodMat);
        log.rotation.z = Math.PI / 2;
        log.rotation.y = i * 0.4;
        log.position.set((i - 0.5) * 0.16, 0.24 + i * 0.4, 0);
        log.castShadow = true;
        group.add(log);
      }
    } else if (type === "flint") {
      const shardGeo = new THREE.IcosahedronGeometry(0.3, 0);
      for (let i = 0; i < 3; i++) {
        const s = 0.55 + random() * 0.5;
        const shard = new THREE.Mesh(shardGeo, flintMat);
        shard.scale.set(s, s * 0.8, s);
        shard.position.set((random() - 0.5) * 0.4, 0.18 * s + 0.04, (random() - 0.5) * 0.4);
        shard.rotation.set(random() * 3, random() * 3, random() * 3);
        shard.castShadow = true;
        group.add(shard);
      }
    } else if (type === "berries") {
      const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), bushMat);
      bush.position.y = 0.36;
      bush.scale.y = 0.9;
      bush.castShadow = true;
      group.add(bush);

      const berryGeo = new THREE.SphereGeometry(0.075, 6, 6);
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2 + random();
        const berry = new THREE.Mesh(berryGeo, berryMat);
        berry.position.set(
          Math.cos(angle) * 0.28,
          0.36 + (random() - 0.35) * 0.25,
          Math.sin(angle) * 0.28
        );
        group.add(berry);
      }
    } else if (type === "grass") {
      const bladeGeo = new THREE.ConeGeometry(0.05, 0.6, 4);
      for (let i = 0; i < 6; i++) {
        const angle = random() * Math.PI * 2;
        const tilt = 0.25 + random() * 0.35;
        const blade = new THREE.Mesh(bladeGeo, grassMat);
        blade.position.set(Math.cos(angle) * 0.12, 0.28, Math.sin(angle) * 0.12);
        blade.rotation.z = Math.cos(angle) * tilt;
        blade.rotation.x = Math.sin(angle) * tilt;
        blade.castShadow = true;
        group.add(blade);
      }
    }

    const hitbox = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.4, 8), hitMat);
    hitbox.position.y = 0.7;
    group.add(hitbox);

    return group;
  }

  const resources = [];

  function spawnResource(type, x, z) {
    const group = makeResource(type);
    group.position.set(x, 0, z);
    group.rotation.y = random() * Math.PI * 2;

    const entry = { type, group, collected: false, pop: 0 };
    group.userData.resource = entry;
    scene.add(group);
    resources.push(entry);
    return entry;
  }

  function spawnResourceField() {
    const counts = { wood: 4, flint: 4, berries: 3, grass: 3 };
    const types = [];
    for (const id of Object.keys(counts)) {
      for (let i = 0; i < counts[id]; i++) types.push(id);
    }
    for (let i = types.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      const tmp = types[i];
      types[i] = types[j];
      types[j] = tmp;
    }

    const points = [];
    let index = 0;
    let guard = 0;

    while (index < types.length && guard < 1000) {
      guard++;
      const angle = random() * Math.PI * 2;
      const dist = 2.8 + random() * 3.8;
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;

      if (Math.hypot(x, z - 2.4) < 2.0) continue;
      if (Math.hypot(x + 1.6, z + 3.2) < 2.0) continue;
      if (z > 4 && Math.abs(x) < 5) continue;

      let clear = true;
      for (let i = 0; i < points.length; i++) {
        if (Math.hypot(x - points[i].x, z - points[i].z) < 1.9) {
          clear = false;
          break;
        }
      }
      if (!clear) continue;

      points.push({ x, z });
      spawnResource(types[index], x, z);
      index++;
    }
  }

  function collectResource(entry) {
    if (!entry || entry.collected) return;
    entry.collected = true;
    entry.pop = 1;
    inventory[entry.type] += 1;
    renderInventory();
    renderCrafting();
    bumpSlot(entry.type);
    gatherTime = 0.45;
  }

  function updateResources(dt) {
    for (let i = resources.length - 1; i >= 0; i--) {
      const entry = resources[i];
      if (!entry.collected) continue;

      entry.pop = Math.max(0, entry.pop - dt / 0.42);
      const k = entry.pop;
      entry.group.scale.setScalar(Math.max(0.0001, k));
      entry.group.position.y = (1 - k) * 0.7;
      entry.group.rotation.y += dt * 7;

      if (entry.pop <= 0) {
        scene.remove(entry.group);
        resources.splice(i, 1);
      }
    }
  }

  function chopTree(tree) {
    if (!tree || tree.chopped) return;
    tree.chopped = true;
    tree.fall = 0;
    inventory.wood += 2;
    renderInventory();
    renderCrafting();
    bumpSlot("wood");
    gatherTime = 0.45;
    showToast("+2 Wood");
  }

  const crafted = { axe: 0, torch: 0, campfire: 0 };
  const recipes = [
    { id: "axe", name: "Axe", cost: { wood: 2, flint: 2 }, result: "axe", once: true },
    { id: "torch", name: "Torch", cost: { wood: 1, grass: 2 }, result: "torch", once: true },
    { id: "campfire", name: "Campfire", cost: { wood: 3, flint: 1 }, result: "campfire" }
  ];

  const craftList = document.getElementById("craftList");
  const toastEl = document.getElementById("toast");
  let toastTimer = 0;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 1700);
  }

  function canAfford(cost) {
    for (const id of Object.keys(cost)) {
      if ((inventory[id] || 0) < cost[id]) return false;
    }
    return true;
  }

  function buildCrafting() {
    if (!craftList) return;

    for (const recipe of recipes) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "recipe";
      btn.dataset.recipe = recipe.id;

      const name = document.createElement("span");
      name.className = "recipe-name";
      name.textContent = recipe.name;

      const owned = document.createElement("span");
      owned.className = "recipe-owned";
      owned.textContent = "x0";

      const cost = document.createElement("span");
      cost.className = "recipe-cost";

      for (const id of Object.keys(recipe.cost)) {
        const def = RESOURCE_DEFS[id];
        const item = document.createElement("span");
        item.className = "cost";
        item.dataset.cost = id;

        const dot = document.createElement("span");
        dot.className = "cost-dot";
        dot.style.setProperty("--c", "#" + def.color.toString(16).padStart(6, "0"));

        const amount = document.createElement("span");
        amount.textContent = String(recipe.cost[id]);

        item.append(dot, amount);
        cost.appendChild(item);
      }

      btn.append(name, owned, cost);
      btn.addEventListener("click", () => craft(recipe));
      craftList.appendChild(btn);

      recipe.el = btn;
      recipe.ownedEl = owned;
    }
  }

  function renderCrafting() {
    for (const recipe of recipes) {
      if (!recipe.el) continue;

      const ownedCount = crafted[recipe.result] || 0;
      const maxed = recipe.once && ownedCount >= 1;

      recipe.el.disabled = maxed || !canAfford(recipe.cost);
      recipe.ownedEl.textContent = maxed ? "equipped" : "x" + ownedCount;

      const costItems = recipe.el.querySelectorAll(".cost");
      costItems.forEach((item) => {
        const id = item.dataset.cost;
        item.classList.toggle("is-missing", (inventory[id] || 0) < recipe.cost[id]);
      });
    }
  }

  function placeCampfire() {
    const facing = character.rotation.y;
    let x = character.position.x + Math.sin(facing) * 1.7;
    let z = character.position.z + Math.cos(facing) * 1.7;
    const radius = Math.hypot(x, z);
    if (radius > 11) {
      x *= 11 / radius;
      z *= 11 / radius;
    }
    createCampfire(x, z);
  }

  function craft(recipe) {
    if (recipe.once && (crafted[recipe.result] || 0) >= 1) return;

    if (!canAfford(recipe.cost)) {
      showToast("Not enough resources");
      return;
    }

    for (const id of Object.keys(recipe.cost)) {
      inventory[id] -= recipe.cost[id];
      bumpSlot(id);
    }

    crafted[recipe.result] = (crafted[recipe.result] || 0) + 1;

    if (recipe.result === "axe" && rig.axe) rig.axe.visible = true;
    if (recipe.result === "torch" && rig.torch) rig.torch.group.visible = true;
    if (recipe.result === "campfire") placeCampfire();

    renderInventory();
    renderCrafting();
    showToast(recipe.result === "campfire" ? "Campfire placed" : "Crafted " + recipe.name);
  }

  function grabFlask() {
    if (!labState.flask || labState.flaskState !== "table") return;
    labState.flaskState = "carried";
    labState.parent.remove(labState.flask);
    rig.armR.add(labState.flask);
    labState.flask.position.set(0.02, -0.42, 0.08);
    labState.flask.rotation.set(0.2, 0, 0.15);
    labState.flask.scale.setScalar(0.8);
  }

  function returnFlaskToTable() {
    if (!labState.flask) return;
    if (labState.flask.parent) labState.flask.parent.remove(labState.flask);
    labState.parent.add(labState.flask);
    labState.flask.position.copy(labState.restLocal);
    labState.flask.rotation.set(0, 0, 0);
    labState.flask.scale.setScalar(1);
    labState.flask.visible = true;
    labState.flaskState = "table";
  }

  function startFlaskReturn() {
    const flask = labState.flask;
    if (!flask || labState.flaskState !== "carried") return;
    const from = new THREE.Vector3();
    flask.getWorldPosition(from);
    const to = labState.restLocal.clone();
    labState.parent.updateWorldMatrix(true, false);
    labState.parent.localToWorld(to);
    scene.attach(flask);
    flaskReturn = { t: 0, dur: 0.75, from, to };
    labState.flaskState = "returning";
  }

  function updateFlaskReturn(dt) {
    if (!flaskReturn) return;
    const flask = labState.flask;
    if (!flask) {
      flaskReturn = null;
      return;
    }
    flaskReturn.t += dt;
    const p = Math.min(1, flaskReturn.t / flaskReturn.dur);
    const e = smoothStep(p);
    flask.position.lerpVectors(flaskReturn.from, flaskReturn.to, e);
    flask.position.y += Math.sin(Math.PI * p) * 0.45;
    flask.rotation.x += dt * 7;
    flask.rotation.z += dt * 5;
    flask.scale.setScalar(0.8 + 0.2 * e);
    if (p >= 1) {
      labState.parent.add(flask);
      flask.position.copy(labState.restLocal);
      flask.rotation.set(0, 0, 0);
      flask.scale.setScalar(1);
      flask.visible = true;
      labState.flaskState = "table";
      flaskReturn = null;
    }
  }

  function giveFlask() {
    if (!labState.flask || labState.flaskState !== "carried") return;
    if (labState.flask.parent) labState.flask.parent.remove(labState.flask);
    labState.flask.visible = false;
    labState.flaskState = "given";
    rabbitDrink();
  }

  const cinematicLook = new THREE.Vector3();
  const cinematicTmp = new THREE.Vector3();

  function smoothStep(p) {
    return p * p * (3 - 2 * p);
  }

  function scheduleCinematic(key, delay) {
    if (cinematic.phase !== "idle" || cinematic.pending) return;
    if (!cinematicConfigs[key]) return;
    cinematic.pending = { key: key, delay: Math.max(0, delay || 0) };
  }

  function startCinematic(key) {
    if (cinematic.phase !== "idle") return;
    const config = cinematicConfigs[key];
    if (!config) return;

    motion.target = null;
    pendingGrab = false;
    pendingGive = false;

    cinematic.phase = "enter";
    cinematic.key = key;
    cinematic.config = config;
    cinematic.t = 0;
    cinematic.poseT = 0;
    cinematic.jumpT = 0;
    cinematic.allowExit = false;
    cinematic.baseFacing = character.rotation.y;
    if (stage) stage.classList.add("is-cinematic");

    if (key === "truck" && truckState.truck) {
      truckState.truck.getWorldPosition(cinematicTmp);
      cinematic.baseFacing = Math.atan2(
        cinematicTmp.x - character.position.x,
        cinematicTmp.z - character.position.z
      );
    }
    cinematic.faceFacing = cinematic.baseFacing;

    cinematic.fromPos.copy(camera.position);
    cinematic.fromLook.set(camX, lookY, 0);

    const cam = config.cam;
    const f = config.camYaw != null ? config.camYaw : cinematic.baseFacing;
    const forwardX = Math.sin(f);
    const forwardZ = Math.cos(f);
    const rightX = Math.cos(f);
    const rightZ = -Math.sin(f);

    cinematic.toPos.set(
      character.position.x + forwardX * cam.forward + rightX * cam.right,
      cam.y,
      character.position.z + forwardZ * cam.forward + rightZ * cam.right
    );
    cinematic.toLook.set(character.position.x, cam.lookY, character.position.z);

    if (config.faceCamera) {
      cinematic.baseFacing = Math.atan2(
        cinematic.toPos.x - character.position.x,
        cinematic.toPos.z - character.position.z
      );
    }

    if (steamPopupKickerEl) steamPopupKickerEl.textContent = config.kicker;
    if (steamPopupTitleEl) steamPopupTitleEl.textContent = config.title;
    if (cinematicCommentEl) {
      cinematicCommentEl.textContent = config.comment || "";
      cinematicCommentEl.classList.remove("is-visible");
    }

    if (cinematicLayerEl) {
      cinematicLayerEl.classList.add("is-active");
      cinematicLayerEl.classList.remove("is-ready");
    }
    if (steamPopupHintEl) steamPopupHintEl.hidden = true;
  }

  function resetCinematicPose() {
    character.position.y = 0;
    character.rotation.y = motion.facing;
    rig.armL.rotation.set(0, 0, 0.16);
    rig.armR.rotation.set(0, 0, -0.16);
    rig.legL.rotation.set(0, 0, 0);
    rig.legR.rotation.set(0, 0, 0);
    rig.torso.rotation.set(0, 0, 0);
    rig.torso.position.y = rig.hipY;
    rig.head.rotation.set(0, 0, 0);
  }

  function exitCinematic() {
    if (cinematic.phase !== "show" || !cinematic.allowExit) return;
    cinematic.phase = "exit";
    cinematic.t = 0;
    cinematic.allowExit = false;

    cinematic.fromPos.copy(camera.position);
    cinematic.fromLook.copy(cinematic.toLook);
    cinematic.toPos.set(camX, camY, camZ);
    cinematic.toLook.set(camX, lookY, 0);

    resetCinematicPose();

    if (cinematicLayerEl) cinematicLayerEl.classList.remove("is-ready");
    if (steamPopupEl) steamPopupEl.classList.remove("is-visible");
    if (cinematicCommentEl) cinematicCommentEl.classList.remove("is-visible");
    if (steamPopupHintEl) steamPopupHintEl.hidden = true;
  }

  function updateCinematicPose(dt) {
    const config = cinematic.config;
    const anim = config ? config.anim : "jump";
    if (config && config.faceCamera) {
      cinematic.faceFacing = approachAngle(
        cinematic.faceFacing,
        cinematic.baseFacing,
        1 - Math.exp(-16 * dt)
      );
    }
    const facing = config && config.faceCamera ? cinematic.faceFacing : cinematic.baseFacing;

    if (anim === "helpless") {
      const raise = smoothStep(Math.min(1, cinematic.poseT / 0.3));
      character.position.y = 0;
      character.rotation.y = facing;
      rig.armL.rotation.x = 0;
      rig.armR.rotation.x = 0;
      rig.armL.rotation.z = 0.16 + raise * 1.25;
      rig.armR.rotation.z = -0.16 - raise * 1.25;
      rig.legL.rotation.x = 0;
      rig.legR.rotation.x = 0;
      rig.legL.rotation.z = 0;
      rig.legR.rotation.z = 0;
      rig.torso.position.y = rig.hipY;
      rig.torso.rotation.x = 0.02;
      rig.torso.rotation.z = Math.sin(cinematic.poseT * 4.5) * 0.06 * raise;
      rig.head.rotation.x = -0.08;
      rig.head.rotation.z = Math.sin(cinematic.poseT * 9) * 0.24 * raise;
      return;
    }

    if (anim === "confused") {
      const tiltT = Math.max(0, cinematic.poseT - 0.5);
      const tiltP = smoothStep(Math.min(1, tiltT / 0.35));
      const tilt = 0.52 * tiltP;
      character.position.y = 0;
      character.rotation.y = facing;
      rig.armL.rotation.set(0, 0, 0.16);
      rig.armR.rotation.set(0, 0, -0.16);
      rig.legL.rotation.x = 0;
      rig.legR.rotation.x = 0;
      rig.legL.rotation.z = 0;
      rig.legR.rotation.z = 0;
      rig.torso.position.y = rig.hipY;
      rig.torso.rotation.x = 0.02;
      rig.torso.rotation.z = -0.04 * tiltP;
      rig.head.rotation.x = -0.05 * tiltP;
      rig.head.rotation.z = tilt + Math.sin(cinematic.poseT * 2.4) * 0.03 * tiltP;
      return;
    }

    if (anim === "byebye") {
      if (truckState.truck) {
        truckState.truck.getWorldPosition(cinematicTmp);
        const yaw = Math.atan2(
          cinematicTmp.x - character.position.x,
          cinematicTmp.z - character.position.z
        );
        cinematic.baseFacing = approachAngle(cinematic.baseFacing, yaw, 1 - Math.exp(-12 * dt));
      }
      character.position.y = 0;
      character.rotation.y = cinematic.baseFacing;
      rig.armL.rotation.x = -0.25;
      rig.armL.rotation.z = 2.5 - Math.sin(cinematic.poseT * 12) * 0.18;
      rig.armR.rotation.x = 0;
      rig.armR.rotation.z = -0.16;
      rig.legL.rotation.x = 0;
      rig.legR.rotation.x = 0;
      rig.legL.rotation.z = 0;
      rig.legR.rotation.z = 0;
      rig.torso.position.y = rig.hipY;
      rig.torso.rotation.x = 0.02;
      rig.torso.rotation.z = 0;
      rig.head.rotation.x = -0.04;
      rig.head.rotation.z = -THREE.MathUtils.degToRad(
        20 + Math.sin(cinematic.poseT * 4) * 5
      );
      return;
    }

    const hop = Math.abs(Math.sin(cinematic.jumpT * 7.2));
    const sway = Math.sin(cinematic.jumpT * 3.6);
    const arm = -2.3 + Math.sin(cinematic.jumpT * 14.4) * 0.18;

    character.position.y = hop * 0.42;
    character.rotation.y = facing + sway * 0.3;

    rig.armL.rotation.x = arm;
    rig.armR.rotation.x = arm;
    rig.armL.rotation.z = 0.45;
    rig.armR.rotation.z = -0.45;

    rig.legL.rotation.x = -0.55 * hop;
    rig.legR.rotation.x = -0.55 * hop;
    rig.legL.rotation.z = -0.12 * hop;
    rig.legR.rotation.z = 0.12 * hop;

    rig.torso.position.y = rig.hipY + hop * 0.05;
    rig.torso.rotation.x = 0.04 + Math.sin(cinematic.jumpT * 1.7) * 0.02;
    rig.torso.rotation.z = sway * 0.05;
    rig.head.rotation.z = sway * 0.12;
    rig.head.rotation.x = -0.06;
  }

  function updateCinematic(dt) {
    if (cinematic.phase === "idle") return false;

    if (cinematic.phase === "enter" || cinematic.phase === "exit") {
      cinematic.t += dt;
      const p = Math.min(1, cinematic.t / cinematic.duration);
      const e = smoothStep(p);

      camera.position.lerpVectors(cinematic.fromPos, cinematic.toPos, e);
      if (cinematic.phase === "enter") {
        camera.position.y -= Math.sin(Math.PI * p) * 0.55;
        if (camera.position.y < 0.22) camera.position.y = 0.22;
      }
      cinematicLook.lerpVectors(cinematic.fromLook, cinematic.toLook, e);
      camera.lookAt(cinematicLook);

      if (p >= 1) {
        if (cinematic.phase === "enter") {
          cinematic.phase = "show";
          cinematic.t = 0;
          cinematic.poseT = 0;
          cinematic.jumpT = 0;
          if (steamPopupEl) steamPopupEl.classList.add("is-visible");
          if (cinematicCommentEl && cinematic.config && cinematic.config.comment) {
            cinematicCommentEl.classList.add("is-visible");
          }
        } else {
          cinematic.phase = "idle";
          cinematic.key = null;
          cinematic.config = null;
          if (stage) stage.classList.remove("is-cinematic");
          if (cinematicLayerEl) {
            cinematicLayerEl.classList.remove("is-active", "is-ready");
          }
          if (steamPopupEl) steamPopupEl.classList.remove("is-visible");
          if (cinematicCommentEl) cinematicCommentEl.classList.remove("is-visible");
          resetCinematicPose();
        }
      }
      return true;
    }

    cinematic.t += dt;
    cinematic.poseT += dt;
    cinematic.jumpT += dt;
    if (!cinematic.allowExit && cinematic.t >= 1) {
      cinematic.allowExit = true;
      if (cinematicLayerEl) cinematicLayerEl.classList.add("is-ready");
      if (steamPopupHintEl) steamPopupHintEl.hidden = false;
    }

    updateCinematicPose(dt);

    camera.position.copy(cinematic.toPos);
    camera.lookAt(cinematic.toLook);
    return true;
  }

  function rabbitDrink() {
    if (!rabbit.ready || rabbit.busy) return;
    rabbit.busy = true;
    rabbit.seq = true;
    rabbit.drinkCount = 0;
    rabbit.nodCount = 0;
    rabbit.waitTimer = 0;
    rabbit.idleAction.fadeOut(0.2);
    if (rabbit.drinkAction) {
      rabbit.drinkAction.reset().fadeIn(0.15).play();
    } else {
      rabbit.nodCount = 0;
      rabbit.nodAction.reset().fadeIn(0.15).play();
    }
  }

  function handleTableTap() {
    motion.target = new THREE.Vector3(labState.tableWorld.x, 0, labState.tableWorld.z + 1.55);
    spawnRipple(new THREE.Vector3(labState.tableWorld.x, 0, labState.tableWorld.z));
    pendingGive = false;
    if (labState.flaskState === "table" && ballState.state !== "carried") pendingGrab = true;
  }

  function handleLopTap() {
    let side = character.position.x <= bunnyHome.x ? -1 : 1;
    if (blocked(bunnyHome.x + side * 1.6, bunnyHome.z)) side = -side;
    giveAnchor.set(bunnyHome.x + side * 1.6, 0, bunnyHome.z);
    motion.target = giveAnchor.clone();
    spawnRipple(new THREE.Vector3(bunnyHome.x, 0, bunnyHome.z));
    pendingGrab = false;
    if (labState.flaskState === "carried") pendingGive = true;
  }

  function startShot() {
    if (ballState.state !== "carried" || !ballState.mesh) return;
    ballState.state = "aiming";
    motion.target = null;
    const dx = ballState.rim.x - character.position.x;
    const dz = ballState.rim.z - character.position.z;
    motion.facing = Math.atan2(dx, dz);
    character.rotation.y = motion.facing;
    jumpActive = true;
    jumpV = 4.2;
    shotReleased = false;
    character.position.y = 0;
  }

  function launchBall() {
    const f = character.rotation.y;
    const wx = character.position.x + Math.cos(f) * -0.12 + Math.sin(f) * 0.34;
    const wz = character.position.z - Math.sin(f) * -0.12 + Math.cos(f) * 0.34;
    ballState.mesh.position.set(wx, 1.5 + character.position.y, wz);
    ballState.state = "flying";
    ballState.flight = {
      t: 0,
      dur: 0.95,
      p0: ballState.mesh.position.clone(),
      p1: new THREE.Vector3(ballState.rim.x, ballState.rim.y - 0.15, ballState.rim.z),
      arc: 1.6
    };
  }

  function returnBallHome() {
    if (ballState.state !== "carried" || !ballState.mesh) return;
    ballState.state = "returning";
    ballState.returnAnim = {
      t: 0,
      dur: 0.75,
      from: ballState.mesh.position.clone(),
      to: ballState.center.clone()
    };
    gatherTime = 0.45;
  }

  function handleBallTap() {
    if (ballState.state === "floor" && ballState.mesh && labState.flaskState !== "carried") {
      motion.target = new THREE.Vector3(ballState.mesh.position.x, 0, ballState.mesh.position.z + 0.9);
      pendingBallGrab = true;
      spawnRipple(ballState.mesh.position);
    }
  }

  function handleRimTap() {
    if (ballState.state === "carried") startShot();
  }

  function updateBall(dt, moving) {
    const bs = ballState;
    if (!bs.mesh) return;

    if (pendingBallGrab && bs.state === "floor") {
      const db = Math.hypot(character.position.x - bs.mesh.position.x, character.position.z - bs.mesh.position.z);
      if (db < 1.5) {
        bs.state = "carried";
        pendingBallGrab = false;
      }
    }

    if (bs.state === "floor") {
      return;
    }

    if (bs.state === "aiming") {
      const f = character.rotation.y;
      const lx = -0.12;
      const lz = 0.34;
      const wx = character.position.x + Math.cos(f) * lx + Math.sin(f) * lz;
      const wz = character.position.z - Math.sin(f) * lx + Math.cos(f) * lz;
      bs.mesh.position.set(wx, 1.5 + character.position.y, wz);
      return;
    }

    if (bs.state === "carried") {
      if (character.position.x < bs.fieldMin || character.position.x > bs.fieldMax) {
        returnBallHome();
        return;
      }
      const f = character.rotation.y;
      const lx = -0.34;
      const lz = 0.5;
      const wx = character.position.x + Math.cos(f) * lx + Math.sin(f) * lz;
      const wz = character.position.z - Math.sin(f) * lx + Math.cos(f) * lz;
      bs.dribblePhase += dt * 11;
      const y = 0.28 + Math.abs(Math.sin(bs.dribblePhase)) * 0.9;
      bs.mesh.position.set(wx, y, wz);
      return;
    }

    if (bs.state === "returning" && bs.returnAnim) {
      const r = bs.returnAnim;
      r.t += dt;
      const p = Math.min(1, r.t / r.dur);
      const e = smoothStep(p);
      bs.mesh.position.lerpVectors(r.from, r.to, e);
      bs.mesh.position.y += Math.sin(Math.PI * p) * 1.0;
      bs.mesh.rotation.x += dt * 8;
      if (p >= 1) {
        bs.mesh.position.copy(bs.center);
        bs.mesh.rotation.set(0, 0, 0);
        bs.rest.copy(bs.center);
        bs.state = "floor";
        bs.returnAnim = null;
        if (bs.mat) bs.mat.opacity = 1;
      }
      return;
    }

    if (bs.state === "flying" && bs.flight) {
      const fl = bs.flight;
      fl.t += dt;
      const u = Math.min(1, fl.t / fl.dur);
      const hu = Math.min(1, u / 0.82);
      const x = fl.p0.x + (fl.p1.x - fl.p0.x) * hu;
      const z = fl.p0.z + (fl.p1.z - fl.p0.z) * hu;
      const y = fl.p0.y + (fl.p1.y - fl.p0.y) * u + fl.arc * Math.sin(Math.PI * u);
      bs.mesh.position.set(x, y, z);
      bs.mesh.rotation.x += dt * 9;
      if (u >= 1) {
        bs.state = "falling";
        bs.fall = { x: fl.p1.x, z: fl.p1.z, y: fl.p1.y, vy: -1.5 };
        bs.flight = null;
      }
      return;
    }

    if (bs.state === "falling" && bs.fall) {
      const fa = bs.fall;
      fa.vy -= 9.8 * dt;
      fa.y += fa.vy * dt;
      if (fa.y <= 0.28) {
        fa.y = 0.28;
        bs.mesh.position.set(fa.x, fa.y, fa.z);
        bs.state = "bouncing";
        bs.bounce = { x: fa.x, z: fa.z, y: 0.28, vy: 2.2, count: 0, fading: false, fade: 0 };
        bs.fall = null;
        scheduleCinematic("bball", 0);
        return;
      }
      bs.mesh.position.set(fa.x, fa.y, fa.z);
      return;
    }

    if (bs.state === "bouncing" && bs.bounce) {
      const b = bs.bounce;
      if (b.fading) {
        b.fade += dt / 0.4;
        if (bs.mat) bs.mat.opacity = Math.max(0, 1 - b.fade);
        if (b.fade >= 1) {
          bs.mesh.position.copy(bs.center);
          if (bs.mat) bs.mat.opacity = 1;
          bs.state = "floor";
          bs.rest.copy(bs.center);
          bs.bounce = null;
          return;
        }
      } else {
        b.vy -= 9.8 * dt;
        b.y += b.vy * dt;
        if (b.y <= 0.28) {
          b.y = 0.28;
          if (b.count < 2) {
            b.count++;
            b.vy = 2.2 - (b.count - 1) * 1.0;
          } else {
            b.fading = true;
            b.fade = 0;
          }
        }
      }
      bs.mesh.position.set(b.x, b.y, b.z);
      return;
    }
  }

  function grabCoin() {
    if (!choice.coin || choice.coinState !== "desk") return;
    choice.coinState = "carried";
    if (choice.coin.parent) choice.coin.parent.remove(choice.coin);
    rig.armR.add(choice.coin);
    choice.coin.position.set(0.02, -0.45, 0.1);
    choice.coin.rotation.set(0, 0, 0);
    choice.coin.scale.setScalar(0.8);
  }

  function activateChoice() {
    if (choice.activated) return;
    choice.activated = true;
    choice.lightT = 1;
    if (choice.light) {
      choice.light.color.set(0x66ff88);
      choice.light.intensity = 26;
    }
    if (biomeAccents[5]) {
      biomeAccents[5].color.set(0x66ff88);
      biomeAccents[5].intensity = 20;
    }
    if (choice.lamp) {
      choice.lamp.material.emissive.set(0x66ff88);
      choice.lamp.material.emissiveIntensity = 1.8;
    }
  }

  function putCoin() {
    if (!choice.coin || choice.coinState !== "carried") return;
    choice.coinState = "done";
    if (choice.coin.parent) choice.coin.parent.remove(choice.coin);
    choice.coin = null;
    activateChoice();
    showCoinPopup();
    scheduleCinematic("choice", 0);
  }

  function showCoinPopup() {
    if (coinPopup) {
      scene.remove(coinPopup.sprite);
      coinPopup.tex.dispose();
      coinPopup.mat.dispose();
    }
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, 256, 128);
    ctx.font = "bold 72px 'Courier New', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#0a3a1e";
    ctx.strokeText("+$1", 128, 64);
    ctx.fillStyle = "#7dffb0";
    ctx.fillText("+$1", 128, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(1.9, 0.95, 1);
    sprite.position.set(choice.pigWorld.x, 3.0, choice.pigWorld.z);
    sprite.renderOrder = 999;
    scene.add(sprite);
    coinPopup = { sprite: sprite, tex: tex, mat: mat, t: 0, dur: 1.1 };
  }

  function handleCoinTap() {
    if (choice.coinState === "desk") {
      motion.target = new THREE.Vector3(choice.coinHome.x, 0, choice.coinHome.z + 0.9);
      pendingCoinGrab = true;
    }
  }

  function handlePigTap() {
    if (choice.coinState === "carried") {
      motion.target = choice.pigAnchor.clone();
      pendingCoinPut = true;
    }
  }

  function updateChoice(dt) {
    if (choice.coinState === "desk" && choice.coin) choice.coin.rotation.y += dt * 2.4;

    if (choice.lightT > 0) {
      choice.lightT = Math.max(0, choice.lightT - dt);
      if (choice.lightT === 0) {
        if (choice.light) {
          choice.light.color.set(0xffffff);
          choice.light.intensity = 0;
        }
        if (biomeAccents[5]) {
          biomeAccents[5].color.set(0xffb0d0);
          biomeAccents[5].intensity = 14;
        }
        if (choice.lamp) {
          choice.lamp.material.emissive.set(0xffd27a);
          choice.lamp.material.emissiveIntensity = 0.8;
        }
      }
    }

    if (pendingCoinGrab && choice.coinState === "desk") {
      const d = Math.hypot(character.position.x - choice.coinHome.x, character.position.z - choice.coinHome.z);
      if (d < 1.0 && !coinGrabSeq) {
        pendingCoinGrab = false;
        motion.target = null;
        coinBaseFacing = character.rotation.y;
        const wp = new THREE.Vector3();
        choice.coin.getWorldPosition(wp);
        if (choice.coin.parent) choice.coin.parent.remove(choice.coin);
        scene.add(choice.coin);
        choice.coin.position.copy(wp);
        choice.coin.rotation.set(0, 0, 0);
        choice.coin.scale.setScalar(1);
        coinGrabSeq = { t: 0, dur: 0.4, from: wp.clone() };
      }
    }
    if (coinGrabSeq) {
      coinGrabSeq.t += dt;
      const p = Math.min(1, coinGrabSeq.t / coinGrabSeq.dur);
      coinRaise = 0.5 - 0.5 * Math.cos(Math.PI * p);
      character.rotation.y = coinBaseFacing - 1.2 * Math.sin(Math.PI * p);
      rig.armR.updateWorldMatrix(true, false);
      const handWorld = rig.armR.localToWorld(new THREE.Vector3(0.02, -0.42, 0.1));
      const e = 0.5 - 0.5 * Math.cos(Math.PI * p);
      choice.coin.position.lerpVectors(coinGrabSeq.from, handWorld, e);
      choice.coin.position.y += Math.sin(Math.PI * p) * 0.35;
      if (p >= 1) {
        if (choice.coin.parent) choice.coin.parent.remove(choice.coin);
        rig.armR.add(choice.coin);
        choice.coin.position.set(0.02, -0.45, 0.1);
        choice.coin.rotation.set(0, 0, 0);
        choice.coin.scale.setScalar(0.8);
        choice.coinState = "carried";
        coinGrabSeq = null;
        character.rotation.y = coinBaseFacing;
      }
    }

    if (pendingCoinPut && choice.coinState === "carried") {
      const d = Math.hypot(character.position.x - choice.pigAnchor.x, character.position.z - choice.pigAnchor.z);
      if (d < 0.8 && !coinPutSeq) {
        pendingCoinPut = false;
        motion.target = null;
        const ang = Math.atan2(choice.pigWorld.x - character.position.x, choice.pigWorld.z - character.position.z);
        motion.facing = ang;
        character.rotation.y = ang;
        coinBaseFacing = ang;
        coinPutSeq = { t: 0, dur: 0.4 };
      }
    }
    if (coinPutSeq) {
      coinPutSeq.t += dt;
      const p = Math.min(1, coinPutSeq.t / coinPutSeq.dur);
      coinRaise = 0.5 - 0.5 * Math.cos(Math.PI * p);
      character.rotation.y = coinBaseFacing - 1.2 * Math.sin(Math.PI * p);
      if (p >= 1) {
        character.rotation.y = coinBaseFacing;
        putCoin();
        coinPutSeq = null;
      }
    }

    if (coinPopup) {
      coinPopup.t += dt;
      coinPopup.sprite.position.y += dt * 1.1;
      const k = Math.min(1, coinPopup.t / coinPopup.dur);
      coinPopup.mat.opacity = 1 - k;
      if (k >= 1) {
        scene.remove(coinPopup.sprite);
        coinPopup.tex.dispose();
        coinPopup.mat.dispose();
        coinPopup = null;
      }
    }

    if (!coinGrabSeq && !coinPutSeq) {
      coinRaise += (0 - coinRaise) * (1 - Math.exp(-14 * dt));
    }
  }

  function handleTalkTapByKey(key) {
    if (talk.active || talk.pending) return;
    let t = null;
    for (let i = 0; i < alleyTalkers.length; i++) if (alleyTalkers[i].key === key) t = alleyTalkers[i];
    if (!t) return;
    talk.pending = key;
    talk.key = key;
    talk.pendingTalker = t;
    talk.npc = t.rig;
    talk.lines = t.lines;
    talk.playerFirst = t.playerFirst !== false;
    talk.index = 0;
    if (t.sideAnchor) {
      let side = character.position.x <= t.world.x ? -1 : 1;
      if (blocked(t.world.x + side * 1.6, t.world.z)) side = -side;
      talk.arrive.set(t.world.x + side * 1.6, 0, t.world.z);
    } else {
      talk.arrive.set(t.world.x, 0, t.world.z + 1.2);
    }
    motion.target = talk.arrive.clone();
  }

  function advanceTalk() {
    if (!talk.active) return;
    talk.index++;
    if (talk.index >= talk.lines.length) {
      hideBubble();
      talk.active = false;
      if (talk.key === "smoke") scheduleCinematic("weird-phone", 0);
      else if (talk.key === "mop") scheduleCinematic("weird-mop", 0);
      return;
    }
    const isPlayer = (talk.index % 2) === (talk.playerFirst ? 0 : 1);
    const head = isPlayer ? rig.head : talk.npc.head;
    showBubble(head, talk.lines[talk.index]);
  }

  function updateTalk(dt) {
    if (talk.pending && talk.pendingTalker) {
      const t = talk.pendingTalker;
      const d = Math.hypot(character.position.x - talk.arrive.x, character.position.z - talk.arrive.z);
      if (d < 0.8) {
        talk.pending = null;
        talk.active = true;
        talk.index = 0;
        const firstHead = talk.playerFirst ? rig.head : t.rig.head;
        showBubble(firstHead, t.lines[0]);
      }
    }
    if (alleyMop) {
      const t = clock.elapsedTime;
      const s = Math.sin(t * 2.0);
      const s2 = Math.sin(t * 2.0 + 0.6);
      const w = alleyMop.worker;
      w.torso.rotation.x = 0.34 + Math.abs(s) * 0.05;
      w.torso.rotation.z = s * 0.08;
      w.head.rotation.x = 0.28;
      w.armL.rotation.x = -0.95 + s * 0.35;
      w.armR.rotation.x = -0.95 - s * 0.35;
      w.armL.rotation.z = 0.18;
      w.armR.rotation.z = -0.18;
      alleyMop.mop.rotation.x = 0.25 + s2 * 0.25;
      alleyMop.mop.rotation.z = -0.35 + s * 0.15;
    }
    if (alleyPhone) {
      const h = (clock.elapsedTime * 0.25) % 1;
      alleyPhone.color.setHSL(h, 1, 0.5);
      alleyPhone.emissive.setHSL(h, 1, 0.5);
    }
    if (alleyPhoneGuy) {
      const active = talk.active && talk.npc === alleyPhoneGuy;
      const targetAng = active
        ? Math.atan2(character.position.x - alleyPhoneWorld.x, character.position.z - alleyPhoneWorld.z)
        : 0;
      const k = 1 - Math.exp(-9 * dt);
      alleyPhoneGuy.group.rotation.y = approachAngle(alleyPhoneGuy.group.rotation.y, targetAng, k);
      if (active) {
        alleyPhoneGuy.armR.rotation.x = 0.05;
        alleyPhoneGuy.armR.rotation.z = -0.16;
        alleyPhoneGuy.armL.rotation.x = 0.05;
        alleyPhoneGuy.head.rotation.x = 0;
      } else {
        alleyPhoneGuy.armR.rotation.x = -1.3;
        alleyPhoneGuy.armR.rotation.z = -0.2;
        alleyPhoneGuy.head.rotation.x = 0.3;
      }
    }
  }

  function grabBox() {
    const ts = truckState;
    if (ts.boxState !== "ground" || !ts.box) return;
    ts.boxState = "carried";
    if (ts.box.parent) ts.box.parent.remove(ts.box);
    rig.torso.add(ts.box);
    ts.box.position.set(0, 0.55, 0.62);
    ts.box.rotation.set(0, 0, 0);
    ts.box.scale.setScalar(1);
    if (ts.boxColliderIndex >= 0 && colliders[ts.boxColliderIndex]) colliders[ts.boxColliderIndex].r = 0;
  }

  function releaseBoxToTruck() {
    const ts = truckState;
    if (!ts.box || ts.boxState !== "carried") return;
    const wp = new THREE.Vector3();
    ts.box.getWorldPosition(wp);
    if (ts.box.parent) ts.box.parent.remove(ts.box);
    ts.truck.updateMatrixWorld(true);
    const lp = ts.truck.worldToLocal(wp.clone());
    ts.box.position.copy(lp);
    ts.box.rotation.set(0, 0, 0);
    ts.box.scale.setScalar(1);
    ts.truck.add(ts.box);
    ts.boxState = "throwing";
    ts.flight = { t: 0, dur: 0.5, from: lp.clone() };
  }

  function handleBoxTap() {
    const ts = truckState;
    if (ts.boxState === "ground") {
      motion.target = ts.boxAnchor.clone();
      pendingBoxGrab = true;
    }
  }

  function handleTruckTap() {
    const ts = truckState;
    if (ts.boxState === "carried" && !ts.driving && !boxThrowSeq) {
      motion.target = ts.anchor.clone();
      pendingBoxLoad = true;
    }
  }

  function updateTruck(dt) {
    const ts = truckState;

    if (pendingBoxGrab && ts.boxState === "ground") {
      const d = Math.hypot(character.position.x - ts.boxAnchor.x, character.position.z - ts.boxAnchor.z);
      if (d < 0.5 && !boxGrabSeq) {
        pendingBoxGrab = false;
        motion.target = null;
        character.position.x = ts.boxAnchor.x;
        character.position.z = ts.boxAnchor.z;
        const ang = Math.atan2(ts.boxHome.x - ts.boxAnchor.x, ts.boxHome.z - ts.boxAnchor.z);
        motion.facing = ang;
        character.rotation.y = ang;
        boxGrabSeq = { t: 0, dur: 0.7 };
      }
    }
    if (boxGrabSeq) {
      boxGrabSeq.t += dt;
      const p = Math.min(1, boxGrabSeq.t / boxGrabSeq.dur);
      const bend = smoothStep(Math.min(1, p / 0.45));
      const rise = smoothStep(Math.max(0, Math.min(1, (p - 0.45) / 0.55)));
      let torsoX;
      let armX;
      let armZ;
      if (p < 0.45) {
        torsoX = 0.1 + 0.85 * bend;
        armX = 0.1 - 1.85 * bend;
        armZ = 0.16 - 0.16 * bend;
      } else {
        torsoX = 0.95 - 1.25 * rise;
        armX = -1.75 + 0.4 * rise;
        armZ = 0.18 * rise;
      }
      rig.armL.rotation.x = armX;
      rig.armR.rotation.x = armX;
      rig.armL.rotation.z = armZ;
      rig.armR.rotation.z = -armZ;
      rig.torso.rotation.x = torsoX;
      rig.head.rotation.x = 0.28 * bend - 0.53 * rise;
      if (p >= 1) {
        grabBox();
        boxGrabSeq = null;
      }
    }

    if (pendingBoxLoad && ts.boxState === "carried" && !boxThrowSeq) {
      const d = Math.hypot(character.position.x - ts.anchor.x, character.position.z - ts.anchor.z);
      if (d < 0.5) {
        pendingBoxLoad = false;
        motion.target = null;
        character.position.x = ts.anchor.x;
        character.position.z = ts.anchor.z;
        const ang = Math.atan2(ts.worldCenter.x - ts.anchor.x, ts.worldCenter.z - ts.anchor.z);
        motion.facing = ang;
        character.rotation.y = ang;
        boxThrowSeq = { t: 0, dur: 0.8, released: false };
      }
    }
    if (boxThrowSeq) {
      boxThrowSeq.t += dt;
      const p = Math.min(1, boxThrowSeq.t / boxThrowSeq.dur);
      character.position.y = Math.sin(Math.PI * p) * 0.6;
      if (!boxThrowSeq.released) {
        rig.armL.rotation.x = -1.9;
        rig.armR.rotation.x = -1.9;
        if (p >= 0.5) {
          boxThrowSeq.released = true;
          releaseBoxToTruck();
        }
      } else {
        rig.armL.rotation.x = -1.3;
        rig.armR.rotation.x = -1.3;
      }
      if (p >= 1) {
        character.position.y = 0;
        boxThrowSeq = null;
      }
    }

    if (ts.boxState === "throwing" && ts.flight) {
      const fl = ts.flight;
      fl.t += dt;
      const u = Math.min(1, fl.t / fl.dur);
      ts.box.position.x = fl.from.x + (ts.cargoLocal.x - fl.from.x) * u;
      ts.box.position.z = fl.from.z + (ts.cargoLocal.z - fl.from.z) * u;
      ts.box.position.y = fl.from.y + (ts.cargoLocal.y - fl.from.y) * u + Math.sin(Math.PI * u) * 0.25;
      ts.box.rotation.y += dt * 6;
      if (u >= 1) {
        ts.box.position.copy(ts.cargoLocal);
        ts.box.rotation.set(0, 0, 0);
        ts.boxState = "jiggle";
        ts.jiggleT = 0;
      }
    }
    if (ts.boxState === "jiggle") {
      ts.jiggleT += dt;
      const amp = Math.max(0, 1 - ts.jiggleT / 0.5);
      ts.box.scale.setScalar(1 + Math.sin(ts.jiggleT * 50) * 0.09 * amp);
      ts.box.position.y = ts.cargoLocal.y + Math.sin(ts.jiggleT * 50) * 0.03 * amp;
      if (ts.jiggleT > 0.5) {
        ts.box.scale.setScalar(1);
        ts.box.position.copy(ts.cargoLocal);
        ts.boxState = "loaded";
        ts.driving = true;
        ts.driveT = 0;
        scheduleCinematic("truck", 0);
      }
    }

    if (ts.driving && ts.truck) {
      ts.driveT += dt;
      const speed = 6 * Math.min(1, ts.driveT);
      ts.truck.position.x += speed * dt * 0.7071;
      ts.truck.position.z -= speed * dt * 0.7071;
      if (ts.driveT > 4) {
        ts.truck.visible = false;
        if (ts.colliderIndex >= 0 && colliders[ts.colliderIndex]) colliders[ts.colliderIndex].r = 0;
      }
    }
  }

  function updateTruckCarry() {
    if (truckState.boxState !== "carried") return;
    rig.torso.rotation.x = -0.3;
    rig.head.rotation.x = -0.25;
    rig.armL.rotation.x = -1.35;
    rig.armL.rotation.z = 0.18;
    rig.armR.rotation.x = -1.35;
    rig.armR.rotation.z = -0.18;
  }

  function handleBedTap() {
    if (bedState.jump) return;
    if (bedState.on) {
      startBedDown();
      return;
    }
    bedState.pending = true;
    motion.target = bedState.anchor.clone();
  }

  function startBedDown() {
    if (!bedState.on) return;
    bedState.on = false;
    bedState.pending = false;
    motion.target = null;
    const to = bedState.anchor.clone();
    const from = bedState.center.clone();
    const facing = Math.atan2(to.x - from.x, to.z - from.z);
    motion.facing = facing;
    character.rotation.y = facing;
    bedState.jump = { t: 0, dur: 0.45, from, to, up: false };
  }

  function updateBed(dt) {
    const b = bedState;
    if (b.jump) {
      b.jump.t += dt;
      const p = Math.min(1, b.jump.t / b.jump.dur);
      character.position.x = b.jump.from.x + (b.jump.to.x - b.jump.from.x) * p;
      character.position.z = b.jump.from.z + (b.jump.to.z - b.jump.from.z) * p;
      if (b.jump.up) {
        character.position.y = b.topY * p + Math.sin(Math.PI * p) * 0.6;
        if (p >= 1) {
          character.position.y = b.topY;
          b.on = true;
          b.jump = null;
          b.bounceT = 0;
        }
      } else {
        character.position.y = b.topY * (1 - p) + Math.sin(Math.PI * p) * 0.4;
        if (p >= 1) {
          character.position.y = 0;
          b.on = false;
          b.jump = null;
        }
      }
      return;
    }
    if (b.pending && !b.on) {
      const d = Math.hypot(character.position.x - b.anchor.x, character.position.z - b.anchor.z);
      if (d < 0.5) {
        b.pending = false;
        motion.target = null;
        b.jump = { t: 0, dur: 0.5, from: new THREE.Vector3(character.position.x, 0, character.position.z), to: b.center.clone(), up: true };
      }
    }
    if (b.on) {
      b.bounceT += dt * 7;
      character.position.x = b.center.x;
      character.position.z = b.center.z;
      const hop = Math.abs(Math.sin(b.bounceT));
      character.position.y = b.topY + hop * 0.22;

      const land = (1 - hop) * (1 - hop);
      rig.armL.rotation.x = -0.32 * hop;
      rig.armR.rotation.x = -0.32 * hop;
      rig.armL.rotation.z = 0.16 + hop * 0.12;
      rig.armR.rotation.z = -0.16 - hop * 0.12;
      rig.head.rotation.x = THREE.MathUtils.degToRad(5) * land;
    }
  }

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downX = 0;
  let downY = 0;

  function tapAt(clientX, clientY) {
    if (cinematic.pending) return;
    if (cinematic.phase !== "idle") {
      if (cinematic.phase === "show") exitCinematic();
      return;
    }
    if (intro.phase !== "done") return;
    if (introInstructionEl) introInstructionEl.classList.remove("is-visible");
    if (bedState.jump) return;
    if (bedState.on) {
      startBedDown();
      return;
    }
    if (court.phase === "dialog") {
      courtAdvance();
      return;
    }
    if (court.phase === "walk" || court.phase === "knock" || court.phase === "ending") return;
    if (talk.active) {
      advanceTalk();
      return;
    }
    if (talk.pending) return;
    if (ballState.state === "aiming") return;
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointer, camera);

    if (interactables.length) {
      const ih = raycaster.intersectObjects(interactables, true);
      if (ih.length) {
        let node = ih[0].object;
        let kind = null;
        while (node) {
          if (node.userData && node.userData.interact) {
            kind = node.userData.interact;
            break;
          }
          node = node.parent;
        }
        if (kind === "table") {
          handleTableTap();
          if (hint && !hint.classList.contains("is-hidden")) hint.classList.add("is-hidden");
          return;
        }
        if (kind === "lop") {
          handleLopTap();
          if (hint && !hint.classList.contains("is-hidden")) hint.classList.add("is-hidden");
          return;
        }
        if (kind === "ball") {
          handleBallTap();
          if (hint && !hint.classList.contains("is-hidden")) hint.classList.add("is-hidden");
          return;
        }
        if (kind === "rim") {
          handleRimTap();
          if (hint && !hint.classList.contains("is-hidden")) hint.classList.add("is-hidden");
          return;
        }
        if (kind === "pc") {
          handlePcTap();
          if (hint && !hint.classList.contains("is-hidden")) hint.classList.add("is-hidden");
          return;
        }
        if (kind === "court") {
          startCourt();
          if (hint && !hint.classList.contains("is-hidden")) hint.classList.add("is-hidden");
          return;
        }
        if (kind === "coin") {
          handleCoinTap();
          if (hint && !hint.classList.contains("is-hidden")) hint.classList.add("is-hidden");
          return;
        }
        if (kind === "pig") {
          handlePigTap();
          if (hint && !hint.classList.contains("is-hidden")) hint.classList.add("is-hidden");
          return;
        }
        if (kind === "bed") {
          handleBedTap();
          if (hint && !hint.classList.contains("is-hidden")) hint.classList.add("is-hidden");
          return;
        }
        if (kind === "talk") {
          if (node && node.userData && node.userData.talk) handleTalkTapByKey(node.userData.talk);
          if (hint && !hint.classList.contains("is-hidden")) hint.classList.add("is-hidden");
          return;
        }
        if (kind === "box") {
          handleBoxTap();
          if (hint && !hint.classList.contains("is-hidden")) hint.classList.add("is-hidden");
          return;
        }
        if (kind === "truck") {
          if (truckState.boxState === "carried" && !truckState.driving) {
            handleTruckTap();
            if (hint && !hint.classList.contains("is-hidden")) hint.classList.add("is-hidden");
            return;
          }
        }
      }
    }

    const hits = raycaster.intersectObjects(grounds, false);
    if (!hits.length) return;

    const point = hits[0].point.clone();
    const minX = -HALF * 0.5;
    const maxX = (biomeDefs.length - 1) * BIOME_WIDTH + HALF * 0.5;
    point.x = Math.min(maxX, Math.max(minX, point.x));
    point.z = Math.min(4.2, Math.max(-4.2, point.z));
    const clamped = clampTargetOutsideColliders(point.x, point.z);
    point.x = clamped.x;
    point.z = clamped.z;

    motion.target = new THREE.Vector3(point.x, 0, point.z);
    motion.collect = null;
    motion.chop = null;
    pendingGrab = false;
    pendingGive = false;
    pendingBallGrab = false;
    bedState.pending = false;
    spawnRipple(point);

    if (hint && !hint.classList.contains("is-hidden")) hint.classList.add("is-hidden");
  }

  canvas.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    downX = event.clientX;
    downY = event.clientY;
  });

  canvas.addEventListener("pointerup", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (Math.hypot(event.clientX - downX, event.clientY - downY) > 12) return;
    tapAt(event.clientX, event.clientY);
  });

  window.addEventListener("keydown", (event) => {
    if (currentBiome !== 3) return;
    if (cinematic.phase !== "idle" || cinematic.pending) return;
    if (event.repeat) return;
    if (event.key.length !== 1) return;
    if (event.key === " ") event.preventDefault();
    ditKey(event.key);
  });

  function resize() {
    const w = stage.clientWidth || 1;
    const h = stage.clientHeight || 1;

    const renderWidth = Math.max(1, Math.round(renderHeight * (w / h)));
    renderer.setSize(renderWidth, renderHeight, false);

    camera.aspect = w / h;
    const mobile = window.matchMedia("(max-width: 900px)").matches;
    camera.fov = mobile ? 48 : 44;
    const s = camera.aspect < 1 ? 1.45 : 1;
    if (mobile) {
      const portrait = camera.aspect < 1;
      camY = portrait ? 17 : 13;
      camZ = portrait ? 14.5 : 11;
      lookY = portrait ? 5 : 3.2;
    } else {
      camY = 10.5 * s;
      camZ = 8.8 * s;
      lookY = 0.9;
    }
    camera.position.set(camX, camY, camZ);
    camera.lookAt(camX, lookY, 0);
    camera.updateProjectionMatrix();
  }

  if ("ResizeObserver" in window) {
    new ResizeObserver(resize).observe(stage);
  } else {
    window.addEventListener("resize", resize);
  }
  resize();

  const clock = new THREE.Clock();

  const bannerEl = document.getElementById("projectBanner");
  const projectNameEl = document.getElementById("projectName");
  const projectThemeEl = document.getElementById("projectTheme");
  const detailEl = document.getElementById("projectDetail");
  const introPromptEl = document.getElementById("introPrompt");
  const introInstructionEl = document.getElementById("introInstruction");
  const heldEl = document.getElementById("heldItem");
  const heldCenterEl = document.getElementById("heldCenter");
  const cinematicLayerEl = document.getElementById("cinematicLayer");
  const cinematicCommentEl = document.getElementById("cinematicComment");
  const steamPopupEl = document.getElementById("steamPopup");
  const steamPopupKickerEl = document.getElementById("steamPopupKicker");
  const steamPopupTitleEl = document.getElementById("steamPopupTitle");
  const steamPopupHintEl = document.getElementById("steamPopupHint");
  const photoUiEl = document.getElementById("photoUi");
  const photoToggleEl = document.getElementById("photoToggle");
  const photoPanelEl = document.getElementById("photoPanel");
  const photoFrameEl = document.getElementById("photoFrame");
  const photoImageEl = document.getElementById("photoImage");
  const photoTitleEl = document.getElementById("photoTitle");
  const photoTextEl = document.getElementById("photoText");
  const photoCountEl = document.getElementById("photoCount");

  const projectPhotos = {
    1: [
      { src: "assets/ss_bunnybun1.png", caption: "Cast spell to ingredients" },
      { src: "assets/ss_bunnybun2.png", caption: "Submit potion to Lop" },
      { src: "assets/ss_bunnybun3.jpg", caption: "The manager Flemish and the Wizard" },
      { src: "assets/ss_bunnybun4.jpg", caption: "Magic after drinking potions" }
    ],
    2: [
      { src: "assets/ss_bballnote1.png", caption: "Dynamic court simulation" },
      { src: "assets/ss_bballnote2.jpg", caption: "Follow up questions" },
      { src: "assets/ss_bballnote3.jpg", caption: "Quizzes results" }
    ],
    3: [
      { src: "assets/ss_dit1.jpg", caption: "Traditional Chinese Interface" },
      { src: "assets/ss_dit2.jpg", caption: "English Interface" },
      { src: "assets/ss_dit3.jpg", caption: "Supporting document for the target" },
      { src: "assets/ss_dit4.jpg", caption: "Supporting document for the abilities" }
    ],
    4: [
      { src: "assets/ss_cardso1.jpg", caption: "Dialog with witness" },
      { src: "assets/ss_cardso2.jpg", caption: "Message after correct answer" },
      { src: "assets/ss_cardso3.jpg", caption: "Finding answers from evidence" }
    ],
    5: [
      { src: "assets/ss_choicen1.PNG", caption: "My Room decoration" },
      { src: "assets/ss_choicen2.PNG", caption: "Entry page for expenses" },
      { src: "assets/ss_choicen3.PNG", caption: "Expenses Pie Chart by Categories" },
      { src: "assets/ss_choicen4.PNG", caption: "Simple summary of Net Income" }
    ],
    6: [
      { src: "assets/1.png", caption: "Promotional image" },
      { src: "assets/2.png", caption: "Interview scene" },
      { src: "assets/5.png", caption: "Puzzle game screen" },
      { src: "assets/6.png", caption: "Game reward calculation screen" },
      { src: "assets/7.png", caption: "CV sample of an interviewee" },
      { src: "assets/8.png", caption: "Side hustle of stamp collecting" },
      { src: "assets/9.png", caption: "Dialog with employees" }
    ],
    7: [
      { src: "assets/ss_eptruck.PNG", caption: "Putting boxes into the truck" },
      { src: "assets/ss_eptruck2.PNG", caption: "Unlocking routes and passive income" },
      { src: "assets/ss_eptruck3.PNG", caption: "Routes demonstration on a map" }
    ]
  };

  const photoViewer = {
    biome: -1,
    index: 0,
    photos: [],
    open: false,
    loadToken: 0,
    failStreak: 0
  };

  const VIEW_MODES = ["desc", "photo", "hidden"];
  const viewMode = { current: "desc" };
  let portfolioRevealed = false;

  let currentBiome = -1;
  let lastHeld = "";
  let lastHeldCenter = "";

  function updateHeldText() {
    let held = "";
    if (labState.flaskState === "carried") held = "Flask";
    else if (ballState.state === "carried" || ballState.state === "aiming") held = "Basketball";
    else if (choice.coinState === "carried") held = "Coin";
    else if (truckState.boxState === "carried") held = "Box";

    const leftText = held ? "Holding: " + held : "Empty-handed";
    if (leftText !== lastHeld) {
      lastHeld = leftText;
      if (heldEl) heldEl.textContent = leftText;
    }

    if (held !== lastHeldCenter) {
      lastHeldCenter = held;
      if (heldCenterEl) {
        if (held) {
          heldCenterEl.textContent = held;
          heldCenterEl.hidden = false;
        } else {
          heldCenterEl.hidden = true;
        }
      }
    }
  }

  function applyPhotoLayout() {
    if (!photoFrameEl || !photoImageEl || !photoImageEl.naturalWidth) return;
    const tall = photoImageEl.naturalHeight > photoImageEl.naturalWidth;
    photoFrameEl.classList.toggle("is-tall", tall);
    photoFrameEl.classList.toggle("is-wide", !tall);
    photoFrameEl.classList.remove("pan-y", "pan-x");
    void photoFrameEl.offsetWidth;
    photoFrameEl.classList.add(tall ? "pan-y" : "pan-x");
  }

  function renderPhotoSlide() {
    if (!photoViewer.photos.length) return;
    const token = ++photoViewer.loadToken;
    const photo = photoViewer.photos[photoViewer.index];
    const project = projectDetails[photoViewer.biome];

    if (photoImageEl) {
      photoImageEl.onload = () => {
        if (token !== photoViewer.loadToken) return;
        photoViewer.failStreak = 0;
        photoImageEl.classList.remove("is-broken");
        applyPhotoLayout();
      };
      photoImageEl.onerror = () => {
        if (token !== photoViewer.loadToken) return;
        photoViewer.failStreak++;
        if (photoViewer.failStreak >= photoViewer.photos.length) {
          photoImageEl.classList.add("is-broken");
          return;
        }
        photoViewer.index = (photoViewer.index + 1) % photoViewer.photos.length;
        renderPhotoSlide();
      };
      photoImageEl.classList.remove("is-broken");
      photoImageEl.src = assetUrl(photo.src);
      photoImageEl.alt =
        (project ? project.title : "Project") + " — " + (photo.caption || "Screenshot");
      if (photoImageEl.complete && photoImageEl.naturalWidth) applyPhotoLayout();
    }
    if (photoCountEl) {
      photoCountEl.textContent =
        (photoViewer.index + 1) + " / " + photoViewer.photos.length;
    }
    if (photoTextEl) {
      photoTextEl.textContent = photo.caption || (project ? project.desc : "");
    }
  }

  const VIEW_LABELS = { desc: "Description", photo: "Photos", hidden: "Hidden" };

  function syncPhotoPanel() {
    if (!photoPanelEl || !photoToggleEl) return;
    const open = viewMode.current === "photo";
    photoViewer.open = open;

    if (open) {
      photoViewer.index = 0;
      photoViewer.failStreak = 0;
      photoPanelEl.classList.remove("is-open");
      void photoPanelEl.offsetWidth;
      photoPanelEl.classList.add("is-open");
      photoPanelEl.setAttribute("aria-hidden", "false");
      renderPhotoSlide();
    } else {
      photoPanelEl.classList.remove("is-open");
      photoPanelEl.setAttribute("aria-hidden", "true");
    }

    const hasPhotos = photoViewer.photos.length > 0;
    const next = {
      desc: hasPhotos ? "photos" : "hidden",
      photo: "hidden",
      hidden: "description"
    }[viewMode.current];

    photoToggleEl.textContent = VIEW_LABELS[viewMode.current];
    photoToggleEl.setAttribute("aria-expanded", open ? "true" : "false");
    photoToggleEl.setAttribute(
      "aria-label",
      "View mode: " + VIEW_LABELS[viewMode.current] + ". Click to show " + next + "."
    );
    photoToggleEl.title = "Show " + next;
  }

  function setViewMode(mode) {
    if (!VIEW_MODES.includes(mode)) return;
    if (mode === "photo" && !photoViewer.photos.length) mode = "hidden";
    viewMode.current = mode;
    if (stage) {
      stage.classList.remove("is-mode-desc", "is-mode-photo", "is-mode-hidden");
      stage.classList.add("is-mode-" + mode);
    }
    syncPhotoPanel();
  }

  function cycleViewMode() {
    const hasPhotos = photoViewer.photos.length > 0;
    const order = hasPhotos ? ["desc", "photo", "hidden"] : ["desc", "hidden"];
    const idx = order.indexOf(viewMode.current);
    const next = order[(idx + 1) % order.length] || "desc";
    setViewMode(next);
  }

  function nextPhoto() {
    if (!photoViewer.open || !photoViewer.photos.length) return;
    photoViewer.index = (photoViewer.index + 1) % photoViewer.photos.length;
    photoViewer.failStreak = 0;
    renderPhotoSlide();
  }

  function updateViewNudge() {
    if (!photoToggleEl) return;
    const holdingFlask = labState.flaskState === "carried";
    const holdingBall = ballState.state === "carried" || ballState.state === "aiming";
    const inCourt = court.phase !== "idle" && court.phase !== "done";
    const nudge =
      viewMode.current === "desc" && (holdingFlask || holdingBall || inCourt);
    photoToggleEl.classList.toggle("is-nudge", nudge);
  }

  function updatePhotoViewer(i) {
    const photos = i >= 1 ? projectPhotos[i] || [] : [];
    const hasPhotos = photos.length > 0;
    if (photoUiEl) {
      photoUiEl.classList.toggle("is-visible", portfolioRevealed && i >= 0);
    }

    photoViewer.biome = i;
    photoViewer.photos = photos;
    photoViewer.index = 0;
    photoViewer.failStreak = 0;

    const project = projectDetails[i];
    if (photoTitleEl) photoTitleEl.textContent = project ? project.title : "";
    if (hasPhotos) renderPhotoSlide();

    setViewMode(viewMode.current === "photo" && !hasPhotos ? "desc" : viewMode.current);
  }

  if (photoToggleEl) {
    photoToggleEl.addEventListener("click", cycleViewMode);
  }
  if (photoFrameEl) {
    photoFrameEl.addEventListener("click", nextPhoto);
    photoFrameEl.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        nextPhoto();
      }
    });
  }

  function metaRow(term, value, url) {
    if (!value) return "";
    const val = url
      ? `<a href="${url}" target="_blank" rel="noopener">${value}</a>`
      : value;
    return `<div><dt>${term}</dt><dd>${val}</dd></div>`;
  }

  function renderDetail(i) {
    const d = projectDetails[i];
    const body = document.getElementById("pdBody");
    if (!d || !body) return;
    const rows = [
      metaRow("Role", d.role),
      metaRow("Timeline", d.timeline),
      metaRow("Platform", d.platform, d.platformUrl),
      metaRow("Tech Stack", d.tech),
      metaRow("Problem", d.problem),
      metaRow("Solution", d.solution),
      metaRow("Impact", d.metrics)
    ].join("");
    const highlights =
      d.highlights && d.highlights.length
        ? `<ul class="pd-highlights">${d.highlights.map((h) => `<li>${h}</li>`).join("")}</ul>`
        : "";
    const links =
      d.links && d.links.length
        ? `<div class="pd-links">${d.links
            .map((l) => `<a href="${l.url}" target="_blank" rel="noopener">${l.label}</a>`)
            .join("")}</div>`
        : "";
    body.innerHTML = `
      <header class="pd-head">
        <h2 class="pd-title">${d.title}</h2>
        <p class="pd-type">${d.type}</p>
      </header>
      <p class="pd-desc">${d.desc}</p>
      ${rows ? `<dl class="pd-meta">${rows}</dl>` : ""}
      ${highlights}
      ${links}
    `;
    if (detailEl) {
      if (detailEl.classList.contains("is-locked")) return;
      detailEl.classList.remove("is-enter");
      void detailEl.offsetWidth;
      detailEl.classList.add("is-enter");
    }
  }

  function revealPortfolio() {
    portfolioRevealed = true;
    if (detailEl) {
      detailEl.classList.remove("is-locked");
      detailEl.classList.remove("is-enter");
      void detailEl.offsetWidth;
      detailEl.classList.add("is-enter");
    }
    updatePhotoViewer(currentBiome);
    if (introInstructionEl) {
      introInstructionEl.hidden = false;
      requestAnimationFrame(() => introInstructionEl.classList.add("is-visible"));
    }
  }

  function startIntro() {
    if (intro.phase !== "seated") return;
    intro.phase = "rising";
    intro.t = 0;
    if (introPromptEl) introPromptEl.classList.add("is-hidden");
    if (hint) hint.classList.add("is-hidden");
  }

  if (introPromptEl) {
    introPromptEl.addEventListener("click", startIntro);
  }

  if (cinematicLayerEl) {
    cinematicLayerEl.addEventListener("click", () => {
      exitCinematic();
    });
  }

  function applyProjectFloorColors(active, dt) {
    for (let i = 1; i < biomeGrounds.length; i++) {
      const mat = biomeGrounds[i].material;
      const hex = active >= 1 ? biomeDefs[active].ground : DEFAULT_FLOOR_COLOR;
      let tw = floorTweens[i];
      if (!tw) {
        tw = floorTweens[i] = { from: mat.color.clone(), to: new THREE.Color(hex), targetHex: hex, t: 1 };
      }
      if (tw.targetHex !== hex) {
        tw.from.copy(mat.color);
        tw.to.setHex(hex);
        tw.targetHex = hex;
        tw.t = 0;
      }
      if (tw.t < 1) {
        tw.t = Math.min(1, tw.t + dt / 2);
        mat.color.lerpColors(tw.from, tw.to, tw.t);
      }
    }
  }

  function setBiome(i) {
    if (i === currentBiome) return;
    const prevBiome = currentBiome;
    currentBiome = i;
    if (prevBiome === 1 && i !== 1 && labState.flaskState === "carried") {
      startFlaskReturn();
    }
    const targetRenderHeight = i === 3 ? 900 : i === 4 || i === 6 ? 720 : 230;
    if (targetRenderHeight !== renderHeight) {
      renderHeight = targetRenderHeight;
      resize();
    }
    const def = biomeDefs[i];
    if (!def) return;
    if (projectNameEl) projectNameEl.textContent = def.name;
    if (projectThemeEl) projectThemeEl.textContent = def.theme;
    renderDetail(i);
    updatePhotoViewer(i);
    if (bannerEl) {
      bannerEl.classList.remove("is-enter");
      void bannerEl.offsetWidth;
      bannerEl.classList.add("is-enter");
    }
  }

  function tick() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    const introLocked = intro.phase !== "done";
    const moving = introLocked ? false : updateMotion(dt);
    updateWalkBlend(dt, moving);
    applyAnimation(t, dt);
    applyIntroPose(dt, t);

    if (intro.phase === "wait") {
      intro.wait += dt;
      if (intro.wait >= 0.5) {
        intro.phase = "done";
        revealPortfolio();
      }
    }

    if (jumpActive) {
      const prevV = jumpV;
      character.position.y += jumpV * dt;
      jumpV -= 12 * dt;
      if (!shotReleased && ballState.state === "aiming" && prevV > 0 && jumpV <= 0) {
        shotReleased = true;
        launchBall();
      }
      if (character.position.y <= 0 && jumpV < 0) {
        character.position.y = 0;
        jumpV = 0;
        jumpActive = false;
      }
    }

    updateBall(dt, moving);
    const armTarget = ballState.state === "aiming" && !shotReleased ? 1 : 0;
    shootRaise += (armTarget - shootRaise) * (1 - Math.exp(-16 * dt));
    updateCourt(dt, t);
    updateDit(dt);
    updateChoice(dt);
    updateBed(dt);
    updateTalk(dt);
    updateTruck(dt);
    updateTruckCarry();
    if (court.bubble && court.bubble.sprite.visible && court.bubble.head) {
      court.bubble.head.getWorldPosition(tmpVec);
      tmpVec.y += 1.9;
      court.bubble.sprite.position.copy(tmpVec);
    }
    updateRipple(dt);
    updateResources(dt);
    updateTrees(dt);
    flickerFires(t);
    updateMarkers(t);

    if (rig.torch && rig.torch.group.visible) {
      rig.torch.light.intensity = 16 + Math.sin(t * 14) * 2.4 + Math.sin(t * 7.3) * 1.2;
      rig.torch.flame.scale.setScalar(1 + Math.sin(t * 12) * 0.09);
    }

    if (cinematic.pending && cinematic.phase === "idle") {
      cinematic.pending.delay -= dt;
      if (cinematic.pending.delay <= 0) {
        const pendingKey = cinematic.pending.key;
        cinematic.pending = null;
        startCinematic(pendingKey);
      }
    }

    if (cinematic.phase === "idle") {
      camX += (character.position.x - camX) * (1 - Math.exp(-8 * dt));
      camera.position.set(camX, camY, camZ);
      camera.lookAt(camX, lookY, 0);
    } else {
      updateCinematic(dt);
    }

    moon.position.set(character.position.x - 9, 15, 7);
    moon.target.position.set(character.position.x, 0, 0);
    moon.target.updateMatrixWorld();

    const idx = Math.min(biomeDefs.length - 1, Math.max(0, Math.floor((character.position.x + HALF) / BIOME_WIDTH)));
    applyProjectFloorColors(idx, dt);
    setBiome(idx);

    for (let i = 0; i < effectMats.length; i++) effectMats[i].uniforms.uTime.value = t;

    if (pendingGrab && labState.flaskState === "table") {
      const dg = Math.hypot(character.position.x - labState.tableWorld.x, character.position.z - labState.tableWorld.z);
      if (dg < 1.7 && !grabSeq) {
        pendingGrab = false;
        motion.target = null;
        grabBaseFacing = character.rotation.y;
        grabSeq = { t: 0, dur: 0.4 };
      }
    }
    if (grabSeq) {
      grabSeq.t += dt;
      const p = Math.min(1, grabSeq.t / grabSeq.dur);
      flaskArmRaise = 0.5 - 0.5 * Math.cos(Math.PI * p);
      character.rotation.y = grabBaseFacing - 1.2 * Math.sin(Math.PI * p);
      if (p >= 1) {
        grabFlask();
        grabSeq = null;
        flaskArmRaise = 1;
        character.rotation.y = grabBaseFacing;
      }
    } else {
      const raiseTarget = labState.flaskState === "carried" ? 1 : 0;
      flaskArmRaise += (raiseTarget - flaskArmRaise) * (1 - Math.exp(-14 * dt));
    }

    if (pendingGive && labState.flaskState === "carried" && rabbit.ready && !rabbit.busy) {
      const dv = Math.hypot(character.position.x - giveAnchor.x, character.position.z - giveAnchor.z);
      if (dv < 0.7) {
        pendingGive = false;
        const ang = Math.atan2(bunnyHome.x - character.position.x, bunnyHome.z - character.position.z);
        motion.facing = ang;
        character.rotation.y = ang;
        giveFlask();
      }
    }

    updateFlaskReturn(dt);
    updateHeldText();
    updateViewNudge();

    if (rabbit.ready) {
      if (rabbit.waitTimer > 0) {
        rabbit.waitTimer -= dt;
        if (rabbit.waitTimer <= 0) {
          rabbit.nodCount = 0;
          if (rabbit.drinkAction) rabbit.drinkAction.fadeOut(0.2);
          rabbit.nodAction.reset().fadeIn(0.15).play();
          scheduleCinematic("lop", 0);
        }
      }
      rabbit.mixer.update(dt);
      if (rabbit.cooldown > 0) rabbit.cooldown -= dt;
      const nearDist = Math.hypot(character.position.x - bunnyHome.x, character.position.z - bunnyHome.z);
      if (!rabbit.busy && rabbit.cooldown <= 0 && nearDist < 2.6 && !rabbit.wasNear && labState.flaskState !== "carried") {
        rabbit.busy = true;
        rabbit.cooldown = 2.5;
        rabbit.idleAction.fadeOut(0.2);
        rabbit.nodAction.reset().fadeIn(0.2).play();
      }
      rabbit.wasNear = nearDist < 3.2;
    }

    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }

  tick();
}

function createCharacter(opts) {
  opts = opts || {};
  const hairColor = opts.hairColor != null ? opts.hairColor : 0x5a3a22;
  const hairStyle = opts.hairStyle || 0;
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf5ead0, flatShading: true, roughness: 0.85 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfff6dc, flatShading: true, roughness: 0.8 });
  const limbMat = new THREE.MeshStandardMaterial({ color: 0xf7eccf, flatShading: true, roughness: 0.85 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xd9c79a, flatShading: true, roughness: 0.9 });

  const hipY = 0.34;
  const legLen = 0.3;
  const armLen = 0.3;

  function makeLeg(side) {
    const pivot = new THREE.Group();
    pivot.position.set(0.15 * side, hipY, 0);

    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, legLen, 7), limbMat);
    limb.position.y = -legLen / 2;
    limb.castShadow = true;
    pivot.add(limb);

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.26), shoeMat);
    foot.position.set(0, -legLen, 0.06);
    foot.castShadow = true;
    pivot.add(foot);

    group.add(pivot);
    return pivot;
  }

  const legL = makeLeg(1);
  const legR = makeLeg(-1);

  const hips = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 8), bodyMat);
  hips.position.y = hipY;
  hips.scale.y = 0.78;
  hips.castShadow = true;
  group.add(hips);

  const torso = new THREE.Group();
  torso.position.y = hipY;
  group.add(torso);

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.6, 10), bodyMat);
  body.position.y = 0.3;
  body.castShadow = true;
  torso.add(body);

  const head = new THREE.Group();
  head.position.y = 0.92;
  torso.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 12), skinMat);
  skull.scale.set(1, 1, 1);
  skull.castShadow = true;
  skull.receiveShadow = true;
  head.add(skull);

  const earGeo = new THREE.SphereGeometry(0.12, 8, 8);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(0.56 * side, 0.02, 0);
    ear.scale.set(0.55, 1, 0.8);
    ear.castShadow = true;
    head.add(ear);
  }

  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, flatShading: true, roughness: 0.92 });

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    hairMat
  );
  hairCap.scale.set(1.02, 1.02, 1.02);
  hairCap.position.y = 0.02;
  hairCap.castShadow = true;
  head.add(hairCap);

  if (hairStyle === 1) {
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.55, 0.3), hairMat);
    back.position.set(0, -0.14, -0.42);
    back.castShadow = true;
    head.add(back);
    for (const s of [-1, 1]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.66, 0.5), hairMat);
      side.position.set(0.52 * s, -0.16, -0.02);
      side.castShadow = true;
      head.add(side);
    }
  } else if (hairStyle === 2) {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), hairMat);
    bun.position.set(0, 0.66, -0.15);
    bun.castShadow = true;
    head.add(bun);
    for (let i = -1; i <= 1; i++) {
      const fr = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.1), hairMat);
      fr.position.set(i * 0.18, 0.5, 0.44);
      fr.rotation.x = -0.4;
      fr.castShadow = true;
      head.add(fr);
    }
  } else if (hairStyle === 3) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.42, 5), hairMat);
      spike.position.set(Math.cos(a) * 0.4, 0.66, Math.sin(a) * 0.32 - 0.08);
      spike.rotation.set(Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3);
      spike.castShadow = true;
      head.add(spike);
    }
  }

  function makeArm(side) {
    const pivot = new THREE.Group();
    pivot.position.set(0.42 * side, 0.46, 0);
    pivot.rotation.z = 0.16 * side;

    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, armLen, 7), limbMat);
    limb.position.y = -armLen / 2;
    limb.castShadow = true;
    pivot.add(limb);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), skinMat);
    hand.position.y = -(armLen + 0.03);
    hand.castShadow = true;
    pivot.add(hand);

    torso.add(pivot);
    return pivot;
  }

  const armL = makeArm(1);
  const armR = makeArm(-1);

  const axe = new THREE.Group();
  const handleMat = new THREE.MeshStandardMaterial({ color: 0x7a4f2c, flatShading: true, roughness: 1 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xb9c0c4, flatShading: true, roughness: 0.6 });
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.34, 5), handleMat);
  handle.position.y = -0.12;
  handle.castShadow = true;
  axe.add(handle);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.09, 0.035), bladeMat);
  blade.position.set(0.07, 0.03, 0);
  blade.castShadow = true;
  axe.add(blade);
  axe.position.set(0, -(armLen + 0.03), 0.02);
  axe.rotation.z = -0.45;
  axe.rotation.y = -Math.PI / 2;
  axe.scale.setScalar(3);
  axe.visible = false;
  armR.add(axe);

  const torch = new THREE.Group();
  const torchHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.42, 5), handleMat);
  torchHandle.position.y = 0.1;
  torchHandle.castShadow = true;
  torch.add(torchHandle);

  const torchFlameMat = new THREE.MeshStandardMaterial({
    color: 0xffb04a,
    emissive: 0xff7a1a,
    emissiveIntensity: 2.2,
    flatShading: true
  });
  const torchFlame = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.26, 6), torchFlameMat);
  torchFlame.position.y = 0.42;
  torch.add(torchFlame);

  const torchLight = new THREE.PointLight(0xffa24a, 0, 9, 2);
  torchLight.position.y = 0.46;
  torch.add(torchLight);

  torch.position.set(0.5, 0.02, 0.16);
  torch.rotation.z = -0.26;
  torch.visible = false;
  torso.add(torch);

  return {
    group,
    legL,
    legR,
    armL,
    armR,
    torso,
    head,
    hipY,
    axe,
    torch: { group: torch, flame: torchFlame, light: torchLight }
  };
}
