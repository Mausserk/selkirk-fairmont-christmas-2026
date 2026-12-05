export interface HouseholdCard {
  id: 'dave_brenda' | 'rachel_gerry' | 'roxy_neil' | 'markus_tricia';
  label: string;
  members: string;
  badge: string;
  imageSrc: string;
  defaultDietary?: string[];
}

export interface OptionGroup {
  id:
    | 'coffee'
    | 'tea'
    | 'milk'
    | 'juice'
    | 'fruit'
    | 'yogurt'
    | 'bakery'
    | 'spreads'
    | 'dietary';
  title: string;
  subtitle: string;
  options: string[];
}

export interface WakeVibe {
  id: string;
  label: string;
  window: string;
}

export const HOUSEHOLDS: HouseholdCard[] = [
  {
    id: 'dave_brenda',
    label: 'Dave & Brenda',
    members: 'Grandpa & Grandma',
    badge: '2 blocks away · joining mornings',
    imageSrc: './assets/crew-dave-brenda.jpg',
  },
  {
    id: 'rachel_gerry',
    label: 'Rachel & Gerry',
    members: '+ Wesley (8) & Paige (6)',
    badge: 'Airbnb · Thu & Sat Warm Treats',
    imageSrc: './assets/crew-rachel-gerry.jpg',
  },
  {
    id: 'roxy_neil',
    label: 'Roxy & Neil',
    members: '+ Lily (1)',
    badge: 'Airbnb · Gluten-Free Zone Ready',
    imageSrc: './assets/crew-roxy-neil.jpg',
    defaultDietary: ['Gluten-Free (Celiac-Safe / Separate Toaster Zone)'],
  },
  {
    id: 'markus_tricia',
    label: 'Markus & Tricia',
    members: '+ Barclay (1.5)',
    badge: 'Airbnb · Continental Hosts',
    imageSrc: './assets/crew-markus-tricia.jpg',
  },
];

export const WAKE_VIBES: WakeVibe[] = [
  { id: 'early_bird', label: 'Early Bird', window: '6:00 – 7:15 AM' },
  { id: 'cruiser', label: 'Morning Cruiser', window: '7:15 – 8:30 AM' },
  { id: 'sleep_in', label: 'Sleep-In Club', window: '8:30 AM+' },
];

export const MORNING_MUG_GROUPS: OptionGroup[] = [
  {
    id: 'coffee',
    title: 'Coffee & Hot Drinks',
    subtitle: 'Tap everything your crew drinks in the morning',
    options: [
      'Drip / Brewed Coffee',
      'Decaf Coffee',
      'Not a coffee drinker',
    ],
  },
  {
    id: 'tea',
    title: 'Tea Station',
    subtitle: "Markus is bringing fancy Murchie's tea from Victoria!",
    options: [
      "Murchie's Black Tea (Markus bringing)",
      'Herbal / Peppermint / Chamomile Tea',
      'Green Tea / Chai',
    ],
  },
  {
    id: 'milk',
    title: 'Milk & Creamers',
    subtitle: 'For coffee, cereal, oats & toddler cups',
    options: [
      'Half & Half (10% Cream)',
      'Heavy / Whipping Cream',
      'Whole / Homogenized Milk (3.25%)',
      '2% Milk',
      'Oat Milk (Barista / Original)',
      'Almond Milk',
      'Lactose-Free Milk',
    ],
  },
  {
    id: 'juice',
    title: 'Morning Juice',
    subtitle: 'Optional chilled juice for the table',
    options: ['Orange Juice', 'Apple Juice', 'Skip juice'],
  },
];

export const CONTINENTAL_GROUPS: OptionGroup[] = [
  {
    id: 'fruit',
    title: 'Fresh Fruit',
    subtitle: 'Grab-and-go fruit bowls for all 4 mornings',
    options: [
      'Bananas',
      'Strawberries',
      'Blueberries',
      'Raspberries',
      'Mandarin Oranges / Clementines',
      'Grapes (Seedless)',
      'Apples (Honeycrisp / Gala)',
    ],
  },
  {
    id: 'yogurt',
    title: 'Yogurt & Bowls',
    subtitle: 'Parfait bar & easy toddler/kid options',
    options: [
      'Plain Greek Yogurt',
      'Vanilla Greek Yogurt',
      'Kids Yogurt Tubes / Pouches',
      'Granola (Gluten-Free)',
      'Granola (Regular)',
      'Instant / Quick Oats',
    ],
  },
  {
    id: 'bakery',
    title: 'Bakery & Toast',
    subtitle: 'Remember: 9–10 AM Warm Treats are separate, so keep basics light!',
    options: [
      'Croissants / Bakery Pastries',
      'Bagels (Plain / Everything)',
      'Sourdough / Artisanal Loaf',
      'Gluten-Free Bread / Bagels',
      'English Muffins',
      'Kids Cereal (Cheerios / GF Chex)',
    ],
  },
  {
    id: 'spreads',
    title: 'Spreads & Protein Boosters',
    subtitle: 'Easy no-cook protein & bagel toppings',
    options: [
      'Cream Cheese (Plain / Herb)',
      'Real Salted Butter',
      'Peanut Butter / Almond Butter',
      'Berry Jam & Maple Syrup',
      'Hard-Boiled Eggs (Grab-and-Go)',
      'Cheddar Slices / Babybel / Cheese Strings',
      'Smoked Salmon + Capers',
      'Avocados',
    ],
  },
];

export const DIETARY_GROUP: OptionGroup = {
  id: 'dietary',
  title: 'Dietary & Kid Flags',
  subtitle: 'Helps us keep every station safe and stress-free',
  options: [
    'Gluten-Free (Celiac-Safe / Separate Toaster Zone)',
    'Dairy-Free / Lactose-Free',
    'Nut-Free',
    'Toddler-Safe Soft Finger Foods (Barclay & Lily)',
  ],
};
