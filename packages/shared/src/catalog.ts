import type { Collection, CollectionId, Gem, Kind, MetalId, Occasion, Option, Product } from './types.ts';

// The opening collection. Every piece is a drawing in packages/atelier with the same id.
// Prices are drafts for the business to confirm (docs/before-selling.md). They seed the database and are edited in Admin after that.

export const METALS: Record<MetalId, { name: string; long: string; mark: string; swatch: string }> = {
  platinum: { name: 'Platinum', long: '950 platinum', mark: '950', swatch: '#c9c8c5' },
  yellow: { name: 'Yellow gold', long: '18 ct yellow gold', mark: '750', swatch: '#d9b46a' },
  rose: { name: 'Rose gold', long: '18 ct rose gold', mark: '750', swatch: '#d7a184' },
  white: { name: 'White gold', long: '18 ct white gold', mark: '750', swatch: '#dcdad5' },
};
export const GEMS: Record<Gem, { name: string; swatch: string }> = {
  diamond: { name: 'Diamond', swatch: '#e9ecef' }, sapphire: { name: 'Sapphire', swatch: '#1c3a9c' }, emerald: { name: 'Emerald', swatch: '#0f6b48' }, ruby: { name: 'Ruby', swatch: '#a3142f' }, onyx: { name: 'Onyx', swatch: '#121214' },
};
export const CUTS: Record<string, string> = { round: 'round brilliant', oval: 'oval brilliant', cushion: 'cushion brilliant', pear: 'pear', marquise: 'marquise', emerald: 'emerald cut', asscher: 'square step cut', baguette: 'baguette', taper: 'tapered baguette', tablet: 'flat tablet' };
export const KINDS: Record<Kind, string> = { rings: 'Rings', necklaces: 'Necklaces', pendants: 'Pendants', bracelets: 'Bracelets', earrings: 'Earrings', cufflinks: 'Cufflinks' };
export const OCCASIONS: Record<Occasion, string> = { engagement: 'An engagement', wedding: 'A wedding', anniversary: 'An anniversary', birthday: 'A birthday', evening: 'A grand evening', 'every-day': 'Every day' };

const sizes = (from: number, to: number): Option[] => Array.from({ length: to - from + 1 }, (_, i) => ({ id: String(from + i), label: String(from + i) }));
const W = sizes(48, 60), M = sizes(56, 68), one = (label: string): Option[] => [{ id: 'one', label }];
const euros = (p: Partial<Record<MetalId, number>>) => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v * 100])) as Partial<Record<MetalId, number>>;

