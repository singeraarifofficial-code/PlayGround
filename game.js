
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js';

const canvas = document.querySelector('#scene');
const scene = new THREE.Scene();
scene.background = new THREE.Color('#c7e5ef');
scene.fog = new THREE.FogExp2('#c7e5ef', 0.00185);
const camera = new THREE.PerspectiveCamera(54, innerWidth / innerHeight, 0.1, 1500);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
scene.add(new THREE.HemisphereLight(0xe4f6ff, 0x7d9ca0, 2.1));
const sun = new THREE.DirectionalLight(0xfff3d9, 2.8);
sun.position.set(-80, 120, 45); scene.add(sun);

const mats = {
  snow: new THREE.MeshStandardMaterial({ color: 0xf1f8f8, roughness: .96, flatShading: true }),
  trail: new THREE.MeshStandardMaterial({ color: 0xe9f3f3, roughness: .88, flatShading: true }),
  pine: [0x356c67, 0x467c75, 0x5c8981].map(color => new THREE.MeshStandardMaterial({ color, roughness: .9, flatShading: true })),
  trunk: new THREE.MeshStandardMaterial({ color: 0x665a50, roughness: 1 }),
  rock: new THREE.MeshStandardMaterial({ color: 0x8b9b9b, roughness: 1, flatShading: true }),
};
const alpineHeight = (x, z) => z * .0049 + Math.sin(z * .023 + x * .06) * .17 + Math.sin(z * .008 - x * .13) * .23 + Math.cos(x * .17 + z * .015) * .12;
const trailCenter = z => Math.sin(-z * .012) * 2.1 + Math.sin(-z * .032 + .6) * 1.05;

function makeSnowfield() {
  const width = 270, length = 2400, cols = 90, rows = 500, offset = -900;
  const geo = new THREE.PlaneGeometry(width, length, cols, rows);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, alpineHeight(p.getX(i), p.getZ(i) + offset));
  geo.computeVertexNormals();
  const field = new THREE.Mesh(geo, mats.snow); field.position.z = offset; scene.add(field);
  const pathGeo = new THREE.PlaneGeometry(19, 2400, 8, 500); pathGeo.rotateX(-Math.PI / 2);
  const a = pathGeo.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const z = a.getZ(i) + offset, x = a.getX(i) + trailCenter(z);
    a.setX(i, x); a.setY(i, alpineHeight(x, z) + .045);
  }
  pathGeo.computeVertexNormals();
  const piste = new THREE.Mesh(pathGeo, mats.trail); piste.position.z = offset; scene.add(piste);
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xd7e9eb, transparent: true, opacity: .48 });
  const marks = new THREE.Group();
  for (let lane = -2; lane <= 2; lane++) for (let s = 18; s < 1870; s += 28) {
    const z = -s, x = trailCenter(z) + lane * 2.7;
    const mark = new THREE.Mesh(new THREE.BoxGeometry(.035, .012, 8 + (s % 3)), lineMat);
    mark.position.set(x, alpineHeight(x, z) + .072, z); marks.add(mark);
  }
  scene.add(marks);
}
makeSnowfield();

function addMountain(range, z, color, heightBase, seed) {
  const vertices = [], indices = [], segments = 48;
  for (let i = 0; i <= segments; i++) {
    const x = -range + 2 * range * i / segments;
    const peaks = Math.pow(Math.max(0, Math.sin(i * 1.63 + seed) * .64 + Math.sin(i * .49 + seed * 2) * .36), 1.8);
    const h = heightBase + peaks * (range * (.11 + ((i * 19) % 13) / 100));
    vertices.push(x, -6.5, z, x, h, z);
    if (i < segments) { const j = i * 2; indices.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices); geo.computeVertexNormals();
  scene.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true, side: THREE.DoubleSide })));
}
addMountain(1000, -880, 0x8eabb6, 16, 2.4);
addMountain(820, -940, 0xd8e8ec, 24, 5.2);
addMountain(1240, -1030, 0xf4f8f5, 37, 1.1);

