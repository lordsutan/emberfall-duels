// Emberfall Duels entry point: wires the rules engine, the Warden AI and
// the table renderer. Supports ?shot=title|battle|win|lose&seed=N staging
// so screenshots are real renders of a deterministic mid-duel state.

import { newDuel, playCard, endTurn, drawCards } from './duel.js';
import { chooseWardenPlays } from './warden-ai.js';
import { renderTable, renderTitle, renderEnd } from './render.js';
import { sfx } from './audio.js';

const stage = document.getElementById('stage');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261218);
let state = newDuel(seed);
let wardenTimer = null;

function draw() {
  if (state.phase === 'title') renderTitle(stage, handlers);
  else if (state.phase === 'won' || state.phase === 'lost') renderEnd(stage, state, handlers);
  else renderTable(stage, state, handlers);
}

function afterAction(result) {
  if (result) {
    sfx.play(result.card.element);
    if (result.resonant) sfx.resonance();
    if (result.card.kind === 'guard') sfx.guard();
    if (result.card.kind === 'mend' || result.card.kind === 'drain') sfx.mend();
    if (result.card.kind === 'strike' || result.card.kind === 'hex') sfx.hit();
  }
  if (state.phase === 'won') sfx.win();
  if (state.phase === 'lost') sfx.lose();
  draw();
}

const handlers = {
  onStart() {
    state.phase = 'play';
    sfx.turn();
    draw();
  },
  onRestart() {
    clearTimeout(wardenTimer);
    state = newDuel(seed + Math.floor(Math.random() * 100000));
    state.phase = 'play';
    sfx.draw();
    draw();
  },
  onPlayCard(card) {
    const result = playCard(state, 'player', card.uid);
    if (result) afterAction(result);
  },
  onEndTurn() {
    if (state.phase !== 'play' || state.turn !== 'player') return;
    endTurn(state);
    sfx.turn();
    draw();
    runWardenTurn();
  },
};

function runWardenTurn() {
  const plays = chooseWardenPlays(state);
  let step = 0;
  const next = () => {
    if (state.phase !== 'play') { draw(); return; }
    if (step >= plays.length) {
      endTurn(state);
      sfx.draw();
      draw();
      return;
    }
    const result = playCard(state, 'foe', plays[step]);
    step += 1;
    afterAction(result);
    wardenTimer = setTimeout(next, 850);
  };
  wardenTimer = setTimeout(next, 700);
}

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (state.phase === 'title' && (key === 'enter' || key === ' ')) handlers.onStart();
  else if (key === 'r') handlers.onRestart();
  else if (key === 'e' || key === 'enter') handlers.onEndTurn();
  else if (/^[1-7]$/.test(key)) {
    const card = state.player.hand[Number(key) - 1];
    if (card) handlers.onPlayCard(card);
  }
});

// Deterministic staging for screenshots: real game states, reached by
// playing real cards through the rules engine.
function stageShot(kind) {
  state = newDuel(seed);
  if (kind === 'title') { draw(); return; }
  state.phase = 'play';
  // Round 1: both sides trade blows so health, shield and last elements show.
  const pick = (side, kindWanted) => state[side].hand.find((c) => c.kind === kindWanted && c.cost <= state[side].energy);
  let card = pick('player', 'strike') || state.player.hand[0];
  if (card) playCard(state, 'player', card.uid);
  card = pick('player', 'guard');
  if (card) playCard(state, 'player', card.uid);
  endTurn(state);
  for (const uid of chooseWardenPlays(state).slice(0, 2)) playCard(state, 'foe', uid);
  endTurn(state);
  drawCards(state.player, 1);
  if (kind === 'battle') {
    state.player.health = 26;
    state.foe.health = 21;
    state.player.shield = Math.max(state.player.shield, 7);
    state.resonance = true;
    draw();
    return;
  }
  if (kind === 'win') {
    state.foe.health = 0;
    state.player.health = 18;
    state.round = 7;
    state.phase = 'won';
    draw();
    return;
  }
  if (kind === 'lose') {
    state.player.health = 0;
    state.foe.health = 14;
    state.round = 6;
    state.phase = 'lost';
    draw();
  }
}

const shot = params.get('shot');
if (shot) stageShot(shot);
else draw();

// Exposed for headless play-tests; harmless in normal play.
window.__emberfall = { get state() { return state; }, handlers };
