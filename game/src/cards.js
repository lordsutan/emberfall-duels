// Emberfall Duels card catalogue: four elements, each told apart by colour,
// shape glyph and name, never by text alone.

export const ELEMENTS = {
  ember: { name: 'Ember', glyph: '▲', colour: '#ff7a3c', deep: '#8a2c0d', beats: 'thorn' },
  wave: { name: 'Wave', glyph: '●', colour: '#3cb6ff', deep: '#0d4d8a', beats: 'ember' },
  thorn: { name: 'Thorn', glyph: '◆', colour: '#58d977', deep: '#14532a', beats: 'stone' },
  stone: { name: 'Stone', glyph: '■', colour: '#ffc94d', deep: '#7a5200', beats: 'wave' },
};

// kind: strike (damage), guard (shield), mend (heal), surge (energy + draw),
// hex (damage + weaken next attack), drain (damage + heal self).
export const CATALOGUE = [
  { id: 'ember-jab', name: 'Ember Jab', element: 'ember', cost: 1, kind: 'strike', power: 5, text: 'Deal 5 damage.' },
  { id: 'ember-lance', name: 'Ember Lance', element: 'ember', cost: 2, kind: 'strike', power: 9, text: 'Deal 9 damage.' },
  { id: 'ember-nova', name: 'Ember Nova', element: 'ember', cost: 3, kind: 'strike', power: 14, text: 'Deal 14 damage. The table shakes.' },
  { id: 'wave-slap', name: 'Wave Slap', element: 'wave', cost: 1, kind: 'strike', power: 4, text: 'Deal 4 damage. Draw a card.', draw: 1 },
  { id: 'wave-undertow', name: 'Undertow', element: 'wave', cost: 2, kind: 'hex', power: 6, text: 'Deal 6 damage. Enemy next attack −4.' },
  { id: 'wave-mend', name: 'Tide Mend', element: 'wave', cost: 2, kind: 'mend', power: 9, text: 'Restore 9 health.' },
  { id: 'thorn-spikes', name: 'Thorn Spikes', element: 'thorn', cost: 1, kind: 'guard', power: 7, text: 'Gain 7 shield.' },
  { id: 'thorn-lash', name: 'Thorn Lash', element: 'thorn', cost: 2, kind: 'drain', power: 6, text: 'Deal 6 damage. Restore 4 health.', heal: 4 },
  { id: 'thorn-canopy', name: 'Thorn Canopy', element: 'thorn', cost: 3, kind: 'guard', power: 15, text: 'Gain 15 shield.' },
  { id: 'stone-wall', name: 'Stone Wall', element: 'stone', cost: 1, kind: 'guard', power: 6, text: 'Gain 6 shield. Draw a card.', draw: 1 },
  { id: 'stone-crush', name: 'Stone Crush', element: 'stone', cost: 3, kind: 'strike', power: 12, text: 'Deal 12 damage. Gain 4 shield.', shield: 4 },
  { id: 'stone-quake', name: 'Quake Hex', element: 'stone', cost: 2, kind: 'hex', power: 5, text: 'Deal 5 damage. Enemy next attack −5.' },
  { id: 'surge-spark', name: 'Spark Surge', element: 'ember', cost: 0, kind: 'surge', power: 1, text: 'Gain 1 energy. Draw a card.', draw: 1 },
  { id: 'surge-spring', name: 'Spring Surge', element: 'wave', cost: 1, kind: 'surge', power: 2, text: 'Gain 2 energy.' },
  { id: 'thorn-seed', name: 'Seed of Return', element: 'thorn', cost: 1, kind: 'mend', power: 5, text: 'Restore 5 health. Draw a card.', draw: 1 },
  { id: 'stone-heart', name: 'Stone Heart', element: 'stone', cost: 2, kind: 'mend', power: 7, text: 'Restore 7 health. Gain 5 shield.', shield: 5 },
];

export function buildDeck(rng) {
  const deck = [];
  for (const card of CATALOGUE) {
    deck.push({ ...card, uid: `${card.id}-a` });
    deck.push({ ...card, uid: `${card.id}-b` });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function elementAdvantage(attackerElement, defenderElement) {
  return ELEMENTS[attackerElement].beats === defenderElement;
}