const treeGeo = [new THREE.ConeGeometry(1,2.45,7,1),new THREE.ConeGeometry(.77,1.95,7,1),new THREE.ConeGeometry(.54,1.55,7,1)];
const trunkGeo = new THREE.CylinderGeometry(.13,.2,1.25,6);
const treeCounts = [980,980,980];
const treeMeshes = mats.pine.map((mat,i)=>new THREE.InstancedMesh(treeGeo[i],mat,treeCounts[i]));
const trunks = new THREE.InstancedMesh(trunkGeo,mats.trunk,treeCounts[0]);
const temp = new THREE.Object3D(); let treeIndex=0, randState=231;
const random=()=>{randState=(randState*1664525+1013904223)>>>0;return randState/4294967296;};
for(let s=10;s<1860;s+=2.9) for(const side of [-1,1]) {
  if(random()<.22) continue;
  const z=-s, x=trailCenter(z)+side*(11+random()*43), scale=.68+random()*.85, y=alpineHeight(x,z);
  temp.position.set(x,y+.54*scale,z); temp.rotation.set(0,random()*6.28,0); temp.scale.setScalar(scale); temp.updateMatrix(); trunks.setMatrixAt(treeIndex,temp.matrix);
  for(let layer=0;layer<3;layer++) {
    const radiusScale=scale*(1-layer*.13);
    temp.position.set(x,y+(1.45+layer*.77)*scale,z); temp.rotation.set(0,random()*6.28,0);
    temp.scale.set(radiusScale,scale*(.84+layer*.08),radiusScale); temp.updateMatrix(); treeMeshes[layer].setMatrixAt(treeIndex,temp.matrix);
  }
  treeIndex++;
}
for(const mesh of treeMeshes){mesh.count=treeIndex;mesh.instanceMatrix.needsUpdate=true;scene.add(mesh);}
trunks.count=treeIndex;trunks.instanceMatrix.needsUpdate=true;scene.add(trunks);

const rockGeo=new THREE.DodecahedronGeometry(1,0), rocks=new THREE.InstancedMesh(rockGeo,mats.rock,300), rockSites=[];
for(let i=0;i<245;i++) {
  const s=14+i*7.5+random()*6, lane=(random()*2-1)*11, z=-s, x=trailCenter(z)+lane, scale=.3+random()*.85;
  temp.position.set(x,alpineHeight(x,z)+scale*.58,z); temp.rotation.set(random(),random()*6,random());
  temp.scale.set(scale*(1+random()*.45),scale*.6,scale);temp.updateMatrix();rocks.setMatrixAt(i,temp.matrix);
  rockSites.push({x,z,radius:.9+scale*.25});
}
rocks.count=rockSites.length;rocks.instanceMatrix.needsUpdate=true;scene.add(rocks);

