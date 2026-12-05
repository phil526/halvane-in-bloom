// HALVANE IN BLOOM - places, mess, mending jobs, keepsakes, decorations and the story lines.
// Scene units = the background painting's pixels (1318 x 743). x,y = where the thing touches the ground.
'use strict';
const SCENE_W = 1318, SCENE_H = 743;

// what each kind of mess needs and gives
const MESS = {
  leaves:   { taps: 1, gives: { petal: 2, seed: 1 }, s: 0.42, snd: 'rustle', bits: ['#e0782f', '#c4532a', '#f1a83a'] },
  weeds:    { taps: 1, gives: { petal: 2, seed: 2 }, s: 0.42, snd: 'rustle', bits: ['#9cb13c', '#e9c53b', '#6f8f33'] },
  vine_s:   { taps: 2, gives: { petal: 2, wood: 1 }, s: 0.44, snd: 'rustle', bits: ['#9cb13c', '#7a5a3c', '#b6c64a'] },
  vine_b:   { taps: 3, gives: { petal: 3, wood: 2 }, s: 0.5, snd: 'rustle', bits: ['#9cb13c', '#7a5a3c', '#a46ab0'] },
  sticks:   { taps: 2, gives: { wood: 2 }, s: 0.4, snd: 'thunk', bits: ['#a8724a', '#7a5a3c'] },
  deadbush: { taps: 2, gives: { wood: 1, petal: 1 }, s: 0.42, snd: 'thunk', bits: ['#a8724a', '#e0782f'] },
  rubble:   { taps: 2, gives: { stone: 2 }, s: 0.4, snd: 'thunk', bits: ['#d9b6a8', '#a6898a'] },
  crate:    { taps: 2, gives: { wood: 2, seed: 1 }, s: 0.4, snd: 'thunk', bits: ['#c0844f', '#efd27a'] },
  barrel:   { taps: 2, gives: { wood: 2 }, s: 0.4, snd: 'thunk', bits: ['#c0844f', '#7d4f33'] },
  junk:     { taps: 3, gives: { wood: 1, stone: 1, seed: 2 }, s: 0.42, snd: 'thunk', bits: ['#b07a4a', '#9a9aa6', '#d8b27a'] },
  boulder:  { taps: 1, helper: 'badger', gives: { stone: 4 }, s: 0.45, snd: 'thunk', bits: ['#d9b6a8', '#8fae45'] },
  log:      { taps: 1, helper: 'beavers', gives: { wood: 4 }, s: 0.46, snd: 'thunk', bits: ['#a8724a', '#8fae45'] },
};
const RES_NAMES = { petal: 'petals', seed: 'seeds', wood: 'wood', stone: 'stone' };

// the three squares of the Old Gate. m = mess [kind, x, y, extra], f = mending jobs, bloom = flowers once it is done
const SQUARES = [
  {
    id: 'gate1', name: 'The Gate Garden', bg: 'bg_gate1', start: [450, 725], fog: [660, 120, 230, 150],
    intro: [['gran', "This is the Gate Garden, love. Tap the mess to tidy it away. Little Hazel will sniff out anything hidden."]],
    tasks: [
      { t: 'Tidy the Gate Garden', k: 'clear' },
      { t: "Find Barnaby's home", k: 'find', id: 'burrow' },
      { t: 'Mend the fountain', k: 'fix', id: 'fountain' },
    ],
    m: [
      ['leaves', 690, 405], ['leaves', 610, 640, { keep: 'teacup' }], ['weeds', 200, 325], ['weeds', 290, 560], ['weeds', 1075, 565, { keep: 'thimble' }],
      ['vine_s', 430, 305], ['vine_s', 875, 300], ['sticks', 470, 470], ['rubble', 820, 470], ['crate', 150, 470],
      ['barrel', 1210, 470], ['deadbush', 975, 335], ['junk', 1235, 640, { id: 'burrow', friend: 'badger' }], ['boulder', 760, 690, { keep: 'marble' }],
    ],
    f: [{ id: 'fountain', b: 'fountain_b', a: 'fountain_f', x: 1100, y: 430, s: 1.15, cost: { wood: 2, stone: 3 }, under: true }],
    bloom: [[200, 330, 3], [295, 560, 4], [1080, 565, 4], [470, 470, 1], [880, 470, 1], [560, 330, 1], [810, 330, 1]],
  },
  {
    id: 'gate2', name: 'The Watchtower Yard', bg: 'bg_gate2', start: [640, 725], fog: [660, 120, 230, 150],
    intro: [['gran', "The Watchtower Yard! The beaver twins used to live by that trough. Big logs are their job, so keep an eye out for them."]],
    tasks: [
      { t: 'Tidy the Watchtower Yard', k: 'clear' },
      { t: 'Mend the well and the trough', k: 'fix', id: 'well,trough' },
      { t: 'Fill the planters with flowers', k: 'fix', id: 'box1,box2' },
    ],
    m: [
      ['vine_b', 160, 430, { id: 'lodge', friend: 'beavers' }], ['leaves', 420, 470], ['leaves', 610, 330, { keep: 'spinningtop' }], ['weeds', 470, 330], ['weeds', 840, 290],
      ['sticks', 800, 560], ['rubble', 420, 640], ['rubble', 905, 430], ['vine_s', 1235, 520], ['crate', 1010, 300],
      ['barrel', 330, 560], ['junk', 1140, 610, { keep: 'locket' }], ['log', 640, 560], ['boulder', 840, 680], ['deadbush', 580, 245, { keep: 'feather' }],
    ],
    f: [
      { id: 'well', b: 'well_b', a: 'well_f', x: 1065, y: 520, s: 0.95, cost: { wood: 3, stone: 1 }, under: true },
      { id: 'trough', b: 'trough_b', a: 'trough_f', x: 150, y: 445, s: 0.75, cost: { stone: 3 }, under: true },
      { id: 'box1', b: 'box_b', a: 'box_f', x: 160, y: 610, s: 0.75, cost: { wood: 1, seed: 2 }, under: true },
      { id: 'box2', b: 'box_b', a: 'box_f', x: 1215, y: 375, s: 0.72, cost: { wood: 1, seed: 2 }, under: true },
    ],
    bloom: [[300, 420, 2], [520, 520, 1], [900, 360, 2], [980, 650, 1], [1250, 480, 2]],
  },
  {
    id: 'gate3', name: 'The Lantern Steps', bg: 'bg_gate3', start: [640, 725], fog: [690, 90, 210, 140],
    intro: [['gran', "Last square of the Old Gate! Mend the bench and the bird bath, and Old Sage says the ducklings will come home."]],
    tasks: [
      { t: 'Tidy the Lantern Steps', k: 'clear' },
      { t: 'Mend the bench, bird bath and signpost', k: 'fix', id: 'bench,birdbath,sign' },
      { t: 'Mend the flower cart', k: 'fix', id: 'cart' },
    ],
    m: [
      ['vine_b', 690, 478, { keep: 'brooch' }], ['leaves', 500, 520], ['leaves', 900, 560], ['weeds', 310, 360], ['weeds', 1130, 470],
      ['vine_s', 240, 520, { id: 'nest', friend: 'ducklings' }], ['sticks', 720, 575], ['rubble', 1000, 380], ['crate', 400, 300], ['barrel', 940, 300],
      ['junk', 1200, 640, { keep: 'key' }], ['deadbush', 820, 660], ['log', 470, 670], ['boulder', 1040, 690, { keep: 'pocketwatch' }],
    ],
    f: [
      { id: 'bench', b: 'bench_b', a: 'bench_f', x: 1190, y: 395, s: 0.85, cost: { wood: 3 }, under: true },
      { id: 'birdbath', b: 'birdbath_b', a: 'birdbath_f', x: 205, y: 370, s: 0.75, cost: { stone: 2 }, under: true },
      { id: 'sign', b: 'sign_b', a: 'sign_f', x: 400, y: 420, s: 0.55, cost: { wood: 2 } },
      { id: 'cart', b: 'cart_b', a: 'cart_f', x: 690, y: 450, s: 0.7, cost: { wood: 2, seed: 3 } },
    ],
    bloom: [[330, 360, 1], [520, 330, 1], [870, 330, 1], [1100, 520, 2], [300, 640, 1], [800, 520, 1]],
  },
];

