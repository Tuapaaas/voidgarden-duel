"use strict";
/* =====================================================================
   VOIDGARDEN — Duel of the Star-Botanists
   A cosmic deckbuilder card duel. You grow living constellation-plants
   on a floating garden-island; the Blight Warden tries to rot it all.
   Systems: Starlight energy · 3 garden plots per side · Bloom/Rite/
   Root/Thorn card types · visible enemy intent · rotating seasons that
   empower families · Pollination combos · ward, wither, frost-stun,
   spore spread · 3 difficulties · 3-rung ladder · synth SFX.
   Fully offline: no network, no external assets, art is inline SVG.
   ===================================================================== */

/* ---------------- seeded RNG (deterministic screenshot states) ------ */
const params = new URLSearchParams(location.search);
const SHOT = params.get("shot") || "";
let rngState = (parseInt(params.get("seed") || "20261218", 10) >>> 0) || 1;
function rnd() { // mulberry32
  rngState = (rngState + 0x6D2B79F5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------------- families & seasons -------------------------------- */
const FAMILIES = {
  verdant: { name: "Verdant", icon: "🌿", c1: "#1d6b38", c2: "#57d977", glow: "#b6ffb0" },
  solar:   { name: "Solar",   icon: "☀️", c1: "#8a4d08", c2: "#ffb340", glow: "#ffe9a3" },
  umbral:  { name: "Umbral",  icon: "🌙", c1: "#3d2170", c2: "#b07fe8", glow: "#e3ccff" },
  frost:   { name: "Frost",   icon: "❄️", c1: "#155e75", c2: "#5fd4e8", glow: "#c9f4ff" },
};
const SEASONS = ["verdant", "solar", "umbral", "frost"];
const seasonOf = (round) => SEASONS[Math.floor((round - 1) / 3) % 4];

/* ---------------- the card pool (28 distinct cards) ----------------- */
/* type: bloom (creature) · rite (spell) · root (relic) · thorn (curse)
   fx keys: dmg heal draw ward energy buffAll wither frost spore
            healAll dmgAll energyNext atkSelf                                */
const CARDS = [
  /* --- Verdant: growth & healing --- */
  { id:"sprout",    name:"Nebula Sprout",      fam:"verdant", type:"bloom", cost:0, atk:1, hp:2, art:"sprout",   text:"A seed that fell from a dying star. It remembers light." },
  { id:"lotus",     name:"Comet Lotus",        fam:"verdant", type:"bloom", cost:1, atk:2, hp:3, art:"lotus",    text:"Blooms only while falling. Strikes every turn." },
  { id:"willow",    name:"Aurora Willow",      fam:"verdant", type:"bloom", cost:2, atk:2, hp:6, art:"willow",   text:"Its curtains of light mend the garden: heal 1 each turn.", fx:{healTick:1} },
  { id:"titan",     name:"Worldtree Sapling",  fam:"verdant", type:"bloom", cost:3, atk:4, hp:7, art:"tree",     text:"Roots in the void, crown in the nebula." },
  { id:"rain",      name:"Photosynthesis Rain",fam:"verdant", type:"rite",  cost:1, art:"rain",     text:"Heal 4. Draw 1 card.", fx:{heal:4, draw:1} },
  { id:"overgrow",  name:"Overgrowth Surge",   fam:"verdant", type:"rite",  cost:2, art:"vines",    text:"All your Blooms gain +2 ATK.", fx:{buffAll:2} },
  { id:"heartwood", name:"Heartwood Reliquary",fam:"verdant", type:"root",  cost:2, art:"relic",    text:"ROOT · Heal 2 at the start of your turn.", fx:{rootHeal:2} },
  { id:"seedvault", name:"Seed Vault of Aeons",fam:"verdant", type:"root",  cost:1, art:"vault",    text:"ROOT · Draw +1 card each turn.", fx:{rootDraw:1} },
  /* --- Solar: fire & starlight --- */
  { id:"ember",     name:"Ember Pixie Bloom",  fam:"solar", type:"bloom", cost:1, atk:3, hp:2, art:"pixie",    text:"Pollen of powdered sunlight. Very flammable opinions." },
  { id:"phoenix",   name:"Phoenix Sunflower",  fam:"solar", type:"bloom", cost:3, atk:5, hp:4, art:"sunflower",text:"Dies in glory, returns in seed." },
  { id:"flare",     name:"Solar Flare Rite",   fam:"solar", type:"rite",  cost:1, art:"flare",    text:"Deal 4 damage to the Warden.", fx:{dmg:4} },
  { id:"supernova", name:"Pocket Supernova",   fam:"solar", type:"rite",  cost:3, art:"nova",     text:"Deal 8 damage to the Warden.", fx:{dmg:8} },
  { id:"dawn",      name:"Second Dawn",        fam:"solar", type:"rite",  cost:0, art:"dawn",     text:"Gain +1 ☀ Starlight this turn.", fx:{energy:1} },
  { id:"corona",    name:"Corona Crown",       fam:"solar", type:"root",  cost:2, art:"crown",    text:"ROOT · +1 ☀ Starlight every turn.", fx:{rootEnergy:1} },
  { id:"emberstorm",name:"Emberstorm",         fam:"solar", type:"rite",  cost:2, art:"storm",    text:"Deal 3 damage to ALL Warden blooms.", fx:{dmgAll:3} },
  /* --- Umbral: spores & wither --- */
  { id:"shroom",    name:"Voidcap Shaman",     fam:"umbral", type:"bloom", cost:1, atk:2, hp:3, art:"shroom",   text:"Whispers to the dark between stars. It whispers back." },
  { id:"orchid",    name:"Eclipse Orchid",     fam:"umbral", type:"bloom", cost:2, atk:3, hp:4, art:"orchid",   text:"Opens only when the sun is gone." },
  { id:"wither",    name:"Withering Hex",      fam:"umbral", type:"thorn", cost:1, art:"hex",      text:"THORN · Warden Withers: 2 damage/turn for 3 turns.", fx:{wither:3} },
  { id:"spores",    name:"Spore Bloom Curse",  fam:"umbral", type:"thorn", cost:2, art:"spores",   text:"THORN · Spores: Warden's blooms take 1/turn, spreads.", fx:{spore:3} },
  { id:"drain",     name:"Umbral Siphon",      fam:"umbral", type:"rite",  cost:2, art:"siphon",   text:"Deal 3 damage. Heal 3.", fx:{dmg:3, heal:3} },
  { id:"nightsoil", name:"Nightsoil Altar",    fam:"umbral", type:"root",  cost:2, art:"altar",    text:"ROOT · When your Bloom dies, deal 2 to the Warden.", fx:{rootThorns:2} },
  { id:"moonpetal", name:"Moonpetal Assassin", fam:"umbral", type:"bloom", cost:2, atk:4, hp:2, art:"assassin", text:"A petal with a grudge and perfect aim." },
  /* --- Frost: ward & stun --- */
  { id:"fern",      name:"Glacier Fern",       fam:"frost", type:"bloom", cost:1, atk:1, hp:5, art:"fern",     text:"Slow, patient, nearly unkillable." },
  { id:"wyrm",      name:"Frostwyrm Vine",     fam:"frost", type:"bloom", cost:3, atk:4, hp:6, art:"wyrm",     text:"A dragon that photosynthesises. Mostly." },
  { id:"aegis",     name:"Aegis of Rime",      fam:"frost", type:"rite",  cost:1, art:"aegis",    text:"Gain 6 Ward (blocks damage).", fx:{ward:6} },
  { id:"freeze",    name:"Deep Freeze",        fam:"frost", type:"thorn", cost:2, art:"freeze",   text:"THORN · Frost-stun the Warden's strongest bloom.", fx:{frost:1} },
  { id:"blizzard",  name:"Blizzard Rite",      fam:"frost", type:"rite",  cost:2, art:"blizzard", text:"Deal 2 to all Warden blooms. Gain 3 Ward.", fx:{dmgAll:2, ward:3} },
  { id:"permafrost",name:"Permafrost Heart",   fam:"frost", type:"root",  cost:2, art:"heart",    text:"ROOT · Gain 2 Ward each turn.", fx:{rootWard:2} },
  { id:"stardew",   name:"Stardew Chalice",    fam:"frost", type:"rite",  cost:0, art:"chalice",  text:"Draw 2 cards.", fx:{draw:2} },
];
const byId = Object.fromEntries(CARDS.map((c) => [c.id, c]));
/* Warden's blight-deck (its own creatures & strikes) */
const WARDEN_CARDS = [
  { id:"w_dreadcap", name:"Dreadcap Horror", fam:"umbral", type:"bloom", atk:3, hp:4, art:"shroom", text:"" },
  { id:"w_rotvine",  name:"Rotvine Lurker",  fam:"verdant",type:"bloom", atk:2, hp:5, art:"vines",  text:"" },
  { id:"w_ashbloom", name:"Ashbloom Wraith", fam:"solar",  type:"bloom", atk:4, hp:3, art:"pixie",  text:"" },
  { id:"w_gravefern",name:"Gravefern Titan", fam:"frost",  type:"bloom", atk:3, hp:7, art:"fern",   text:"" },
  { id:"w_thornmaw", name:"Thornmaw Brute",  fam:"umbral", type:"bloom", atk:5, hp:5, art:"assassin",text:"" },
];

/* ---------------- inline SVG card art (no external assets) ---------- */
function artSVG(art, fam, seedN) {
  const f = FAMILIES[fam] || FAMILIES.verdant;
  const gid = "g" + art + seedN + Math.floor(rnd() * 1e6);
  const stars = Array.from({ length: 16 }, () =>
    `<circle cx="${ri(4, 196)}" cy="${ri(3, 96)}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" fill="#fff" opacity="${(0.35 + rnd() * 0.6).toFixed(2)}"/>`).join("");
  const petals = (cx, cy, r, n, fill, op) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return `<ellipse cx="${(cx + Math.cos(a) * r).toFixed(1)}" cy="${(cy + Math.sin(a) * r * 0.82).toFixed(1)}" rx="${(r * 0.62).toFixed(1)}" ry="${(r * 0.34).toFixed(1)}" fill="${fill}" opacity="${op}" transform="rotate(${(a * 180 / Math.PI).toFixed(0)} ${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r * 0.82).toFixed(1)})"/>`;
  }).join("");
  const M = {
    sprout: `<path d="M100 96 V58" stroke="${f.c2}" stroke-width="5" stroke-linecap="round"/>${petals(100,44,17,5,f.c2,.95)}<circle cx="100" cy="44" r="8" fill="${f.glow}"/>`,
    lotus: `${petals(100,60,30,7,f.c2,.9)}${petals(100,58,17,5,f.glow,.95)}<circle cx="100" cy="56" r="7" fill="#fff"/>`,
    willow: `<path d="M100 98 V40" stroke="#5b4326" stroke-width="9" stroke-linecap="round"/>${[-34,-18,0,18,34].map(x=>`<path d="M${100+x} 34 q ${x/3} 34 ${x/2} 58" stroke="${f.c2}" stroke-width="4" fill="none" opacity=".85" stroke-linecap="round"/>`).join("")}<circle cx="100" cy="28" r="15" fill="${f.c2}" opacity=".8"/>`,
    tree: `<path d="M100 100 V52 M100 66 L76 44 M100 60 L124 40" stroke="#5b4326" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="100" cy="34" r="26" fill="${f.c2}" opacity=".9"/><circle cx="72" cy="48" r="17" fill="${f.c2}" opacity=".75"/><circle cx="128" cy="46" r="18" fill="${f.c2}" opacity=".75"/><circle cx="100" cy="30" r="7" fill="${f.glow}"/>`,
    rain: `<ellipse cx="100" cy="30" rx="46" ry="17" fill="#dfe9ff" opacity=".92"/>${[-36,-18,0,18,36].map(x=>`<path d="M${100+x} 50 l-7 26" stroke="${f.c2}" stroke-width="4" stroke-linecap="round"/>`).join("")}${petals(100,88,12,5,f.c2,.95)}`,
    vines: `${[-40,-14,14,40].map((x,i)=>`<path d="M${100+x} 100 q ${i%2?26:-26} -30 0 -62" stroke="${f.c2}" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="${100+x}" cy="36" r="7" fill="${f.glow}"/>`).join("")}`,
    relic: `<rect x="72" y="34" width="56" height="58" rx="9" fill="#6b4a1f" stroke="${f.glow}" stroke-width="3"/><path d="M72 52 h56" stroke="${f.glow}" stroke-width="3"/>${petals(100,70,13,6,f.c2,1)}<circle cx="100" cy="70" r="5" fill="#fff"/>`,
    vault: `<circle cx="100" cy="56" r="34" fill="none" stroke="${f.glow}" stroke-width="6"/><circle cx="100" cy="56" r="22" fill="${f.c1}"/>${petals(100,56,11,5,f.c2,1)}`,
    pixie: `${petals(100,52,26,8,f.c2,.95)}<circle cx="100" cy="52" r="13" fill="#fff3c9"/><circle cx="95" cy="49" r="2.4" fill="#43331a"/><circle cx="105" cy="49" r="2.4" fill="#43331a"/><path d="M94 58 q6 5 12 0" stroke="#43331a" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
    sunflower: `${petals(100,52,34,12,f.c2,1)}<circle cx="100" cy="52" r="17" fill="#6b4a1f"/><circle cx="100" cy="52" r="10" fill="#8a6234"/>`,
    flare: `<circle cx="100" cy="52" r="19" fill="#fff3c9"/>${Array.from({length:12},(_,i)=>{const a=i/12*Math.PI*2;return `<path d="M${100+Math.cos(a)*24} ${52+Math.sin(a)*24} L${100+Math.cos(a)*44} ${52+Math.sin(a)*44}" stroke="${f.c2}" stroke-width="5" stroke-linecap="round"/>`}).join("")}`,
    nova: `<circle cx="100" cy="52" r="15" fill="#fff"/><circle cx="100" cy="52" r="27" fill="none" stroke="${f.c2}" stroke-width="5" opacity=".85"/><circle cx="100" cy="52" r="41" fill="none" stroke="${f.glow}" stroke-width="3" opacity=".55"/>`,
    dawn: `<path d="M28 82 a72 72 0 0 1 144 0 Z" fill="${f.c2}"/><circle cx="100" cy="82" r="21" fill="#fff3c9"/><path d="M14 88 h172" stroke="${f.glow}" stroke-width="4" stroke-linecap="round"/>`,
    crown: `<path d="M58 78 L50 38 L82 60 L100 28 L118 60 L150 38 L142 78 Z" fill="${f.c2}" stroke="${f.glow}" stroke-width="3"/><circle cx="100" cy="66" r="7" fill="#ff5d73"/>`,
    storm: `<ellipse cx="100" cy="32" rx="48" ry="18" fill="#4a3a63"/>${[-34,-8,20].map(x=>`<path d="M${100+x} 48 l-11 22 h13 l-9 22" stroke="${f.c2}" stroke-width="5" fill="none" stroke-linejoin="round"/>`).join("")}`,
    shroom: `<path d="M52 58 a48 34 0 0 1 96 0 Z" fill="${f.c2}"/><circle cx="78" cy="42" r="7" fill="#fff" opacity=".85"/><circle cx="116" cy="34" r="9" fill="#fff" opacity=".85"/><path d="M86 58 h28 l5 36 h-38 Z" fill="#e8ddff"/><circle cx="93" cy="72" r="3" fill="#241a4d"/><circle cx="107" cy="72" r="3" fill="#241a4d"/>`,
    orchid: `${petals(100,52,30,5,f.c2,.95)}${petals(100,52,16,5,f.glow,.9)}<circle cx="100" cy="52" r="6" fill="#2a1650"/>`,
    hex: `<circle cx="100" cy="52" r="30" fill="none" stroke="${f.c2}" stroke-width="4"/><path d="M100 22 L126 68 H74 Z M100 82 L74 36 H126 Z" fill="none" stroke="${f.glow}" stroke-width="3"/>`,
    spores: `${[[70,66,17],[104,44,23],[136,70,14],[88,80,10],[126,84,9]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f.c2}" opacity=".8"/><circle cx="${x-r/3}" cy="${y-r/3}" r="${r/3.4}" fill="#fff" opacity=".8"/>`).join("")}`,
    siphon: `<path d="M40 30 q60 44 120 0 q-14 52 -60 52 q-46 0 -60 -52Z" fill="${f.c2}" opacity=".9"/><circle cx="100" cy="58" r="12" fill="#fff"/>`,
    altar: `<path d="M56 92 h88 M66 92 V62 h68 v30" stroke="${f.glow}" stroke-width="6" fill="none"/><circle cx="100" cy="40" r="15" fill="${f.c2}"/>${petals(100,40,9,5,f.glow,1)}`,
    assassin: `${petals(100,50,24,6,f.c2,.95)}<path d="M100 66 L112 96 L100 88 L88 96 Z" fill="#dfe9ff"/><circle cx="100" cy="50" r="8" fill="#1c1038"/><circle cx="97" cy="48" r="1.8" fill="#ff5d73"/><circle cx="103" cy="48" r="1.8" fill="#ff5d73"/>`,
    fern: `${[-42,-21,0,21,42].map(x=>`<path d="M100 96 Q ${100+x} 58 ${100+x*1.25} 26" stroke="${f.c2}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`).join("")}<circle cx="100" cy="92" r="9" fill="${f.glow}"/>`,
    wyrm: `<path d="M46 78 q30 -44 58 -22 q24 19 50 -16" stroke="${f.c2}" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M150 34 l16 -12 -2 20 Z" fill="${f.glow}"/><circle cx="152" cy="40" r="3.4" fill="#0b2b38"/>${petals(70,72,10,5,f.glow,.9)}`,
    aegis: `<path d="M100 16 L140 30 V58 q0 30 -40 44 q-40 -14 -40 -44 V30 Z" fill="${f.c2}" opacity=".92" stroke="${f.glow}" stroke-width="3"/>${petals(100,56,14,6,"#fff",.95)}`,
    freeze: `${Array.from({length:6},(_,i)=>{const a=i/6*Math.PI*2;return `<path d="M100 52 L${100+Math.cos(a)*38} ${52+Math.sin(a)*38}" stroke="${f.c2}" stroke-width="5" stroke-linecap="round"/>`}).join("")}<circle cx="100" cy="52" r="9" fill="#fff"/>`,
    blizzard: `${[[-44,-16],[0,-26],[44,-12],[-24,12],[26,16],[0,34]].map(([x,y])=>`<text x="${100+x}" y="${56+y}" font-size="30" fill="${f.glow}" text-anchor="middle">❄</text>`).join("")}`,
    heart: `<path d="M100 88 C60 60 52 34 72 24 C88 16 100 28 100 38 C100 28 112 16 128 24 C148 34 140 60 100 88Z" fill="${f.c2}" stroke="${f.glow}" stroke-width="3"/>`,
    chalice: `<path d="M70 24 h60 q0 34 -30 38 q-30 -4 -30 -38Z" fill="${f.c2}"/><path d="M100 62 v20 M78 92 h44" stroke="${f.glow}" stroke-width="6" stroke-linecap="round"/><circle cx="100" cy="40" r="8" fill="#fff"/>`,
  };
  return `<svg viewBox="0 0 200 104" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${f.c1}"/><stop offset="1" stop-color="#0b0826"/></linearGradient></defs>
    <rect width="200" height="104" fill="url(#${gid})"/>${stars}
    <ellipse cx="100" cy="100" rx="86" ry="15" fill="${f.c2}" opacity=".28"/>
    ${M[art] || M.sprout}</svg>`;
}
function portraitSVG(kind) {
  if (kind === "warden") return `<svg viewBox="0 0 200 104" preserveAspectRatio="xMidYMid slice">
    <defs><linearGradient id="pw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d1658"/><stop offset="1" stop-color="#12082a"/></linearGradient></defs>
    <rect width="200" height="104" fill="url(#pw)"/>
    <path d="M100 104 V52" stroke="#241038" stroke-width="26"/>
    <path d="M52 46 a48 36 0 0 1 96 0 Z" fill="#7d3fc4"/><circle cx="76" cy="30" r="8" fill="#e3ccff"/><circle cx="118" cy="22" r="10" fill="#e3ccff"/><circle cx="100" cy="40" r="6" fill="#e3ccff"/>
    <circle cx="86" cy="66" r="5" fill="#ff5d73"/><circle cx="114" cy="66" r="5" fill="#ff5d73"/>
    <path d="M84 84 q16 10 32 0" stroke="#ff7d92" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <path d="M40 104 q10 -34 30 -44 M160 104 q-10 -34 -30 -44" stroke="#5b2d96" stroke-width="7" fill="none" stroke-linecap="round"/></svg>`;
  return `<svg viewBox="0 0 200 104" preserveAspectRatio="xMidYMid slice">
    <defs><linearGradient id="pp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14532e"/><stop offset="1" stop-color="#081c30"/></linearGradient></defs>
    <rect width="200" height="104" fill="url(#pp)"/>
    <circle cx="100" cy="58" r="27" fill="#f6d9b8"/>
    <path d="M62 104 q8 -30 38 -30 q30 0 38 30 Z" fill="#2f9e4f"/>
    ${""}<path d="M70 44 a32 26 0 0 1 60 0 l-8 -20 a38 20 0 0 0 -44 0 Z" fill="#ffd873"/>
    <circle cx="90" cy="56" r="3.2" fill="#2b2110"/><circle cx="110" cy="56" r="3.2" fill="#2b2110"/>
    <path d="M91 68 q9 7 18 0" stroke="#2b2110" stroke-width="3" fill="none" stroke-linecap="round"/>
    <circle cx="79" cy="64" r="5" fill="#ffb3bf" opacity=".8"/><circle cx="121" cy="64" r="5" fill="#ffb3bf" opacity=".8"/>
    <path d="M140 96 L158 34" stroke="#8a6234" stroke-width="5" stroke-linecap="round"/>
    <circle cx="160" cy="28" r="11" fill="#ffd873"/><circle cx="160" cy="28" r="5" fill="#fff6c9"/></svg>`;
}

/* ---------------- WebAudio synth SFX --------------------------------- */
let audioCtx = null, muted = false;
function tone(freq, t0, dur, type = "sine", vol = 0.16) {
  if (muted) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, audioCtx.currentTime + t0);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + t0 + dur);
    o.connect(g).connect(audioCtx.destination);
    o.start(audioCtx.currentTime + t0); o.stop(audioCtx.currentTime + t0 + dur + 0.02);
  } catch (e) { /* audio is a garnish, never a blocker */ }
}
const sfx = {
  play:  () => { tone(523, 0, .16, "triangle"); tone(784, .07, .2, "triangle"); },
  plant: () => { tone(392, 0, .2, "sine"); tone(587, .09, .26, "sine"); tone(880, .18, .3, "sine", .1); },
  hit:   () => { tone(160, 0, .18, "sawtooth", .12); tone(96, .05, .22, "square", .08); },
  heal:  () => { tone(659, 0, .22, "sine"); tone(988, .1, .3, "sine", .12); },
  ward:  () => { tone(440, 0, .25, "triangle"); tone(440, .12, .3, "triangle", .1); },
  curse: () => { tone(311, 0, .3, "sawtooth", .07); tone(233, .12, .4, "sawtooth", .07); },
  combo: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .08, .3, "triangle", .14)),
  win:   () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, i * .13, .5, "triangle", .16)),
  lose:  () => [392, 330, 262, 196].forEach((f, i) => tone(f, i * .2, .55, "sine", .15)),
  turn:  () => tone(698, 0, .14, "triangle", .1),
};

