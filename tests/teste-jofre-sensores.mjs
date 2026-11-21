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
const pincel = new Proxy({}, { get: () => noop });
const ambiente = vm.createContext({
  window: {}, document: {}, App: {}, performance: { now: () => 0 },
  requestAnimationFrame: noop, setInterval: noop, Option: class {},
  MonitorRobo: { atualizar: noop },
  JacarMonitorRobo: { estadoEm: noop, estadoAoVivo: noop },
  $(id) {
    if (!elementos.has(id)) elementos.set(id, {
      dataset: {}, style: {}, rows: [], add: noop,
      querySelector: () => ({}), getContext: () => pincel, insertRow: () => ({}),
    });
    return elementos.get(id);
  },
});
vm.runInContext(ler('../src/js/cenarios.js'), ambiente);
const cenarios = ambiente.window.Cenarios;
// O teste controla o RGB e usa a classificação e a intensidade reais da IDE.
let amostra = [250, 250, 250];
cenarios.obterTapete = () => ({});
cenarios.lerArea = () => amostra;
cenarios.atualizarTapete = (cen, _, t) => {
  if (cen.estadoSemaforoEm) cen.semaforoEstado = cen.estadoSemaforoEm(t);
};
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

const dica = () => ambiente.$('dicaCidade').hidden ? null : ambiente.$('dicaCidadeTitulo').textContent;
function irPara(valor) {
  const slider = ambiente.$('slider');
  slider.value = valor;
  slider.oninput();
  return dica();
}

const pantanal = cenarios.lista.pantanalEcologico;
Playback.escolher(pantanal.id);
const sim = ambiente.App.sim = new SimEV3(pantanal.id);
assert.equal(pantanal.caixas.length, 5);
assert.match(dica(), /lagoa/);

sim.x = 107; sim.y = 67; sim.th = 0;
sim.avancar(1);
Playback.desenharEstado(sim);
assert.equal(dica(), null, 'aproximar-se da ilustração não aciona o aviso');
amostra = [237, 41, 35];
assert.equal(lerSensor(sim, 1, 2), 5);
assert.equal(sim.dicasSensor.size, 0, 'vermelho fora da região não ativa');

sim.x = 86; sim.y = 68;
amostra = [255, 100, 60];
assert.equal(lerSensor(sim, 3, 2), 5);
amostra = [60, 110, 180];
assert.equal(lerSensor(sim, 3, 2), 2);
amostra = [237, 41, 35];
assert.equal(sim.corEm(sim.x, sim.y, sim.th), 5);
assert.ok(lerSensor(sim, 3, 0) <= 35);
assert.equal(lerSensor(sim, 3, 2, false), null);
assert.equal(sim.dicasSensor.size, 0, 'sem leitura de classificação válida não há aviso');

sim.avancar(1);
const instante = sim.t;
assert.equal(lerSensor(sim, 3, 2), 5);
const queimada = pantanal.pontosEducativos.find((ponto) => ponto.gatilhoSensor);
assert.equal(sim.dicasSensor.get(queimada), instante);
sim.avancar(2);
Playback.desenharEstado(sim);
assert.equal(dica(), queimada.titulo);
Playback.carregar(sim);
assert.match(irPara(400), /lagoa/);
assert.equal(irPara(600), queimada.titulo);
assert.match(irPara(400), /lagoa/);
assert.equal(irPara(600), queimada.titulo);
sim.avancar(14);
assert.equal(irPara(1000), null, 'a dica expira após a janela de exibição');
sim.reset();
assert.equal(sim.dicasSensor.size, 0);

const caixa = pantanal.caixas[0];
sim.x = caixa.x - 27; sim.y = caixa.y + caixa.h / 2; sim.th = 0;
assert.equal(lerSensor(sim, 4, 0), 20, 'ultrassom mede a partir da frente do robô');
for (const porta of ['B', 'C']) Object.assign(sim.motores[porta], { v: 30, modo: 'continuo' });
sim.avancar(2);
assert.ok(sim.x > caixa.x - 8 && sim.x <= caixa.x - 7, 'a caixa bloqueia o deslocamento');

const cidade = cenarios.lista.cidadeEducativa;
Playback.escolher(cidade.id);
const urbano = new SimEV3(cidade.id);
const pontoCidade = cidade.pontosEducativos[0];
urbano.x = pontoCidade.x; urbano.y = pontoCidade.y;
urbano.avancar(cidade.cicloSemaforo[0].duracao + 0.1);
Playback.carregar(urbano);
assert.match(ambiente.$('sinalUrbanoStatus').textContent, /VERMELHO/);
assert.equal(irPara(1000), pontoCidade.titulo);
assert.match(ambiente.$('sinalUrbanoStatus').textContent, /VERDE/);
assert.equal(urbano.dicasSensor.size, 0);
assert.ok(cenarios.lista.tapeteUrbanoInfantil);

console.log('OK: faixa vermelha, exclusões, reprodução, ultrassom, colisão e trânsito');