// A tiny low-poly rider gives the line a clear point of view.
const rider = new THREE.Group();
const riderParts = new THREE.Group(); rider.add(riderParts); scene.add(rider);
const jacketMat = new THREE.MeshStandardMaterial({ color: 0xc76843, roughness: .8, flatShading: true });
const darkMat = new THREE.MeshStandardMaterial({ color: 0x203e4d, roughness: .86, flatShading: true });
const helmetMat = new THREE.MeshStandardMaterial({ color: 0xf3efe1, roughness: .52, flatShading: true });
const goggleMat = new THREE.MeshStandardMaterial({ color: 0x49b8c5, metalness: .28, roughness: .2, emissive: 0x246e7a, emissiveIntensity: .17 });
const boardMat = new THREE.MeshStandardMaterial({ color: 0x203f54, roughness: .48, metalness: .12 });
const addShape = (geo, mat, parent, x, y, z, sx=1, sy=1, sz=1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x,y,z); m.scale.set(sx,sy,sz); parent.add(m); return m; };
for (const x of [-.29, .29]) {
  const ski = addShape(new THREE.BoxGeometry(.13,.09,2.25), boardMat, riderParts, x, .13, 0, 1, 1, 1);
  ski.rotation.x = -.025;
  addShape(new THREE.SphereGeometry(.065,7,5), new THREE.MeshStandardMaterial({ color:0x9fd5db, roughness:.5 }), riderParts, x, .15, -1.11, 1, .7, .8);
}
addShape(new THREE.BoxGeometry(.52,.38,.42), darkMat, riderParts, 0, .56, .06);
const torso = addShape(new THREE.CapsuleGeometry(.29,.55,4,7), jacketMat, riderParts, 0, 1.02, .04);
torso.rotation.x = -.28;
addShape(new THREE.SphereGeometry(.24,8,6), helmetMat, riderParts, 0, 1.66, -.05, 1, .88, 1.04);
addShape(new THREE.BoxGeometry(.34,.095,.08), goggleMat, riderParts, 0, 1.68, -.275);
for (const side of [-1,1]) {
  const arm = addShape(new THREE.CylinderGeometry(.095,.12,.58,6), jacketMat, riderParts, side*.39, 1.02, -.03);
  arm.rotation.z = side * -.62; arm.rotation.x = -.38;
  const pole = addShape(new THREE.CylinderGeometry(.018,.025,.92,5), darkMat, riderParts, side*.66, .72, -.2);
  pole.rotation.z = side * -.32; pole.rotation.x = -.13;
  addShape(new THREE.SphereGeometry(.11,6,5), helmetMat, riderParts, side*.58, .47, -.25);
}
rider.scale.setScalar(.9);

const crystalGeo = new THREE.OctahedronGeometry(.57, 0);
const crystalMat = new THREE.MeshStandardMaterial({ color:0xa8eff1, emissive:0x42c7d0, emissiveIntensity:.75, roughness:.18, metalness:.15, flatShading:true });
const crystalSites = [];
for (let s = 36; s < 1860; s += 31 + random() * 16) {
  const z = -s, x = trailCenter(z) + (random() * 2 - 1) * 7.2;
  const gem = new THREE.Group();
  const stone = new THREE.Mesh(crystalGeo, crystalMat); stone.scale.set(.8, 1.25, .8); gem.add(stone);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(.78,.025,5,20), new THREE.MeshBasicMaterial({ color:0x9af0ed, transparent:true, opacity:.7 })); halo.rotation.x = Math.PI/2; gem.add(halo);
  gem.position.set(x, alpineHeight(x,z)+1.55, z);
  scene.add(gem); crystalSites.push({ mesh:gem, x, z, got:false, phase:random()*6.28 });
}

// A small, lightweight snowfall layer adds scale and movement to the air.
const flakeCount = 520;
const flakePositions = new Float32Array(flakeCount * 3);
for (let i=0; i<flakeCount; i++) {
  flakePositions[i*3] = (random()-.5)*95;
  flakePositions[i*3+1] = random()*42 - 2;
  flakePositions[i*3+2] = -random()*115 + 25;
}
const flakeGeo = new THREE.BufferGeometry(); flakeGeo.setAttribute('position', new THREE.BufferAttribute(flakePositions,3));
const flakes = new THREE.Points(flakeGeo, new THREE.PointsMaterial({ color:0xffffff, size:.095, transparent:true, opacity:.66, sizeAttenuation:true, depthWrite:false }));
scene.add(flakes);

