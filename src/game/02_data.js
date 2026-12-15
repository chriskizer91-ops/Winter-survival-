/* =====================================================================
   HERDFALL · 02 · THE PEOPLE AND THE NUMBERS
   Everything that is a fixed fact of the world lives here.
   ===================================================================== */

/* ---------- The twenty ----------
   skill:   what they bring (in the field when in the party, in town when home)
   rifle:   'strong' or 'weak'. The great rifle belongs to the fort and goes where the player goes.
   coat/hat: colours for their sprite and their 3D coat.
   skin:    index into SKIN ramps.
   thanks:  their own words to an animal after a kill. {a} is the animal. */
const PEOPLE = [
  { id: 'anouk', name: 'Anouk', skill: 'musher', rifle: 'weak', coat: [70, 140, 190], hat: [230, 230, 220], skin: 1,
    title: 'the musher', thanks: 'The dogs and I thank you. Your strength will pull our sleds through the cold.' },
  { id: 'tomas', name: 'Tomas', skill: 'builder', rifle: 'strong', coat: [150, 110, 60], hat: [90, 120, 80], skin: 0,
    title: 'the builder', thanks: 'You stood tall, like good timber. We will build our winter on what you gave.' },
  { id: 'yara', name: 'Yara', skill: 'tanner', rifle: 'weak', coat: [180, 90, 140], hat: [240, 200, 120], skin: 3,
    title: 'the tanner', thanks: 'Your coat will keep a child warm. Every piece of you will be worn with care.' },
  { id: 'bjorn', name: 'Bjorn', skill: 'hauler', rifle: 'strong', coat: [200, 60, 50], hat: [60, 60, 70], skin: 0,
    title: 'the hauler', thanks: 'You are heavy, old friend. Good. I will carry you home on my own back if I must.' },
  { id: 'kele', name: 'Kele', skill: 'tracker', rifle: 'strong', coat: [120, 150, 70], hat: [200, 80, 50], skin: 2,
    title: 'the tracker', thanks: 'I followed your tracks since dawn. Now my steps will carry you home.' },
  { id: 'mireille', name: 'Mireille', skill: 'healer', rifle: 'weak', coat: [230, 230, 235], hat: [200, 60, 70], skin: 1,
    title: 'the healer', thanks: 'Rest now. Your warmth goes into us, and we will not waste a drop of it.' },
  { id: 'oskar', name: 'Oskar', skill: 'smoker', rifle: 'weak', coat: [110, 100, 95], hat: [220, 150, 60], skin: 0,
    title: 'the smoker', thanks: 'The smoke will keep you through the long dark. We will remember you each time we eat.' },
  { id: 'sana', name: 'Sana', skill: 'radio', rifle: 'weak', coat: [60, 90, 160], hat: [250, 210, 90], skin: 3,
    title: 'the radio keeper', thanks: 'Tonight I will send word down the line: the herd gave, and we said thank you.' },
  { id: 'ioan', name: 'Ioan', skill: 'woodcutter', rifle: 'strong', coat: [90, 70, 50], hat: [180, 60, 50], skin: 1,
    title: 'the woodcutter', thanks: 'The forest and the plain both feed us. Today it was you, {a}. We are grateful.' },
  { id: 'siv', name: 'Siv', skill: 'icewalker', rifle: 'weak', coat: [160, 200, 220], hat: [70, 80, 120], skin: 0,
    title: 'the ice walker', thanks: 'You crossed the ice ahead of us all your life. Go lightly now. We will carry the rest.' },
  { id: 'tala', name: 'Tala', skill: 'dogs', rifle: 'weak', coat: [220, 150, 60], hat: [120, 60, 120], skin: 2,
    title: 'the dog handler', thanks: 'You ran well. We will carry you home.' },
  { id: 'henrik', name: 'Henrik', skill: 'marksman', rifle: 'strong', coat: [60, 80, 60], hat: [150, 140, 120], skin: 0,
    title: 'the marksman', thanks: 'One shot, as clean as I could make it. I am sorry for your fear, and thankful for you.' },
  { id: 'amaru', name: 'Amaru', skill: 'firekeeper', rifle: 'weak', coat: [190, 70, 40], hat: [240, 220, 170], skin: 3,
    title: 'the fire keeper', thanks: 'You will sit by our fire through the night. Nothing of you will go cold or wasted.' },
  { id: 'lidia', name: 'Lidia', skill: 'cook', rifle: 'weak', coat: [140, 60, 70], hat: [250, 240, 230], skin: 1,
    title: 'the cook', thanks: 'Brother {a}, you fed twenty. Nothing of you will be wasted.' },
  { id: 'koji', name: 'Koji', skill: 'carpenter', rifle: 'strong', coat: [70, 110, 110], hat: [200, 170, 110], skin: 2,
    title: 'the carpenter', thanks: 'We will mend our sleds with your bone and sinew. You will travel with us for years.' },
  { id: 'nessa', name: 'Nessa', skill: 'nighteyes', rifle: 'strong', coat: [50, 50, 80], hat: [160, 200, 230], skin: 1,
    title: 'the night watcher', thanks: 'I watched the stars over the herd last night. Tonight there is one more. Thank you.' },
  { id: 'davit', name: 'Davit', skill: 'smith', rifle: 'strong', coat: [100, 90, 120], hat: [210, 90, 60], skin: 2,
    title: 'the smith', thanks: 'Hide, bone, fat and meat. All of it used, all of it honoured. That is my word to you.' },
  { id: 'runa', name: 'Runa', skill: 'scout', rifle: 'strong', coat: [230, 190, 80], hat: [90, 60, 50], skin: 0,
    title: 'the scout', thanks: 'I will walk your trail back to the herd and tell them you were brave.' },
  { id: 'emeka', name: 'Emeka', skill: 'butcher', rifle: 'strong', coat: [130, 160, 140], hat: [240, 120, 40], skin: 4,
    title: 'the butcher', thanks: 'My knife will be careful with you. You gave everything, so we waste nothing.' },
  { id: 'paulo', name: 'Paulo', skill: 'storyteller', rifle: 'weak', coat: [200, 120, 90], hat: [70, 130, 160], skin: 2,
    title: 'the storyteller', thanks: 'The children will hear how you ran across the plain. That story is yours to keep.' }
];
const PERSON = Object.fromEntries(PEOPLE.map(p => [p.id, p]));

