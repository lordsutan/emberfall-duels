// Emberfall Duels rules engine: pure state transitions, no DOM.
// A duelist has health, shield, energy, a hand and a deck. Each turn the
// active duelist refills energy (growing by one every two rounds, capped),
// draws, and plays any cards they can afford. Elemental resonance: playing
// a card whose element beats the element of the last card the opponent
// played deals +3 damage, so reading the opponent's colours matters.

import { buildDeck, elementAdvantage } from './cards.js';

export const MAX_HEALTH = 34;
export const HAND_LIMIT = 7;

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeDuelist(name, title, rng) {
  return {
    name, title,
    health: MAX_HEALTH, shield: 0, energy: 0, maxEnergy: 3,
    deck: buildDeck(rng), hand: [], discard: [],
    weaken: 0, lastElement: null,
  };
}

export function newDuel(seed) {
  const rng = makeRng(seed);
  const state = {
    rng,
    round: 1,
    turn: 'player',
    phase: 'title', // title | play | won | lost
    player: makeDuelist('You', 'Emberfall Challenger', rng),
    foe: makeDuelist('Ash Warden', 'Keeper of the Cold Hearth', rng),
    log: ['The Ash Warden shuffles a deck of cold cinders.'],
    lastPlayed: null,
    resonance: false,
  };
  drawCards(state.player, 5);
  drawCards(state.foe, 5);
  startTurn(state, state.player);
  return state;
}

export function drawCards(duelist, count) {
  for (let i = 0; i < count; i++) {
    if (duelist.hand.length >= HAND_LIMIT) return;
    if (duelist.deck.length === 0) {
      duelist.deck = duelist.discard.splice(0);
      for (let k = duelist.deck.length - 1; k > 0; k--) {
        const j = Math.floor(Math.random() * (k + 1));
        [duelist.deck[k], duelist.deck[j]] = [duelist.deck[j], duelist.deck[k]];
      }
    }
    const card = duelist.deck.pop();
    if (card) duelist.hand.push(card);
  }
}

export function startTurn(state, duelist) {
  duelist.maxEnergy = Math.min(6, 3 + Math.floor((state.round - 1) / 2));
  duelist.energy = duelist.maxEnergy;
  duelist.shield = Math.floor(duelist.shield / 2);
}

function dealDamage(state, target, amount, sourceName) {
  const blocked = Math.min(target.shield, amount);
  target.shield -= blocked;
  const through = amount - blocked;
  target.health = Math.max(0, target.health - through);
  return { blocked, through, sourceName };
}

export function canPlay(state, side, card) {
  const me = state[side];
  return state.phase === 'play' && state.turn === side && me.energy >= card.cost;
}

export function playCard(state, side, uid) {
  const me = state[side];
  const foe = side === 'player' ? state.foe : state.player;
  const index = me.hand.findIndex((c) => c.uid === uid);
  if (index < 0) return null;
  const card = me.hand[index];
  if (!canPlay(state, side, card)) return null;
  me.hand.splice(index, 1);
  me.discard.push(card);
  me.energy -= card.cost;

  const resonant = foe.lastElement && elementAdvantage(card.element, foe.lastElement)
    && (card.kind === 'strike' || card.kind === 'hex' || card.kind === 'drain');
  state.resonance = Boolean(resonant);
  const bonus = resonant ? 3 : 0;
  const events = [];

  if (card.kind === 'strike' || card.kind === 'hex' || card.kind === 'drain') {
    let damage = card.power + bonus;
    if (me.weaken > 0) {
      damage = Math.max(0, damage - me.weaken);
      events.push(`${me.name === 'You' ? 'Your' : me.name + "'s"} attack is weakened by ${me.weaken}.`);
      me.weaken = 0;
    }
    const hit = dealDamage(state, foe, damage, card.name);
    events.push(`${me.name} plays ${card.name} for ${damage}${resonant ? ' (resonance +3!)' : ''} — ${hit.through} through, ${hit.blocked} blocked.`);
  }
  if (card.kind === 'hex') {
    foe.weaken += card.id === 'stone-quake' ? 5 : 4;
    events.push(`${foe.name === 'You' ? 'Your' : foe.name + "'s"} next attack is weakened.`);
  }
  if (card.kind === 'guard' || card.shield) {
    const gain = (card.kind === 'guard' ? card.power : 0) + (card.shield || 0);
    me.shield += gain;
    events.push(`${me.name} gains ${gain} shield.`);
  }
  if (card.kind === 'mend' || card.heal) {
    const heal = (card.kind === 'mend' ? card.power : 0) + (card.heal || 0);
    me.health = Math.min(MAX_HEALTH, me.health + heal);
    events.push(`${me.name} restores ${heal} health.`);
  }
  if (card.kind === 'surge') {
    me.energy += card.power;
    events.push(`${me.name} surges +${card.power} energy.`);
  }
  if (card.draw) drawCards(me, card.draw);

  me.lastElement = card.element;
  state.lastPlayed = { side, card };
  state.log.push(...events);
  state.log = state.log.slice(-6);
  checkEnd(state);
  return { card, events, resonant: Boolean(resonant) };
}

export function endTurn(state) {
  if (state.phase !== 'play') return;
  if (state.turn === 'player') {
    state.turn = 'foe';
    drawCards(state.foe, 1);
    startTurn(state, state.foe);
    state.log.push('The Ash Warden takes the turn.');
  } else {
    state.turn = 'player';
    state.round += 1;
    drawCards(state.player, 1);
    startTurn(state, state.player);
    state.log.push(`Round ${state.round} — your move.`);
  }
  state.log = state.log.slice(-6);
}

function checkEnd(state) {
  if (state.foe.health <= 0) state.phase = 'won';
  else if (state.player.health <= 0) state.phase = 'lost';
}
