"use strict";

class SeaChart {
  constructor(board) {
    this.board = board;
    this.sea = board.querySelector('#sea');
    this.beam = board.querySelector('#beam');
    this.markers = board.querySelector('#markers');
    this.targets = board.querySelector('#targets');
    this.motion = matchMedia('(prefers-reduced-motion: reduce)');
    this.motion.addEventListener('change', () => this.paintBeam());
    this.resizeObserver = new ResizeObserver(() => this.redraw());
    this.resizeObserver.observe(board);
  }

  show(chart, rotate) {
    this.chart = chart;
    this.buttons = chart.mirrors.map((index, mirror) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'mirror-button';
      button.addEventListener('click', () => rotate(mirror));
      return button;
    });
    this.targets.replaceChildren(...this.buttons);
  }

  update(orientations, result, hint) {
    this.orientations = orientations;
    this.result = result;
    this.buttons.forEach((button, mirror) => {
      const cell = optics.coordinate(this.chart, this.chart.mirrors[mirror]);
      const tilt = orientations[mirror] ? 'upper left to lower right' : 'lower left to upper right';
      button.setAttribute('aria-label', `Mirror ${cell}, ${tilt}${mirror === hint ? ', hinted' : ''}`);
      button.classList.toggle('hinted', mirror === hint);
    });
    this.paintMarkers();
    this.paintBeam();
  }

  point(x, y) {
    return [this.insetX + (x + 0.5) * this.stepX, this.insetY + (y + 0.5) * this.stepY];
  }

  cell(index) {
    return this.point(index % this.chart.width, Math.floor(index / this.chart.width));
  }

  redraw() {
    if (!this.chart) return;
    const { clientWidth: width, clientHeight: height } = this.board;
    if (!width || !height) return;
    this.width = width;
    this.height = height;
    this.insetX = width < 530 ? 19 : 36;
    this.insetY = width < 530 ? 17 : 28;
    this.stepX = (width - this.insetX * 2) / this.chart.width;
    this.stepY = (height - this.insetY * 2) / this.chart.height;
    this.size = Math.min(this.stepX, this.stepY);
    const ratio = Math.min(devicePixelRatio || 1, 2);

    for (const canvas of [this.sea, this.beam, this.markers]) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      canvas.getContext('2d').setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    this.buttons.forEach((button, mirror) => {
      const [x, y] = this.cell(this.chart.mirrors[mirror]);
      const size = Math.min(48, this.size * 0.94);
      Object.assign(button.style, { left: `${x}px`, top: `${y}px`, width: `${size}px`, height: `${size}px` });
    });

    this.paintSea();
    this.paintMarkers();
    this.paintBeam();
  }

  paintSea() {
    const ctx = this.sea.getContext('2d');
    const { width, height, insetX, insetY, stepX, stepY, chart } = this;
    const surface = ctx.createLinearGradient(0, 0, width, height);
    surface.addColorStop(0, '#1c3c42');
    surface.addColorStop(0.55, '#122e36');
    surface.addColorStop(1, '#12272f');
    ctx.fillStyle = surface;
    ctx.fillRect(0, 0, width, height);

    let seed = 1729;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    for (let i = 0; i < width * height / 76; i++) {
      ctx.fillStyle = i % 4 ? '#b3d8ca0b' : '#020d1450';
      ctx.fillRect(random() * width, random() * height, 1, 1);
    }

    for (let i = -2; i < 12; i++) {
      ctx.beginPath();
      ctx.strokeStyle = i % 3 === 0 ? '#a5d2c018' : '#a5d2c00e';
      for (let n = 0; n <= 84; n++) {
        const t = n / 84;
        const y = (i + 0.4) * height / 9 + Math.sin(t * 8.6 + i * 0.37) * height * 0.075
          + Math.cos(t * 17.3 + i * 0.61) * height * 0.028 + t * height * 0.32;
        if (n === 0) ctx.moveTo(0, y);
        else ctx.lineTo(t * width, y);
      }
      ctx.stroke();
    }

    ctx.strokeStyle = '#8ebdb92c';
    ctx.setLineDash([2, 5]);
    ctx.beginPath();
    for (let x = 1; x < chart.width; x++) {
      ctx.moveTo(insetX + x * stepX, insetY);
      ctx.lineTo(insetX + x * stepX, height - insetY);
    }
    for (let y = 1; y < chart.height; y++) {
      ctx.moveTo(insetX, insetY + y * stepY);
      ctx.lineTo(width - insetX, insetY + y * stepY);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#8ebdb946';
    ctx.strokeRect(insetX, insetY, width - insetX * 2, height - insetY * 2);

    ctx.fillStyle = '#a5c0b9';
    ctx.font = `500 ${width < 530 ? 8 : 10}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let x = 0; x < chart.width; x++) {
      ctx.fillText(String.fromCharCode(65 + x), this.point(x, 0)[0], insetY / 2);
    }
    for (let y = 0; y < chart.height; y++) {
      ctx.fillText(String(y + 1), insetX / 2, this.point(0, y)[1]);
    }

    chart.tiles.forEach((tile, index) => {
      const [x, y] = this.cell(index);
      if (tile === '#') this.paintReef(ctx, x, y, random);
      if (tile === '.') {
        ctx.fillStyle = '#95c2bd46';
        ctx.fillRect(x - 1, y - 1, 2, 2);
      }
    });
  }

  paintReef(ctx, x, y, random) {
    ctx.save();
    ctx.translate(x, y);
    const shape = Array.from({ length: 18 }, () => 0.76 + random() * 0.24);
    const size = this.size;

    function contour(radius) {
      ctx.beginPath();
      shape.forEach((scale, i) => {
        const angle = i * 2 * Math.PI / shape.length;
        const px = Math.cos(angle) * scale * radius;
        const py = Math.sin(angle) * scale * radius * 0.7;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
    }

    for (const radius of [0.56, 0.47, 0.38]) {
      contour(size * radius);
      ctx.fillStyle = '#75a4950c';
      ctx.strokeStyle = '#93bcb033';
      ctx.fill();
      ctx.stroke();
    }
    contour(size * 0.28);
    ctx.fillStyle = '#67817a';
    ctx.strokeStyle = '#89a399';
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-size * 0.22, size * 0.07);
    ctx.lineTo(-size * 0.09, -size * 0.04);
    ctx.lineTo(size * 0.03, size * 0.065);
    ctx.lineTo(size * 0.12, -size * 0.07);
    ctx.lineTo(size * 0.22, size * 0.015);
    ctx.strokeStyle = '#ccd2ad66';
    ctx.stroke();
    ctx.restore();
  }

  paintMarkers() {
    if (!this.size || !this.result) return;
    const ctx = this.markers.getContext('2d');
    ctx.clearRect(0, 0, this.width, this.height);

    const onPath = new Set(this.result.passedMirrors);
    const radius = Math.min(18, this.size * 0.27);
    const unit = radius / 16;
    this.chart.tiles.forEach((tile, index) => {
      if (!'LBH/\\'.includes(tile)) return;
      ctx.save();
      ctx.translate(...this.cell(index));
      ctx.scale(unit, unit);
      ctx.lineWidth = 1.25;
      if (tile === 'L') this.paintSource(ctx);
      if (tile === 'B') this.paintBuoy(ctx, this.result.lit.has(index));
      if (tile === 'H') this.paintHarbor(ctx, this.result.end === 'harbor');
      if (this.chart.mirrorAt.has(index)) {
        const mirror = this.chart.mirrorAt.get(index);
        this.paintMirror(ctx, this.orientations[mirror], onPath.has(mirror));
      }
      ctx.restore();
    });
  }

  ring(ctx, radius, fill, stroke) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  paintSource(ctx) {
    this.ring(ctx, 20, '#f3cd8314', '#f3cd8350');
    this.ring(ctx, 15, '#402f22', '#f3cd83');
    ctx.fillStyle = '#ffda8d';
    ctx.beginPath();
    for (const [x, y] of [[-5, 8], [-3, -2], [-6, -2], [0, -8], [6, -2], [3, -2], [5, 8]]) {
      ctx.lineTo(x, y);
    }
    ctx.fill();
    ctx.fillStyle = '#402f22';
    ctx.fillRect(-1.3, 0, 2.6, 3.5);
  }

  paintBuoy(ctx, lit) {
    this.ring(ctx, 13, lit ? '#654a28' : '#122c32', lit ? '#ecc57e' : '#719c98');
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = lit ? '#ffe8a5' : '#467171';
    ctx.strokeStyle = lit ? '#ffe8a5' : '#afd0bc';
    ctx.fillRect(-4, -4, 8, 8);
    ctx.strokeRect(-4, -4, 8, 8);
  }

  paintHarbor(ctx, reached) {
    ctx.setLineDash([2, 3]);
    this.ring(ctx, 19, '#18353c', reached ? '#ffde93' : '#9dc6b8');
    ctx.setLineDash([]);
    this.ring(ctx, 13, reached ? '#71512c' : '#22414a', reached ? '#ffde93' : '#82b0a9');
    ctx.strokeStyle = reached ? '#ffedba' : '#bbd9c3';
    ctx.beginPath();
    ctx.moveTo(-5, -5);
    ctx.lineTo(-5, 5);
    ctx.lineTo(5, 5);
    ctx.lineTo(5, -5);
    ctx.stroke();
    this.ring(ctx, 1.7, reached ? '#ffedba' : '#bbd9c3', null);
  }

  paintMirror(ctx, orientation, active) {
    this.ring(ctx, 16, active ? '#493d29' : '#173137', active ? '#f6cb7e' : '#80a9a5');
    this.ring(ctx, 12, null, active ? '#f6cb7e35' : '#80a9a53b');
    ctx.rotate(orientation ? Math.PI / 4 : -Math.PI / 4);
    ctx.fillStyle = active ? '#ffe5ab' : '#b0ded6';
    ctx.fillRect(-12, -1.5, 24, 3);
    ctx.fillStyle = active ? '#ad7943' : '#4b8584';
    ctx.fillRect(-11, 1.5, 22, 1.4);
  }

  paintBeam() {
    cancelAnimationFrame(this.frame);
    if (!this.size || !this.result) return;
    const ctx = this.beam.getContext('2d');
    const points = this.result.path.map(([x, y]) => this.point(x, y));
    const path = new Path2D();
    let [x, y] = points[0];
    path.moveTo(x, y);
    const distances = [0];
    for (const [nextX, nextY] of points.slice(1)) {
      path.lineTo(nextX, nextY);
      distances.push(distances.at(-1) + Math.hypot(nextX - x, nextY - y));
      x = nextX;
      y = nextY;
    }

    const render = (time) => {
      ctx.clearRect(0, 0, this.width, this.height);
      ctx.lineJoin = 'round';
      for (const [width, color] of [[20, '#ffb2530e'], [10, '#ffbe6027'], [4, '#ffc66e8c'], [1.5, '#ffe4a6']]) {
        ctx.lineWidth = width;
        ctx.strokeStyle = color;
        ctx.stroke(path);
      }

      if (!this.motion.matches) {
        const distance = (time * 0.07) % distances.at(-1);
        const index = distances.findIndex((length) => length > distance);
        if (index > 0) {
          const [startX, startY] = points[index - 1];
          const [endX, endY] = points[index];
          const t = (distance - distances[index - 1]) / (distances[index] - distances[index - 1]);
          ctx.save();
          ctx.translate(startX + (endX - startX) * t, startY + (endY - startY) * t);
          this.ring(ctx, 5, '#ffdf9255', null);
          this.ring(ctx, 2.3, '#fff2cc', null);
          ctx.restore();
        }
        this.frame = requestAnimationFrame(render);
      }
    };

    render(0);
  }
}