/* ---------------- game state ---------------------------------------- */
const DIFFS = {
  sprout: { name: "SPROUT", icon: "🌱", wardenHp: 34, wardenAtk: 0, desc: "A gentle first garden. The Warden is half-asleep.", rung: "RUNG I" },
  bloom:  { name: "BLOOM",  icon: "🌸", wardenHp: 42, wardenAtk: 1, desc: "The true duel. Read the intent, ride the seasons.", rung: "RUNG I" },
  thorn:  { name: "THORN",  icon: "🌹", wardenHp: 52, wardenAtk: 2, desc: "The Warden is furious and fully awake. Good luck.", rung: "RUNG I" },
};
let G = null;
function newGame(diffKey, rung = 1) {
  const d = DIFFS[diffKey];
  const deck = shuffle(CARDS.flatMap((c) => [c.id, c.id]).slice(0, 30));
  G = {
    diff: diffKey, rung, round: 1, busy: false, over: false,
    player: { hp: 36, maxHp: 36, ward: 0, energy: 3, maxEnergy: 3 },
    warden: { hp: d.wardenHp + (rung - 1) * 10, maxHp: d.wardenHp + (rung - 1) * 10, ward: 0, atkBonus: d.wardenAtk + (rung - 1) },
    deck, hand: [], discard: [], relics: [],
    plots: [null, null, null], wplots: [null, null, null],
    wardenHand: ri(3, 5), intent: null,
    wither: 0, spore: 0, playedFams: [], comboDone: false,
    stats: { planted: 0, dealt: 0, taken: 0, played: 0, combos: 0 },
    log: [],
  };
  drawCards(5);
  rollIntent();
  log(`🌱 Round 1 — ${FAMILIES[seasonOf(1)].name} season. The Warden stirs…`, "season");
  render();
}
function drawCards(n) {
  for (let i = 0; i < n; i++) {
    if (!G.deck.length) { G.deck = shuffle(G.discard); G.discard = []; if (G.deck.length) log("🍂 Discard reshuffled into the draw pile.", ""); }
    if (G.deck.length && G.hand.length < 8) G.hand.push(G.deck.pop());
  }
}
function log(msg, cls = "") { G.log.unshift({ msg, cls }); G.log = G.log.slice(0, 40); }
function banner(msg) { $("banner-msg").textContent = msg; }
function toast(msg, ms = 1600) {
  const t = $("toast"); t.innerHTML = msg; t.classList.remove("hidden");
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.add("hidden"), ms);
}
function floater(el, text, color) {
  if (!el || SHOT) return;
  const r = el.getBoundingClientRect(), f = document.createElement("div");
  f.className = "floater"; f.textContent = text; f.style.color = color;
  f.style.left = (r.left + r.width / 2 + ri(-24, 24)) + "px";
  f.style.top = (r.top + r.height / 3) + "px";
  $("floaters").appendChild(f); setTimeout(() => f.remove(), 1300);
}

