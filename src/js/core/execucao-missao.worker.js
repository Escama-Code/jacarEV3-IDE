/* global importScripts, loadPyodide, SimEV3, CENARIOS */
const PYODIDE_URL = 'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/';
importScripts('../cenarios.js', '../raioXSensores.js', './sim-missao.js', PYODIDE_URL + 'pyodide.js');

let executar;
let sim;
let ultimaPublicacao;

function publicarEstado(forcar = false) {
  const agora = performance.now();
  if (!forcar && agora - ultimaPublicacao < 33) return;
  ultimaPublicacao = agora;
  const { t, x, y, th, motores: m, led } = sim;
  let ledAlpha = 1;
  if (led.endsWith('PISCA')) ledAlpha = Math.floor(t * 2) % 2 ? 0.15 : 1;
  if (led.endsWith('PULSA')) ledAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 3));
  postMessage({ tipo: 'estado', estado: {
    t, x, y, th, led, ledAlpha, bip: false,
    encA: m.A.enc, encB: m.B.enc, encC: m.C.enc, encD: m.D.enc,
    motorB: m.B.v, motorC: m.C.v,
  } });
}

globalThis.ev3Ponte = {
  enviar(b) { const resposta = sim.processar(b); publicarEstado(); return resposta; },
  avancar(dt) { sim.avancar(dt); publicarEstado(); },
  agora() { return sim.agora(); },
};

self.onmessage = async ({ data }) => {
  try {
    if (data.tipo === 'iniciar') {
      const py = await loadPyodide({ indexURL: PYODIDE_URL });
      py.setStdout({ batched: (texto) => postMessage({ tipo: 'out', texto }) });
      py.setStderr({ batched: (texto) => postMessage({ tipo: 'err', texto }) });
      await py.loadPackage('micropip');
      await py.pyimport('micropip').install(data.versao ? 'jacarev3==' + data.versao : 'jacarev3');
      py.runPython(data.ponte);
      executar = py.globals.get('executar');
      py.runPython(data.api);
      const descrever = py.globals.get('descrever_api');
      const descricao = descrever();
      descrever.destroy();
      postMessage({ tipo: 'pronto', descricao, cenarios: Object.keys(CENARIOS) });
      return;
    }
    sim = new SimEV3(data.cenario, { inicio: data.inicio });
    ultimaPublicacao = -Infinity;
    publicarEstado(true);
    const resultado = executar(data.codigo, data.limite);
    const fim = resultado !== 'erro' ? sim.concluirComandos() : null;
    publicarEstado(true);
    const { tapete, cen, ...historico } = sim;
    postMessage({ tipo: 'fim', resultado, fim, historico });
  } catch (erro) {
    postMessage({ tipo: 'falha', texto: erro.message || String(erro) });
  } finally {
    sim = null;
  }
};
