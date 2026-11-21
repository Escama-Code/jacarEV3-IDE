# Fase 2 — Interface em português brasileiro

A revisão partiu da `main` no commit `309a66d861c2ab2099aa1c6cf380bb598292bba2`,
com a correção da Jornada de Jofre já validada na branch
`codex/jofre-e-interface-pt-br`. Foram revisados a página inicial, as rotas de
entrada, a Campanha e a tela de missão, o Laboratório Livre, a arena 2D/3D, os dois
editores de mapas, o catálogo de exemplos e as mensagens produzidas pela IDE.

## Alterações por fluxo

| Arquivos | Antes | Depois |
| --- | --- | --- |
| `index.html`, `public/index.html`, `campanha/index.html`, `sandbox/index.html` e `obr/index.html` | A entrada do modo livre mostrava “Sandbox”, a telemetria exibia “live” e os redirecionamentos tinham títulos vazios. | A entrada mostra “Laboratório Livre”, a telemetria mostra “ao vivo” e as páginas de entrada têm títulos em português. |
| `public/campanha.html`, `public/missao.html` e `public/sandbox.html` | Títulos, botões e estados dinâmicos usavam “Rank”, “Rodar script”, “Teleop” e “Replay”. A linha do tempo e a velocidade eram controles sem nome acessível. | A interface usa “Classificação”, “Executar programa”, “Controle manual” e “Reprodução”. Os controles têm nomes acessíveis, assim como o editor Python e os botões que fecham resultados. |
| `src/campanha/rotulos.mjs` e `src/campanha/index.mjs` | Identificadores de avaliação como `reset` e `giro_api` apareciam em objetivos e resultados. | A apresentação usa rótulos como “Zerar o giroscópio” e “Usar o comando de giro exato”. Os identificadores continuam nas regras e no armazenamento. |
| `src/campanha/motor.mjs` e `src/campanha/pontuacao.mjs` | Mensagens de avaliação usavam “template” e “rank”. | Os textos se referem ao código inicial e à classificação. Os cálculos, critérios e valores continuam iguais. |
| `public/editor-mapas.html`, `public/editor-mapas-blocos.html`, `src/js/editor/mapaEditor.js`, `mapaModular.js` e `obrCatalogo.js` | A navegação citava “Sandbox”, a paleta usava “Gap” e a prévia 3D citava “scroll para zoom”. | A navegação indica o Laboratório Livre, a paleta usa “Lacuna” e a dica explica como girar a câmera e usar a roda do mouse. |
| `src/css/obr-refresh.css` | No editor por blocos, o texto mais longo fez a navegação avançar para fora da tela estreita. | O cabeçalho mantém os links abaixo do título e permite quebra de linha na navegação. |
| `src/js/arena/sArenaParser.mjs` | A importação citava “tile” na mensagem de erro. | A mensagem explica a falta de ladrilhos com coordenadas válidas. O diagnóstico que cita a propriedade `tiles` continua identificando o campo do arquivo. |
| `src/campanha/dados/campanha.json` e `dados/temas/{codigos-base,competicao,leis-transito,resgate-obr,sensores-obr}.json` | Descrições, falas, dicas e comentários misturavam termos como “array”, “loop”, “reset” e “TODO”. | Os textos descrevem os sensores, repetições e a ação de zerar o giroscópio. Os comentários dos programas iniciais usam “A fazer”. As regras, referências e comandos Python continuam iguais. |
| `src/exemplos/exemplos.json`, `ferramentas/teleop-por-codigo.py`, `obr-nacional/array-linha-verde.py`, `seguidor-linha/topico-circuito.py` e `sensores/leitura-basica.py` | O catálogo e as explicações usavam “teleop” e “array”. | Os textos falam em controle manual e em conjuntos de sensores. As chamadas de biblioteca e seus parâmetros continuam iguais. |

O terminal passou a indicar a preparação do ambiente Python e a instalação da
biblioteca, além de diferenciar a conclusão da execução do fim por limite de
tempo. As exceções continuam com sua mensagem original e o traceback do Python.

## Verificações executadas

