export type HouseholdId = 'dave_brenda' | 'rachel_gerry' | 'roxy_neil' | 'markus_tricia';

export interface FamilyMember {
  id: string;
  name: string;
  tag?: string;
  householdId: HouseholdId;
  imageSrc: string;
  happyImageSrc: string;
  defaultDietary?: string[];
}

export interface HouseholdGroup {
  id: HouseholdId;
  label: string;
  badge: string;
  selectAllLabel: string;
  parentIds: [string, string];
  kissImageSrc: string;
  kissAlt: string;
  kissCaption: string;
  members: FamilyMember[];
}

export interface ContinentalStation {
  id: string;
  title: string;
  summary: string;
  imageSrc: string;
  imageAlt: string;
  accentColor: string;
  tintBg: string;
}

export type VoteChoice = 'yes' | 'no' | 'neutral';

export interface BroadMenuItem {
  id: string;
  group: 'drinks' | 'food';
  label: string;
  detail: string;
}

export interface OptionGroup {
  id: 'milk' | 'dietary';
  title: string;
  subtitle: string;
  options: string[];
}

export interface WakeVibe {
  id: string;
  label: string;
  window: string;
}

export const HOUSEHOLDS: HouseholdGroup[] = [
  {
    id: 'dave_brenda',
    label: 'Dave & Brenda',
    badge: '2 blocks away · joining mornings',
    selectAllLabel: 'Select Both',
    parentIds: ['dave', 'brenda'],
    kissImageSrc: './assets/kiss-dave-brenda.jpg',
    kissAlt: 'Dave in his green bathrobe giving Brenda a sweet Christmas morning kiss under the mistletoe',
    kissCaption: 'Grandpa & Grandma morning smooch under the mistletoe!',
    members: [
      {
        id: 'dave',
        name: 'Dave',
        tag: 'Grandpa',
        householdId: 'dave_brenda',
        imageSrc: './assets/pj-dave.jpg',
        happyImageSrc: './assets/pj-dave-happy.jpg',
      },
      {
        id: 'brenda',
        name: 'Brenda',
        tag: 'Grandma',
        householdId: 'dave_brenda',
        imageSrc: './assets/pj-brenda.jpg',
        happyImageSrc: './assets/pj-brenda-happy.jpg',
      },
    ],
  },
  {
    id: 'rachel_gerry',
    label: "Rachel & Gerry's Crew",
    badge: 'Airbnb · Thu & Sat Huddle Treats',
    selectAllLabel: 'Select Whole Crew',
    parentIds: ['rachel', 'gerry'],
    kissImageSrc: './assets/kiss-rachel-gerry.jpg',
    kissAlt: 'Gerry in tartan pajamas giving laughing Rachel a sweet Christmas morning kiss under the mistletoe',
    kissCaption: 'Morning mistletoe smooch unlocked!',
    members: [
      {
        id: 'rachel',
        name: 'Rachel',
        householdId: 'rachel_gerry',
        imageSrc: './assets/pj-rachel.jpg',
        happyImageSrc: './assets/pj-rachel-happy.jpg',
      },
      {
        id: 'gerry',
        name: 'Gerry',
        householdId: 'rachel_gerry',
        imageSrc: './assets/pj-gerry.jpg',
        happyImageSrc: './assets/pj-gerry-happy.jpg',
      },
      {
        id: 'wesley',
        name: 'Wesley',
        tag: 'Age 8',
        householdId: 'rachel_gerry',
        imageSrc: './assets/pj-wesley.jpg',
        happyImageSrc: './assets/pj-wesley-happy.jpg',
      },
      {
        id: 'paige',
        name: 'Paige',
        tag: 'Age 6',
        householdId: 'rachel_gerry',
        imageSrc: './assets/pj-paige.jpg',
        happyImageSrc: './assets/pj-paige-happy.jpg',
      },
    ],
  },
  {
    id: 'roxy_neil',
    label: "Roxy & Neil's Crew",
    badge: 'Airbnb · Dedicated GF Zone',
    selectAllLabel: 'Select Whole Crew',
    parentIds: ['roxy', 'neil'],
    kissImageSrc: './assets/kiss-roxy-neil.jpg',
    kissAlt: 'Neil in his buffalo-plaid onesie giving laughing Roxy a sweet Christmas morning kiss under the mistletoe',
    kissCaption: 'Cozy pajama morning smooch unlocked!',
    members: [
      {
        id: 'roxy',
        name: 'Roxy',
        tag: 'GF Zone Ready',
        householdId: 'roxy_neil',
        imageSrc: './assets/pj-roxy.jpg',
        happyImageSrc: './assets/pj-roxy-happy.jpg',
        defaultDietary: ['Gluten-Free (Celiac-Safe / Separate Toaster Zone)'],
      },
      {
        id: 'neil',
        name: 'Neil',
        householdId: 'roxy_neil',
        imageSrc: './assets/pj-neil.jpg',
        happyImageSrc: './assets/pj-neil-happy.jpg',
      },
      {
        id: 'lily',
        name: 'Lily',
        tag: 'Age 1',
        householdId: 'roxy_neil',
        imageSrc: './assets/pj-lily.jpg',
        happyImageSrc: './assets/pj-lily-happy.jpg',
        defaultDietary: ['Toddler-Safe Soft Finger Foods (Barclay & Lily)'],
      },
    ],
  },
  {
    id: 'markus_tricia',
    label: "Markus & Tricia's Crew",
    badge: 'Airbnb · Breakfast Hosts',
    selectAllLabel: 'Select Whole Crew',
    parentIds: ['markus', 'tricia'],
    kissImageSrc: './assets/kiss-markus-tricia.jpg',
    kissAlt: 'Markus in Fair Isle pajamas giving smiling Tricia a sweet Christmas morning kiss under the mistletoe',
    kissCaption: 'Morning coffee & mistletoe smooch!',
    members: [
      {
        id: 'markus',
        name: 'Markus',
        householdId: 'markus_tricia',
        imageSrc: './assets/pj-markus.jpg',
        happyImageSrc: './assets/pj-markus-happy.jpg',
      },
      {
        id: 'tricia',
        name: 'Tricia',
        householdId: 'markus_tricia',
        imageSrc: './assets/pj-tricia.jpg',
        happyImageSrc: './assets/pj-tricia-happy.jpg',
      },
      {
        id: 'barclay',
        name: 'Barclay',
        tag: 'Age 1.5',
        householdId: 'markus_tricia',
        imageSrc: './assets/pj-barclay.jpg',
        happyImageSrc: './assets/pj-barclay-happy.jpg',
        defaultDietary: ['Toddler-Safe Soft Finger Foods (Barclay & Lily)'],
      },
    ],
  },
];

