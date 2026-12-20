// The Ash Warden's brain: a readable, counterable opponent. It telegraphs
// its intent (attack / guard / mend) from its health and energy, prefers
// resonant strikes, guards when hurt, and heals when desperate. Because its
// last element stays face-up on the table, the player can plan resonance.

import { elementAdvantage } from './cards.js';

export function wardenIntent(state) {
  const foe = state.foe;
  if (foe.health <= 10) return { label: 'Desperate — will mend or guard', mood: 'mend' };
  if (state.player.shield >= 10) return { label: 'Studying your shield — will hex', mood: 'hex' };
  if (foe.shield === 0 && state.round > 2) return { label: 'Exposed — will raise a guard', mood: 'guard' };
  return { label: 'Gathering cinders — will strike', mood: 'strike' };
}

function scoreCard(state, card) {
  const foe = state.foe;
  const player = state.player;
  let score = card.power;
  if (card.kind === 'strike' || card.kind === 'hex' || card.kind === 'drain') {
    if (player.lastElement && elementAdvantage(card.element, player.lastElement)) score += 6;
    if (card.power + 3 >= player.health + player.shield) score += 40; // lethal
    if (foe.weaken > 0) score -= 3;
  }
  if (card.kind === 'guard') score += foe.health <= 14 ? 8 : 2;
  if (card.kind === 'mend') score += foe.health <= 12 ? 16 : -6;
  if (card.kind === 'surge') score += 3;
  if (card.draw) score += 2;
  score -= card.cost * 0.5;
  return score;
}

export function chooseWardenPlays(state) {
  const foe = state.foe;
  const plays = [];
  let energy = foe.energy;
  const hand = [...foe.hand].sort((a, b) => scoreCard(state, b) - scoreCard(state, a));
  for (const card of hand) {
    if (card.cost <= energy && scoreCard(state, card) > 0) {
      plays.push(card.uid);
      energy -= card.cost;
      if (card.kind === 'surge') energy += card.power;
    }
  }
  return plays;
}