/* ---------------- combat helpers ------------------------------------ */
const seasonBonus = (card) => (card.fam === seasonOf(G.round) ? 1 : 0);
function damageWarden(amount, sourceEl) {
  let dmg = amount;
  const blocked = Math.min(G.warden.ward, dmg);
  G.warden.ward -= blocked; dmg -= blocked;
  G.warden.hp -= dmg; G.stats.dealt += dmg;
  floater(sourceEl || $("warden-portrait"), blocked ? `🛡-${blocked}  -${dmg}` : `-${dmg}`, "#ff8fa0");
  $("warden-portrait").classList.remove("hit"); void $("warden-portrait").offsetWidth;
  $("warden-portrait").classList.add("hit");
  if (dmg > 0) sfx.hit();
}
function damagePlayer(amount) {
  let dmg = amount;
  const blocked = Math.min(G.player.ward, dmg);
  G.player.ward -= blocked; dmg -= blocked;
  G.player.hp -= dmg; G.stats.taken += dmg;
  floater($("player-portrait"), blocked ? `🛡-${blocked}  -${dmg}` : `-${dmg}`, "#ff8fa0");
  $("player-portrait").classList.remove("hit"); void $("player-portrait").offsetWidth;
  $("player-portrait").classList.add("hit");
  if (dmg > 0) sfx.hit(); else if (blocked) sfx.ward();
}
function healPlayer(amount) {
  const real = Math.min(amount, G.player.maxHp - G.player.hp);
  G.player.hp += real;
  if (real > 0) { floater($("player-portrait"), `+${real} ♥`, "#8fe86b"); sfx.heal(); }
  return real;
}
function hurtCreature(side, idx, amount) {
  const arr = side === "w" ? G.wplots : G.plots;
  const c = arr[idx]; if (!c) return;
  c.hp -= amount;
  floater(document.querySelector(`[data-plot="${side}${idx}"] .creature`), `-${amount}`, "#ffb3bf");
  if (c.hp <= 0) {
    log(`${c.enemy ? "☠" : "🍂"} ${c.name} withers away.`, c.enemy ? "good" : "bad");
    arr[idx] = null;
    if (!c.enemy) for (const r of G.relics) if (r.fx.rootThorns) { damageWarden(r.fx.rootThorns); log(`🌳 Nightsoil Altar bites back for ${r.fx.rootThorns}.`, "good"); }
  }
}
function checkEnd() {
  if (G.over) return true;
  if (G.warden.hp <= 0) { G.over = true; setTimeout(() => showEnd(true), SHOT ? 0 : 700); return true; }
  if (G.player.hp <= 0) { G.over = true; setTimeout(() => showEnd(false), SHOT ? 0 : 700); return true; }
  return false;
}

