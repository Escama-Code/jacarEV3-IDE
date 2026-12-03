// Alterar o layout preserva as instâncias do editor e do simulador.
const focoSimulacao = (() => {
  const editor = document.getElementById('painel-codigo');
  const arena = document.getElementById('painel-arena');
  const botaoEditor = document.getElementById('alternar-editor');
  const botaoArena = document.getElementById('alternar-arena');
  const aviso = document.getElementById('erro-execucao');

  function mostrar(editorVisivel, arenaVisivel, emExecucao = false) {
    editor.hidden = !editorVisivel;
    arena.hidden = !arenaVisivel;
    document.body.classList.toggle('foco-simulacao', emExecucao);
    botaoEditor.setAttribute('aria-pressed', String(editorVisivel));
    botaoArena.setAttribute('aria-pressed', String(arenaVisivel));
    botaoEditor.title = (editorVisivel ? 'Ocultar editor' : 'Mostrar editor') + ' (Alt+Shift+E)';
    botaoArena.title = (arenaVisivel ? 'Ocultar arena' : 'Mostrar arena') + ' (Alt+Shift+A)';
    if (editorVisivel) aviso.hidden = true;
  }

  // Se o último painel for recolhido, o outro assume seu lugar.
  botaoEditor.addEventListener('click', () => {
    const abrirEditor = editor.hidden;
    mostrar(abrirEditor, !arena.hidden || !abrirEditor);
    if (abrirEditor) editor.scrollIntoView({ block: 'start', behavior: 'instant' });
  });
  botaoArena.addEventListener('click', () => {
    const abrirArena = arena.hidden;
    mostrar(!editor.hidden || !abrirArena, abrirArena);
    if (abrirArena) arena.scrollIntoView({ block: 'start', behavior: 'instant' });
  });

  document.addEventListener('keydown', event => {
    if (!event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey || event.repeat) return;
    const botao = { KeyE: botaoEditor, KeyA: botaoArena }[event.code];
    if (!botao || !botao.getClientRects().length) return;
    event.preventDefault();
    event.stopPropagation();
    botao.click();
    botao.focus({ preventScroll: true });
  }, true);

  return {
    abrir() {
      aviso.hidden = true;
      mostrar(false, true, true);
      botaoEditor.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
    fechar() { mostrar(true, true); },
    indicarErro() { aviso.hidden = !editor.hidden; },
  };
})();