const $ = s => document.querySelector(s);
const intro = $('#intro'), result = $('#result'), pauseBtn = $('#pauseBtn');
let running = false, paused = false, crashed = false, distance = 0, bestDistance = Number(localStorage.getItem('frostline-best') || 0), crystals = 0;
let steer = 0, steerInput = 0, lateralVelocity = 0, speed = 0, lastTime = 0, totalTime = 0;
let soundOn = true, audioContext = null, toastTimer = 0;
$('#best').textContent = Math.floor(bestDistance);
const pointer = { down:false, x:0 };
function playChime() {
  if (!soundOn) return;
  try {
    audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audioContext.state === 'suspended') audioContext.resume();
    const osc = audioContext.createOscillator(), gain = audioContext.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(660, audioContext.currentTime); osc.frequency.exponentialRampToValueAtTime(990, audioContext.currentTime+.12);
    gain.gain.setValueAtTime(.035, audioContext.currentTime); gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime+.22);
    osc.connect(gain); gain.connect(audioContext.destination); osc.start(); osc.stop(audioContext.currentTime+.23);
  } catch {}
}
function showToast() { const toast=$('#toast'); toast.classList.add('show'); clearTimeout(toastTimer); toastTimer=setTimeout(()=>toast.classList.remove('show'),900); }
function startRun() {
  distance=0; crystals=0; speed=0; steer=0; steerInput=0; lateralVelocity=0; running=true; paused=false; crashed=false;
  for (const c of crystalSites) { c.got=false; c.mesh.visible=true; }
  intro.classList.add('leaving'); document.querySelector('.game-shell').classList.add('playing'); result.hidden=true; $('#collection').hidden=false; $('#crystalCount').textContent='0'; pauseBtn.hidden=false;
  $('#runLabel').textContent='IN THE FLOW';
  setTimeout(()=>intro.hidden=true,480);
}
function finishRun() {
  running=false; crashed=true; pauseBtn.hidden=true; document.querySelector('.game-shell').classList.remove('playing'); result.hidden=false; $('#collection').hidden=true;
  const score=Math.floor(distance); $('#finalDistance').textContent=score.toLocaleString();
  $('#resultTitle').textContent=score>bestDistance?'New personal best.':'Nice line.';
  $('#resultSub').textContent=score>bestDistance?'The mountain has a new record holder.':'The mountain always has another run.';
  if (score>bestDistance) { bestDistance=score; localStorage.setItem('frostline-best',String(score)); $('#best').textContent=score; }
  $('#runLabel').textContent='RUN COMPLETE';
}
function togglePause() {
  if (!running) return;
  paused=!paused;
  $('#runLabel').textContent=paused?'PAUSED':'IN THE FLOW';
  pauseBtn.setAttribute('aria-label', paused?'Resume':'Pause');
  pauseBtn.classList.toggle('is-paused',paused);
}
$('#startBtn').addEventListener('click', startRun);
$('#againBtn').addEventListener('click', startRun);
$('#pauseBtn').addEventListener('click', togglePause);
$('#soundBtn').addEventListener('click', () => { soundOn=!soundOn; $('#soundBtn').textContent=soundOn?'♪':'♩'; $('#soundBtn').setAttribute('aria-label',soundOn?'Mute sound':'Enable sound'); });
window.addEventListener('keydown', e => {
  if (['ArrowLeft','ArrowRight',' ','a','d','A','D'].includes(e.key)) e.preventDefault();
  if (e.key==='ArrowLeft'||e.key==='a'||e.key==='A') steerInput=-1;
  if (e.key==='ArrowRight'||e.key==='d'||e.key==='D') steerInput=1;
  if (e.key===' ' && !e.repeat) togglePause();
  if (e.key==='Enter' && !running && !crashed) startRun();
});
window.addEventListener('keyup', e => { if (['ArrowLeft','a','A'].includes(e.key) && steerInput<0) steerInput=0; if (['ArrowRight','d','D'].includes(e.key) && steerInput>0) steerInput=0; });
function bindHold(button, direction) {
  const down=e=>{e.preventDefault(); steerInput=direction; button.setPointerCapture?.(e.pointerId);};
  const up=e=>{e.preventDefault(); if(steerInput===direction) steerInput=0;};
  button.addEventListener('pointerdown',down); button.addEventListener('pointerup',up); button.addEventListener('pointercancel',up); button.addEventListener('lostpointercapture',up);
}
bindHold($('#leftBtn'),-1); bindHold($('#rightBtn'),1);
canvas.addEventListener('pointerdown', e => { if (e.pointerType==='touch' && running) { pointer.down=true; pointer.x=e.clientX; canvas.setPointerCapture(e.pointerId); } });
canvas.addEventListener('pointermove', e => { if(pointer.down) steerInput=Math.max(-1,Math.min(1,(e.clientX-pointer.x)/(innerWidth*.22))); });
const releasePointer=()=>{pointer.down=false; if (Math.abs(steerInput)<.16) steerInput=0;};
canvas.addEventListener('pointerup',releasePointer); canvas.addEventListener('pointercancel',releasePointer);