/* ---------------- playing cards ------------------------------------- */
async function playCard(handIdx) {
  if (!G || G.busy || G.over) return;
  const id = G.hand[handIdx]; if (!id) return;
  const card = byId[id];
  if (card.cost > G.player.energy) { banner(`Not enough Starlight ☀ — ${card.name} costs ${card.cost}.`); return; }
  const freePlot = G.plots.indexOf(null);
  if (card.type === "bloom" && freePlot === -1) { banner("All 3 garden plots are full — a Bloom needs soil."); return; }
  G.busy = true;
  const el = document.querySelector(`[data-hand="${handIdx}"]`);
  if (el && !SHOT) { el.classList.add("playing"); await wait(380); }
  G.hand.splice(handIdx, 1); G.discard.push(id);
  G.player.energy -= card.cost; G.stats.played++;
  const sb = seasonBonus(card), fx = card.fx || {};
  G.playedFams.push(card.fam);

  if (card.type === "bloom") {
    const atk = card.atk + sb, hp = card.hp + (sb ? 1 : 0);
    G.plots[freePlot] = { ...card, atk, hp, maxHp: hp, enemy: false, stunned: 0 };
    G.stats.planted++;
    log(`✿ Planted <b>${card.name}</b> (${atk}⚔/${hp}♥)${sb ? " — in season! ✦" : ""}.`, "good");
    banner(`${card.name} takes root in plot ${freePlot + 1}.`);
    sfx.plant();
  } else if (card.type === "root") {
    G.relics.push(card);
    log(`🌳 Rooted <b>${card.name}</b> — it grows forever now.`, "good");
    banner(`${card.name} roots deep into the island.`);
    sfx.plant();
  } else {
    const boost = sb ? 2 : 0;
    if (fx.dmg) { damageWarden(fx.dmg + boost); log(`⚔ <b>${card.name}</b> hits the Warden for ${fx.dmg + boost}.`, "good"); }
    if (fx.dmgAll) { G.wplots.forEach((c, i) => c && hurtCreature("w", i, fx.dmgAll + (sb ? 1 : 0))); log(`🌪 <b>${card.name}</b> scourges every blight-bed.`, "good"); }
    if (fx.heal) { const h = healPlayer(fx.heal + boost); log(`💚 <b>${card.name}</b> mends you for ${h}.`, "good"); }
    if (fx.ward) { G.player.ward += fx.ward + boost; floater($("player-portrait"), `🛡 +${fx.ward + boost}`, "#9fd8ff"); sfx.ward(); log(`🛡 <b>${card.name}</b>: +${fx.ward + boost} Ward.`, "good"); }
    if (fx.draw) { drawCards(fx.draw); log(`🃏 <b>${card.name}</b>: drew ${fx.draw}.`, ""); }
    if (fx.energy) { G.player.energy += fx.energy; log(`☀ <b>${card.name}</b>: +${fx.energy} Starlight.`, "good"); }
    if (fx.buffAll) { G.plots.forEach((c) => c && (c.atk += fx.buffAll + (sb ? 1 : 0))); log(`🌿 <b>${card.name}</b>: your Blooms surge +${fx.buffAll + (sb ? 1 : 0)} ATK.`, "good"); }
    if (fx.wither) { G.wither = Math.max(G.wither, fx.wither); log(`🥀 <b>${card.name}</b>: the Warden Withers (2/turn).`, "good"); sfx.curse(); }
    if (fx.spore) { G.spore = Math.max(G.spore, fx.spore); log(`🍄 <b>${card.name}</b>: spores colonise the blight-beds.`, "good"); sfx.curse(); }
    if (fx.frost) {
      let best = -1, bestAtk = -1;
      G.wplots.forEach((c, i) => { if (c && c.atk > bestAtk) { bestAtk = c.atk; best = i; } });
      if (best >= 0) { G.wplots[best].stunned = 1; log(`❄ <b>${card.name}</b> frost-stuns ${G.wplots[best].name}.`, "good"); }
      else { damageWarden(3); log(`❄ <b>${card.name}</b> finds no bloom — it bites the Warden for 3.`, "good"); }
      sfx.curse();
    }
    if (!fx.wither && !fx.spore && !fx.frost) sfx.play();
    banner(`${card.name} — ${card.text}`);
  }

  /* Pollination combo: 3 cards of one family in a turn */
  const famCount = G.playedFams.filter((f) => f === card.fam).length;
  if (!G.comboDone && famCount >= 3) {
    G.comboDone = true; G.stats.combos++;
    G.player.energy += 1; drawCards(1);
    toast(`🐝 POLLINATION!<br><span style="font-size:17px">3× ${FAMILIES[card.fam].name} — draw 1, +1 ☀</span>`);
    log(`🐝 <b>Pollination!</b> Three ${FAMILIES[card.fam].name} cards — draw 1, +1 ☀.`, "big");
    sfx.combo();
  }
  render();
  G.busy = false;
  checkEnd();
}

