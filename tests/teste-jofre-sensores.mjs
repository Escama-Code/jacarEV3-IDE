import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ler = (caminho) => readFileSync(new URL(caminho, import.meta.url), 'utf8');
const html = ler('../public/sandbox.html');
const scripts = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g), ([, js]) => js);
const scriptSim = scripts.find((js) => js.includes('class SimEV3'));
const scriptPlayback = html.match(/const Playback = \(\(\) => \{[\s\S]*?\n\}\)\(\);/)?.[0];
assert.ok(scriptSim && scriptPlayback, 'simulador e reprodução usados na página');

const noop = () => {};
const elementos = new Map();
const quadrosPendentes = new Map();
let proximoQuadro = 0, agora = 0, linhasCriadas = 0;
const arcos = [];
const pincel = new Proxy({}, { get: (_, nome) => nome === 'arc' ? (...args) => arcos.push(args) : noop });
const ambiente = vm.createContext({
  window: {}, document: {}, App: {}, performance: { now: () => agora },
  requestAnimationFrame(fn) {
    const id = ++proximoQuadro;
    quadrosPendentes.set(id, fn);
    return id;
  },
  cancelAnimationFrame: (id) => quadrosPendentes.delete(id),
  setInterval: noop, Option: class {},
  MonitorRobo: { atualizar: noop },
  JacarMonitorRobo: { estadoEm: noop, estadoAoVivo: noop },
  $(id) {
    if (!elementos.has(id)) elementos.set(id, {
      dataset: {}, style: {}, rows: [], add: noop, setAttribute: noop,
      querySelector: () => ({}), getContext: () => pincel,
      set innerHTML(_) { this.rows.length = 0; },
      insertRow() { const linha = {}; this.rows.push(linha); linhasCriadas++; return linha; },
      deleteRow(i) { this.rows.splice(i, 1); },
    });
    return elementos.get(id);
  },
});
vm.runInContext(ler('../src/js/cenarios.js'), ambiente);
const cenarios = ambiente.window.Cenarios;
cenarios.obterTapete = () => ({});
cenarios.lerArea = () => [250, 250, 250];
cenarios.atualizarTapete = noop;
vm.runInContext(ler('../src/js/raioXSensores.js'), ambiente);
vm.runInContext(scriptSim, ambiente);
vm.runInContext(scriptPlayback, ambiente);
const { SimEV3, Playback } = vm.runInContext('({ SimEV3, Playback })', ambiente);

function lerSensor(sim, porta, modo, resposta = true) {
  const bytes = sim.processar(new Uint8Array([
    13, 0, 1, 0, resposta ? 0 : 0x80, resposta ? 4 : 0, 0,
    0x99, 29, 0, porta - 1, 0, modo, 1, 0x60,
  ]));
  if (!resposta) return bytes;
  assert.equal(bytes.length, 4, 'a resposta contém apenas o número do sensor');
  return new DataView(bytes.buffer).getFloat32(0, true);
}

const pantanal = cenarios.lista.pantanalEcologico;
Playback.escolher(pantanal.id);
const sim = ambiente.App.sim = new SimEV3(pantanal.id);
assert.equal(pantanal.caixas.length, 5);

const caixa = pantanal.caixas[0];
sim.x = caixa.x - 27; sim.y = caixa.y + caixa.h / 2; sim.th = 0;
assert.equal(lerSensor(sim, 4, 0), 20, 'ultrassom mede a partir da frente do robô');
for (const porta of ['B', 'C']) Object.assign(sim.motores[porta], { v: 30, modo: 'continuo' });
sim.avancar(2);
assert.ok(sim.x > caixa.x - 8 && sim.x <= caixa.x - 7, 'a caixa bloqueia o deslocamento');

const { colisoresAmbientacao, ambientacao3d } = pantanal;
const troncos = colisoresAmbientacao.filter(({ tipo }) => tipo === 'arvoreSeca' || tipo === 'arvoreVerde');
const secas = ambientacao3d.filter(({ tipo }) => tipo === 'arvoreSeca');
const verdes = ambientacao3d.filter(({ tipo }) => tipo === 'arvoreVerde');
assert.equal(secas.length, 26);
assert.equal(verdes.length, 33);
assert.equal(troncos.length, secas.length + verdes.length);
for (const { x, y, escala = 1, tipo } of [...secas, ...verdes]) {
  const tronco = troncos.find((t) => t.x === x && t.y === y);
  assert.equal(tronco?.raio, escala * (tipo === 'arvoreSeca' ? 2 : 2.1));
  assert.ok(sim._colideAmbientacao(x, y, 0), 'a base física bloqueia o chassi');
}

function aproximar({ x, y }, th, lateral) {
  const c = Math.cos(th), s = Math.sin(th);
  sim.reset();
  sim.x = x - 25 * c - lateral * s;
  sim.y = y - 25 * s + lateral * c;
  sim.th = th;
  for (const porta of ['B', 'C']) Object.assign(sim.motores[porta], { v: 30, modo: 'continuo' });
  sim.avancar(3);
  return (x - sim.x) * c + (y - sim.y) * s;
}

const curva = troncos.find(({ x, y }) => x === 237 && y === 154);
const frente = aproximar(curva, 0, 0);
assert.ok(frente > 12.5 && frente < 12.7, 'a frente do modelo para antes do tronco');
assert.ok(aproximar(curva, 0, 8.9) > 0, 'a roda esquerda para antes de cruzar o tronco');
assert.ok(aproximar(curva, Math.PI / 4, 8.5) > 0, 'a abordagem diagonal respeita a roda');
assert.ok(aproximar(curva, 0, 9.6) < 0, 'há passagem livre ao lado do tronco');