export const products: Product[] = [
  // --- Accent: the signature -----------------------------------------------------------------------------------------
  { id: 'accent-ring', name: 'Accent ring', kind: 'rings', collection: 'accent', line: 'An emerald cut held high between two tapered baguettes.', released: '2026-12', engagement: true, engraving: 24,
    description: 'The accent over the É is a small slanted stroke, wide at one end and narrow at the other. A tapered baguette has the same outline. We put one on each side of a long emerald cut and raised all three above the finger, so that light comes in from below as well as above.',
    craft: 'Four claws hold the centre stone by its cut corners. Each baguette rests between two end bars, on arms that rise out of the band.',
    metals: ['platinum', 'yellow', 'rose'], gems: ['diamond'], price: euros({ platinum: 46000, yellow: 45400, rose: 45400 }), options: W, occasions: ['engagement', 'anniversary'], goesWith: ['serment-band', 'accent-earrings', 'accent-pendant'] },
  { id: 'accent-pendant', name: 'Accent pendant', kind: 'pendants', collection: 'accent', line: 'Three accents, one for each É in the name.', released: '2026-12',
    description: 'Three tapered baguettes hang one below the other, each at the angle of a written accent. They are linked, not fixed, so the lowest one is always moving a little.',
    craft: 'Each stone sits in a closed collar of metal, the safest setting for something worn daily. The bail slides freely on the chain.',
    metals: ['yellow', 'platinum', 'rose'], gems: ['diamond'], price: euros({ yellow: 2950, platinum: 3250, rose: 2950 }), options: one('44 cm chain'), occasions: ['birthday', 'every-day'], goesWith: ['accent-earrings', 'accent-cuff', 'serment-band'] },
  { id: 'accent-earrings', name: 'Accent earrings', kind: 'earrings', collection: 'accent', line: 'A small accent, and a larger one swinging below it.', released: '2026-12',
    description: 'Two tapered baguettes in polished collars, set at the same slant and joined by a single ring. The upper one stays still on the ear. The lower one doesn’t.',
    craft: 'Collar-set by hand, with a post and butterfly back.',
    metals: ['yellow', 'platinum'], gems: ['diamond'], price: euros({ yellow: 5900, platinum: 6300 }), options: one('One size'), occasions: ['birthday', 'anniversary', 'every-day'], goesWith: ['accent-pendant', 'accent-ring', 'accent-cuff'] },
  { id: 'accent-cuff', name: 'Accent cuff', kind: 'bracelets', collection: 'accent', line: 'Polished gold, with five accents leaning across the wrist.', released: '2026-11',
    description: 'An open cuff that widens towards the front, where five tapered baguettes lean the way italic letters do. It goes on sideways, over the narrow part of the wrist.',
    craft: 'Solid and slightly sprung. The five collars grade in size, largest in the middle.',
    metals: ['yellow', 'platinum'], gems: ['diamond'], price: euros({ yellow: 8400, platinum: 9300 }), options: one('For wrists of 15 to 17 cm'), occasions: ['anniversary', 'every-day'], goesWith: ['accent-pendant', 'accent-earrings', 'orbe-hoops'] },

  // --- Serment: engagement and wedding ---------------------------------------------------------------------------------
  { id: 'elan-solitaire', name: 'Élan solitaire', kind: 'rings', collection: 'serment', line: 'One round brilliant on six fine claws.', released: '2026-10', engagement: true, engraving: 24,
    description: 'The plainest ring we make, and the one with nowhere to hide. The band narrows as it nears the stone, so your eye arrives there without being told to.',
    craft: 'Six claws, two gallery rails and an open basket. You can see straight through it from the side.',
    metals: ['platinum', 'yellow', 'rose'], gems: ['diamond'], price: euros({ platinum: 24500, yellow: 24200, rose: 24200 }), options: W, occasions: ['engagement'], goesWith: ['serment-band', 'ronde-band', 'point-studs'] },
  { id: 'aube-ring', name: 'Aube ring', kind: 'rings', collection: 'serment', line: 'An oval, with a line of light leading up to it.', released: '2026-11', engagement: true, engraving: 18,
    description: 'Small brilliants run up both sides of the band and stop just short of an oval centre stone. An oval looks larger than a round of the same weight, and it makes the hand look longer.',
    craft: 'The small stones sit in an open channel with beads of metal drawn up between them.',
    metals: ['platinum', 'yellow', 'rose'], gems: ['diamond'], price: euros({ platinum: 26800, yellow: 26400, rose: 26400 }), options: W, occasions: ['engagement'], goesWith: ['ronde-band', 'serment-band', 'goutte-pendant'] },
  { id: 'trinite-ring', name: 'Trinité ring', kind: 'rings', collection: 'serment', line: 'A cushion between two pears.', released: '2026-10', engagement: true, engraving: 24,
    description: 'Three stones, usually read as past, present and future. The pears point outward and tilt down along the finger, which keeps the ring low at the sides and high at the centre.',
    craft: 'Each stone has its own claw basket, joined underneath by a single bridge.',
    metals: ['platinum', 'yellow'], gems: ['diamond'], price: euros({ platinum: 31000, yellow: 30600 }), options: W, occasions: ['engagement', 'anniversary'], goesWith: ['serment-band', 'larme-earrings', 'ronde-band'] },
  { id: 'serment-band', name: 'Serment band', kind: 'rings', collection: 'serment', line: 'A wedding band with nothing to add.', released: '2026-10', wedding: true, engraving: 30,
    description: 'Three millimetres wide, softly domed outside and rounded inside, so it slips over the knuckle easily. It is made to sit flush against any of our engagement rings.',
    craft: 'Polished inside and out. There is room inside for a date, or a sentence only two people need to read.',
    metals: ['yellow', 'platinum', 'rose'], gems: [], price: euros({ yellow: 1450, platinum: 1900, rose: 1450 }), options: sizes(48, 66), occasions: ['wedding'], goesWith: ['elan-solitaire', 'accent-ring', 'meridien-band'] },
  { id: 'ronde-band', name: 'Ronde band', kind: 'rings', collection: 'serment', line: 'Round brilliants all the way round.', released: '2026-10', wedding: true,
    description: 'An unbroken circle of matched diamonds, with no beginning and no plain side to turn away. Because it can’t be resized, we measure twice.',
    craft: 'The stones share their beads, which leaves as little metal showing as possible.',
    metals: ['platinum', 'yellow', 'rose'], gems: ['diamond'], price: euros({ platinum: 6900, yellow: 6700, rose: 6700 }), options: W, occasions: ['wedding', 'anniversary'], goesWith: ['elan-solitaire', 'aube-ring', 'lumiere-line'] },
  { id: 'cadence-band', name: 'Cadence band', kind: 'rings', collection: 'serment', line: 'Twenty-one emerald cuts, side by side.', released: '2026-11', wedding: true,
    description: 'Step cuts don’t glitter. They open and close like blinds as the hand turns. Set in a full circle, they do it one after another.',
    craft: 'Two rails run round the ring, with a shared claw between each pair of stones.',
    metals: ['platinum', 'yellow'], gems: ['diamond'], price: euros({ platinum: 14800, yellow: 14500 }), options: W, occasions: ['wedding', 'anniversary'], goesWith: ['accent-ring', 'serment-band', 'accent-earrings'] },

  // --- Lumière: diamonds ----------------------------------------------------------------------------------------------------
  { id: 'lumiere-line', name: 'Lumière line bracelet', kind: 'bracelets', collection: 'lumiere', line: 'Fifty-two brilliants in one supple line.', released: '2026-10',
    description: 'A line bracelet stands or falls on its joints. Each stone here is its own small link, so the bracelet drapes over the wrist and falls back flat when you put it down.',
    craft: 'Fifty-two separate claw baskets, hinged to one another behind the stones.',
    metals: ['platinum', 'yellow'], gems: ['diamond'], price: euros({ platinum: 18900, yellow: 18500 }), options: one('17.5 cm'), occasions: ['anniversary', 'evening'], goesWith: ['point-studs', 'aurore-bangle', 'ronde-band'] },
  { id: 'aurore-bangle', name: 'Aurore bangle', kind: 'bracelets', collection: 'lumiere', line: 'Three rows of brilliants on an oval bangle.', released: '2026-11',
    description: 'The bangle is oval because wrists are. It keeps its face upward instead of spinning, and all three rows stay in view.',
    craft: 'Three open channels, joined at their walls, with two hundred and forty-three stones between them.',
    metals: ['platinum', 'rose'], gems: ['diamond'], price: euros({ platinum: 19800, rose: 19400 }), options: one('For wrists of 15 to 17 cm'), occasions: ['anniversary', 'evening'], goesWith: ['lumiere-line', 'orbe-hoops', 'point-studs'] },
  { id: 'point-studs', name: 'Point studs', kind: 'earrings', collection: 'lumiere', line: 'One carat for each ear.', released: '2026-10',
    description: 'Two round brilliants chosen as a pair, matched to each other before anything else. You will probably forget you are wearing them, which is the idea.',
    craft: 'Four claws and an open basket, with a post and butterfly back.',
    metals: ['platinum', 'yellow', 'rose'], gems: ['diamond'], price: euros({ platinum: 13200, yellow: 13000, rose: 13000 }), options: one('One size'), occasions: ['birthday', 'anniversary', 'wedding', 'every-day'], goesWith: ['elan-solitaire', 'goutte-pendant', 'lumiere-line'] },
  { id: 'orbe-hoops', name: 'Orbe hoops', kind: 'earrings', collection: 'lumiere', line: 'Hoops with brilliants on the side that shows.', released: '2026-11',
    description: 'Twenty-four stones run down the front of each hoop. The back is plain polished gold, comfortable against the neck and seen only by you.',
    craft: 'An open channel with drawn beads, closed by a hinged wire.',
    metals: ['rose', 'yellow', 'platinum'], gems: ['diamond'], price: euros({ rose: 4600, yellow: 4600, platinum: 4950 }), options: one('22 mm across'), occasions: ['birthday', 'every-day'], goesWith: ['accent-cuff', 'aurore-bangle', 'accent-pendant'] },
  { id: 'goutte-pendant', name: 'Goutte pendant', kind: 'pendants', collection: 'lumiere', line: 'A pear-shaped diamond in a ring of smaller ones.', released: '2026-10',
    description: 'A pear is half round brilliant, half marquise, and it has to be cut so that the two halves agree. This one hangs point up from a single small stone.',
    craft: 'The centre stone is claw-set, with a V-shaped guard over the point. The surround sits just below its girdle.',
    metals: ['platinum', 'yellow'], gems: ['diamond'], price: euros({ platinum: 28500, yellow: 28200 }), options: one('44 cm chain'), occasions: ['anniversary', 'evening', 'wedding'], goesWith: ['point-studs', 'aube-ring', 'lumiere-line'] },

  // --- Jardin minéral: coloured stones ----------------------------------------------------------------------------------------
  { id: 'verger-ring', name: 'Verger ring', kind: 'rings', collection: 'jardin-mineral', line: 'A step-cut emerald with diamond accents.', released: '2026-11', engagement: true, engraving: 24, set: { centre: 'emerald' },
    description: 'The emerald cut was worked out for this stone. Its cropped corners protect a crystal that chips easily, and its long facets let you look into the green instead of bouncing you off it.',
    craft: 'Four claws at the cropped corners, where an emerald is strongest. Tapered baguettes on either side.',
    metals: ['yellow', 'platinum'], gems: ['emerald', 'diamond'], price: euros({ yellow: 32000, platinum: 32600 }), options: W, occasions: ['engagement', 'anniversary'], goesWith: ['verger-earrings', 'serment-band', 'accent-cuff'] },
  { id: 'verger-earrings', name: 'Verger earrings', kind: 'earrings', collection: 'jardin-mineral', line: 'Two emeralds, each under a leaf.', released: '2026-11', set: { centre: 'emerald' },
    description: 'A marquise diamond stands upright on the ear with a small brilliant under it, and from that hangs an emerald in a fine diamond surround.',
    craft: 'The emerald hangs on its own ring and moves separately from the stones above it.',
    metals: ['yellow', 'platinum'], gems: ['emerald', 'diamond'], price: euros({ yellow: 21500, platinum: 21900 }), options: one('One size'), occasions: ['evening', 'anniversary'], goesWith: ['verger-ring', 'aurore-bangle', 'trois-jardins-ring'] },
  { id: 'couronne-ring', name: 'Couronne ring', kind: 'rings', collection: 'jardin-mineral', line: 'A cushion sapphire, crowned with diamonds.', released: '2026-10', engagement: true, engraving: 18, set: { centre: 'sapphire' },
    description: 'A blue sapphire with softly rounded corners, ringed by brilliants that follow its outline exactly. Seen from the side, the ring of stones floats just clear of the band.',
    craft: 'The surround is drawn from the outline of the centre stone, so the gap between them is even all the way round.',
    metals: ['yellow', 'platinum'], gems: ['sapphire', 'diamond'], price: euros({ yellow: 17400, platinum: 17900 }), options: W, occasions: ['engagement', 'birthday'], goesWith: ['ronde-band', 'point-studs', 'grenade-pendant'] },
  { id: 'grenade-pendant', name: 'Grenade pendant', kind: 'pendants', collection: 'jardin-mineral', line: 'A cushion ruby, the red of a split pomegranate.', released: '2026-11', set: { centre: 'ruby' },
    description: 'Ruby and sapphire are the same mineral. A trace of chromium makes the difference, and it makes ruby glow faintly in daylight as well as reflect it.',
    craft: 'Claw-set in a surround of brilliants, on a fine trace chain.',
    metals: ['yellow', 'platinum'], gems: ['ruby', 'diamond'], price: euros({ yellow: 12400, platinum: 12800 }), options: one('44 cm chain'), occasions: ['birthday', 'anniversary'], goesWith: ['couronne-ring', 'orbe-hoops', 'accent-cuff'] },
  { id: 'trois-jardins-ring', name: 'Trois Jardins ring', kind: 'rings', collection: 'jardin-mineral', line: 'Emerald, ruby and sapphire in one bouquet.', released: '2026-12', limited: true, set: { centre: 'emerald', '11': 'ruby', '22': 'sapphire' },
    description: 'Three ovals, three colours, thirty diamonds. The clusters sit at slightly different heights, the way flowers do in a hand-tied bunch, and the band divides in two to hold them.',
    craft: 'Thirty-three separate settings on a divided band. Each one takes a full set of claws.',
    metals: ['yellow'], gems: ['emerald', 'ruby', 'sapphire', 'diamond'], price: euros({ yellow: 16800 }), options: sizes(50, 56), occasions: ['anniversary', 'evening', 'birthday'], goesWith: ['verger-earrings', 'grenade-pendant', 'aurore-bangle'] },

  // --- Clair-obscur: high jewelry, shown in person ----------------------------------------------------------------------------------
  { id: 'cascade-collar', name: 'Cascade collar', kind: 'necklaces', collection: 'clair-obscur', line: 'Twenty-seven falls of diamonds, longest at the heart.', released: '2026-12', limited: true,
    description: 'A single row of brilliants follows the neck. From it hang twenty-seven drops, each made of a round, two marquises spread like leaves, and a pear. They lengthen towards the front and end in one large pear.',
    craft: 'Each drop is claw-set stone by stone and hangs separately, so the collar moves with every breath.',
    metals: ['platinum'], gems: ['diamond'], price: null, options: one('40 cm'), occasions: ['evening', 'wedding'], goesWith: ['larme-earrings', 'lumiere-riviere', 'aurore-bangle'] },
  { id: 'lumiere-riviere', name: 'Lumière rivière', kind: 'necklaces', collection: 'clair-obscur', line: 'Eighty-one diamonds, graded like a river.', released: '2026-10',
    description: 'Rivière is French for river, and the name for a necklace made of nothing but stones. These grow from just over three millimetres at the clasp to seven at the front, a change too gradual to catch.',
    craft: 'Finding eighty-one stones that match in colour and step evenly in size takes longer than setting them.',
    metals: ['platinum'], gems: ['diamond'], price: null, options: one('43 cm'), occasions: ['evening', 'wedding', 'anniversary'], goesWith: ['larme-earrings', 'lumiere-line', 'point-studs'] },
  { id: 'larme-earrings', name: 'Larme earrings', kind: 'earrings', collection: 'clair-obscur', line: 'A pear above, a larger pear below.', released: '2026-11',
    description: 'The upper pear points down inside a ring of brilliants. The lower one hangs free, point up, held by claws so fine that it looks unsupported.',
    craft: 'Two articulated joints let the drop swing and turn.',
    metals: ['platinum'], gems: ['diamond'], price: null, options: one('One size'), occasions: ['evening', 'wedding'], goesWith: ['cascade-collar', 'lumiere-riviere', 'trinite-ring'] },
  { id: 'floraison-earrings', name: 'Floraison earrings', kind: 'earrings', collection: 'clair-obscur', line: 'Five flowers on a trellis of gold wire.', released: '2026-12', limited: true,
    description: 'Long earrings built like an espaliered tree. Pear-shaped petals open round small brilliants, marquise leaves fill the gaps, and a single pear hangs from the lowest branch.',
    craft: 'Eighty-four stones across the pair, on a frame of drawn wire that you can see through.',
    metals: ['yellow', 'platinum'], gems: ['diamond'], price: null, options: one('64 mm long'), occasions: ['evening', 'wedding'], goesWith: ['nuit-ring', 'cascade-collar', 'trois-jardins-ring'] },
  { id: 'nuit-ring', name: 'Nuit ring', kind: 'rings', collection: 'clair-obscur', line: 'A five-carat sapphire inside fourteen diamond rays.', released: '2026-12', limited: true, set: { centre: 'sapphire' },
    description: 'Fourteen marquise diamonds stand around an oval sapphire, tilted outward like the rays in an engraving of the sun. The centre is as dark as the hour it is named after.',
    craft: 'Each ray has its own setting, soldered to the central basket at an angle.',
    metals: ['platinum'], gems: ['sapphire', 'diamond'], price: null, options: sizes(50, 56), occasions: ['evening', 'anniversary'], goesWith: ['larme-earrings', 'couronne-ring', 'cascade-collar'] },

  // --- Méridien: for men ------------------------------------------------------------------------------------------------------------
  { id: 'sceau-signet', name: 'Sceau signet', kind: 'rings', collection: 'meridien', line: 'Onyx in a heavy gold collar.', released: '2026-11', men: true, engraving: 16, set: { centre: 'onyx' },
    description: 'The shape of an old seal ring, with the crest left out. A slab of black onyx takes its place, polished flat, with cropped corners that echo our emerald cuts.',
    craft: 'The band grows from four millimetres at the back to more than twelve at the shoulders, and it is solid throughout.',
    metals: ['yellow', 'platinum'], gems: ['onyx'], price: euros({ yellow: 3400, platinum: 4100 }), options: M, occasions: ['birthday', 'every-day'], goesWith: ['carre-cufflinks', 'meridien-band', 'serment-band'] },
  { id: 'meridien-band', name: 'Méridien band', kind: 'rings', collection: 'meridien', line: 'Satin metal, with baguettes sunk along the middle.', released: '2026-11', men: true, wedding: true, engraving: 30,
    description: 'Baguette diamonds lie end to end in a groove, below the surface where nothing can catch them. The metal is brushed, so daily scratches join the finish instead of spoiling it.',
    craft: 'Two flat walls hold the stones along their long edges. No claws, nothing that stands proud.',
    metals: ['platinum', 'yellow'], gems: ['diamond'], price: euros({ platinum: 4900, yellow: 4600 }), options: M, occasions: ['wedding', 'every-day'], goesWith: ['serment-band', 'sceau-signet', 'carre-cufflinks'] },
  { id: 'carre-cufflinks', name: 'Carré cufflinks', kind: 'cufflinks', collection: 'meridien', line: 'Square step-cut sapphires for a French cuff.', released: '2026-10', men: true, set: { centre: 'sapphire' },
    description: 'Two sapphires with cropped corners and stepped sides, deep enough in colour to pass for black until the light finds them.',
    craft: 'A thick closed collar, with a solid bar at the back that turns to lock.',
    metals: ['platinum', 'yellow'], gems: ['sapphire'], price: euros({ platinum: 14200, yellow: 13800 }), options: one('One size'), occasions: ['wedding', 'evening', 'birthday'], goesWith: ['sceau-signet', 'meridien-band', 'serment-band'] },
];

