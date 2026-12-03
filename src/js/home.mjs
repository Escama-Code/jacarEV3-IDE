import { carregarXpTotal } from '../campanha/save.mjs';

const score = document.querySelector('#user-xp');
const updateScore = () => { score.textContent = `${carregarXpTotal()} XP`; };
updateScore();
window.addEventListener('pageshow', updateScore);
window.addEventListener('storage', ({ key }) => {
  if (key === null || key === 'jacar-campanha-save-v2') updateScore();
});

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

function animarEntradas() {
  if (!window.IntersectionObserver || !Element.prototype.animate) return;
  const items = [...document.querySelectorAll('[data-entrada]')];
  const running = new Map();
  const pending = 'aguarda-entrada';

  function reveal(item, direction, delay) {
    item.classList.remove(pending);
    const kind = item.dataset.entrada;
    const dx = kind === 'modo' ? 34 : 0;
    const dy = direction * (kind === 'rodape' ? 22 : 48);
    const from = { opacity: 0, translate: `${dx}px ${dy}px` };
    const to = { opacity: 1, translate: '0 0' };
    if (kind === 'mapa') {
      from.scale = '.91';
      to.scale = '1';
    }
    const animation = item.animate([from, to], {
      duration: 740, delay, easing: 'cubic-bezier(.18,.68,.2,1)', fill: 'backwards',
    });
    running.set(item, animation);
    animation.onfinish = () => {
      running.delete(item);
      const box = item.getBoundingClientRect();
      if (!reduced.matches && (box.bottom <= 0 || box.top >= innerHeight)) item.classList.add(pending);
    };
  }

  const observer = new IntersectionObserver((entries) => {
    let order = 0;
    for (const entry of entries) {
      const item = entry.target;
      if (reduced.matches || running.has(item)) continue;
      if (!entry.isIntersecting) {
        item.classList.add(pending);
      } else if (entry.intersectionRatio >= .08 && item.classList.contains(pending)) {
        if (item.matches(':focus-within, :target')) {
          item.classList.remove(pending);
          continue;
        }
        const box = entry.boundingClientRect;
        const fromBelow = box.top + box.height / 2 >= innerHeight / 2;
        reveal(item, fromBelow ? 1 : -1, Math.min(order++, 3) * 85);
      }
    }
  }, { threshold: [0, .08] });

  function sync() {
    observer.disconnect();
    running.forEach(animation => animation.cancel());
    running.clear();
    for (const item of items) {
      const box = item.getBoundingClientRect();
      item.classList.toggle(pending, !reduced.matches && (box.top > innerHeight * .72 || box.bottom <= 0));
      if (!reduced.matches) observer.observe(item);
    }
  }
  document.addEventListener('focusin', event => {
    const item = event.target.closest('[data-entrada]');
    if (item) {
      running.get(item)?.cancel();
      running.delete(item);
      item.classList.remove(pending);
    }
  });
  reduced.addEventListener('change', sync);
  sync();
}

