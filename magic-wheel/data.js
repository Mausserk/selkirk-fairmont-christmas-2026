(function () {
  'use strict';

  const DEFAULT_TITLE = 'The Christmas Magic Wheel';
  const DEFAULT_ROSTER = ['Markus', 'Tricia', 'Neil', 'Roxy', 'Brenda'];

  // All 12 Selkirk Christmas Pajama portrait assets already hosted in ../assets/
  const FAMILY_PORTRAITS = {
    markus: {
      canonical: 'Markus',
      normal: '../assets/pj-markus.jpg',
      happy: '../assets/pj-markus-happy.jpg',
      aliases: ['markus', 'marcus', 'mark'],
    },
    tricia: {
      canonical: 'Tricia',
      normal: '../assets/pj-tricia.jpg',
      happy: '../assets/pj-tricia-happy.jpg',
      aliases: ['tricia', 'trisha', 'trish'],
    },
    neil: {
      canonical: 'Neil',
      normal: '../assets/pj-neil.jpg',
      happy: '../assets/pj-neil-happy.jpg',
      aliases: ['neil', 'neal'],
    },
    roxy: {
      canonical: 'Roxy',
      normal: '../assets/pj-roxy.jpg',
      happy: '../assets/pj-roxy-happy.jpg',
      aliases: ['roxy', 'roxanne', 'rox', 'roxie'],
    },
    brenda: {
      canonical: 'Brenda',
      normal: '../assets/pj-brenda.jpg',
      happy: '../assets/pj-brenda-happy.jpg',
      aliases: ['brenda', 'grandma'],
    },
    dave: {
      canonical: 'Dave',
      normal: '../assets/pj-dave.jpg',
      happy: '../assets/pj-dave-happy.jpg',
      aliases: ['dave', 'david', 'grandpa'],
    },
    rachel: {
      canonical: 'Rachel',
      normal: '../assets/pj-rachel.jpg',
      happy: '../assets/pj-rachel-happy.jpg',
      aliases: ['rachel'],
    },
    gerry: {
      canonical: 'Gerry',
      normal: '../assets/pj-gerry.jpg',
      happy: '../assets/pj-gerry-happy.jpg',
      aliases: ['gerry', 'jerry'],
    },
    wesley: {
      canonical: 'Wesley',
      normal: '../assets/pj-wesley.jpg',
      happy: '../assets/pj-wesley-happy.jpg',
      aliases: ['wesley', 'wes'],
    },
    paige: {
      canonical: 'Paige',
      normal: '../assets/pj-paige.jpg',
      happy: '../assets/pj-paige-happy.jpg',
      aliases: ['paige'],
    },
    lily: {
      canonical: 'Lily',
      normal: '../assets/pj-lily.jpg',
      happy: '../assets/pj-lily-happy.jpg',
      aliases: ['lily', 'lilly'],
    },
    barclay: {
      canonical: 'Barclay',
      normal: '../assets/pj-barclay.jpg',
      happy: '../assets/pj-barclay-happy.jpg',
      aliases: ['barclay'],
    },
  };

  const QUICK_ADD_FAMILY = [
    'Markus',
    'Tricia',
    'Neil',
    'Roxy',
    'Brenda',
    'Dave',
    'Rachel',
    'Gerry',
    'Wesley',
    'Paige',
    'Lily',
    'Barclay',
  ];

  // Rich Cozy North Pole Workshop velvet wedge palettes (paired outer & inner radial stops)
  const WEDGE_PALETTES = [
    { outer: '#A31F30', inner: '#6D111D', accent: '#F8DF98' }, // Holly Berry Velvet
    { outer: '#1E6147', inner: '#113B2B', accent: '#F8DF98' }, // Alpine Evergreen
    { outer: '#214A73', inner: '#132C47', accent: '#F8DF98' }, // Midnight Sleigh Sapphire
    { outer: '#782B52', inner: '#4A1832', accent: '#F8DF98' }, // Spiced Mulled Plum
    { outer: '#B25E18', inner: '#763B0A', accent: '#FFF0C2' }, // Hearth Copper Gold
    { outer: '#1A6B6B', inner: '#0F4243', accent: '#F8DF98' }, // Frost Pine Teal
    { outer: '#8C2340', inner: '#591326', accent: '#F8DF98' }, // Cranberry Ribbon
    { outer: '#394D75', inner: '#22304B', accent: '#F8DF98' }, // Twilight Cedar
  ];

  // Bespoke North Pole Workshop ornament icons for custom-added names
  const WORKSHOP_ORNAMENTS = [
    {
      id: 'star',
      label: 'North Star',
      bg: '#8C1D2C',
      svg: '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="30" fill="#8C1D2C"/><circle cx="32" cy="32" r="24" fill="none" stroke="#F6D887" stroke-width="1.5" stroke-dasharray="3 3"/><polygon points="32,11 37,24 51,25 40,34 43,48 32,40 21,48 24,34 13,25 27,24" fill="#F8DF98" stroke="#FFF8E2" stroke-width="1.5"/></svg>',
    },
    {
      id: 'tree',
      label: 'Alpine Pine',
      bg: '#1A543E',
      svg: '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="30" fill="#1A543E"/><polygon points="32,11 45,28 38,28 48,43 16,43 26,28 19,28" fill="#328761" stroke="#F6D887" stroke-width="1.8" stroke-linejoin="round"/><rect x="28" y="43" width="8" height="8" rx="1.5" fill="#7A4420"/><circle cx="32" cy="11" r="3.5" fill="#FFF0B8"/><circle cx="28" cy="33" r="2.3" fill="#E34955"/><circle cx="37" cy="37" r="2.3" fill="#F7D57E"/></svg>',
    },
    {
      id: 'bell',
      label: 'Sleigh Bell',
      bg: '#1E4368',
      svg: '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="30" fill="#1E4368"/><path d="M32 14 C22 14 18 23 18 33 L14 42 L50 42 L46 33 C46 23 42 14 32 14 Z" fill="#E9B949" stroke="#FFF4CE" stroke-width="1.8"/><circle cx="32" cy="46" r="4.5" fill="#B67B1B" stroke="#FFF0C2" stroke-width="1.5"/><circle cx="32" cy="13" r="3" fill="#C42B3C"/></svg>',
    },
    {
      id: 'snowflake',
      label: 'Frost Crystal',
      bg: '#1A5C61',
      svg: '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="30" fill="#1A5C61"/><g stroke="#F4FAFF" stroke-width="2.6" stroke-linecap="round"><line x1="32" y1="12" x2="32" y2="52"/><line x1="12" y1="32" x2="52" y2="32"/><line x1="18" y1="18" x2="46" y2="46"/><line x1="46" y1="18" x2="18" y2="46"/></g><circle cx="32" cy="32" r="5" fill="#F7D57E"/></svg>',
    },
    {
      id: 'gift',
      label: 'Velvet Gift',
      bg: '#6C274A',
      svg: '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="30" fill="#6C274A"/><rect x="17" y="25" width="30" height="24" rx="3" fill="#C93344" stroke="#FFF0C2" stroke-width="1.8"/><rect x="15" y="20" width="34" height="7" rx="2" fill="#E14658" stroke="#FFF0C2" stroke-width="1.5"/><rect x="29" y="20" width="6" height="29" fill="#F6D887"/><path d="M32 20 C24 12 18 17 24 20 M32 20 C40 12 46 17 40 20" fill="none" stroke="#F6D887" stroke-width="2.6" stroke-linecap="round"/></svg>',
    },
    {
      id: 'lantern',
      label: 'Hearth Lantern',
      bg: '#8C4914',
      svg: '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="30" fill="#8C4914"/><rect x="22" y="22" width="20" height="24" rx="4" fill="#FFF0B8" stroke="#4D260A" stroke-width="2.2"/><path d="M25 22 L32 14 L39 22 Z" fill="#D9A441" stroke="#4D260A" stroke-width="1.8"/><rect x="20" y="45" width="24" height="5" rx="2" fill="#D9A441" stroke="#4D260A" stroke-width="1.6"/><ellipse cx="32" cy="34" rx="4.5" ry="7" fill="#F59E2D"/></svg>',
    },
    {
      id: 'gingerbread',
      label: 'Gingerbread',
      bg: '#4B2814',
      svg: '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="30" fill="#4B2814"/><circle cx="32" cy="21" r="8.5" fill="#C77D3E" stroke="#FFF2CC" stroke-width="1.6"/><path d="M18 33 C18 29 46 29 46 33 C46 37 40 37 38 37 L41 50 C36 52 34 45 32 45 C30 45 28 52 23 50 L26 37 C24 37 18 37 18 33 Z" fill="#C77D3E" stroke="#FFF2CC" stroke-width="1.6"/><circle cx="29" cy="20" r="1.4" fill="#2A1408"/><circle cx="35" cy="20" r="1.4" fill="#2A1408"/><circle cx="32" cy="34" r="2" fill="#C42B3C"/><circle cx="32" cy="40" r="2" fill="#2A7B56"/></svg>',
    },
    {
      id: 'wreath',
      label: 'Holly Wreath',
      bg: '#2A3F5F',
      svg: '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="30" fill="#2A3F5F"/><circle cx="32" cy="33" r="16" fill="none" stroke="#287B56" stroke-width="9"/><circle cx="32" cy="33" r="16" fill="none" stroke="#F6D887" stroke-width="1.4" stroke-dasharray="4 5"/><circle cx="32" cy="17" r="4" fill="#D93648"/><circle cx="26" cy="19" r="3" fill="#D93648"/><circle cx="38" cy="19" r="3" fill="#D93648"/></svg>',
    },
  ];

  const REVEAL_QUIPS = [
    'The brass bells have spoken. Step into the spotlight!',
    'North Pole magic locked right onto you!',
    'Warm up the cocoa and take center stage!',
    'Fresh stardust from Santa’s workshop just landed on you!',
    'Sleigh bells ringing loud for this pick!',
    'Straight from the velvet ledger to the top of the list!',
    'The workshop lanterns glow brightest for you!',
    'Holiday luck is shining right in your corner!',
  ];

  function hashString(str) {
    let h = 2166136261;
    const s = String(str || '').toLowerCase();
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function matchPortrait(name) {
    const clean = String(name || '').trim().toLowerCase().replace(/[^a-z]/g, '');
    if (!clean) return null;
    const keys = Object.keys(FAMILY_PORTRAITS);
    for (let i = 0; i < keys.length; i++) {
      const entry = FAMILY_PORTRAITS[keys[i]];
      if (entry.aliases.indexOf(clean) !== -1) {
        return entry;
      }
    }
    return null;
  }

  function getOrnamentForName(name) {
    const idx = hashString(name) % WORKSHOP_ORNAMENTS.length;
    return WORKSHOP_ORNAMENTS[idx];
  }

  function getOrnamentDataUrl(ornament) {
    return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(ornament.svg);
  }

  function getRevealQuip(name, pickNumber, isFinal) {
    if (isFinal) {
      return 'Saving the sweetest holiday magic for the grand finale!';
    }
    const idx = (hashString(name) + pickNumber) % REVEAL_QUIPS.length;
    return REVEAL_QUIPS[idx];
  }

  window.MagicWheelData = {
    DEFAULT_TITLE: DEFAULT_TITLE,
    DEFAULT_ROSTER: DEFAULT_ROSTER,
    FAMILY_PORTRAITS: FAMILY_PORTRAITS,
    QUICK_ADD_FAMILY: QUICK_ADD_FAMILY,
    WEDGE_PALETTES: WEDGE_PALETTES,
    WORKSHOP_ORNAMENTS: WORKSHOP_ORNAMENTS,
    matchPortrait: matchPortrait,
    getOrnamentForName: getOrnamentForName,
    getOrnamentDataUrl: getOrnamentDataUrl,
    getRevealQuip: getRevealQuip,
    hashString: hashString,
  };
})();