export const collections: Collection[] = [
  { id: 'accent', name: 'Accent', kind: 'The signature', line: 'The mark over the É, cut in diamond.', picture: { key: 'accent-ring-macro', alt: 'Emerald-cut diamond between two tapered baguettes, close up' }, products: ['accent-ring', 'accent-pendant', 'accent-earrings', 'accent-cuff'],
    text: ['Our name has three accents in it. Each is a short stroke, wider at one end than the other, set at an angle.', 'A tapered baguette is the same shape. It is an old cut, mostly used to fill the space beside a more important stone. Here it is the important stone, or it stands next to one as an equal.'] },
  { id: 'serment', name: 'Serment', kind: 'Engagement and wedding', line: 'Rings for a promise.', picture: { key: 'e-vow', alt: 'A diamond solitaire and a plain wedding band on ivory silk' }, products: ['elan-solitaire', 'accent-ring', 'aube-ring', 'trinite-ring', 'verger-ring', 'couronne-ring', 'serment-band', 'ronde-band', 'cadence-band', 'meridien-band'],
    text: ['Serment means oath. These are the rings people give when they make one, and the bands that go beside them.', 'All of them can be made with a different stone, a different shape or another metal. Begin in the ring atelier, or sit down with us.'] },
  { id: 'lumiere', name: 'Lumière', kind: 'Diamonds', line: 'Diamonds in rows, circles and single drops.', picture: { key: 'e-riviere', alt: 'A line of graded diamonds curving across black silk' }, products: ['lumiere-line', 'aurore-bangle', 'point-studs', 'orbe-hoops', 'goutte-pendant', 'lumiere-riviere', 'ronde-band'],
    text: ['A cut diamond is a set of mirrors. It gives back the light that falls on it, broken up and rearranged, and does nothing at all in the dark.', 'So we begin with the light. Settings are left open underneath, walls are kept low, and wherever two stones can share one bead of metal, they do.'] },
  { id: 'jardin-mineral', name: 'Jardin minéral', kind: 'Precious gemstones', line: 'Emerald, sapphire and ruby.', picture: { key: 'e-stones', alt: 'Loose emerald, sapphire, ruby and diamonds scattered on black silk' }, products: ['verger-ring', 'verger-earrings', 'couronne-ring', 'grenade-pendant', 'trois-jardins-ring', 'nuit-ring'],
    text: ['Colour in a gemstone is an accident of chemistry. A little chromium turns one crystal red and another one green.', 'No two coloured stones are alike, so each of these pieces is finished around the stone we find for it. Ask us what we have, and we’ll show you.'] },
  { id: 'clair-obscur', name: 'Clair-obscur', kind: 'High jewelry', line: 'One of each. Shown in person.', picture: { key: 'e-cascade', alt: 'A diamond collar with pear-shaped drops, lying on black silk' }, products: ['cascade-collar', 'lumiere-riviere', 'larme-earrings', 'floraison-earrings', 'nuit-ring'],
    text: ['Clair-obscur is what painters call the play of strong light against deep shadow. These five pieces were designed for it.', 'They aren’t sold online. If one interests you, ask for an appointment. We’ll talk about stones first, and about price before any work begins.'] },
  { id: 'meridien', name: 'Méridien', kind: 'For men', line: 'Weight, flat planes and very little shine.', picture: { key: 'sceau-signet-noir', alt: 'Gold signet ring set with black onyx, on pale stone in sunlight' }, products: ['sceau-signet', 'meridien-band', 'carre-cufflinks', 'serment-band'],
    text: ['A signet, a band and a pair of cufflinks. They are made thicker than they need to be, because you notice it when you pick them up.'] },
];