// keepsakes for the album (3 hidden in each square)
const KEEPSAKES = {
  teacup: "Gran's old teacup", thimble: 'A silver thimble', marble: 'A blue glass marble',
  spinningtop: 'A painted spinning top', locket: 'A heart locket', feather: 'A blue-green feather',
  brooch: 'A flower brooch', key: 'A tiny brass key', pocketwatch: 'A pocket watch',
};
const KEEP_ORDER = ['teacup', 'thimble', 'marble', 'spinningtop', 'locket', 'feather', 'brooch', 'key', 'pocketwatch'];

// animal friends: who they are and what they do
const FRIENDS = {
  hazel: { name: 'Hazel the dormouse', line: 'Hazel rides in your satchel. Tap the acorn button and she sniffs out hidden keepsakes.' },
  badger: { name: 'Barnaby the badger', line: 'Barnaby is strong! Tap a big boulder and he will lift it away for you.' },
  beavers: { name: 'Fig and Pudding', line: 'The beaver twins love logs. Tap a fallen log and they carry it off together.' },
  ducklings: { name: 'The ducklings', line: 'The ducklings are home! They will paddle in your garden pond.' },
  rabbit: { name: 'Clover the rabbit', line: 'Clover helps in the garden. She waters everything you plant.' },
};

// decorations for Gran's garden: [sprite, name, cost]
const DECOR = [
  ['dec_flowerbed', 'Flower bed', { seed: 3 }], ['dec_lantern', 'Lantern', { wood: 1, stone: 1 }], ['dec_fence', 'Little fence', { wood: 2 }],
  ['dec_pot', 'Flower pot', { seed: 2, stone: 1 }], ['dec_bench', 'Garden bench', { wood: 3 }], ['dec_birdhouse', 'Bird house', { wood: 2 }],
  ['dec_birdbath', 'Bird bath', { stone: 3 }], ['dec_appletree', 'Apple tree', { seed: 4, wood: 1 }], ['dec_arch', 'Rose arch', { wood: 3, seed: 2 }],
  ['dec_beehive', 'Beehive', { wood: 2, seed: 1 }], ['dec_veg', 'Vegetable patch', { seed: 4 }], ['dec_swing', 'Tree swing', { wood: 4 }],
];

const STORY = {
  start: [
    ['gran', 'Rowan, love! Come and sit with me a moment.'],
    ['gran', 'The old city of Halvane has been asleep under the forest for ever so long. Nobody looked after it, so it simply nodded off.'],
    ['gran', 'But I think a little kindness could wake it up. Will you help? Start at the Old Gate, just down the lane.'],
    ['rowan', "I'll do it, Gran! Come on, Hazel."],
  ],
  gate1done: [['gran', 'Listen to that fountain! And Barnaby has moved into our garden. Spend your seeds and wood here to make it lovely.']],
  gate2done: [['gran', 'Fig and Pudding are building us a fence already. The Watchtower Yard looks like new!']],
  gate3done: [['gran', 'The whole Old Gate is blooming! The fog is lifting from the Market Lane... but that is a job for another day.'], ['rowan', 'Next time, the Market!']],
};
if (typeof module !== 'undefined') module.exports = { SQUARES, MESS, DECOR };
