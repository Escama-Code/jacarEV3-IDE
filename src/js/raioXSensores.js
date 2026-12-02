// Medidas em centímetros, compartilhadas com os sensores virtuais.
const RaioXSensores = (() => {
  const frenteCor = 5.5, frenteUltrassom = 7, abertura = Math.PI / 12;
  const cores = ['#647067', '#151817', '#4c9bff', '#40d975', '#ffe050', '#ff5757', '#fff', '#9f6339'];

  function medir({ x, y, th }, cor, distancia, alcance = distancia) {
    const c = Math.cos(th), s = Math.sin(th);
    return {
      th, abertura, distancia, alcance,
      x: x + frenteUltrassom * c, y: y + frenteUltrassom * s,
      corX: x + frenteCor * c, corY: y + frenteCor * s,
      cor: cores[cor] || cores[0],
      feixe: distancia < 15 ? '#ff5757' : distancia < 35 ? '#ffc857' : '#38d879',
    };
  }

  function desenhar2D(g, sensor) {
    if (!sensor) return;
    g.save();
    g.fillStyle = g.strokeStyle = sensor.feixe;
    g.beginPath(); g.moveTo(sensor.x, sensor.y);
    g.arc(sensor.x, sensor.y, sensor.alcance, sensor.th - sensor.abertura, sensor.th + sensor.abertura);
    g.closePath();
    g.globalAlpha = 0.25; g.fill();
    g.globalAlpha = 0.85; g.lineWidth = 0.35; g.stroke();
    g.fillStyle = sensor.cor; g.strokeStyle = '#fff'; g.lineWidth = 0.5;
    g.shadowColor = sensor.cor; g.shadowBlur = 8;
    g.beginPath(); g.arc(sensor.corX, sensor.corY, 1.25, 0, 2 * Math.PI); g.fill(); g.stroke();
    g.restore();
  }

  return { frenteCor, frenteUltrassom, abertura, cores, medir, desenhar2D };
})();