const novos = colisoresAmbientacao.filter(({ tipo }) => tipo !== 'arvoreSeca' && tipo !== 'arvoreVerde');
assert.equal(novos.filter(({ tipo }) => tipo === 'rochas').length, 9);
const fauna = ['capivara', 'garca', 'tuiuiu', 'araraAzul', 'cervoPantaneiro'];
const animais = ambientacao3d.filter(({ tipo }) => fauna.includes(tipo));
assert.equal(animais.length, 12);
for (const { tipo, x, y } of animais) {
  const volumes = novos.filter((b) => b.tipo === tipo && Math.hypot(b.x - x, b.y - y) < 10);
  assert.ok(volumes.length > 0, `faltou colisão da fauna em (${x}, ${y})`);
  assert.ok(sim._colideAmbientacao(x, y, 0));
}
assert.ok(aproximar({ x: 129, y: 212 }, Math.PI / 2, 0) > 8, 'a pedra interrompe a marcha');
assert.ok(aproximar({ x: 485, y: 285 }, 0, 0) > 8, 'a capivara interrompe a marcha');

const tocos = ambientacao3d.filter(({ tipo }) => tipo === 'tocoQueimado');
assert.equal(tocos.length, 6);
for (const { tipo, x, y, escala } of tocos) {
  const base = colisoresAmbientacao.find((b) => b.tipo === tipo && b.x === x && b.y === y);
  assert.equal(base?.raio, 4.6 * escala);
}
assert.ok(aproximar({ x: 229, y: 107 }, Math.PI / 2, 0) > 14, 'o toco interrompe a marcha');

sim.reset();
sim.x = curva.x + 2; sim.y = curva.y + 9.37; sim.th = 0;
assert.ok(!sim._colide(sim.x, sim.y, sim.th));
Object.assign(sim.motores.B, { v: 30, modo: 'continuo' });
Object.assign(sim.motores.C, { v: -30, modo: 'continuo' });
sim.avancar(0.15);
assert.ok(sim.th < 0.01, 'o giro é interrompido antes de a roda invadir o tronco');
assert.ok(!sim._colide(sim.x, sim.y, sim.th));
sim.th = 0;

ambiente.$('btnSensores').onclick();
for (const alcance of [21, 30]) {
  sim.alcanceAlerta = alcance;
  arcos.length = 0;
  Playback.desenharEstado(sim);
  const [x, y, raio, inicio, fim] = arcos.find(([, , , inicio, fim]) => inicio === -Math.PI / 12 && fim === Math.PI / 12);
  assert.equal(x, sim.x + 7);
  assert.equal(y, sim.y);
  assert.equal(raio, alcance);
  assert.equal(inicio, -Math.PI / 12);
  assert.equal(fim, Math.PI / 12);
}
const feixeNaPose = (x, y, th) => {
  const estado = { ...sim, x, y, th };
  Playback.desenharEstado(estado);
  assert.equal(estado.sensores.alcance, sim.alcanceAlerta);
  return estado.sensores.feixe;
};
assert.equal(feixeNaPose(218, 154, 0), '#ff5757', 'Raio-X reage ao tronco fora da guia');
assert.equal(feixeNaPose(204, 154, 0), '#ffc857', 'Raio-X reage à distância do tronco');
assert.equal(feixeNaPose(218, 154, -Math.PI / 2), '#38d879', 'Raio-X livre fora da direção do obstáculo');
assert.equal(feixeNaPose(229, 88, Math.PI / 2), '#ff5757', 'Raio-X reage ao toco');
assert.equal(feixeNaPose(129, 192, Math.PI / 2), '#ff5757', 'Raio-X reage às pedras');
assert.equal(feixeNaPose(464, 285, 0), '#ff5757', 'Raio-X reage à capivara');
assert.ok(sim.ultrassonico(218, 154, 0) > 35, 'a leitura usada pelo programa preserva a calibração');

ambiente.$('btnSensores').onclick();

Playback.reiniciarRelogioSemaforo();
const replay = new SimEV3(pantanal.id);
replay.avancar(200);
replay.pacotes = Array.from({ length: 1000 }, (_, i) => ({
  t: i / 5, hex: '00', desc: 'EV3',
}));
const $ = ambiente.$;
$('vel').value = 4;
Playback.carregar(replay);
assert.equal(quadrosPendentes.size, 1);
$('btnPlay').onclick();
$('btnPlay').onclick();
assert.equal(quadrosPendentes.size, 1, 'pausar e retomar não duplica o loop');

function executarQuadro(ms) {
  agora += ms;
  const callbacks = [...quadrosPendentes.values()];
  quadrosPendentes.clear();
  for (const fn of callbacks) fn(agora);
}

executarQuadro(1000);
assert.match($('tempoPlayback').textContent, /^4,0 \/ 200,0/);
linhasCriadas = 0;
$('slider').value = 900;
$('slider').oninput();
assert.equal(quadrosPendentes.size, 0, 'arrastar a barra pausa o avanço');
assert.match($('tempoPlayback').textContent, /^180,0 \/ 200,0/);
assert.equal(linhasCriadas, 150, 'o salto atualiza só as últimas linhas visíveis');

Playback.iniciarAoVivo();
assert.ok($('btnPlay').disabled && $('slider').disabled && $('vel').disabled);
ambiente.App.sim = replay;
Playback.desenharEstado(replay);
Playback.carregar(replay);
assert.equal(quadrosPendentes.size, 0, 'encerrar o Teleop mantém o fim da gravação em pausa');
assert.equal($('slider').value, 1000);
assert.ok(!$('btnPlay').disabled && !$('slider').disabled && !$('vel').disabled);

console.log('OK: ultrassom, obstáculos, Raio-X e controles de reprodução');