export const ALL_MEMBERS: FamilyMember[] = HOUSEHOLDS.flatMap((h) => h.members);

export const WAKE_VIBES: WakeVibe[] = [
  { id: 'early_bird', label: 'Early Bird', window: '6:00 – 7:15 AM' },
  { id: 'cruiser', label: 'Morning Cruiser', window: '7:15 – 8:30 AM' },
  { id: 'sleep_in', label: 'Sleep-In Club', window: '8:30 AM+' },
];

export const CONTINENTAL_STATIONS: ContinentalStation[] = [
  {
    id: 'bakery_spreads',
    title: 'Store-Bought Bakery, Toast & Spreads Bar',
    summary:
      'Bagels, sourdough, English muffins, dedicated GF bread & day-old pastries — loaded with butter, cream cheese, jams, nut butters, cheese spreads & honey (no fresh baking; saving warm bakes for 9 AM!).',
    imageSrc: './assets/station-bakery.jpg',
    imageAlt: 'Illustrated basket of bagel, sourdough toast, butter, and tartan berry jam jar',
    accentColor: '#b5671b',
    tintBg: '#fdf7ee',
  },
  {
    id: 'alpine_cold_plate',
    title: 'European Alpine Savory Cold Plate',
    summary:
      'Chilled, zero-stove protein & savory favorites: pre-peeled hard-boiled eggs, sliced cheeses & Babybel, smoked salmon with cream cheese & capers, plus avocado.',
    imageSrc: './assets/station-alpine.jpg',
    imageAlt: 'Illustrated wooden board with hard-boiled eggs, cheese wedge, smoked salmon, and avocado',
    accentColor: '#25636b',
    tintBg: '#f2f8f8',
  },
  {
    id: 'fruit_citrus',
    title: 'Festive Winter Fruit Salad & Citrus Bowl',
    summary:
      'Pre-cut night-before winter fruit salad (berries, clementines, grapes & pomegranate sparkle) plus grab-and-go bananas & Honeycrisp apples.',
    imageSrc: './assets/station-fruit.jpg',
    imageAlt: 'Illustrated festive fruit bowl overflowing with berries, clementines, pomegranate, and banana',
    accentColor: '#a62639',
    tintBg: '#fdf3f4',
  },
  {
    id: 'cereal_yogurt',
    title: 'Yogurt Parfait & Classic Cereal Bar',
    summary:
      'Plain & vanilla Greek yogurt, Certified GF granola, honey/maple drizzle, kids yogurt pouches, plus classic self-pour cereal (Cheerios / GF Chex).',
    imageSrc: './assets/station-yogurt.jpg',
    imageAlt: 'Illustrated layered Greek yogurt berry parfait glass beside a bowl of classic cereal',
    accentColor: '#256945',
    tintBg: '#f2f9f4',
  },
  {
    id: 'oats_porridge',
    title: 'Overnight Oats & Kettle Porridge Station',
    summary:
      'Make-ahead chilled cinnamon-maple overnight oats or instant hot-water Certified GF porridge with brown sugar, dried cranberries & nuts.',
    imageSrc: './assets/station-oats.jpg',
    imageAlt: 'Illustrated steaming porridge bowl with cinnamon stick, maple pitcher, and overnight oats jar',
    accentColor: '#8c4b27',
    tintBg: '#faf4ee',
  },
  {
    id: 'mimosas_bubbles',
    title: 'Christmas Mimosas & Zero-Proof Bubbly Bar',
    summary:
      'Chilled non-alcoholic sparkling cider/champagne with orange, cranberry-pomegranate & apple juice for festive morning toasts.',
    imageSrc: './assets/station-mimosas.jpg',
    imageAlt: 'Illustrated clinking orange and cranberry mimosa flutes beside a sparkling cider bottle',
    accentColor: '#b58415',
    tintBg: '#fef9eb',
  },
];

