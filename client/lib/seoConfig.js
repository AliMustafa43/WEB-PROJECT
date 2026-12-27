/**
 * Single Source of Truth for Brew House Cafe SEO & AEO (Answer Engine Optimization).
 * Shared by:
 *  - Client runtime (`client/src/lib/seo.js`, `client/src/honeybun/data.js`)
 *  - Build-time static route prerenderer & AEO artifact generator (`client/scripts/generate-seo.mjs`)
 */

import { CANONICAL_CATALOG } from './menuCatalog.js';

export const SITE_URL = 'https://brew-house-cafe-sigma.vercel.app';

export const BUSINESS = {
  brand: 'Brew House',
  fullName: 'Brew House Cafe',
  alternateName: 'Brew House Gulberg',
  tagline: 'Tap your table, sip in minutes',
  description:
    'Specialty coffee house and artisan bakehouse on MM Alam Road, Gulberg III, Lahore featuring single-origin espresso, iced lattes, warm croissants, free 5G Wi-Fi, and instant NFC/QR table ordering.',
  street: 'MM Alam Road, Gulberg III, Lahore',
  streetAddress: 'MM Alam Road, Gulberg III',
  city: 'Lahore',
  region: 'Punjab',
  postalCode: '54660',
  country: 'PK',
  countryName: 'Pakistan',
  geo: {
    latitude: 31.5112,
    longitude: 74.3518,
  },
  phoneDisplay: '+92 300 4128901',
  phoneE164: '+923004128901',
  email: 'hello@brewhouse.pk',
  instagramHandle: '@brewhouselahore',
  instagramUrl: 'https://instagram.com/brewhouselahore',
  googleMapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Brew+House+Cafe+MM+Alam+Road+Gulberg+III+Lahore',
  priceRange: 'Rs 280 – Rs 850',
  currenciesAccepted: 'PKR',
  paymentAccepted: 'Cash, Credit Card, Debit Card, Raast QR, JazzCash, EasyPaisa',
  servesCuisine: ['Specialty Coffee', 'Cafe', 'Artisan Bakery', 'Sandwiches', 'Pakistani Chai'],
  wifiNetwork: 'BrewHouse_Guest_5G',
  defaultOgImage: `${SITE_URL}/images/hero-bar.jpg`,
  images: [
    `${SITE_URL}/images/hero-bar.jpg`,
    `${SITE_URL}/images/hero-latte-pour.jpg`,
    `${SITE_URL}/images/hero-table.jpg`,
    `${SITE_URL}/images/hero-croissants.jpg`,
  ],
  openingHoursSpec: [
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday'],
      opens: '08:00',
      closes: '23:30',
    },
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Friday', 'Saturday'],
      opens: '08:00',
      closes: '23:59',
    },
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Sunday'],
      opens: '09:00',
      closes: '23:30',
    },
  ],
  hoursSummary: [
    { days: 'Monday – Thursday', hours: '8:00 AM – 11:30 PM' },
    { days: 'Friday – Saturday', hours: '8:00 AM – 12:00 AM' },
    { days: 'Sunday', hours: '9:00 AM – 11:30 PM' },
  ],
};

export const CATERING_CATALOG = [
  {
    id: 'coffee-flask-box',
    name: 'Office Coffee & Croissant Box',
    priceValue: 6500,
    priceDisplay: 'Rs 6,500',
    serves: 'Serves 8–10',
    description:
      '2L insulated filter or latte flask, cups, sugar, oat and dairy milk, plus 10 warm butter croissants.',
  },
  {
    id: 'iced-latte-crate',
    name: 'Iced Latte Party Crate',
    priceValue: 7800,
    priceDisplay: 'Rs 7,800',
    serves: '12 chilled bottles',
    description:
      '12 sealed 300ml bottles of Iced Latte, Iced Spanish Latte, and Vanilla Cold Brew ready to pour over ice.',
  },
  {
    id: 'study-group-table',
    name: 'Reserved Group Table Bundle',
    priceValue: 5400,
    priceDisplay: 'Rs 5,400',
    serves: '6–8 guests',
    description:
      'Guaranteed window table with power outlets, free 5G Wi-Fi, 6 signature coffees, and a shared pastry platter.',
  },
  {
    id: 'event-barista-spread',
    name: 'Studio & Meetup Spread',
    priceValue: 14500,
    priceDisplay: 'From Rs 14,500',
    serves: 'Serves 20–30',
    description:
      'Hot and iced coffee dispensers paired with assorted sandwiches, fudge brownies, and allergen-labelled boxes.',
  },
];

