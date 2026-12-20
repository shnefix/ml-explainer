/* ml-explainer engine: 3D STAGE (Three.js). Renderer with a no-WebGL fallback, camera + OrbitControls hand-off,
   lights, thick rods/arrows, label projection, resize. Needs: <canvas id="gl">, THREE and OrbitControls imported.
   Cameras are { az, el, dist, tx, ty, tz } (spherical around a target). Edit here, then run scripts/sync-engine.mjs. */
const canvas = $('gl');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); }
catch (e) {
  window.__noWebGL = true;
  $('app').innerHTML = `<div style="position:absolute;inset:0;display:grid;place-items:center;padding:24px;text-align:center">
    <div><h2 style="margin:0 0 8px">This explainer needs WebGL (3D graphics)</h2>
    <p style="color:#8b95a3;max-width:520px">Your browser has WebGL turned off or unavailable. Open this file in an up-to-date Chrome, Firefox or Edge with hardware acceleration turned on.</p></div></div>`;
  throw e;
}
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.setClearColor(0x0b0d10);
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x0b0d10, 30, 60);
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.08;
controls.minDistance = 2.5; controls.maxDistance = 60; controls.maxPolarAngle = Math.PI * 0.495;
scene.add(new THREE.AmbientLight(0xffffff, 0.55));
{ const sun = new THREE.DirectionalLight(0xffffff, 1.0); sun.position.set(4, 10, 6); scene.add(sun);
  const rim = new THREE.DirectionalLight(0x88aaff, 0.35); rim.position.set(-6, 4, -6); scene.add(rim); }

const basic = (color, op = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op });
function setMatOp(mat, op, base = 1) { mat.opacity = op * base; mat.visible = op > 0.005; }
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

/* rods & arrows: thick lines that work everywhere (WebGL lines are 1px) */
const CYL = new THREE.CylinderGeometry(1, 1, 1, 10, 1).translate(0, 0.5, 0);
const CONE = new THREE.ConeGeometry(1, 1, 16).translate(0, 0.5, 0);
const UP = new THREE.Vector3(0, 1, 0), tmpV = new THREE.Vector3();
function makeRod(color, r = 0.02, mat) {
  const mesh = new THREE.Mesh(CYL, mat || basic(color));
  return { mesh, set(a, b, rr = r) {
    tmpV.subVectors(b, a); const len = tmpV.length();
    mesh.position.copy(a); mesh.scale.set(rr, Math.max(len, 1e-4), rr);
    if (len > 1e-6) mesh.quaternion.setFromUnitVectors(UP, tmpV.divideScalar(len));
  } };
}
function makeArrow(color, r = 0.035) {
  const mat = basic(color), group = new THREE.Group();
  const shaft = new THREE.Mesh(CYL, mat), head = new THREE.Mesh(CONE, mat); group.add(shaft, head);
  return { group, mat, set(a, b) {
    tmpV.subVectors(b, a); const len = tmpV.length(), hl = Math.min(0.28, len * 0.4);
    group.position.copy(a); if (len > 1e-6) group.quaternion.setFromUnitVectors(UP, tmpV.clone().divideScalar(len));
    shaft.scale.set(r, Math.max(len - hl, 1e-4), r); head.position.y = len - hl; head.scale.set(r * 2.6, hl, r * 2.6);
  } };
}

/* camera: scripted until the viewer grabs it; reset (button or R) blends back over 0.9 s */
let userCam = false, camBlend = null;
controls.addEventListener('start', () => { userCam = true; camBlend = null; $('viewbtn').classList.add('on'); const h = $('hint'); if (h) h.style.opacity = 0; });
function camPose() {
  const tg = controls.target, d = camera.position.clone().sub(tg), dist = d.length();
  return { az: Math.atan2(d.x, d.z), el: Math.asin(clamp(d.y / dist, -1, 1)), dist, tx: tg.x, ty: tg.y, tz: tg.z };
}
function resetView() { if (!userCam) return; camBlend = REDUCED ? null : { from: camPose(), t0: performance.now() }; userCam = false; $('viewbtn').classList.remove('on'); }
function applyCam(c) {
  if (userCam) { controls.update(); return; }
  if (camBlend) {
    const k = ease(clamp((performance.now() - camBlend.t0) / 900, 0, 1)), f = camBlend.from;
    let daz = c.az - f.az; daz = Math.atan2(Math.sin(daz), Math.cos(daz));
    c = { az: f.az + daz * k, el: lerp(f.el, c.el, k), dist: lerp(f.dist, c.dist, k), tx: lerp(f.tx, c.tx, k), ty: lerp(f.ty, c.ty, k), tz: lerp(f.tz, c.tz, k) };
    if (k >= 1) camBlend = null;
  }
  controls.target.set(c.tx, c.ty, c.tz);
  camera.position.set(c.tx + c.dist * Math.cos(c.el) * Math.sin(c.az), c.ty + c.dist * Math.sin(c.el), c.tz + c.dist * Math.cos(c.el) * Math.cos(c.az));
  camera.lookAt(controls.target);
}

/* labels: posFn returns a THREE.Vector3 in world space */
const projV = new THREE.Vector3();
function labelScreen(p) {
  projV.copy(p).project(camera);
  if (projV.z > 1) return null;
  const w = canvas.clientWidth || innerWidth;   // the canvas narrows while the code panel is open
  return { x: (projV.x + 1) / 2 * w, y: (1 - projV.y) / 2 * innerHeight };
}

/* picking: ray from a pointer event */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(e) {
  const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ndc, camera);
}

function stageResize() {
  const w = canvas.clientWidth || innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h;
  camera.fov = w < h ? 58 : 42; camera.updateProjectionMatrix();
}
function stageRender() { renderer.render(scene, camera); }