/* The five you can be. Each changes what you notice, not how you fight. */
const HEROES = {
  kele: { notice: 'Tracks stay visible much longer and tell you their age. You read the wind exactly, and you know when your scent is carrying to the herd.' },
  anouk: { notice: 'The dog team goes much farther on the same food. The dogs warn you of thin ice and of predators nearby.' },
  tomas: { notice: 'Walls and repairs cost less wood. You see at a glance which trees are standing dead and dry.' },
  siv: { notice: 'You read ice by its colour and its sound. Thin ice shows dark to you, and you hear it before it breaks.' },
  yara: { notice: 'You waste less of every animal and get more from it, and the clothes you make are warmer.' }
};

/* What each skill does, in plain words, for the party screen and roster. */
const SKILLS = {
  musher: { field: 'Dogs go farther and warn of danger', town: 'Keeps the dog team strong' },
  builder: { field: 'Spots dead, dry trees', town: 'Repairs cost less wood' },
  tanner: { field: 'Less waste from each animal', town: 'Tans two hides a day; warmer clothes' },
  hauler: { field: 'Carries twice as much', town: 'Moves wood and meat fast' },
  tracker: { field: 'Reads tracks and wind', town: 'Spots trouble outside the wall' },
  healer: { field: 'The party loses less body heat', town: 'Heals the sick and the frostbitten' },
  smoker: { field: 'Knows good drying weather', town: 'Meat dries half again as fast' },
  radio: { field: 'Carries a handset: news from the fort', town: 'Runs the radio: forecasts and warnings' },
  woodcutter: { field: 'Fells trees twice as fast', town: 'Cuts dead trees first, spares the forest' },
  icewalker: { field: 'Warns you off thin ice', town: 'Knows when the ice road is safe' },
  dogs: { field: 'The sled runs faster', town: 'Dogs eat less, stay healthy' },
  marksman: { field: 'Finishes a wounded animal', town: 'His rifle counts double on the wall' },
  firekeeper: { field: 'Lights a fire on the first try', town: 'Hearths burn less wood' },
  cook: { field: 'Trail food warms the party', town: 'Everyone eats a little less' },
  carpenter: { field: 'Mends the sled', town: 'Repairs the wall every day' },
  nighteyes: { field: 'Sees animals far off at dusk', town: 'Guards see animals sooner at night' },
  smith: { field: 'Keeps the rifles working', town: 'Reloads spent brass, one cartridge a day' },
  scout: { field: 'Always knows where the herd is', town: 'Spots trouble on the plain' },
  butcher: { field: 'Dresses animals fast, wastes less', town: 'Butchers fast at the racks' },
  storyteller: { field: 'Keeps spirits up in the cold', town: 'Keeps the outpost warm-hearted' }
};