async function criarModelo3D(canvas) {
  const THREE = await import("three");
  const { construirRoboJacare } = await import('./3d/modelos/jacare.mjs');

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setClearColor(0, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff9de, 0x718062, 1.9));
  const keyLight = new THREE.DirectionalLight(0xfff4d6, 3);
  keyLight.position.set(10, 22, 14);
  keyLight.castShadow = true;
  Object.assign(keyLight.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17 });
  keyLight.shadow.normalBias = 0.08;
  scene.add(keyLight);
  const fill = new THREE.DirectionalLight(0xcde6ff, 2);
  fill.position.set(-10, 12, -12);
  scene.add(fill);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.ShadowMaterial({ opacity: 0.31 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const robot = construirRoboJacare();
  robot.grupo.traverse((part) => {
    if (part.name === 'olho_ultrassonico') {
      const lens = part.children[1]?.material;
      if (lens) {
        lens.color.set(0xb9ef41);
        lens.emissive.set(0x80d820);
        lens.emissiveIntensity = 1.2;
      }
    }
  });
  // Centraliza o eixo de giro entre a ponta do focinho e a ponta da cauda.
  const bounds = new THREE.Box3().setFromObject(robot.grupo, true);
  const center = bounds.getCenter(new THREE.Vector3());
  const turntable = new THREE.Group();
  robot.grupo.position.set(-center.x, 0, -center.z);
  turntable.add(robot.grupo);
  scene.add(turntable);
  turntable.updateMatrixWorld(true);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 150);
  camera.position.set(23, center.y + 14, 23);
  camera.lookAt(0, center.y, 0);

  // Um vértice a distância r do eixo descreve um círculo durante a volta.
  // Mede essa projeção uma vez, sem alterar o zoom a cada quadro.
  const direction = camera.getWorldDirection(new THREE.Vector3());
  const cos = Math.hypot(direction.x, direction.z);
  const sin = Math.abs(direction.y);
  const point = new THREE.Vector3();
  let radius = 0;
  let vertical = 0;
  turntable.traverse(part => {
    const vertices = part.geometry?.attributes.position;
    if (!vertices) return;
    for (let i = 0; i < vertices.count; i++) {
      point.fromBufferAttribute(vertices, i).applyMatrix4(part.matrixWorld);
      const r = Math.hypot(point.x, point.z);
      radius = Math.max(radius, r);
      vertical = Math.max(vertical, Math.abs(point.y - center.y) * cos + r * sin);
    }
  });

  return {
    resize(width, height) {
      const aspect = width / height;
      // Reserva espaço para a articulação e a subida do modelo na rolagem.
      const halfHeight = Math.max(vertical * 1.29, radius * 1.13 / aspect);
      camera.left = -halfHeight * aspect;
      camera.right = halfHeight * aspect;
      camera.top = halfHeight;
      camera.bottom = -halfHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    },
    draw(angle, t) {
      turntable.rotation.y = -.25 + angle;
      robot.rodaB.rotation.x = robot.rodaC.rotation.x = t * .85;
      robot.animar({ t, encB: t * 120, encC: t * 120, refletida: 20, bip: false });
      renderer.render(scene, camera);
    },
  };
}

// A sequência de 12 × 12 quadros foi renderizada com a mesma câmera da cena 3D.
async function criarVistaPorQuadros(exhibit) {
  const image = new Image();
  image.src = exhibit.dataset.frames;
  await image.decode();
  const strip = exhibit.querySelector('.robot-frames');
  strip.style.backgroundImage = `url("${image.src}")`;
  strip.hidden = false;
  let last = -1;
  return {
    draw(angle) {
      const turn = angle / (2 * Math.PI);
      const index = Math.round((turn - Math.floor(turn)) * 144) % 144;
      if (index === last) return;
      strip.style.backgroundPosition = `${(index % 12) * 100 / 11}% ${Math.floor(index / 12) * 100 / 11}%`;
      last = index;
    },
  };
}