/* ---------------- Warden AI & intent -------------------------------- */
function rollIntent() {
  const free = G.wplots.indexOf(null);
  const roll = rnd();
  if (G.warden.hp <= G.warden.maxHp * 0.35 && roll < 0.3)
    G.intent = { kind: "mend", amount: 5 + G.rung, label: `Mend ${5 + G.rung} ♥` };
  else if (free !== -1 && roll < 0.62) {
    const c = pick(WARDEN_CARDS);
    G.intent = { kind: "plant", card: c, label: `Plant ${c.name} (${c.atk + G.warden.atkBonus}⚔/${c.hp}♥)` };
  } else if (roll < 0.8)
    G.intent = { kind: "hex", amount: 2, label: `Blight Hex — you Wither` };
  else {
    const amount = 5 + G.rung + G.warden.atkBonus + ri(0, 3);
    G.intent = { kind: "strike", amount, label: `Strike for ${amount} ⚔` };
  }
}
async function endTurn() {
  if (!G || G.busy || G.over) return;
  G.busy = true; render();
  /* 1 · your Blooms strike (left to right; enemy blooms intercept) */
  for (let i = 0; i < 3; i++) {
    const c = G.plots[i]; if (!c || c.stunned) continue;
    const el = document.querySelector(`[data-plot="p${i}"] .creature`);
    if (el && !SHOT) { el.classList.add("attacking"); await wait(320); }
    const foeIdx = G.wplots.findIndex((w) => w);
    if (foeIdx !== -1) { hurtCreature("w", foeIdx, c.atk); log(`⚔ ${c.name} mauls ${G.wplots[foeIdx] ? G.wplots[foeIdx].name : "the blight"} for ${c.atk}.`, "good"); }
    else { damageWarden(c.atk); log(`⚔ ${c.name} strikes the Warden for ${c.atk}.`, "good"); }
    if (c.fx && c.fx.healTick) healPlayer(c.fx.healTick);
    render(); if (checkEnd()) { G.busy = false; return; }
    if (!SHOT) await wait(260);
  }
  /* 2 · curses tick */
  if (G.wither > 0) { G.wither--; damageWarden(2); log("🥀 Wither gnaws the Warden for 2.", "good"); render(); if (checkEnd()) { G.busy = false; return; } }
  if (G.spore > 0) { G.spore--; G.wplots.forEach((c, i) => c && hurtCreature("w", i, 1)); log("🍄 Spores bite every blight-bed for 1.", "good"); render(); }
  /* 3 · Warden acts on its telegraphed intent */
  banner("The Blight Warden moves…");
  if (!SHOT) await wait(620);
  const it = G.intent;
  G.wardenHand = Math.max(2, G.wardenHand - 1 + (rnd() < 0.5 ? 1 : 0));
  if (it.kind === "strike") { damagePlayer(it.amount); log(`☠ Warden strikes you for ${it.amount}.`, "bad"); }
  else if (it.kind === "mend") { G.warden.hp = Math.min(G.warden.maxHp, G.warden.hp + it.amount); floater($("warden-portrait"), `+${it.amount} ♥`, "#d9a8ff"); log(`☠ Warden mends ${it.amount} ♥.`, "bad"); sfx.curse(); }
  else if (it.kind === "hex") { damagePlayer(2); G.player.ward = Math.max(0, G.player.ward - 3); log("☠ Blight Hex: 2 damage, your Ward rots by 3.", "bad"); sfx.curse(); }
  else if (it.kind === "plant") {
    const free = G.wplots.indexOf(null);
    if (free !== -1) {
      const c = it.card;
      G.wplots[free] = { ...c, atk: c.atk + G.warden.atkBonus, hp: c.hp, maxHp: c.hp, enemy: true, stunned: 0 };
      log(`☠ Warden plants <b>${c.name}</b>.`, "bad"); sfx.curse();
    }
  }
  render(); if (checkEnd()) { G.busy = false; return; }
  /* 4 · Warden blooms attack */
  for (let i = 0; i < 3; i++) {
    const c = G.wplots[i]; if (!c) continue;
    if (c.stunned) { c.stunned = 0; log(`❄ ${c.name} is frost-stunned and cannot strike.`, "good"); continue; }
    const el = document.querySelector(`[data-plot="w${i}"] .creature`);
    if (el && !SHOT) { el.classList.add("attacking"); await wait(320); }
    const myIdx = G.plots.findIndex((p) => p);
    if (myIdx !== -1) { hurtCreature("p", myIdx, c.atk); log(`☠ ${c.name} mauls your garden for ${c.atk}.`, "bad"); }
    else { damagePlayer(c.atk); log(`☠ ${c.name} strikes YOU for ${c.atk}.`, "bad"); }
    render(); if (checkEnd()) { G.busy = false; return; }
    if (!SHOT) await wait(260);
  }
  /* 5 · new round: season, roots, energy, draw */
  G.round++;
  const prevSeason = seasonOf(G.round - 1), nowSeason = seasonOf(G.round);
  if (nowSeason !== prevSeason) {
    toast(`${FAMILIES[nowSeason].icon} ${FAMILIES[nowSeason].name.toUpperCase()} SEASON<br><span style="font-size:16px">${FAMILIES[nowSeason].name} cards +1 ATK / +2 effect</span>`);
    log(`${FAMILIES[nowSeason].icon} The season turns: <b>${FAMILIES[nowSeason].name}</b> is empowered.`, "season");
    sfx.combo();
  }
  G.player.maxEnergy = Math.min(6, 3 + Math.floor((G.round - 1) / 3));
  G.player.energy = G.player.maxEnergy;
  G.player.ward = Math.floor(G.player.ward / 2);
  G.playedFams = []; G.comboDone = false;
  let extraDraw = 0;
  for (const r of G.relics) {
    if (r.fx.rootHeal) healPlayer(r.fx.rootHeal);
    if (r.fx.rootWard) G.player.ward += r.fx.rootWard;
    if (r.fx.rootEnergy) G.player.energy += r.fx.rootEnergy;
    if (r.fx.rootDraw) extraDraw += r.fx.rootDraw;
  }
  G.discard.push(...G.hand); G.hand = [];
  drawCards(5 + extraDraw);
  rollIntent();
  banner(`Round ${G.round} — ${FAMILIES[nowSeason].name} season. Your move, Star-Botanist.`);
  log(`🌱 Round ${G.round} begins. Warden intends: ${G.intent.label}.`, "season");
  sfx.turn();
  G.busy = false;
  render();
}

