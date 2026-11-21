"""Controle manual pelo código da IDE. Clique em Executar programa.

WASD/setas = andar | Espaço = parar | E = apitar | Q/R = LED | Esc = sair
Controle: analógico ou direcional | B = parar | A = apitar | X/Y = LED | Start = sair

O comando await gamepadPonte.teleop(segundos, velocidade) inicia o controle manual.
"""
from js import gamepadPonte

print("Controle manual por 90 s. Use WASD, as setas ou o controle.")
await gamepadPonte.teleop(90, 45)
print("Controle manual encerrado.")