async function montarJacare() {
  const exhibit = document.querySelector('.robot-exhibit');
  const cover = document.querySelector('.cover');
  const pose = exhibit.querySelector('.robot-pose');
  const canvas = exhibit.querySelector('canvas');
  const controls = exhibit.querySelector('.robot-controls');
  const toggle = controls.querySelector('[data-robot="playback"]');
  const touchHint = exhibit.querySelector('.touch-hint');
  let view;
  try {
    view = await criarModelo3D(canvas);
    canvas.classList.add('ready');
  } catch {
    view = await criarVistaPorQuadros(exhibit);
    canvas.hidden = true;
  }

  let automatic = !reduced.matches;
  let visible = true;
  let available = true;
  let elapsed = 0;
  let angle = 0;
  let targetAngle = 0;
  let progress = 0;
  let coverHeight = 1;
  let frame = 0;
  let previous = null;
  let drag = null;

  function schedule() {
    if (visible && available && !document.hidden && !frame) frame = requestAnimationFrame(tick);
  }

  function tick(now) {
    frame = 0;
    const delta = previous === null ? 0 : Math.min((now - previous) / 1000, .1);
    previous = now;
    if (automatic && !drag) elapsed += delta;
    const difference = targetAngle - angle;
    const turning = !reduced.matches && Math.abs(difference) > .001;
    angle = turning ? angle + difference * (1 - Math.exp(-15 * delta)) : targetAngle;
    view.draw(elapsed * .25 + angle + progress * 2 * Math.PI, elapsed);
    if ((automatic && !drag) || turning) schedule();
    else previous = null;
  }

  function scrollPose() {
    const next = reduced.matches ? 0 : Math.min(1, Math.max(0, window.scrollY / coverHeight));
    if (next === progress) return;
    progress = next;
    pose.style.setProperty('--lift', `${-7 * progress}%`);
    exhibit.style.setProperty('--panel-lift', `${-18 * progress}px`);
    exhibit.style.setProperty('--panel-scale', String(1 - .35 * progress));
    schedule();
  }

  function resize() {
    // A câmera usa o tamanho de layout, antes da escala visual da rolagem.
    const layout = getComputedStyle(pose);
    const width = parseFloat(layout.width);
    const height = parseFloat(layout.height);
    if (!width || !height) return;
    coverHeight = Math.max(1, cover.offsetHeight);
    view.resize?.(width, height);
    scrollPose();
    schedule();
  }

  function syncPlayback() {
    cancelAnimationFrame(frame);
    frame = 0;
    previous = null;
    const label = automatic ? 'Pausar rotação automática' : 'Iniciar rotação automática';
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
    toggle.classList.toggle('paused', !automatic);
    schedule();
  }

  controls.addEventListener('click', (event) => {
    const button = event.target.closest('[data-robot]');
    if (!button) return;
    if (button === toggle) {
      automatic = !automatic;
      syncPlayback();
    } else {
      targetAngle += button.dataset.robot === 'left' ? -Math.PI / 4 : Math.PI / 4;
      schedule();
    }
  });

  // O gesto horizontal gira o modelo. A rolagem vertical continua nativa.
  pose.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX };
    pose.setPointerCapture(event.pointerId);
  });
  pose.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    targetAngle += (event.clientX - drag.x) * .012;
    angle = targetAngle;
    drag.x = event.clientX;
    schedule();
  });
  pose.addEventListener('lostpointercapture', () => {
    drag = null;
    previous = null;
    schedule();
  });

  exhibit.addEventListener('click', (event) => {
    if (controls.contains(event.target)) return;
    if (event.pointerType === 'touch' || window.matchMedia('(hover: none)').matches) {
      exhibit.classList.toggle('controls-open');
    }
  });
  document.addEventListener('pointerdown', (event) => {
    if (!exhibit.contains(event.target)) exhibit.classList.remove('controls-open');
  });

  const sizes = new ResizeObserver(resize);
  sizes.observe(cover);
  sizes.observe(pose);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) exhibit.classList.remove('controls-open');
    syncPlayback();
  }).observe(exhibit);
  window.addEventListener('scroll', scrollPose, { passive: true });
  document.addEventListener('visibilitychange', syncPlayback);
  reduced.addEventListener('change', () => {
    automatic = !reduced.matches;
    scrollPose();
    syncPlayback();
  });
  canvas.addEventListener('webglcontextlost', () => {
    available = false;
    canvas.classList.remove('ready');
    controls.hidden = touchHint.hidden = true;
    syncPlayback();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    available = true;
    canvas.classList.add('ready');
    controls.hidden = touchHint.hidden = false;
    resize();
    syncPlayback();
  });
  controls.hidden = touchHint.hidden = false;
  resize();
  syncPlayback();
}

animarEntradas();
montarJacare().catch((error) => console.warn('Exibindo a imagem do jacaré.', error));