/* ---------------- rendering ----------------------------------------- */
function creatureHTML(c, side, i) {
  const status = c.stunned ? `<div class="c-status"><span>❄ STUNNED</span></div>` : "";
  return `<div class="creature fam-${c.fam} ${c.enemy ? "enemy" : ""} ${c.stunned ? "stunned" : ""}">
    ${status}<div class="c-art">${artSVG(c.art, c.fam, i * 7 + (side === "w" ? 3 : 0))}</div>
    <div class="c-name">${c.name}</div>
    <div class="c-type">${FAMILIES[c.fam].icon} ${FAMILIES[c.fam].name.toUpperCase()} BLOOM</div>
    <div class="c-stats"><span class="stat-badge stat-atk">⚔ ${c.atk}</span><span class="stat-badge stat-hp">♥ ${c.hp}</span></div></div>`;
}
function cardHTML(id, i) {
  const c = byId[id];
  const playable = c.cost <= G.player.energy && (c.type !== "bloom" || G.plots.includes(null)) && !G.busy && !G.over;
  const tilt = (i - (G.hand.length - 1) / 2) * 2.2;
  const stats = c.type === "bloom" ? `<div class="cstats"><span class="stat-badge stat-atk">⚔ ${c.atk}</span><span class="stat-badge stat-hp">♥ ${c.hp}</span></div>` : "";
  return `<button class="card fam-${c.fam} ${playable ? "" : "unplayable"} ${seasonBonus(c) ? "in-season" : ""}"
      data-hand="${i}" style="transform:rotate(${tilt}deg)" title="${c.name} — ${c.text}">
    <span class="cost">${c.cost}</span>
    <div class="cname">${c.name}</div>
    <div class="cart">${artSVG(c.art, c.fam, i * 13 + 5)}</div>
    <div class="ctype t-${c.type}">${FAMILIES[c.fam].icon} ${FAMILIES[c.fam].name.toUpperCase()} · ${c.type.toUpperCase()}</div>
    <div class="ctext">${c.text}</div>${stats}<span class="key">${i + 1}</span></button>`;
}
function render() {
  if (!G) return;
  const season = seasonOf(G.round), sf = FAMILIES[season];
  document.body.className = "season-" + season;
  $("season-icon").textContent = sf.icon;
  $("season-name").textContent = sf.name.toUpperCase() + " SEASON";
  $("season-effect").textContent = `${sf.name} cards +1 ATK / +2 effect`;
  $("season-dots").innerHTML = [0, 1, 2].map((i) => `<i class="${i <= (G.round - 1) % 3 ? "on" : ""}"></i>`).join("");
  $("legend-season").textContent = `${sf.name} +1 ATK, +2 effect`;
  $("turn-chip").textContent = "ROUND " + G.round;
  $("ladder-chip").textContent = ["RUNG I · THE BLIGHT WARDEN", "RUNG II · WARDEN UNBOUND", "RUNG III · HEART OF BLIGHT"][G.rung - 1];
  $("score-chip").textContent = `✿ ${G.stats.planted} planted · ⚔ ${G.stats.dealt} dealt · 🐝 ${G.stats.combos}`;
  /* portraits */
  $("warden-hp").textContent = Math.max(0, G.warden.hp);
  $("warden-hpmax").textContent = "/ " + G.warden.maxHp;
  $("warden-ward").textContent = "🛡 " + G.warden.ward;
  $("warden-hpfill").style.width = Math.max(0, G.warden.hp / G.warden.maxHp * 100) + "%";
  $("player-hp").textContent = Math.max(0, G.player.hp);
  $("player-hpmax").textContent = "/ " + G.player.maxHp;
  $("player-ward").textContent = "🛡 " + G.player.ward;
  $("player-hpfill").style.width = Math.max(0, G.player.hp / G.player.maxHp * 100) + "%";
  const st = [];
  if (G.wither) st.push(`<span class="status-pill st-wither">🥀 WITHER ${G.wither}</span>`);
  if (G.spore) st.push(`<span class="status-pill st-spore">🍄 SPORES ${G.spore}</span>`);
  $("warden-status").innerHTML = st.join("");
  $("player-status").innerHTML = G.relics.length ? `<span class="status-pill st-spore">🌳 ${G.relics.length} ROOT${G.relics.length > 1 ? "S" : ""}</span>` : "";
  /* plots */
  const plotHTML = (arr, side) => arr.map((c, i) =>
    `<div class="plot" data-plot="${side}${i}">${c ? creatureHTML(c, side, i)
      : `<div class="plot-empty"><span class="sprout">${side === "w" ? "🍄" : "🌱"}</span>${side === "w" ? "EMPTY BED" : "EMPTY PLOT"}</div>`}</div>`).join("");
  $("warden-plots").innerHTML = plotHTML(G.wplots, "w");
  $("player-plots").innerHTML = plotHTML(G.plots, "p");
  /* opponent hand + intent */
  $("opp-hand").innerHTML = Array.from({ length: G.wardenHand }, (_, i) =>
    `<div class="card-back" style="--tilt:${(i - 2) * 4}deg">☠</div>`).join("");
  $("intent-body").textContent = G.intent ? G.intent.label : "—";
  /* energy */
  const orbs = [];
  for (let i = 0; i < Math.max(G.player.maxEnergy, G.player.energy); i++)
    orbs.push(`<div class="orb ${i < G.player.energy ? "" : "spent"}">☀</div>`);
  $("energy-orbs").innerHTML = orbs.join("");
  $("energy-num").textContent = `${G.player.energy} / ${G.player.maxEnergy} ☀ STARLIGHT`;
  $("end-turn").disabled = G.busy || G.over;
  /* combo pips: best family count this turn */
  const counts = {};
  G.playedFams.forEach((f) => counts[f] = (counts[f] || 0) + 1);
  const bestFam = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  $("combo-pips").innerHTML = [0, 1, 2].map((i) =>
    `<div class="pip ${bestFam && i < bestFam[1] ? "f-" + bestFam[0] : ""}"></div>`).join("");
  /* hand + piles */
  $("hand").innerHTML = G.hand.map((id, i) => cardHTML(id, i)).join("");
  document.querySelectorAll("[data-hand]").forEach((el) =>
    el.addEventListener("click", () => playCard(parseInt(el.dataset.hand, 10))));
  $("draw-count").textContent = G.deck.length;
  $("discard-count").textContent = G.discard.length;
  /* relics + log */
  $("relics").innerHTML = G.relics.length
    ? G.relics.map((r) => `<div class="relic"><span class="r-icon">${FAMILIES[r.fam].icon}</span><div><b>${r.name}</b><span>${r.text.replace("ROOT · ", "")}</span></div></div>`).join("")
    : `<div class="empty-note">No roots planted yet.<br>Root cards grow here permanently.</div>`;
  $("log").innerHTML = G.log.map((l) => `<div class="log-line ${l.cls}">${l.msg}</div>`).join("");
}

