const objetivos = {
  'editou-codigo': 'Completar o código inicial',
  'usou-led': 'Acender o LED',
  'chamou-led': 'Usar o comando do LED',
  'usou-garra': 'Acionar a garra',
  'mencionou-a': 'Usar o motor A',
  'leu-us': 'Ler o ultrassônico',
  'usou-motores': 'Usar os motores',
  'chegou-perto': 'Aproximar-se do alvo',
  'tres-portas': 'Usar as três portas dos sensores',
  'motor-a': 'Usar o motor A',
  andou: 'Cumprir a distância mínima',
  bip: 'Apitar',
  dist: 'Cumprir a distância mínima',
  garra: 'Acionar a garra',
  giro_api: 'Usar o comando de giro exato',
  led: 'Acender o LED',
  leu: 'Ler os sensores',
  moveu: 'Mover o robô',
  ordem: 'Usar os comandos na ordem pedida',
  parou: 'Parar o robô',
  pegou: 'Pegar a vítima',
  porta4: 'Usar o sensor da porta 4',
  reset: 'Zerar o giroscópio',
  sensor: 'Ler o sensor',
  sinalizou: 'Sinalizar com o LED',
  us: 'Ler o ultrassônico',
  zona: 'Chegar à região marcada',
};

export function rotuloObjetivo(id) {
  return Object.hasOwn(objetivos, id) ? objetivos[id] : id;
}