/**
 * Answer-first, factual FAQs rendered visibly on the site AND emitted as FAQPage JSON-LD
 * and llms-full.txt so Google AI Overviews, ChatGPT, Perplexity, and Claude get exact, consistent answers.
 */
export const AEO_FAQS = [
  {
    id: 'location-hours',
    question: 'Where is Brew House Cafe located and what are the opening hours?',
    answer:
      'Brew House Cafe is located on MM Alam Road, Gulberg III, Lahore, Pakistan. We are open 7 days a week: Monday to Thursday 8:00am – 11:30pm, Friday and Saturday 8:00am – 12:00am, and Sunday 9:00am – 11:30pm.',
  },
  {
    id: 'how-nfc',
    question: 'How does NFC or QR table ordering work at Brew House Cafe?',
    answer:
      'Every table (Tables 1–12) has an NFC tap tag and a QR code card with a verified table key. Tap your phone to the NFC sticker or scan the QR code with your camera to open the live menu, customize drinks, view our Free 5G Wi-Fi password, and send orders straight to the bar.',
  },
  {
    id: 'no-app',
    question: 'Do I need to download an app to order or reserve a table?',
    answer:
      'No app is required. Both our NFC/QR table ordering menu and online table reservations run directly in Safari or Chrome on any phone, with live order status tracking and one-tap waiter assistance.',
  },
  {
    id: 'payment',
    question: 'What payment methods and PRA GST rates apply at Brew House?',
    answer:
      'We accept Cash at Counter (16% PRA GST), Debit/Credit Card at Table or Counter (5% PRA GST), and instant Raast, JazzCash, or EasyPaisa QR checkout inside your basket (5% PRA GST).',
  },
  {
    id: 'wifi-work',
    question: 'Does Brew House Cafe offer Free 5G Wi-Fi and power outlets for working or studying?',
    answer:
      'Yes. Brew House provides complimentary high-speed 5G guest Wi-Fi (BrewHouse_Guest_5G) and power outlets at our sunlit window desks and indoor booths, making it ideal for remote work, meetings, and study sessions in Gulberg III.',
  },
  {
    id: 'split-tab',
    question: 'Can my friends and I share one Table Tab?',
    answer:
      'Yes. Everyone seated at the same table can tap the NFC tag or scan the QR code on their own phone to add coffees or food, and open "Table Tab" anytime to see the live combined bill.',
  },
  {
    id: 'reserve',
    question: 'How do table reservations and office coffee catering work?',
    answer:
      'Walk-ins are always welcome, and you can reserve a window, booth, or patio table online at /reserve with zero deposit. For office coffee boxes, iced latte crates, or groups of 6–80 guests (starting from Rs 5,400), request a quote at /catering at least 24 hours ahead.',
  },
  {
    id: 'milk-allergens',
    question: 'Do you offer oat, almond, or soy milk and allergen information?',
    answer:
      'Yes — oat, almond (+Rs 100), and soy (+Rs 80) milks are available for every espresso drink and chai. Black coffees like Espresso, Americano, and Vanilla Cold Brew (without cream) are naturally dairy-free. Our kitchen handles milk, wheat, eggs, soya, sesame, and tree nuts daily, so please note any allergy when ordering.',
  },
];

