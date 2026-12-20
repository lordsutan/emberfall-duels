// Emberfall Duels table rendering: DOM cards with CSS motion. Every card
// shows cost, element glyph + colour, power and rules text at a glance.

import { ELEMENTS } from './cards.js';
import { MAX_HEALTH } from './duel.js';
import { wardenIntent } from './warden-ai.js';

const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};

function healthBar(duelist) {
  const wrap = el('div', 'healthbar');
  const fill = el('div', 'healthfill');
  fill.style.width = `${Math.max(0, (duelist.health / MAX_HEALTH) * 100)}%`;
  wrap.append(fill);
  const label = el('span', 'healthlabel', `♥ ${duelist.health} / ${MAX_HEALTH}`);
  wrap.append(label);
  return wrap;
}

function energyPips(duelist) {
  const wrap = el('div', 'pips');
  for (let i = 0; i < duelist.maxEnergy; i++) {
    wrap.append(el('span', `pip${i < duelist.energy ? ' lit' : ''}`, '✦'));
  }
  return wrap;
}

function duelistPanel(state, side) {
  const d = state[side];
  const panel = el('section', `duelist ${side}${state.turn === side && state.phase === 'play' ? ' active' : ''}`);
  const portrait = el('div', `portrait ${side}`, side === 'foe' ? '♜' : '♞');
  const info = el('div', 'duelist-info');
  info.append(el('h2', 'duelist-name', d.name));
  info.append(el('p', 'duelist-title', d.title));
  info.append(healthBar(d));
  const stats = el('div', 'duelist-stats');
  stats.append(el('span', 'stat shield', `🛡 Shield ${d.shield}`));
  stats.append(el('span', 'stat deck', `🂠 Deck ${d.deck.length}`));
  if (d.weaken > 0) stats.append(el('span', 'stat weaken', `▼ Weakened −${d.weaken}`));
  if (d.lastElement) {
    const e = ELEMENTS[d.lastElement];
    const tag = el('span', 'stat element-tag', `${e.glyph} Last: ${e.name}`);
    tag.style.color = e.colour;
    stats.append(tag);
  }
  info.append(stats);
  info.append(energyPips(d));
  panel.append(portrait, info);
  if (side === 'foe' && state.phase === 'play') {
    const intent = wardenIntent(state);
    panel.append(el('div', 'intent', `Intent: ${intent.label}`));
  }
  return panel;
}

export function cardNode(card, { playable = false, faceDown = false, onClick = null, index = 0 } = {}) {
  if (faceDown) {
    const back = el('div', 'card facedown');
    back.append(el('div', 'card-back-glyph', '✦'));
    back.style.setProperty('--i', index);
    return back;
  }
  const e = ELEMENTS[card.element];
  const node = el('button', `card element-${card.element}${playable ? ' playable' : ' unplayable'}`);
  node.type = 'button';
  node.style.setProperty('--i', index);
  node.style.setProperty('--element', e.colour);
  node.style.setProperty('--element-deep', e.deep);
  node.dataset.uid = card.uid;
  node.setAttribute('aria-label', `${card.name}, cost ${card.cost}, ${card.text}`);
  const head = el('div', 'card-head');
  head.append(el('span', 'card-cost', String(card.cost)));
  head.append(el('span', 'card-glyph', e.glyph));
  node.append(head);
  node.append(el('div', 'card-name', card.name));
  node.append(el('div', 'card-art', e.glyph));
  node.append(el('div', 'card-power', String(card.power)));
  node.append(el('p', 'card-text', card.text));
  node.append(el('div', 'card-element', e.name));
  if (onClick) node.addEventListener('click', () => onClick(card));
  return node;
}

