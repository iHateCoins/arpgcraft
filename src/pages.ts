import { regions } from "./campaign.ts";
import { materials, relics } from "./loot.ts";
import { orbs } from "./orbs.ts";
import { classNames } from "./characters.ts";
export const sections = [
  "Field observations",
  "Artifice",
  "Attunement",
  "The condemned",
  "Antiquities",
  "Correspondence",
  "Personal reflections",
  "Restricted research",
];
export type Page = {
  id: string;
  section: number;
  key: string;
  goal: number;
  title: string;
  task: string;
  body: string;
};
export const pages: Page[] = [];
function add(
  section: number,
  key: string,
  goal: number,
  title: string,
  task: string,
  body: string,
) {
  pages.push({ id: key + "." + goal, section, key, goal, title, task, body });
}
export const landscapes = [
  "The oldest cottages face inland. The settlers built them before they gave up watching for a ship home.",
  "The lower bells still sound the change of shift. Someone has been oiling the ropes.",
  "Every oak bears the same scar, three hands above the roots. Even the saplings.",
  "The guard at the gate still asks for the watchword. The tongue has worn through the lower jaw.",
  "The salt road runs straight into a wall of glass. Cart tracks continue on the other side.",
  "Six roads meet beneath the spires. The warning on each milestone faces those leaving.",
];
export const bosses = [
  "The first settlers put up fences against the wolves. Their children built walls.",
  "A maker’s mark sits beneath each eye. Six signatures, all in the same hand.",
  "The ice beneath her feet holds the impressions of bare feet walking the other way.",
  "The herald has read his titles every morning for nine hundred years. He is nearly through.",
  "Beneath the scales a strip of ceremonial braid still carries the royal colours.",
  "I have translated the last inscription six times. ‘Let us remain.’",
];
const reports = [
  "The expedition chest grew warm when Gorath fell, twelve miles from the workshop. Whatever ties the finder to the find, distance seems to trouble it very little.",
  "I mistook the narrow grooves in the foundry floor for drains. Each fits a glyph edgewise. At full speed the Widow could have supplied our entire army in a season.",
  "A sliver from the Mirror Pool has thawed. Its veins form the same figure I use to ward a breastplate. It grew another vein overnight.",
  "Nine petitioners begged the Crown for the use of a healing mark. All nine were refused. The stable accounts record its use on a favourite mare.",
  "Mordren carried a brass key fused to the bone. It fits the firing mechanism on the inside of the caldera. Someone here gave the order.",
  "I spent years translating the word for ‘sheath’. Beside it in the Citadel primer is a drawing of human skin. The first inscriptions were made in living flesh. Our celebrated weapons were a classroom exercise.",
];
const letters = [
  "To the Ministry of Justice — Enter sedition on the public roll. The petitioner’s pardon and appointment to the Chair depend upon delivery of the Citadel research. Kindly see that the trunk of instruments travels dry.",
  "To my former tutor — I have my proof. The effects persisted all the way to the den. I hope you have kept the little wager we made in the faculty garden.",
  "Office of Supply — Your estimate of daily production has been forwarded to the Admiralty. They request the dimensions of the small presses.",
  "To the chair of Natural Philosophy — Please arrange for a botanist to attend my next reading. I am prepared to endure a certain amount of laughter.",
  "Ministry of Justice — Your request for the names of those denied treatment falls outside the scope of your appointment. Forward the stable records.",
  "Unsent — I found the firing orders. There are children’s names on the back, in a careful hand. I cannot tell whether this was a list of survivors.",
  "Draft for the Collegium — The attached translation will establish my claim to the Chair. I have omitted the plate showing the subject awake. It adds little to the argument.",
  "To the harbourmaster — Strike one name from the expedition roll. The bearer has earned a place here and may take all personal effects. Please issue a receipt this time.",
];
add(5, "orders", 1, "Passage approved", "Establish the workshop", letters[0]);
regions.forEach((r, i) => {
  add(
    0,
    "road",
    i * 10 + 1,
    r.name,
    "Clear " + r.paths.split("|")[0],
    landscapes[i],
  );
  add(0, "road", i * 10 + 10, r.boss, "Defeat " + r.boss, reports[i]);
  add(
    5,
    "letter",
    i + 1,
    [
      "A small wager",
      "Requisition",
      "A second opinion",
      "Outside your remit",
      "The firing orders",
      "A claim to the Chair",
    ][i],
    "Clear " + r.name,
    letters[i + 1],
  );
});
add(5, "retired", 1, "Discharge papers", "Retire a victor", letters[7]);
type Row = [string, number, string, string, string];
function group(s: number, rows: Row[]) {
  for (const row of rows) add(s, ...row);
}
group(0, [
  [
    "kills",
    10,
    "The reckoning",
    "Slay 10 enemies",
    "The charcoal marks on the door are a count. I have asked them to use the ledger. We rent the door.",
  ],
  [
    "kills",
    100,
    "A practical index",
    "Slay 100 enemies",
    "My alphabetical catalogue has failed. The hunters call seven quite different animals ‘that bastard’.",
  ],
  [
    "kills",
    1000,
    "Common anatomy",
    "Slay 1,000 enemies",
    "A thousand specimens, and the same fine silver thread in every spine I have examined.",
  ],
  [
    "kills",
    5000,
    "A correction",
    "Slay 5,000 enemies",
    "Under magnification the thread has joints. I have withdrawn my paper on the subject.",
  ],
  [
    "clears",
    10,
    "Road money",
    "Return safely 10 times",
    "The ferryman now accepts my signature in place of coin. I had forgotten what standing in a community felt like.",
  ],
  [
    "clears",
    50,
    "Surveyor’s ink",
    "Return safely 50 times",
    "My first map was drawn in blood on a shirt cuff. The copyist has faithfully reproduced the button.",
  ],
  [
    "clears",
    250,
    "A well-worn road",
    "Return safely 250 times",
    "Our path markers have acquired little shelves. People leave apples there for the walk back.",
  ],
  [
    "boss",
    10,
    "Old tracks",
    "Win 10 boss fights",
    "I asked if the beast looked familiar. The answer was that it knew where to find the traps.",
  ],
]);
export const inscriptions = [
  "The mark took. I shall allow myself a small measure of satisfaction before attempting to reproduce it.",
  "Two marks share an edge. When I filed it smooth, both began to sing.",
  "There is a brief instant between inscriptions when the metal remembers the shape of the ore.",
  "Silver runs along the old lines first. I can add a clause without disturbing the original hand.",
  "I left a blank on the plate for my signature. The gold filled it with instructions of its own.",
  "For a moment all the old marks were visible together. How many hands have worked this piece?",
  "The sixth notch on my gauge is almost worn away. No surviving tool has a seventh.",
  "A word can be taken out. The pause where it stood is audible if one holds the piece to the ear.",
  "Turn the prism slightly and the figures change. The boundaries hold. I could spend a lifetime measuring them.",
];
orbs.forEach((o, i) =>
  add(
    1,
    "orb" + i,
    1,
    [
      "A promising beginning",
      "Shared edges",
      "A clean slate",
      "Silver script",
      "A crowded page",
      "Palimpsest",
      "In the margin",
      "An audible absence",
      "The limits of light",
    ][i],
    "Use " + o.name,
    inscriptions[i],
  ),
);
const samples = [
  "The salt leaves a red line around every old scar on my fingers.",
  "A shard left in the rain rang three times before the lightning came.",
  "The resin holds a perfect impression of my thumb. It has a pulse of its own.",
  "The filings align themselves in ranks. A magnet merely confuses them.",
  "The coal goes cold when I hold my breath. I have asked a colleague to repeat the test.",
  "The dust settles into constellations. The navigator recognised the sky of her childhood, south of the Empire.",
];
materials.forEach((m, i) =>
  add(1, "temper" + i, 1, m.name, "Temper with " + m.name, samples[i]),
);
group(1, [
  [
    "craft",
    10,
    "Bench work",
    "Craft 10 times",
    "My hands have stopped shaking. I shall have to find a new excuse for the handwriting.",
  ],
  [
    "craft",
    100,
    "A decent chisel",
    "Craft 100 times",
    "My most useful instrument remains a sharpened spoon from the prison galley.",
  ],
  [
    "craft",
    500,
    "Corresponding member",
    "Craft 500 times",
    "I still address each discovery to my tutor. I ran out of envelopes last winter.",
  ],
  [
    "craft",
    1000,
    "Master’s copy",
    "Craft 1,000 times",
    "I have begun a primer for an apprentice. The first page concerns burns.",
  ],
  [
    "broken",
    1,
    "Under the hammer",
    "Dismantle an item",
    "The metal yielded first. The inscription hung in the air a moment longer.",
  ],
  [
    "broken",
    100,
    "Sweepings",
    "Dismantle 100 items",
    "The floorboards are worth more than the building. I have purchased both.",
  ],
  [
    "rescued",
    1,
    "A word saved",
    "Recover a glyph by dismantling",
    "One intact letter among the filings. I lifted it on the tip of a wet brush.",
  ],
  [
    "rescued",
    50,
    "Collected works",
    "Recover 50 glyphs by dismantling",
    "Laid side by side the fragments read like a prayer. I suspect my arrangement is at fault.",
  ],
  [
    "six",
    1,
    "A full hand",
    "Craft gear bearing six modifiers",
    "Six voices in a space the width of a thumbnail. I can distinguish each by pitch.",
  ],
  [
    "rareCraft",
    10,
    "A private standard",
    "Craft rare gear 10 times",
    "The assay office would have no scale for these pieces. I have named the upper grades myself.",
  ],
]);
group(2, [
  [
    "found",
    1,
    "The first bond",
    "Bring back equipment",
    "I asked to borrow the find. In my hand the letters dimmed. Across the room its owner felt a sudden chill.",
  ],
  [
    "found",
    100,
    "The expedition chest",
    "Bring back 100 items",
    "At night the locks keep time with the sleeper upstairs.",
  ],
  [
    "found",
    1000,
    "Inventory",
    "Bring back 1,000 items",
    "A clerk suggested sorting by owner. One need only wait for a sneeze.",
  ],
  [
    "glyph",
    10,
    "A sympathetic hand",
    "Bring back 10 glyphs",
    "With permission I guided the finder’s hand. The glyph responded to my tools through the bond.",
  ],
  [
    "glyph",
    100,
    "Salt water",
    "Bring back 100 glyphs",
    "A box of specimens went aboard the supply ship. At the reef every mark went dark. The finder stood beside me on shore.",
  ],
  [
    "glyph",
    500,
    "A proposal",
    "Bring back 500 glyphs",
    "I have asked for passage home for a single finder. The Ministry returned a copy of the law of exile.",
  ],
  [
    "equip",
    10,
    "Second skin",
    "Equip 10 pieces",
    "Three sizes too large yesterday. Today the lining fits the finder down to the missing finger.",
  ],
  [
    "temper",
    10,
    "A common solvent",
    "Temper 10 times",
    "Local substances let the marks run like ink. The bond itself survives the washing.",
  ],
  [
    "rare",
    1,
    "Many voices",
    "Bring back a rare item",
    "Several instructions share one bond. Our best Imperial fittings require a separate clasp for each.",
  ],
  [
    "rare",
    50,
    "The witness",
    "Bring back 50 rare items",
    "Every signature differs. The same tiny witness mark appears beside them all.",
  ],
]);
const testimony = [
  "The knight took the oath standing, out of habit. Halfway through we both remembered who had stripped the rank.",
  "A lecturer once paid by the word. I have agreed to pay by the expedition.",
  "We spent the evening arguing whether a spirit axe is an instrument of study. I lost a table.",
  "Our ranger read the weather from the way the gulls sat. I had unpacked three instruments to do the same.",
  "I paid for a demonstration of the second dagger. I should have specified whose purse to use.",
  "We sat in silence until the kettle boiled. For an hour afterwards the workshop seemed too loud.",
];
classNames.forEach((c, i) =>
  add(3, "hire" + c, 1, c + "’s account", "Recruit a " + c, testimony[i]),
);
group(3, [
  [
    "hired",
    1,
    "Terms of service",
    "Hire a champion",
    "They keep the gold they carry. I keep the work they pay for. Each of us considers the other a poor negotiator.",
  ],
  [
    "hired",
    10,
    "The passenger roll",
    "Hire 10 champions",
    "Three convictions for sedition on one sheet. One led a riot, one printed the news and one sold the paper.",
  ],
  [
    "hired",
    50,
    "An old charge",
    "Hire 50 champions",
    "I recognised the wording of my own conviction today. They even left in the spelling mistake.",
  ],
  [
    "dead",
    1,
    "The hour of death",
    "Lose a champion",
    "At noon every mark in the chest faded at once. Word reached me at dusk. I had already set the table for one.",
  ],
  [
    "dead",
    10,
    "Before breakfast",
    "Lose 10 champions",
    "I now check the chest before breakfast. It is easier than learning the news halfway through a meal.",
  ],
  [
    "dead",
    100,
    "Professional detachment",
    "Lose 100 champions",
    "I no longer ask whether they have family.",
  ],
  [
    "retired",
    3,
    "Neighbours",
    "Retire 3 victors",
    "Three former expeditions now share a garden beside the quay. They grow excellent onions.",
  ],
  [
    "road",
    29,
    "Halfway inland",
    "Reach the Mirror Pool",
    "We are farther from the landing than the width of my home province. The writ of exile still fits in a pocket.",
  ],
  [
    "road",
    59,
    "The last ascent",
    "Reach the Crownless",
    "I had a speech prepared. At the foot of the stairs my companion asked me only to check the buckles.",
  ],
]);
const relicNotes = [
  "The tooth has a hole through the root, worn smooth by a cord. Someone kept Gorath close once.",
  "Inside the coil is a short length of hair braided with copper. The machine kept a keepsake.",
  "Warm it in the palm and a name appears beneath the frost. The same name is carved on the oldest tree.",
  "Pressed into wax the seal leaves the impression of an open door. The royal archives use a closed one.",
  "The ring beats twice for each beat of the wearer. I wonder which of the two is listening.",
  "A point of light moves slowly round the inner rim. The star it follows is absent from our charts.",
];
relics.forEach((r, i) =>
  add(
    4,
    "relic" + i,
    1,
    r,
    "Recover the unique from " + regions[i].boss,
    relicNotes[i],
  ),
);
export const makes = [
  "The Vanguard mark faces the enemy. On surviving pieces it is usually the first detail worn away.",
  "A Watch stamp hides beneath the lining, where a sentry could touch it without breaking formation.",
  "Every Scout fitting carries an extra loop. Even their smiths expected them to come back laden.",
  "The Seeker emblem is a small open eye. Gold leaf survives only in the pupil.",
];
makes.forEach((body, i) =>
  add(
    4,
    "make" + i,
    1,
    ["Vanguard", "Watch", "Scout", "Seeker"][i],
    "Bring back " + ["Vanguard", "Watch", "Scout", "Seeker"][i] + " gear",
    body,
  ),
);
group(6, [
  [
    "soldUnique",
    1,
    "A curious decision",
    "Sell a unique item",
    "I trust the proceeds were worth the loss of an irreplaceable opportunity for scientific inquiry.",
  ],
  [
    "rerolls",
    50,
    "Diminishing returns",
    "Reroll one item 50 times",
    "I am beginning to suspect the original configuration was perfectly adequate.",
  ],
  [
    "dry",
    10,
    "A matter of probability",
    "Dismantle 10 items in succession without recovery",
    "I have reviewed my calculations twice. I have also replaced the table.",
  ],
  [
    "close",
    1,
    "An unnecessary risk",
    "Win a boss fight below 1% life",
    "My recommendation that we postpone departure appears to have been technically incorrect.",
  ],
  [
    "unhurt",
    1,
    "No charge",
    "Defeat a boss without losing life",
    "The surgeon charged us for boiling the water.",
  ],
  [
    "preserved",
    1,
    "A second use",
    "Preserve a glyph while crafting",
    "I have entered the expense in pencil.",
  ],
  [
    "spent",
    10000,
    "An expensive education",
    "Invest 10,000 gold in research",
    "I have begun keeping two ledgers. One for myself and one for eventual submission to the Collegium.",
  ],
  [
    "spent",
    1,
    "Patronage",
    "Fund a research project",
    "My first patron paid in a mixture of clipped silver and copper. I shall insist upon a plaque at the Academy.",
  ],
  [
    "perfect",
    1,
    "A remarkable specimen",
    "Roll at least four modifiers, all at the best tier for the base",
    "I spent the evening trying to improve this piece. For the first time in my career, I failed.",
  ],
  [
    "poor",
    1,
    "Paid in full",
    "Spend your last coin on research",
    "My patron has asked if the Academy provides supper. Tonight it does.",
  ],
  [
    "lost",
    1000,
    "The price of the road",
    "Lose 1,000 unspent gold across deaths",
    "There is now enough coin scattered along the road to pay for paving it.",
  ],
  [
    "uniqueBreak",
    1,
    "Peer review",
    "Dismantle a unique item",
    "My colleague objected to the experiment. The hammer had already fallen.",
  ],
]);
["On the fourth stroke", "A fifth instruction", "The wounded script"].forEach(
  (name, i) =>
    add(
      7,
      "plus" + i,
      1,
      name,
      "Clear Cinder Road on NG+" + (i + 1),
      [
        "On the fourth stroke the air tastes of metal. The pulse matches the interval in the Citadel primer. I have opened a second volume.",
        "Beside the fourth stroke the primer shows a fifth, in a heavier hand. The largest beasts appear to know this passage.",
        "Injured tissue draws the strokes closer together. By our own measurements, the wound itself strengthens the inscription.",
      ][i],
    ),
);