/* ---------------- overlays: title / win / loss ---------------------- */
function showOverlay(html) { $("overlay-card").innerHTML = html; $("overlay").classList.remove("hidden"); }
function hideOverlay() { $("overlay").classList.add("hidden"); }
function showTitle() {
  showOverlay(`
    <div class="title-flourish">🌿 ☀️ 🌙 ❄️</div>
    <div class="game-title">VOIDGARDEN</div>
    <div class="game-subtitle">— Duel of the Star-Botanists —</div>
    <p class="lore">On a floating island at the edge of the nebula, you grow <b>living
    constellation-plants</b> against the <b>Blight Warden</b>, who would rot every star
    in the sky. Plant Blooms, speak Rites, root Relics, curse with Thorns — and always
    read the Warden's <b>intent</b> before it moves.</p>
    <div class="howto">
      <div><b>✿ BLOOM</b>Creatures on 3 garden plots. They strike every turn; enemy blooms intercept.</div>
      <div><b>☀ STARLIGHT</b>Energy grows as rounds pass. Cards cost 0–3. Hand of 5, reshuffling deck.</div>
      <div><b>🍂 SEASONS</b>Every 3 rounds the season turns — Verdant, Solar, Umbral, Frost — empowering its family.</div>
      <div><b>🐝 POLLINATION</b>Play 3 cards of one family in a turn: draw 1 and gain +1 ☀.</div>
    </div>
    <div class="diff-row">${Object.entries(DIFFS).map(([k, d]) => `
      <button class="diff-btn" data-diff="${k}"><div class="d-icon">${d.icon}</div>
      <div class="d-name">${d.name}</div><div class="d-desc">${d.desc}<br>Warden ♥ ${d.wardenHp}</div></button>`).join("")}
    </div>
    <div class="keys-note">🖱 Click cards or press <b>1–5</b> · <b>E / Space</b> end turn · <b>M</b> mute · 28-card pool · 3-rung ladder</div>`);
  document.querySelectorAll("[data-diff]").forEach((b) =>
    b.addEventListener("click", () => { hideOverlay(); newGame(b.dataset.diff, 1); sfx.plant(); }));
}
function showEnd(won) {
  if (won) sfx.win(); else sfx.lose();
  const s = G.stats;
  const nextRung = won && G.rung < 3;
  showOverlay(`
    <div class="end-emoji">${won ? "🌻👑" : "🥀☠"}</div>
    <div class="end-title ${won ? "win" : "loss"}">${won ? "THE GARDEN BLOOMS!" : "THE BLIGHT PREVAILS"}</div>
    <p class="lore">${won
      ? `The Blight Warden crumbles into harmless compost. ${G.rung < 3 ? "But deeper in the nebula, something older is waking…" : "The whole nebula flowers at once. You are the Star-Botanist supreme."}`
      : "Your island drifts dark and silent. But every gardener knows: seeds wait. Plant again."}</p>
    <div class="stat-grid">
      <div><b>${G.round}</b><span>ROUNDS</span></div>
      <div><b>${s.planted}</b><span>BLOOMS PLANTED</span></div>
      <div><b>${s.dealt}</b><span>DAMAGE DEALT</span></div>
      <div><b>${s.combos}</b><span>POLLINATIONS</span></div>
      <div><b>${Math.max(0, G.player.hp)} ♥</b><span>YOUR HEALTH</span></div>
    </div>
    ${nextRung ? `<button class="big-btn" id="next-rung">⚔ CLIMB TO RUNG ${["", "II", "III"][G.rung]} — HARDER WARDEN</button>` : ""}
    <button class="big-btn ${nextRung ? "ghost" : ""}" id="again">${won ? "🌱 NEW GARDEN" : "🌱 PLANT AGAIN"}</button>
    <button class="big-btn ghost" id="to-title">TITLE</button>`);
  if (nextRung) $("next-rung").addEventListener("click", () => { const d = G.diff, r = G.rung + 1; hideOverlay(); newGame(d, r); banner(`Rung ${r} — the Warden returns, stronger.`); });
  $("again").addEventListener("click", () => { const d = G.diff; hideOverlay(); newGame(d, 1); });
  $("to-title").addEventListener("click", showTitle);
}