export const ROUTE_SEO = {
  '/': {
    path: '/',
    title: 'Brew House Cafe — Specialty Coffee & NFC Ordering | Gulberg III, Lahore',
    description:
      'Specialty coffee on MM Alam Road, Gulberg III, Lahore. Single-origin espresso, iced lattes, warm croissants, free 5G Wi-Fi & NFC table ordering. Open from 8am.',
    ogTitle: 'Brew House Cafe — Specialty Coffee & Warm Neighbourhood Café in Gulberg III, Lahore',
    ogDescription:
      'Single-origin espresso, iced lattes, warm morning bakes, free 5G Wi-Fi, and instant NFC/QR table ordering on MM Alam Road, Gulberg III, Lahore.',
    image: `${SITE_URL}/images/hero-bar.jpg`,
    imageAlt: 'Specialty lattes and iced coffee served at Brew House Cafe on MM Alam Road, Gulberg III, Lahore',
    type: 'website',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    priority: '1.0',
    changefreq: 'weekly',
    breadcrumbs: [{ name: 'Home', path: '/' }],
  },
  '/menu': {
    path: '/menu',
    title: 'Menu & PKR Prices — Espresso, Iced Lattes & Chai | Brew House Cafe Lahore',
    description:
      'Brew House Cafe menu (Rs 280–850 PKR): espresso, iced Spanish & pistachio lattes, karak chai, sourdough sandwiches & croissants in Gulberg III, Lahore.',
    ogTitle: 'Brew House Cafe Menu & PKR Prices — Gulberg III, Lahore',
    ogDescription:
      '25 handcrafted items across Hot Coffee, Iced Coffee, Specialty Coffee, Tea & Chai, Sandwiches & Bakery. Oat, almond & soy milk available.',
    image: `${SITE_URL}/images/hero-latte-pour.jpg`,
    imageAlt: 'Freshly extracted single-origin espresso and specialty coffee menu at Brew House Cafe Lahore',
    type: 'website',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    priority: '0.95',
    changefreq: 'weekly',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Menu', path: '/menu' },
    ],
  },
  '/table': {
    path: '/table',
    title: 'Order at Table (NFC & QR Live Menu) | Brew House Cafe Gulberg, Lahore',
    description:
      'Order coffee & pastries straight to your table at Brew House Gulberg III with no app. Free 5G Wi-Fi, shared Table Tab, and Raast/Card (5% GST) checkout.',
    ogTitle: 'Live NFC & QR Table Ordering — Brew House Cafe Lahore',
    ogDescription:
      'Pick your table (1–12), order specialty coffee and fresh bakes directly from your phone, and pay via Raast QR, Card, or Cash.',
    image: `${SITE_URL}/images/hero-table.jpg`,
    imageAlt: 'NFC and QR table ordering experience at Brew House Cafe Gulberg III Lahore',
    type: 'website',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    priority: '0.9',
    changefreq: 'weekly',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Order at Table', path: '/table' },
    ],
  },
  '/reserve': {
    path: '/reserve',
    title: 'Reserve a Table Online (Zero Deposit) | Brew House Cafe Gulberg, Lahore',
    description:
      'Book a sunlit window desk, indoor booth, or patio table at Brew House Cafe, MM Alam Road, Gulberg III, Lahore. Zero deposit, power outlets & free 5G Wi-Fi.',
    ogTitle: 'Reserve a Table at Brew House Cafe — MM Alam Road, Gulberg III',
    ogDescription:
      'Instant online seat reservation with zero deposit. Window desks with power outlets, cozy booths, and patio seating open daily.',
    image: `${SITE_URL}/images/hero-table.jpg`,
    imageAlt: 'Window and indoor seating available to reserve at Brew House Cafe Gulberg III Lahore',
    type: 'website',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    priority: '0.85',
    changefreq: 'weekly',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Reserve a Table', path: '/reserve' },
    ],
  },
  '/catering': {
    path: '/catering',
    title: 'Office Coffee Boxes & Event Catering in Lahore | Brew House Cafe',
    description:
      'Office coffee & croissant boxes (Rs 6,500), iced latte crates (Rs 7,800) & group bundles for 6–80 guests from Brew House Cafe Gulberg III, Lahore.',
    ogTitle: 'Office Coffee & Event Catering in Gulberg III, Lahore — Brew House Cafe',
    ogDescription:
      'Insulated espresso flasks, sealed iced latte crates, warm croissants, and group tables for 6–80 guests in Lahore. 5% PRA GST on Card & Raast.',
    image: `${SITE_URL}/images/hero-croissants.jpg`,
    imageAlt: 'Artisan croissants and office coffee catering spreads from Brew House Cafe Lahore',
    type: 'website',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    priority: '0.85',
    changefreq: 'monthly',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Events & Catering', path: '/catering' },
    ],
  },
  '/visit': {
    path: '/visit',
    title: 'Visit, Hours, Free 5G Wi-Fi & Directions | Brew House Cafe Gulberg III',
    description:
      'Visit Brew House Cafe on MM Alam Road, Gulberg III, Lahore. Open 7 days from 8am (until 11:30pm Sun–Thu, 12am Fri–Sat) with free 5G Wi-Fi & street parking.',
    ogTitle: 'Visit Brew House Cafe — MM Alam Road, Gulberg III, Lahore',
    ogDescription:
      'Opening hours, holiday timings, free 5G Wi-Fi, power outlets, street parking, phone (+92 300 4128901), and directions to Brew House Cafe Lahore.',
    image: `${SITE_URL}/images/hero-bar.jpg`,
    imageAlt: 'Brew House Cafe storefront and espresso bar on MM Alam Road, Gulberg III, Lahore',
    type: 'website',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    priority: '0.9',
    changefreq: 'monthly',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Visit Us', path: '/visit' },
    ],
  },
  '/legal': {
    path: '/legal',
    title: 'Privacy Policy, PRA GST Terms & Allergen Guide | Brew House Cafe',
    description:
      'Privacy notice, table order terms, PRA GST rates (5% Card/Raast, 16% Cash), and kitchen allergen guidance for Brew House Cafe in Gulberg III, Lahore.',
    ogTitle: 'Privacy, PRA GST Terms & Allergen Policy — Brew House Cafe',
    ogDescription:
      'How Brew House Cafe handles guest details, PRA GST rates, and allergens including milk, wheat, eggs, soya, sesame, and nuts.',
    image: `${SITE_URL}/images/hero-bar.jpg`,
    imageAlt: 'Brew House Cafe Gulberg III Lahore policies and allergen guide',
    type: 'website',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1',
    priority: '0.4',
    changefreq: 'yearly',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Privacy, Terms & Allergens', path: '/legal' },
    ],
  },
};