export const BROAD_MENU_ITEMS: BroadMenuItem[] = [
  // Morning Mugs & Festive Drinks
  {
    id: 'coffee_regular',
    group: 'drinks',
    label: 'Brewed Coffee (Regular)',
    detail: 'Fresh pot ready early each morning',
  },
  {
    id: 'coffee_decaf',
    group: 'drinks',
    label: 'Decaf Coffee',
    detail: 'Easy decaf option for morning or later',
  },
  {
    id: 'murchies_tea',
    group: 'drinks',
    label: "Murchie's Black Tea (Markus bringing)",
    detail: 'Fancy Victoria black tea with cream, milk or lemon',
  },
  {
    id: 'herbal_chai_tea',
    group: 'drinks',
    label: 'Herbal / Peppermint / Chai Tea',
    detail: 'Cozy caffeine-free and spiced tea bags',
  },
  {
    id: 'hot_chocolate',
    group: 'drinks',
    label: 'Hot Chocolate',
    detail: 'Festive warm mug for kids and grown-ups',
  },
  {
    id: 'mimosas_juices',
    group: 'drinks',
    label: 'Sparkling Non-Alcoholic Mimosas & Juices',
    detail: 'Zero-proof bubbly + orange, cranberry-pom & apple juice',
  },

  // Zero-Cook Continental Eats
  {
    id: 'fruit_salad',
    group: 'food',
    label: 'Festive Winter Fruit Salad & Whole Fruit',
    detail: 'Pre-cut night-before berries/citrus + bananas & apples',
  },
  {
    id: 'yogurt_parfait',
    group: 'food',
    label: 'Greek Yogurt & GF Granola Parfaits',
    detail: 'Plain & vanilla Greek yogurt, Certified GF granola & honey',
  },
  {
    id: 'kids_pouches',
    group: 'food',
    label: 'Kids Yogurt Pouches / Tubes',
    detail: 'Zero-mess grab-and-go for the kiddos',
  },
  {
    id: 'oats_porridge_item',
    group: 'food',
    label: 'Overnight Oats / Instant GF Porridge',
    detail: 'Prepped night-before jars or hot-kettle oats + maple',
  },
  {
    id: 'classic_cereal',
    group: 'food',
    label: 'Classic Cereal (Cheerios / GF Chex)',
    detail: 'Quick self-pour bowls & toddler finger snacks',
  },
  {
    id: 'bagels_toast',
    group: 'food',
    label: 'Bagels, Sourdough Toast & English Muffins',
    detail: 'Store-bought self-serve toaster station',
  },
  {
    id: 'gf_bread_bagels',
    group: 'food',
    label: 'Gluten-Free Bread & Bagels',
    detail: 'Dedicated Celiac-safe GF toaster & separate spreads',
  },
  {
    id: 'day_old_pastries',
    group: 'food',
    label: 'Store-Bought / Day-Old Pastries',
    detail: 'Light grab-and-go croissants or danishes (not fresh baked)',
  },
  {
    id: 'spreads_bar',
    group: 'food',
    label: 'Spreads Bar (Butter, Cream Cheese, Jams, Nut Butters & Cheese Spreads)',
    detail: 'Loaded toppings tray for bagels, toast & muffins',
  },
  {
    id: 'eggs_cheese_plate',
    group: 'food',
    label: 'Hard-Boiled Eggs & Alpine Cheese Plate',
    detail: 'Pre-peeled eggs, cheddar/Brie wedges & Babybel',
  },
  {
    id: 'smoked_salmon_avo',
    group: 'food',
    label: 'Smoked Salmon, Capers & Avocado',
    detail: 'Elevated chilled chalet bagel & toast toppers',
  },
];

export const MILK_GROUP: OptionGroup = {
  id: 'milk',
  title: 'Milk & Creamers',
  subtitle: 'For coffee, tea, hot chocolate, cereal & toddler cups',
  options: [
    'Half & Half (10% Cream)',
    'Heavy / Whipping Cream',
    'Whole Milk (3.25% — toddlers & cereal)',
    '2% Milk',
    'Oat Milk (Barista / Original)',
    'Almond Milk',
    'Lactose-Free Milk',
  ],
};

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