export const productById = (id: string) => products.find((p) => p.id === id);
export const collectionById = (id: string) => collections.find((c) => c.id === (id as CollectionId));
export const skuOf = (product: string, metal: string, option: string) => `${product}.${metal}.${option}`;
export interface Variant { product: Product; metal: MetalId; option: Option; price: number }
/** Only what can be bought has a SKU. Pieces shown in person have none. */
export function parseSku(sku: string): Variant | null {
  const [id = '', m = '', o = '', extra] = sku.split('.'); const product = productById(id), metal = m as MetalId, option = product?.options.find((x) => x.id === o), price = product?.price?.[metal];
  return product && option && price && !extra && product.metals.includes(metal) ? { product, metal, option, price } : null;
}
export const allSkus = () => products.flatMap((p) => (p.price ? p.metals.flatMap((m) => p.options.map((o) => skuOf(p.id, m, o.id))) : []));
export const listPrice = (p: Product) => (p.price ? Math.min(...p.metals.map((m) => p.price![m]!)) : null);
export const detailOf = (v: Variant) => [METALS[v.metal].name, v.product.options.length > 1 ? `size ${v.option.label}` : ''].filter(Boolean).join(', ');

/** The rooms of the shop, in the order they are listed. */
export const ROOMS: { id: string; name: string; line: string; has: (p: Product) => boolean }[] = [
  { id: 'high-jewelry', name: 'High jewelry', line: 'Five pieces, one of each, shown by appointment.', has: (p) => p.collection === 'clair-obscur' },
  { id: 'engagement-rings', name: 'Engagement rings', line: 'Each can be made with the stone, shape and metal you choose.', has: (p) => !!p.engagement },
  { id: 'wedding-bands', name: 'Wedding bands', line: 'Plain, set with diamonds, or satin.', has: (p) => !!p.wedding },
  { id: 'bridal', name: 'Bridal', line: 'For the proposal, the day itself, and the ears and wrists in between.', has: (p) => !!p.engagement || p.occasions.includes('wedding') },
  { id: 'rings', name: 'Rings', line: 'From a plain band to a bouquet of three colours.', has: (p) => p.kind === 'rings' },
  { id: 'necklaces', name: 'Necklaces', line: 'Collars, rivières and pendants.', has: (p) => p.kind === 'necklaces' || p.kind === 'pendants' },
  { id: 'pendants', name: 'Pendants', line: 'One stone, or three, on a fine chain.', has: (p) => p.kind === 'pendants' },
  { id: 'bracelets', name: 'Bracelets and bangles', line: 'Supple lines, an oval bangle and an open cuff.', has: (p) => p.kind === 'bracelets' },
  { id: 'earrings', name: 'Earrings', line: 'Studs, hoops and long drops.', has: (p) => p.kind === 'earrings' },
  { id: 'diamonds', name: 'Diamond jewelry', line: 'Pieces set with diamonds and nothing else.', has: (p) => p.gems.length === 1 && p.gems[0] === 'diamond' },
  { id: 'gemstones', name: 'Gemstone jewelry', line: 'Emerald, sapphire, ruby and onyx.', has: (p) => p.gems.some((g) => g !== 'diamond') },
  { id: 'mens', name: 'Men’s jewelry', line: 'A signet, bands and cufflinks.', has: (p) => !!p.men || p.id === 'serment-band' },
  { id: 'limited-editions', name: 'Limited editions', line: 'Made in very small numbers, and not repeated.', has: (p) => !!p.limited },
  { id: 'new', name: 'New arrivals', line: 'The latest to leave the drawing board.', has: (p) => p.released >= '2026-12' },
];