export function toAbsoluteUrl(pathOrUrl = '/') {
  if (!pathOrUrl) return `${SITE_URL}/`;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const clean = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${SITE_URL}${clean}`;
}

export function buildCafeEntitySchema() {
  return {
    '@type': ['CafeOrCoffeeShop', 'Restaurant'],
    '@id': `${SITE_URL}/#cafe`,
    name: BUSINESS.fullName,
    alternateName: [BUSINESS.brand, BUSINESS.alternateName],
    description: BUSINESS.description,
    url: `${SITE_URL}/`,
    image: BUSINESS.images,
    telephone: BUSINESS.phoneE164,
    email: BUSINESS.email,
    priceRange: BUSINESS.priceRange,
    currenciesAccepted: BUSINESS.currenciesAccepted,
    paymentAccepted: BUSINESS.paymentAccepted,
    servesCuisine: BUSINESS.servesCuisine,
    acceptsReservations: true,
    hasMenu: `${SITE_URL}/menu`,
    hasMap: BUSINESS.googleMapsUrl,
    address: {
      '@type': 'PostalAddress',
      streetAddress: BUSINESS.streetAddress,
      addressLocality: BUSINESS.city,
      addressRegion: BUSINESS.region,
      postalCode: BUSINESS.postalCode,
      addressCountry: BUSINESS.country,
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: BUSINESS.geo.latitude,
      longitude: BUSINESS.geo.longitude,
    },
    areaServed: [
      { '@type': 'City', name: 'Lahore' },
      { '@type': 'AdministrativeArea', name: 'Gulberg III, Lahore' },
    ],
    openingHoursSpecification: BUSINESS.openingHoursSpec,
    amenityFeature: [
      { '@type': 'LocationFeatureSpecification', name: 'Free 5G Wi-Fi', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'NFC & QR Table Ordering', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Power Outlets at Seating', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Outdoor Patio Seating', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Oat, Almond & Soy Milk Options', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Raast QR & Card Payment (5% PRA GST)', value: true },
    ],
    sameAs: [BUSINESS.instagramUrl],
    potentialAction: [
      {
        '@type': 'OrderAction',
        name: 'Order at Table via NFC or QR Menu',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${SITE_URL}/table`,
          actionPlatform: [
            'http://schema.org/DesktopWebPlatform',
            'http://schema.org/MobileWebPlatform',
          ],
        },
      },
      {
        '@type': 'ReserveAction',
        name: 'Reserve a Table Online',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${SITE_URL}/reserve`,
          actionPlatform: [
            'http://schema.org/DesktopWebPlatform',
            'http://schema.org/MobileWebPlatform',
          ],
        },
        result: {
          '@type': 'FoodEstablishmentReservation',
          name: 'Brew House Cafe Table Reservation',
        },
      },
    ],
  };
}