function resize() { camera.aspect=innerWidth/innerHeight; camera.fov=innerWidth<700?59:54; camera.updateProjectionMatrix(); renderer.setPixelRatio(Math.min(devicePixelRatio||1,innerWidth<700?1.35:1.55)); renderer.setSize(innerWidth,innerHeight); }
window.addEventListener('resize',resize);

function animate(now=0) {
  requestAnimationFrame(animate);
  const dt=Math.min(.04,Math.max(0,(now-lastTime)/1000||0)); lastTime=now; totalTime+=dt;
  if(running && !paused) {
    speed=Math.min(67,48+distance*.018);
    distance+=speed/3.6*dt;
    steer+=(steerInput-steer)*Math.min(1,dt*4.4);
    const playerZ=-distance, center=trailCenter(playerZ), playerX=center+steer*8.15, ground=alpineHeight(playerX,playerZ);
    rider.position.set(playerX,ground+.12,playerZ);
    riderParts.rotation.z=-steer*.16;
    riderParts.rotation.x=Math.sin(totalTime*5)*.012;
    rider.rotation.y=-steer*.09;
    for(const rock of rockSites) {
      const dz=Math.abs(rock.z-playerZ);
      if(dz<1.6 && Math.abs(rock.x-playerX)<rock.radius+.55) { finishRun(); break; }
    }
    if(running) for(const c of crystalSites) {
      if(c.got) continue;
      if(Math.abs(c.z-playerZ)<1.9 && Math.abs(c.x-playerX)<1.6) {
        c.got=true; c.mesh.visible=false; crystals++; $('#crystalCount').textContent=crystals; showToast(); playChime();
      }
    }
    $('#distance').textContent=Math.floor(distance).toLocaleString();
    $('#speed').textContent=Math.round(speed);
  }
  const playerZ=-distance, playerX=trailCenter(playerZ)+steer*8.15, ground=alpineHeight(playerX,playerZ);
  rider.position.set(playerX,ground+.12,playerZ);
  const camTarget=new THREE.Vector3(playerX*.42+trailCenter(playerZ-24)*.58,ground-1.2,playerZ-23);
  camera.position.lerp(new THREE.Vector3(playerX*.57,ground+7.5,playerZ+11),Math.min(1,dt*3.1));
  camera.lookAt(camTarget);
  for(const c of crystalSites) if(!c.got) {
    c.mesh.rotation.y=totalTime*.82+c.phase; c.mesh.position.y=alpineHeight(c.x,c.z)+1.55+Math.sin(totalTime*2+c.phase)*.12;
  }
  const f=flakes.geometry.attributes.position;
  for(let i=0;i<flakeCount;i++) {
    let y=f.getY(i)-dt*(running&&!paused?speed/3.6+2:3.5);
    let z=f.getZ(i), x=f.getX(i);
    if(y<ground-4 || y<camera.position.y-18) { y=camera.position.y+12+random()*12; z=playerZ-random()*95+18; x=playerX+(random()-.5)*95; }
    f.setXYZ(i,x,y,z);
  }
  f.needsUpdate=true;
  renderer.render(scene,camera);
}
requestAnimationFrame(animate);

