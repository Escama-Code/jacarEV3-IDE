# Auditoria didática — Jornada de Jofre v5.2 (correções de interface e sensores)

## Fase 1 — Correção técnica da Jornada de Jofre

A revisão partiu do commit `309a66d861c2ab2099aa1c6cf380bb598292bba2`, confirmado na `main` do GitHub com `git ls-remote origin refs/heads/main`. O catálogo de exemplos indica `pantanalEcologico` e a largada `lagoa_seca`. A escolha do exemplo carrega o programa e oferece o mapa sugerido. A escolha do mapa monta o tapete que alimenta a arena 2D, a textura 3D e a amostragem do sensor de cor.

A leitura de classificação usa o modo 2, conforme o
[protocolo da biblioteca de referência](https://github.com/Escama-Code/jacarEV3/blob/1ea1d20e1549237916cd182edbf7c2722c7c84c8/src/jacarev3/protocolo.py).

- `public/sandbox.html` contém o simulador e a reprodução usados pelo Laboratório Livre. O simulador decodifica os pacotes enviados pela biblioteca Python, amostra o tapete para responder aos sensores, trata as colisões e registra poses em quadros. O aviso de queimada era calculado pela proximidade da ilustração porque a reprodução ignorava `gatilhoSensor`. A página agora registra o instante da leitura válida e usa esse evento na exibição.
- `public/missao.html` embute outro simulador e usa `src/js/cenarios.js` para carregar os mapas das missões. O Jofre chega pelo catálogo do Laboratório Livre. As cópias `src/js/sim.js` e `src/js/core/sim.js` foram consultadas e ficam fora desse percurso.
- `tests/teste-jofre-sensores.mjs` executa os blocos usados pela página em Node.js com amostras de cor controladas. Este relatório atualiza a descrição do gatilho, da calibração e dos testes disponíveis.

## O que a IDE realmente executa?
No Laboratório Livre, o botão **Executar programa** lê o texto atual do editor (`App.editor.getValue()`).
O código Python é compilado e executado no Pyodide, com a biblioteca `jacarev3` instalada via PyPI.
O método de comunicação com um EV3 físico é temporariamente substituído por uma
**ponte de simulação**, que interpreta os bytes das instruções enviados pela biblioteca e
responde com as leituras virtuais. Portanto, você realmente controla o programa e os motores
simulados, mas as leituras não são medidas de sensores físicos.

O controle da arena 2D/3D é reconstruído da execução, não de uma animação predeterminada.

## Por que o tempo diminui quando eu altero código?
- **300 s**: teto de segurança selecionado na interface, não obrigação de esperar 300 s.
- **Término do programa**: se sair do loop, detectar a chegada ou parar por erro, a
  duração final será menor. Se o robô movimentar-se mais rápido ou fizer menos manobras,
  também poderá completar antes.
- **Relógio virtual**: `time.sleep` avança tempo simulado; leituras e comandos também
  gastam uma pequena latência virtual por pacote. Isso permite que o script seja executado
  rapidamente no navegador, e o percurso seja reproduzido depois.
- **Velocidade 2x/4x**: altera apenas o ritmo de reprodução, não o tempo que o código levou
  em segundos simulados.
- **Não há velocidade ou tempo fixos ocultos para obrigar a missão a terminar**.

## Como o aviso da queimada passou a funcionar?
O ponto ilustrativo do incêndio fica em torno de `(110,67)`.
A faixa vermelha que o sensor realmente lê fica perto de `(88..97,61..75)`.
Anteriormente o aviso só aparecia quando o **centro do robô** se aproximava
do ponto da ilustração, mesmo que o sensor de cor já tivesse identificado vermelho.
Em uma leitura de classificação de cor do programa, o simulador usa a mesma amostra RGB
para conferir a cor 5 e a refletância de até 35. A posição amostrada pelo sensor precisa
estar no raio do `gatilhoSensor` em torno da faixa. O primeiro disparo de cada execução
é registrado no relógio virtual. A aba Educação ambiental mostra a dica por até 13 s simulados,
ou até o próximo ponto educativo na reprodução. Ao voltar para antes da leitura, o aviso desaparece.
O código Python continua recebendo apenas o valor numérico do sensor. A faixa vermelha
representa simbolicamente o risco de incêndio.

Os outros avisos continuam baseados na passagem do robô pela região educativa.

## Como ajustar a distância de desvio?
No programa `src/exemplos/desafios/jofre-pantanal.py`, altere:

```python
DISTANCIA_ALERTA = 21  # centímetros, leitura do ultrassônico
DISTANCIA_SEGURANCA = 12  # distância mínima tolerada durante uma manobra
```

A detecção é feita **por `robo.ler_sensor(4, p.MODO_ULTRASSONICO_CM)`**.
Não depende do nome do obstáculo nem da posição armazenada no mapa.
Um valor maior provoca o desvio mais cedo; um valor menor aproxima o robô do
obstáculo e pode aumentar o risco de colisão. No EV3 físico, considere o tamanho
da base, ângulo do sensor, velocidade, desaceleração e folga do percurso.

Não reduza `DISTANCIA_SEGURANCA` só para “passar” nos testes: ela serve para
interromper manobras quando algo está perto demais.

O commit `f24bdd8` reduziu o alerta de 27 para 21 cm no programa, mas a auditoria v5.2
registrou 18 cm e citou uma simulação aproximada. No simulador usado no navegador,
o robô tem raio de 7 cm. O ultrassônico parte da frente desse círculo e usa sete raios
num cone de ±15°, até 255 cm, considerando as caixas e as bordas da arena.
Os 21 cm iniciam o desvio durante o seguimento da linha e os 12 cm interrompem
o avanço nas manobras que verificam obstáculos. A diferença nominal é de 9 cm.

| Limiar testado | Resultado no Edge com Pyodide e largada `lagoa_seca` |
| --- | --- |
| 21 cm, versão do repositório | Saiu da lagoa, leu a faixa vermelha, retomou a linha, fez três contornos, fez a pausa simbólica da rodovia e identificou o azul do refúgio em 183,5 s simulados. As leituras de alerta foram 20,8, 20,6 e 15,8 cm. |
| 18 cm, alterado apenas no editor | Leu a faixa e retomou a linha. Durante o primeiro contorno, a busca pela guia terminou sem encontrá-la e o programa fez uma parada segura em 76,1 s simulados. |

Os quadros gravados dos dois ensaios foram verificados contra o predicado de colisão
do simulador e não registraram sobreposição. No ensaio de 18 cm, a falha observada foi
a retomada da linha. A comparação sustenta manter **21 cm** para o programa e a largada
atuais. Os cinco obstáculos físicos seguem presentes. Três são contornados pelo
programa padrão e os outros dois ficam nas laterais. O mapa, as decorações 3D e
o programa Python permaneceram iguais.

## Como alterar o código sem depender de patches?
1. Escolha **Jofre v5.2** em **Desafios e obstáculos**.
2. Edite diretamente o código Python. Ele é o programa que será executado.
3. Para antecipar ou atrasar a detecção, altere `DISTANCIA_ALERTA`.
4. Para ajustar o seguidor de borda, modifique `VELOCIDADE_LINHA`,
   `VELOCIDADE_BORDA_LENTA` e `LIMIAR_BORDA`. Faça uma alteração por vez.
5. Rode, observe os `print` no terminal e o **Monitor do robô** para conferir a
   distância do ultrassônico e os valores dos sensores de cor.

Quando escolher um exemplo novamente pelo menu, o editor pode ser recarregado
com o código original: salve seus experimentos separadamente.

## Verificações e limitações

- `node tests/teste-jofre-sensores.mjs` passou. Cobre a faixa, as leituras fora das condições
  do gatilho, a ausência de leitura de classificação com resposta, a dica da lagoa,
  a exibição ao vivo, a navegação temporal, a expiração, o ultrassônico, a colisão
  e a dica e o semáforo da Cidade Educativa. O Tapete Urbano Infantil segue registrado.
- Em servidor local, o Edge 157 em modo headless executou `public/sandbox.html`. No Canvas
  real, a amostra da faixa retornou cor 5 e refletância 25,96. A leitura de refletância
  isolada e a aproximação da ilustração não ativaram o aviso. A interface mostrou
  a dica após a leitura de cor, ocultou-a ao retroceder e restaurou-a ao avançar.
  O mesmo navegador executou o programa do catálogo no Pyodide 0.27.7 com a biblioteca
  instalada do PyPI nos dois limiares.
- A automação temporária do navegador foi executada a partir da raiz do projeto
  com `node "$env:TEMP/jacar-qa/edge.mjs" "$env:TEMP/jacar-qa/fase1.js"`.
- Os testes históricos `teste-jofre-v5.cjs` e `teste-jofre-interacao-v5.cjs` aparecem
  apenas na documentação. A busca `git log --all --oneline -- 'tests/*jofre*'`
  não encontrou versões rastreadas no histórico local anterior à revisão.
- Na suíte existente, `node tests/teste-editor-mapa.mjs` e `node tests/teste-sarena.mjs`
  passaram. Permanecem falhas em `teste-colisao-sarena.mjs` (obstáculo em outro nível),
  `teste-editor-abas.mjs` (seletores antigos), `teste-fisica-inercia.mjs`
  (construtor indisponível para o teste), `teste-sarena-arte.mjs` (rotação de cor)
  e avisos de largadas em `validar-catalogo-exemplos.mjs`. Os arquivos usados por
  esses testes permaneciam iguais à base nesta fase.
- A comparação calibrou apenas a largada padrão e a execução no navegador testado.
  Ficam pendentes variações de largada e testes em EV3 físico. A rodovia usa uma marca
  azul e uma pausa de 3 s para representar a travessia. A faixa vermelha é uma
  representação visual e o sensor de cor mede a luz refletida pelo piso.

## Resumo para a equipe

Jofre mostra o aviso quando o programa lê a faixa vermelha. A linha do tempo
mostra a mesma dica no mesmo ponto da jornada. Com os 21 cm que já estavam no
programa, o robô virtual completou o percurso até o refúgio a partir da lagoa.