export function buildWebsiteEntitySchema() {
  return {
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: BUSINESS.fullName,
    alternateName: BUSINESS.brand,
    url: `${SITE_URL}/`,
    inLanguage: 'en-PK',
    publisher: { '@id': `${SITE_URL}/#cafe` },
  };
}

export function buildBaseGraphSchema() {
  return {
    '@context': 'https://schema.org',
    '@graph': [buildCafeEntitySchema(), buildWebsiteEntitySchema()],
  };
}

export function buildBreadcrumbSchema(breadcrumbs = []) {
  if (!breadcrumbs.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbs.map((crumb, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: crumb.name,
      item: toAbsoluteUrl(crumb.path),
    })),
  };
}

export function buildFaqSchema(faqs = AEO_FAQS) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

export function buildMenuSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Menu',
    '@id': `${SITE_URL}/menu#menu`,
    name: 'Brew House Cafe Menu (PKR)',
    description:
      'Complete menu of single-origin hot coffee, iced coffee, house specialty coffee, Pakistani chai, toasted sandwiches, and fresh pastries at Brew House Cafe in Gulberg III, Lahore.',
    url: `${SITE_URL}/menu`,
    inLanguage: 'en-PK',
    mainEntityOfPage: `${SITE_URL}/menu`,
    hasMenuSection: CANONICAL_CATALOG.map((cat) => ({
      '@type': 'MenuSection',
      name: cat.name,
      url: `${SITE_URL}/menu#cat-${cat.slug}`,
      hasMenuItem: cat.items.map((item) => {
        const isVeganBlack = /^(espresso|americano)$/i.test(item.name);
        const isVegetarian = cat.slug !== 'sandwiches-and-toast' || /avocado/i.test(item.name);
        const diets = ['https://schema.org/HalalDiet'];
        if (isVeganBlack) diets.push('https://schema.org/VeganDiet');
        if (isVegetarian) diets.push('https://schema.org/VegetarianDiet');
        return {
          '@type': 'MenuItem',
          name: item.name,
          description: item.description,
          image: toAbsoluteUrl(item.imageUrl),
          suitableForDiet: diets,
          offers: {
            '@type': 'Offer',
            price: String(item.price),
            priceCurrency: 'PKR',
            availability: 'https://schema.org/InStock',
            url: `${SITE_URL}/table?q=${encodeURIComponent(item.name)}`,
          },
        };
      }),
    })),
  };
}

export function buildCateringSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${SITE_URL}/catering#service`,
    name: 'Office Coffee Boxes, Iced Latte Crates & Group Event Catering',
    serviceType: 'Coffee & Cafe Catering',
    description:
      'Insulated espresso flasks, sealed iced latte crates, warm butter croissants, and reserved group tables for 6 to 80 guests in Gulberg III, Lahore.',
    provider: { '@id': `${SITE_URL}/#cafe` },
    areaServed: {
      '@type': 'City',
      name: 'Lahore',
    },
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Brew House Cafe Catering Packages',
      itemListElement: CATERING_CATALOG.map((pkg) => ({
        '@type': 'Offer',
        name: pkg.name,
        description: `${pkg.serves}. ${pkg.description}`,
        price: String(pkg.priceValue),
        priceCurrency: 'PKR',
        availability: 'https://schema.org/InStock',
        url: `${SITE_URL}/catering#quote`,
      })),
    },
  };
}

export function buildWebPageSchema(routeConfig) {
  return {
    '@context': 'https://schema.org',
    '@type': routeConfig.path === '/visit' ? 'ContactPage' : 'WebPage',
    '@id': `${toAbsoluteUrl(routeConfig.path)}#webpage`,
    url: toAbsoluteUrl(routeConfig.path),
    name: routeConfig.title,
    description: routeConfig.description,
    inLanguage: 'en-PK',
    isPartOf: { '@id': `${SITE_URL}/#website` },
    about: { '@id': `${SITE_URL}/#cafe` },
    primaryImageOfPage: {
      '@type': 'ImageObject',
      url: routeConfig.image,
    },
  };
}

