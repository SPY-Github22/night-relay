"use strict";

(() => {
  const levels = charts.map(optics.prepare);
  const storageKey = 'night-relay.progress.v1';
  const byId = (id) => document.getElementById(id);
  const chart = new SeaChart(byId('chart-board'));
  const nav = byId('chart-nav');
  const dialog = byId('help-dialog');
  const primary = byId('primary-action');
  const objective = byId('objective');
  const announcement = byId('announcement');
  const sound = byId('sound');

  function load() {
    try {
      return JSON.parse(localStorage.getItem(storageKey)) ?? {};
    } catch {
      return {};
    }
  }

  const saved = load();
  const best = levels.map((_, index) => {
    const score = saved.best?.[index];
    return Number.isInteger(score) && score > 0 ? score : null;
  });
  const attempts = levels.map((level) => ({ orientations: [...level.initial], history: [] }));
  let selected = Number.isInteger(saved.selected) && levels[saved.selected] ? saved.selected : 0;
  let soundEnabled = saved.sound === true;
  let result;
  let hint;
  let audio;

  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ selected, best, sound: soundEnabled }));
    } catch {
      // The game remains playable when storage is unavailable.
    }
  }

  function play(notes) {
    if (!soundEnabled || !window.AudioContext) return;
    try {
      audio ??= new AudioContext();
      if (audio.state === 'suspended') void audio.resume().catch(() => {});
      const start = audio.currentTime;
      notes.forEach((frequency, index) => {
        const tone = audio.createOscillator();
        const gain = audio.createGain();
        const time = start + index * 0.085;
        tone.type = 'sine';
        tone.frequency.value = frequency;
        gain.gain.setValueAtTime(0.001, time);
        gain.gain.exponentialRampToValueAtTime(0.085, time + 0.024);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.28);
        tone.connect(gain).connect(audio.destination);
        tone.start(time);
        tone.stop(time + 0.29);
      });
    } catch {
      // Audio is optional and can be unavailable in embedded browsers.
    }
  }

  const navigation = levels.map((level, index) => {
    const button = document.createElement('button');
    button.className = 'level-button';
    button.type = 'button';
    const number = document.createElement('span');
    number.textContent = index + 1;
    const mark = document.createElement('span');
    mark.className = 'cleared-mark';
    mark.setAttribute('aria-hidden', 'true');
    mark.textContent = '✓';
    button.append(number, mark);
    button.addEventListener('click', () => select(index));
    nav.append(button);
    return { button, mark, level };
  });

  function render(announce = true) {
    const level = levels[selected];
    const { orientations, history } = attempts[selected];
    result = optics.trace(level, orientations);

    if (result.won && (best[selected] === null || history.length < best[selected])) {
      best[selected] = history.length;
      save();
    }

    const cleared = best.filter((score) => score !== null).length;
    const next = levels.findIndex((_, index) => index > selected && best[index] === null);
    const remaining = next < 0 ? best.indexOf(null) : next;

    byId('chart-number').textContent = String(selected + 1).padStart(2, '0');
    byId('chart-title').textContent = level.name;
    byId('progress').textContent = `${cleared} / ${levels.length} cleared`;
    byId('lit').firstChild.textContent = result.lit.size;
    byId('lit').lastElementChild.textContent = ` / ${level.buoys.length}`;
    byId('turns').textContent = history.length;
    byId('undo').disabled = history.length === 0;
    byId('reset').disabled = history.length === 0;
    byId('par').textContent = best[selected] === null ? `Fewest turns: ${level.par}` : `Best: ${best[selected]} · Target: ${level.par}`;

    objective.parentElement.dataset.won = result.won;
    objective.textContent = result.won ? (cleared === levels.length ? 'All charts cleared' : 'Safe harbor') : 'Light the way';
    byId('status-label').textContent = result.won ? 'Chart cleared' : 'Signal active';
    const instructions = byId('instructions');
    if (result.won) {
      instructions.textContent = cleared === levels.length
        ? 'Every harbor is lit. Revisit any chart to improve your best score.'
        : `All ${level.buoys.length} ${level.buoys.length === 1 ? 'buoy lit' : 'buoys lit'} in ${history.length} ${history.length === 1 ? 'turn' : 'turns'}.`;
    } else {
      instructions.textContent = result.end === 'harbor'
        ? 'The beam reached the harbor. Route it through the remaining buoys first.'
        : 'Turn the mirrors to light every buoy, then guide the beam into the harbor.';
    }

    primary.lastChild.textContent = result.won
      ? (remaining === -1 ? ' Replay this chart' : ' Next chart')
      : ' Show a hint';
    primary.firstElementChild.textContent = result.won ? (remaining === -1 ? '↻' : '→') : '✦';
    primary.dataset.next = remaining;
    byId('hint').hidden = hint === undefined;
    byId('hint').textContent = hint === undefined ? '' : `Turn mirror ${optics.coordinate(level, level.mirrors[hint])}.`;

    navigation.forEach(({ button, mark, level: entry }, index) => {
      button.setAttribute('aria-current', String(index === selected));
      button.setAttribute('aria-label', `Chart ${index + 1}, ${entry.name}${best[index] === null ? '' : ', cleared'}`);
      mark.hidden = best[index] === null;
    });

    chart.update(orientations, result, hint);
    if (announce) {
      const end = {
        edge: 'The beam runs out to sea.',
        blocked: 'The beam is blocked.',
        loop: 'The beam is circling.',
        harbor: 'The beam reached the harbor.',
      };
      announcement.textContent = result.won
        ? `${level.name} cleared in ${history.length} turns.`
        : `${result.lit.size} of ${level.buoys.length} buoys lit. ${end[result.end]}`;
    }
  }

  function select(index) {
    selected = index;
    hint = undefined;
    chart.show(levels[selected], rotate);
    render(false);
    chart.redraw();
    announcement.textContent = `Chart ${index + 1}, ${levels[index].name}.`;
    save();
  }

  function rotate(mirror) {
    const { orientations, history } = attempts[selected];
    const previous = result;
    orientations[mirror] = 1 - orientations[mirror];
    history.push(mirror);
    hint = undefined;
    render();
    if (result.won) play([392, 494, 587, 784]);
    else if (result.lit.size > previous.lit.size) play([440, 659]);
    else play([330]);
  }

  function reset() {
    attempts[selected] = { orientations: [...levels[selected].initial], history: [] };
    hint = undefined;
    render();
  }

  function renderSound() {
    sound.setAttribute('aria-pressed', String(soundEnabled));
    byId('sound-label').textContent = soundEnabled ? 'Sound on' : 'Sound off';
  }

  byId('undo').addEventListener('click', () => {
    const { orientations, history } = attempts[selected];
    if (!history.length) return;
    const mirror = history.pop();
    orientations[mirror] = 1 - orientations[mirror];
    hint = undefined;
    render();
    if (!history.length) chart.buttons[mirror].focus({ preventScroll: true });
  });

  byId('reset').addEventListener('click', () => {
    reset();
    chart.buttons[0]?.focus({ preventScroll: true });
  });

  primary.addEventListener('click', () => {
    if (result.won) {
      const next = Number(primary.dataset.next);
      if (next === -1) reset();
      else select(next);
      return;
    }

    const route = optics.findRoute(levels[selected], attempts[selected].orientations);
    hint = route?.changes[0];
    render(false);
    announcement.textContent = byId('hint').textContent;
    if (hint !== undefined && primary.matches(':focus-visible')) chart.buttons[hint].focus({ preventScroll: true });
  });

  byId('help').addEventListener('click', () => dialog.showModal());
  sound.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    renderSound();
    save();
    play([440, 587]);
  });

  for (const level of levels) level.par = optics.findRoute(level, level.initial).turns;
  renderSound();
  select(selected);
})();