- Em servidor HTTP local, o Edge 157 em modo headless com Pyodide 0.27.7 executou
  o fluxo da página inicial → Campanha → primeira missão → Laboratório Livre →
  editores de mapa → Campanha. A missão do LED obteve S, gravou 40 XP e
  desbloqueou a missão seguinte após uma tentativa. O progresso reapareceu ao
  voltar à Campanha.
- A automação temporária do navegador foi executada a partir da raiz do projeto
  com `node "$env:TEMP/jacar-qa/edge.mjs" "$env:TEMP/jacar-qa/fase2.js"`.
- No mesmo navegador, a seleção do Jofre pelo catálogo e pelo botão do mapa
  indicado completou o trajeto em 183,5 s simulados. A dica acompanhou o avanço e
  o retrocesso da linha do tempo. Foram verificados a troca entre 2D e 3D, o ciclo
  e a reinicialização do semáforo na Cidade Educativa, o controle manual com
  teclado, o atalho Ctrl+Enter, o erro `SyntaxError` no terminal e mensagens
  dinâmicas da paleta e da validação no editor por blocos. No editor livre,
  foram verificadas a aba Objetos e a seleção da ferramenta Parede. O Tapete
  Urbano Infantil continuou disponível na lista de cenários.
- A emulação de 390 px mostrou a página inicial, a Campanha, a missão e
  os dois editores de mapas dentro da largura da tela. O ajuste no cabeçalho
  do editor por blocos manteve os links acessíveis nessa largura. No
  Laboratório Livre, o documento continua ocupando 495 px nessa emulação,
  valor medido também na versão de origem.
- O Pyodide compilou 67 programas de exemplo e trechos iniciais e de referência
  da Campanha. A compilação permitiu `await` de nível superior nos exemplos que já
  usam execução assíncrona.
- O Node.js verificou 10 páginas, 24 blocos ou arquivos JavaScript, 7 catálogos
  JSON e a cobertura de 50 objetivos pelos rótulos. A comparação com
  `git show 309a66d:<arquivo>` confirmou os valores de `id`, `href`, `src`,
  `data-*`, `value` e `for` nos documentos. Os JSONs foram comparados após
  retirar os textos de apresentação e os comentários dos programas iniciais.
  Também foram comparados o registro de cenários, o código 3D, os simuladores JS
  auxiliares, o armazenamento da Campanha e o programa do Jofre.
- `node tests/teste-jofre-sensores.mjs`, `node tests/teste-editor-mapa.mjs`,
  `node tests/teste-sarena.mjs` e `git diff --check` passaram. Os outros cinco
  comandos da suíte retornaram os mesmos códigos de saída e falhas da cópia
  extraída com `git archive 309a66d`. A lista está no
  [relatório da Fase 1](AUDITORIA-JOFRE-V5-2-TEMPO-SENSORES-EDUCACAO.md).

## Termos técnicos e limites da verificação

- Python, LEGO EV3, jacarEV3, Pyodide, Monaco, Three.js, GitHub e sBotics são nomes
  de linguagens, bibliotecas ou produtos. LED, XP, USB, Bluetooth, 2D, 3D, HTTP
  e JSON são siglas ou especificações técnicas.
- `if`, `else`, `for`, `while`, `import`, `await`, `True`, `False`,
  `None` e os nomes de métodos são código Python. Ctrl, Enter, Esc, Del e Start
  correspondem aos nomes de teclas ou botões. Os nomes exibidos dos controles
  conectados vêm do dispositivo.
- O menu e os diagnósticos fornecidos pelo Monaco podem aparecer em inglês. A
  versão fixada, 0.52.2, não oferece o pacote pt-BR nos caminhos de localização
  consultados. Os diagnósticos originais do Python, campos do formato .sArena e
  identificadores das APIs continuam disponíveis para localizar falhas.
- A verificação de acessibilidade cobriu nomes dos controles e uso do teclado
  no navegador. Leitores de tela, controles físicos e EV3 físico ficaram
  fora dos ensaios. A execução Python e a troca 2D/3D foram verificadas no Edge.

## Resumo para a equipe

As telas usam os mesmos nomes para o Laboratório Livre, a execução de programas,
o controle manual, a reprodução e a classificação. Os objetivos têm nomes
legíveis, e o histórico de XP, classificação e desbloqueios continua a ser usado
pela Campanha. Os comandos de programação continuam em Python.