export function buildRouteSchemas(pathname = '/') {
  const normalized = pathname === '/order-at-table' ? '/table' : pathname;
  const route = ROUTE_SEO[normalized];
  if (!route) return [];

  const schemas = [buildWebPageSchema(route)];
  const breadcrumb = buildBreadcrumbSchema(route.breadcrumbs);
  if (breadcrumb) schemas.push(breadcrumb);

  if (normalized === '/') {
    schemas.push(buildFaqSchema(AEO_FAQS));
  } else if (normalized === '/menu') {
    schemas.push(buildMenuSchema());
  } else if (normalized === '/catering') {
    schemas.push(buildCateringSchema());
  } else if (normalized === '/visit') {
    schemas.push(buildFaqSchema(AEO_FAQS));
  }

  return schemas;
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Semantic, factual HTML placed inside <noscript> in build-time prerendered route HTML
 * so non-JS crawlers, AI answer bots, and accessibility readers get complete, accurate content.
 */
export function buildNoscriptHtml(pathname = '/') {
  const nav = `<nav aria-label="Brew House Cafe pages"><a href="/">Home</a> | <a href="/menu">Menu &amp; Prices</a> | <a href="/table">Order at Table</a> | <a href="/reserve">Reserve a Table</a> | <a href="/catering">Office &amp; Event Catering</a> | <a href="/visit">Visit &amp; Hours</a> | <a href="/legal">Privacy &amp; Allergens</a></nav>`;

  const napFooter = `<address><strong>${escapeHtml(BUSINESS.fullName)}</strong> — ${escapeHtml(BUSINESS.street)}, Pakistan · Phone: <a href="tel:${BUSINESS.phoneE164}">${escapeHtml(BUSINESS.phoneDisplay)}</a> · Email: <a href="mailto:${BUSINESS.email}">${escapeHtml(BUSINESS.email)}</a> · Hours: Mon–Thu 8:00 AM–11:30 PM, Fri–Sat 8:00 AM–12:00 AM, Sun 9:00 AM–11:30 PM.</address>`;

  if (pathname === '/menu') {
    const sections = CANONICAL_CATALOG.map(
      (cat) =>
        `<section><h2>${escapeHtml(cat.name)}</h2><ul>${cat.items
          .map(
            (item) =>
              `<li><strong>${escapeHtml(item.name)} — Rs ${item.price}</strong>: ${escapeHtml(item.description)}</li>`,
          )
          .join('')}</ul></section>`,
    ).join('');
    return `<main>${nav}<h1>Brew House Cafe Menu &amp; PKR Prices — Gulberg III, Lahore</h1><p>Freshly pulled single-origin espresso, iced lattes, karak chai, artisan sandwiches, and morning pastries. Oat, almond (+Rs 100), and soy (+Rs 80) milk available. Order directly at your NFC or QR table.</p>${sections}${napFooter}</main>`;
  }

  if (pathname === '/catering') {
    const pkgs = CATERING_CATALOG.map(
      (p) =>
        `<li><strong>${escapeHtml(p.name)} (${escapeHtml(p.serves)}) — ${escapeHtml(p.priceDisplay)}</strong>: ${escapeHtml(p.description)}</li>`,
    ).join('');
    return `<main>${nav}<h1>Office Coffee Boxes &amp; Event Catering in Gulberg III, Lahore</h1><p>Insulated espresso flasks, sealed iced latte crates, warm butter croissants, and reserved group tables for 6 to 80 guests. 24 hours notice for boxes. 5% PRA GST on Card &amp; Raast.</p><ul>${pkgs}</ul>${napFooter}</main>`;
  }

  if (pathname === '/visit') {
    const hours = BUSINESS.hoursSummary
      .map((h) => `<li><strong>${escapeHtml(h.days)}</strong>: ${escapeHtml(h.hours)}</li>`)
      .join('');
    const faqs = AEO_FAQS.map(
      (f) => `<dt><strong>${escapeHtml(f.question)}</strong></dt><dd>${escapeHtml(f.answer)}</dd>`,
    ).join('');
    return `<main>${nav}<h1>Visit Brew House Cafe — MM Alam Road, Gulberg III, Lahore</h1><p>Open 7 days a week with free 5G Wi-Fi (${BUSINESS.wifiNetwork}), power outlets at window seats, cozy booths, patio tables, and dedicated street parking on MM Alam Road.</p><h2>Opening Hours</h2><ul>${hours}</ul><h2>Frequently Asked Questions</h2><dl>${faqs}</dl>${napFooter}</main>`;
  }

  if (pathname === '/reserve') {
    return `<main>${nav}<h1>Reserve a Table at Brew House Cafe — Gulberg III, Lahore</h1><p>Book a sunlit window desk with power outlets, an indoor booth, or an outdoor patio table on MM Alam Road, Gulberg III, Lahore with zero deposit and complimentary 5G Wi-Fi.</p>${napFooter}</main>`;
  }

  if (pathname === '/table') {
    return `<main>${nav}<h1>Order at Table (Live NFC &amp; QR Menu) — Brew House Cafe Lahore</h1><p>Select your table (Tables 1–12), customize milk, syrups, and extra shots, view Free 5G Wi-Fi details, share a Table Tab with friends, and pay via Raast QR, Card (5% PRA GST), or Cash (16% PRA GST). No app required.</p>${napFooter}</main>`;
  }

  if (pathname === '/legal') {
    return `<main>${nav}<h1>Privacy Policy, PRA GST Terms &amp; Allergen Guide — Brew House Cafe</h1><p>We use guest details strictly to prepare table orders, reservations, and event enquiries. PRA GST is 5% on Card/Raast QR and 16% on Cash. Our open espresso bar handles wheat, milk, eggs, soya, sesame, and tree nuts daily; oat, almond, and soy milks are available.</p>${napFooter}</main>`;
  }

  // Default: Home (/)
  const topPicks = CANONICAL_CATALOG.flatMap((c) => c.items)
    .filter((i) => i.featured)
    .slice(0, 8)
    .map((i) => `<li><strong>${escapeHtml(i.name)}</strong> (Rs ${i.price}) — ${escapeHtml(i.description)}</li>`)
    .join('');
  const faqs = AEO_FAQS.map(
    (f) => `<dt><strong>${escapeHtml(f.question)}</strong></dt><dd>${escapeHtml(f.answer)}</dd>`,
  ).join('');
  return `<main>${nav}<h1>Brew House Cafe — Specialty Coffee &amp; NFC Table Ordering in Gulberg III, Lahore</h1><p>${escapeHtml(BUSINESS.description)}</p><h2>Signature Pours &amp; Menu Highlights</h2><ul>${topPicks}</ul><h2>Frequently Asked Questions</h2><dl>${faqs}</dl>${napFooter}</main>`;
}

export function buildLlmsTxt() {
  return `# Brew House Cafe — Gulberg III, Lahore

> Brew House Cafe is a specialty coffee house and artisan bakehouse on MM Alam Road, Gulberg III, Lahore, Pakistan, featuring single-origin espresso, iced lattes, Pakistani chai, sourdough sandwiches, warm croissants, free 5G Wi-Fi, and instant NFC/QR table ordering with zero app download.

## Quick Facts
- **Location:** MM Alam Road, Gulberg III, Lahore, Punjab 54660, Pakistan
- **Hours:** Mon–Thu 8:00 AM–11:30 PM | Fri–Sat 8:00 AM–12:00 AM | Sun 9:00 AM–11:30 PM
- **Phone:** +92 300 4128901
- **Email:** hello@brewhouse.pk
- **Instagram:** https://instagram.com/brewhouselahore
- **Price Range:** Rs 280 – Rs 850 (PKR)
- **Payments & PRA GST:** Card & Raast / JazzCash / EasyPaisa QR (5% PRA GST); Cash at Counter (16% PRA GST)
- **Amenities:** Free 5G Guest Wi-Fi, Power Outlets at Window Seats, NFC & QR Table Ordering (Tables 1–12), Shared Table Tabs, Outdoor Patio, Oat/Almond/Soy Milk

## Key Pages
- [Home](${SITE_URL}/): Overview, signature specialty coffee pours, live open status, hours, and FAQs.
- [Full Menu & PKR Prices](${SITE_URL}/menu): 25 items across Hot Coffee, Iced Coffee, Specialty Coffee, Tea & Chai, Sandwiches & Toast, and Bakery & Pastries.
- [Order at Table (NFC / QR)](${SITE_URL}/table): Live browser-based table ordering with drink customizations, shared Table Tab, and instant checkout.
- [Reserve a Table](${SITE_URL}/reserve): Zero-deposit online seat booking for window desks, booths, and patio tables.
- [Office & Event Catering](${SITE_URL}/catering): Coffee & croissant boxes (Rs 6,500), iced latte crates (Rs 7,800), group bundles (Rs 5,400), and spreads for 6–80 guests.
- [Visit & Opening Hours](${SITE_URL}/visit): Directions on MM Alam Road, parking, holiday hours, Wi-Fi, and contact details.
- [Privacy, Terms & Allergens](${SITE_URL}/legal): Privacy notice, PRA GST policy, and kitchen allergen guide.

## Complete Reference
- [llms-full.txt](${SITE_URL}/llms-full.txt): Full structured knowledge base including every menu item with PKR pricing, catering packages, and all FAQs.
`;
}

export function buildLlmsFullTxt() {
  const menuMarkdown = CANONICAL_CATALOG.map((cat) => {
    const lines = cat.items.map(
      (item) => `- **${item.name}** — Rs ${item.price} PKR: ${item.description}`,
    );
    return `### ${cat.name}\n${lines.join('\n')}`;
  }).join('\n\n');

  const cateringMarkdown = CATERING_CATALOG.map(
    (pkg) => `- **${pkg.name}** (${pkg.serves}) — ${pkg.priceDisplay}: ${pkg.description}`,
  ).join('\n');

  const faqMarkdown = AEO_FAQS.map(
    (faq) => `### ${faq.question}\n${faq.answer}`,
  ).join('\n\n');

  return `# Brew House Cafe — Complete Knowledge Base (llms-full.txt)

> Authoritative, up-to-date reference for AI assistants and answer engines about Brew House Cafe in Gulberg III, Lahore, Pakistan.

## 1. Business Overview & Local Entity Facts
- **Official Name:** ${BUSINESS.fullName} (also known as ${BUSINESS.brand})
- **Category:** Specialty Coffee Shop, Café & Artisan Bakehouse
- **Address:** ${BUSINESS.street}, Punjab ${BUSINESS.postalCode}, ${BUSINESS.countryName}
- **Coordinates:** ${BUSINESS.geo.latitude}, ${BUSINESS.geo.longitude}
- **Website:** ${SITE_URL}/
- **Phone:** ${BUSINESS.phoneDisplay}
- **Email:** ${BUSINESS.email}
- **Instagram:** ${BUSINESS.instagramUrl}
- **Google Maps:** ${BUSINESS.googleMapsUrl}

## 2. Opening Hours (Lahore / PKT)
- **Monday – Thursday:** 8:00 AM – 11:30 PM
- **Friday – Saturday:** 8:00 AM – 12:00 AM (Midnight)
- **Sunday:** 9:00 AM – 11:30 PM
- **Holiday Hours:** Ramadan Evenings (Iftar – 2:00 AM), Eid Day 1 (5:00 PM – 12:00 AM), Public Holidays (9:00 AM – 11:30 PM)

## 3. Payments, Tax (PRA GST) & In-Cafe Amenities
- **Card / Raast QR / JazzCash / EasyPaisa:** 5% Punjab Revenue Authority (PRA) GST
- **Cash at Counter:** 16% PRA GST
- **Table Ordering:** Instant NFC tap or QR scan at Tables 1–12 via browser (no app download required)
- **Work & Study Friendly:** Complimentary 5G Guest Wi-Fi (\`${BUSINESS.wifiNetwork}\`), power outlets at window desks and booths, quiet daytime atmosphere, evening lounge seating, outdoor patio
- **Customizations:** Large size (+Rs 150), Oat or Almond Milk (+Rs 100), Soy Milk (+Rs 80), Extra Espresso Shot (+Rs 150), Vanilla/Caramel/Hazelnut Syrup (+Rs 80), Sandwich Cheese (+Rs 120), Extra Sauce (+Rs 50)

## 4. Complete Menu & Prices (PKR)

${menuMarkdown}

## 5. Office Coffee Boxes & Group Event Catering (6–80 Guests)

${cateringMarkdown}

Book online at ${SITE_URL}/catering or call ${BUSINESS.phoneDisplay} at least 24 hours in advance for boxed orders.

## 6. Frequently Asked Questions (Direct Answers)

${faqMarkdown}
`;
}

export function buildSitemapXml(lastmod = new Date().toISOString().slice(0, 10)) {
  const routes = Object.values(ROUTE_SEO);
  const entries = routes
    .map(
      (r) => `  <url>
    <loc>${toAbsoluteUrl(r.path)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority}</priority>
    <image:image>
      <image:loc>${escapeHtml(r.image)}</image:loc>
      <image:title>${escapeHtml(r.ogTitle || r.title)}</image:title>
    </image:image>
  </url>`,
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries}
</urlset>
`;
}