/* ---------------- starfield / petals canvas ------------------------- */
function initSky() {
  const cv = $("sky"), ctx = cv.getContext("2d");
  let W, H, stars = [], petals = [];
  function resize() {
    W = cv.width = innerWidth; H = cv.height = innerHeight;
    stars = Array.from({ length: 190 }, () => ({ x: rnd() * W, y: rnd() * H, r: rnd() * 1.7 + 0.4, p: rnd() * 6.28 }));
    petals = Array.from({ length: 26 }, () => ({ x: rnd() * W, y: rnd() * H, s: rnd() * 7 + 4, v: rnd() * 0.5 + 0.22, p: rnd() * 6.28, hue: pick(["#ffb3d9", "#b6ffb0", "#ffe9a3", "#c9f4ff"]) }));
  }
  resize(); addEventListener("resize", resize);
  let t = 0;
  (function frame() {
    t += 0.016; ctx.clearRect(0, 0, W, H);
    for (const s of stars) {
      ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.4 + s.p));
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 0.75;
    for (const p of petals) {
      p.y += p.v; p.x += Math.sin(t + p.p) * 0.5;
      if (p.y > H + 12) { p.y = -12; p.x = rnd() * W; }
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(t + p.p);
      ctx.fillStyle = p.hue; ctx.beginPath();
      ctx.ellipse(0, 0, p.s, p.s * 0.45, 0, 0, 6.29); ctx.fill(); ctx.restore();
    }
    ctx.globalAlpha = 1;
    if (!SHOT) requestAnimationFrame(frame);
  })();
}

/* ---------------- deterministic screenshot states ------------------- */
function shotState(kind) {
  newGame("bloom", 2);
  if (kind === "title") { newGame("bloom", 1); showTitle(); return; }
  /* rich mid-game table */
  G.round = 7; // Umbral season (rounds 7-9)
  G.player.hp = 24; G.player.ward = 5; G.player.energy = 4; G.player.maxEnergy = 5;
  G.warden.hp = 27; G.warden.maxHp = 52; G.warden.ward = 3;
  G.plots = [
    { ...byId.titan, atk: 5, hp: 6, maxHp: 7, enemy: false, stunned: 0 },
    { ...byId.orchid, atk: 4, hp: 4, maxHp: 4, enemy: false, stunned: 0 },
    { ...byId.fern, atk: 1, hp: 5, maxHp: 5, enemy: false, stunned: 0 },
  ];
  G.wplots = [
    { ...WARDEN_CARDS[0], atk: 4, hp: 3, maxHp: 4, enemy: true, stunned: 0 },
    { ...WARDEN_CARDS[4], atk: 6, hp: 5, maxHp: 5, enemy: true, stunned: 1 },
    null,
  ];
  G.hand = ["supernova", "wither", "phoenix", "aegis", "stardew"];
  G.deck = G.deck.slice(0, 13); G.discard = ["sprout", "flare", "lotus", "dawn", "rain", "ember", "shroom", "freeze"];
  G.relics = [byId.heartwood, byId.corona];
  G.wither = 2; G.spore = 2; G.wardenHand = 4;
  G.intent = { kind: "strike", amount: 9, label: "Strike for 9 ⚔" };
  G.playedFams = ["umbral", "umbral"];
  G.stats = { planted: 9, dealt: 31, taken: 17, played: 16, combos: 2 };
  G.log = [
    { msg: "🐝 <b>Pollination!</b> Three Umbral cards — draw 1, +1 ☀.", cls: "big" },
    { msg: "❄ <b>Deep Freeze</b> frost-stuns Thornmaw Brute.", cls: "good" },
    { msg: "☠ Warden plants <b>Thornmaw Brute</b>.", cls: "bad" },
    { msg: "🌙 The season turns: <b>Umbral</b> is empowered.", cls: "season" },
    { msg: "⚔ Worldtree Sapling mauls Dreadcap Horror for 5.", cls: "good" },
    { msg: "🌳 Rooted <b>Corona Crown</b> — it grows forever now.", cls: "good" },
    { msg: "🥀 Wither gnaws the Warden for 2.", cls: "good" },
  ];
  banner("Round 7 — Umbral season. The Warden intends to Strike for 9 — ward up or finish it!");
  render();
  if (kind === "win") { G.warden.hp = 0; G.over = true; render(); showEnd(true); }
  if (kind === "loss") { G.player.hp = 0; G.over = true; render(); showEnd(false); }
}

/* ---------------- input & boot -------------------------------------- */
$("end-turn").addEventListener("click", endTurn);
$("mute-btn").addEventListener("click", () => {
  muted = !muted;
  $("mute-btn").textContent = muted ? "🔇 MUTED" : "🔊 SOUND";
});
addEventListener("keydown", (e) => {
  if (e.key >= "1" && e.key <= "8") playCard(parseInt(e.key, 10) - 1);
  else if (e.key === "e" || e.key === "E" || e.key === " ") { e.preventDefault(); endTurn(); }
  else if (e.key === "m" || e.key === "M") $("mute-btn").click();
});
$("warden-art").innerHTML = portraitSVG("warden");
$("player-art").innerHTML = portraitSVG("player");
initSky();
if (SHOT) shotState(SHOT);
else { newGame("bloom", 1); showTitle(); }