export function renderTable(stage, state, handlers) {
  stage.replaceChildren();
  const table = el('div', 'table');

  table.append(duelistPanel(state, 'foe'));

  const foeHand = el('div', 'hand foe-hand');
  state.foe.hand.forEach((card, i) => foeHand.append(cardNode(card, { faceDown: true, index: i })));
  table.append(foeHand);

  const middle = el('div', 'middle');
  const banner = el('div', 'banner');
  banner.append(el('span', 'round-label', `Round ${state.round}`));
  banner.append(el('span', 'turn-label',
    state.phase !== 'play' ? '' : state.turn === 'player' ? 'Your turn — play cards, then End Turn (E)' : 'Ash Warden is playing…'));
  if (state.resonance) banner.append(el('span', 'resonance-label', '✦ RESONANCE +3 ✦'));
  middle.append(banner);

  if (state.lastPlayed) {
    const played = el('div', 'last-played');
    played.append(el('span', 'last-played-label', state.lastPlayed.side === 'player' ? 'You played' : 'Warden played'));
    played.append(cardNode(state.lastPlayed.card, { playable: true }));
    middle.append(played);
  }

  const log = el('div', 'log');
  for (const line of state.log.slice(-4)) log.append(el('p', 'log-line', line));
  middle.append(log);

  const controls = el('div', 'controls');
  const endBtn = el('button', 'end-turn', 'End Turn ⏎');
  endBtn.type = 'button';
  endBtn.disabled = !(state.phase === 'play' && state.turn === 'player');
  endBtn.addEventListener('click', handlers.onEndTurn);
  controls.append(endBtn);
  const hint = el('span', 'hint', 'Keys 1–7 play a card · E ends turn · R restarts');
  controls.append(hint);
  middle.append(controls);
  table.append(middle);

  const playerHand = el('div', 'hand player-hand');
  state.player.hand.forEach((card, i) => {
    const playable = state.phase === 'play' && state.turn === 'player' && state.player.energy >= card.cost;
    playerHand.append(cardNode(card, { playable, index: i, onClick: handlers.onPlayCard }));
  });
  table.append(playerHand);
  table.append(duelistPanel(state, 'player'));

  stage.append(table);
}

export function renderTitle(stage, handlers) {
  stage.replaceChildren();
  const screen = el('div', 'screen title-screen');
  screen.append(el('div', 'title-glyphs', '▲ ● ◆ ■'));
  screen.append(el('h1', 'game-title', 'EMBERFALL'));
  screen.append(el('h2', 'game-subtitle', 'D U E L S'));
  screen.append(el('p', 'title-tagline', 'A card duel of four elements against the Ash Warden.'));
  const rules = el('div', 'title-rules');
  rules.append(el('p', null, '♥ Reduce the Warden to 0 health before he does the same to you.'));
  rules.append(el('p', null, '✦ Spend energy to play strikes, guards, mends and surges.'));
  rules.append(el('p', null, '▲ Ember beats Thorn ◆ · Thorn beats Stone ■ · Stone beats Wave ● · Wave beats Ember'));
  rules.append(el('p', null, 'Play an element that beats the Warden’s last card for RESONANCE +3 damage.'));
  screen.append(rules);
  const start = el('button', 'big-button', 'Begin the Duel');
  start.type = 'button';
  start.addEventListener('click', handlers.onStart);
  screen.append(start);
  screen.append(el('p', 'title-keys', 'Mouse or keys 1–7 to play cards · E end turn · R restart'));
  stage.append(screen);
}

export function renderEnd(stage, state, handlers) {
  stage.replaceChildren();
  const won = state.phase === 'won';
  const screen = el('div', `screen end-screen ${won ? 'won' : 'lost'}`);
  screen.append(el('div', 'end-glyph', won ? '♞' : '♜'));
  screen.append(el('h1', 'end-title', won ? 'VICTORY' : 'DEFEAT'));
  screen.append(el('p', 'end-text', won
    ? 'The Ash Warden’s cinders scatter. Emberfall is yours.'
    : 'Your embers fade beneath the Warden’s cold hearth.'));
  const score = el('div', 'end-score');
  score.append(el('span', null, `Rounds: ${state.round}`));
  score.append(el('span', null, `Your health: ♥ ${state.player.health}`));
  score.append(el('span', null, `Warden health: ♥ ${state.foe.health}`));
  screen.append(score);
  const again = el('button', 'big-button', 'Duel Again (R)');
  again.type = 'button';
  again.addEventListener('click', handlers.onRestart);
  screen.append(again);
  stage.append(screen);
}
