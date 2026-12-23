"use strict";

const optics = (() => {
  const headings = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const reflections = [[3, 2, 1, 0], [1, 0, 3, 2]];

  function prepare(chart) {
    const tiles = chart.rows.flatMap((row) => [...row]);
    const width = chart.rows[0].length;
    const height = chart.rows.length;
    const mirrors = [];
    const buoys = [];
    const mirrorAt = new Map();

    tiles.forEach((tile, index) => {
      if (tile === '/' || tile === '\\') {
        mirrorAt.set(index, mirrors.length);
        mirrors.push(index);
      } else if (tile === 'B') {
        buoys.push(index);
      }
    });

    return {
      ...chart, width, height, tiles, mirrors, mirrorAt, buoys,
      source: tiles.indexOf('L'),
      harbor: tiles.indexOf('H'),
      initial: mirrors.map((index) => Number(tiles[index] === '\\')),
    };
  }

  function trace(chart, orientations) {
    let x = chart.source % chart.width;
    let y = Math.floor(chart.source / chart.width);
    let heading = chart.heading;
    const path = [[x, y]];
    const lit = new Set();
    const seen = new Set();
    const passedMirrors = [];
    let end = 'edge';

    while (true) {
      const [dx, dy] = headings[heading];
      x += dx;
      y += dy;
      if (x < 0 || x >= chart.width || y < 0 || y >= chart.height) {
        path.push([x - dx * 0.5, y - dy * 0.5]);
        break;
      }

      const index = y * chart.width + x;
      const state = index * 4 + heading;
      path.push([x, y]);
      if (seen.has(state)) {
        end = 'loop';
        break;
      }
      seen.add(state);

      const tile = chart.tiles[index];
      if (tile === '#' || tile === 'H' || tile === 'L') {
        end = tile === 'H' ? 'harbor' : 'blocked';
        break;
      }
      if (tile === 'B') lit.add(index);
      if (chart.mirrorAt.has(index)) {
        const mirror = chart.mirrorAt.get(index);
        if (orientations[mirror] === undefined) return { undecided: mirror };
        heading = reflections[orientations[mirror]][heading];
        passedMirrors.push(mirror);
      }
    }
    return { path, lit, end, passedMirrors, won: end === 'harbor' && lit.size === chart.buoys.length };
  }

  // The beam only ever depends on mirrors it reaches. Branch at the first
  // undecided mirror and stop exploring once a shorter route is known.
  function findRoute(chart, current) {
    const choices = Array(current.length).fill(undefined);
    let best = null;

    function search(turns) {
      if (best && turns >= best.turns) return;
      const result = trace(chart, choices);
      if (result.won) {
        best = {
          turns,
          changes: [...new Set(result.passedMirrors)].filter((mirror) => choices[mirror] !== current[mirror]),
        };
      } else if (result.undecided !== undefined) {
        const mirror = result.undecided;
        choices[mirror] = current[mirror];
        search(turns);
        choices[mirror] = 1 - current[mirror];
        search(turns + 1);
        choices[mirror] = undefined;
      }
    }

    search(0);
    return best;
  }

  function coordinate(chart, index) {
    return String.fromCharCode(65 + index % chart.width) + (Math.floor(index / chart.width) + 1);
  }

  return { prepare, trace, findRoute, coordinate };
})();