/* Day jobs inside the wall. */
const JOBS = {
  wood: { name: 'Woodcutting', short: 'Wood', spot: 'woodshed' },
  racks: { name: 'Racks & butchery', short: 'Racks', spot: 'racks' },
  tannery: { name: 'Tannery', short: 'Tannery', spot: 'tannery' },
  kennel: { name: 'Kennel', short: 'Dogs', spot: 'kennel' },
  radio: { name: 'Radio shack', short: 'Radio', spot: 'radio' },
  repair: { name: 'Wall repair', short: 'Repair', spot: 'wall' },
  hearth: { name: 'Fires & hearths', short: 'Fires', spot: 'hearth' },
  rest: { name: 'Rest', short: 'Rest', spot: 'bunk' }
};
const JOB_ORDER = ['wood', 'racks', 'tannery', 'kennel', 'radio', 'repair', 'hearth', 'rest'];

/* Night posts on the wall. */
const POSTS = {
  north: { name: 'North wall', short: 'N' },
  east: { name: 'East wall', short: 'E' },
  south: { name: 'South wall & gate', short: 'S' },
  west: { name: 'West wall', short: 'W' },
  sleep: { name: 'Asleep in the bunkhouse', short: 'Bed' }
};
const POST_ORDER = ['north', 'east', 'south', 'west', 'sleep'];
const RIFLE_POWER = { weak: 1, strong: 2, great: 3 };

/* ---------- The year ----------
   Ten days. Deep Cold: ice safe, cold deadly. Storms: nobody leaves. Soft Weeks: rotten ice, open rivers. */
const YEAR_DAYS = 10;
const SEASONS = [
  { id: 'cold', name: 'Deep Cold', from: 1, to: 5, temp: -34, spread: 7, wind: 14, iceBonus: 1 },
  { id: 'storm', name: 'Storms', from: 6, to: 7, temp: -26, spread: 5, wind: 46, iceBonus: .9 },
  { id: 'soft', name: 'the Soft Weeks', from: 8, to: 10, temp: -4, spread: 4, wind: 18, iceBonus: .35 }
];
const seasonOf = day => SEASONS.find(s => day >= s.from && day <= s.to) || SEASONS[0];
const HERD_DAYS = [2, 3, 4, 5, 8, 9, 10];    // days the great herd is passing the outpost
const SLED_DAY = 4;                          // the collective's freight sled comes on the Deep Cold ice road

/* ---------- Animals ---------- */
/* scale = half the body length in metres (the rifle's heart zone scales with it);
   h = height of the body's middle; bx = how far the body's middle sits ahead of the model's origin */
const ANIMALS = {
  cow: { name: 'elk cow', noun: 'elk', meat: 30, hide: 1, fat: 4, bone: 3, scraps: 3, scale: .75, h: 1.035, bx: -.06 },
  bull: { name: 'bull elk', noun: 'elk', meat: 40, hide: 1, fat: 6, bone: 4, scraps: 4, scale: .85, h: 1.17, bx: -.065 },
  calf: { name: 'elk calf', noun: 'little elk', meat: 12, hide: 1, fat: 1, bone: 1, scraps: 1, scale: .47, h: .64, bx: -.04 },
  giant: { name: 'giant deer', noun: 'deer', meat: 48, hide: 1, fat: 7, bone: 5, scraps: 5, scale: 1.15, h: 1.58, bx: -.09 },
  bear: { name: 'short-faced bear', noun: 'bear', meat: 34, hide: 1, fat: 10, bone: 4, scraps: 4, scale: 1.2, h: 1.35, bx: 0 }
};
/* Load each part takes in a pack. */
const LOAD = { meat: 1, hide: 3, fat: 1, bone: 1, scraps: 1, dry: 2, green: 2 };
const CARRY_PERSON = 14, CARRY_HAULER = 28, CARRY_SLED = 90;

/* ---------- Clothing (from leather) ---------- */
const CLOTHES = {
  coat: { name: 'Coat', leather: 3 },
  mitts: { name: 'Mitts', leather: 1 },
  boots: { name: 'Boots', leather: 2 }
};

/* ---------- Building and burning ---------- */
const COST = { wall: 4, fire: 2, pit: 0, repair: 1 };   // wood. Tomas pays less.
const SKIN = [ // light to deep skin ramps used to recolour the sprite face
  ['#ffd49f', '#ffb47b', '#ec9063'], ['#f2c08f', '#dc9a68', '#b9744c'], ['#d9a273', '#b87d52', '#8f5a38'],
  ['#c08a5c', '#9b6a43', '#734a2d'], ['#8f5f3e', '#6e472d', '#4d311f']
];
