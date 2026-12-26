// ======================================================================
//  EDIT THIS FILE FIRST - every page reads its settings from here.
// ======================================================================
export const SITE = {
  name: 'The Gadget Pantry',             // your brand name
  tagline: 'Clever kitchen gadgets & cooking tools worth buying',
  url: 'https://gadgetpantry.vercel.app',         // your domain (also set in astro.config.mjs)
  description:
    'Hand-picked kitchen gadgets, cooking tools and gift ideas for home cooks - curated roundups updated every week.',
  amazonTag: 'quekaey-site-20',                    // your Amazon Associates tracking ID
  amazonDomain: 'www.amazon.com',
  pinterestUrl: 'https://www.pinterest.com/thegadgetpantry1/',
  pinterestVerify: 'e765a934e31eec37d763593113ac1d13',
  googleVerify: 'Z5UGMzw4Ev0EQgIIR5hQm1Y840oe3KnYOzUdUPMPC0E',          // Google Search Console (meta tag content="...")                        // the code from Pinterest "Claim website" (meta tag content="...")
};

// `board` = the exact Pinterest board name pins of this category go to (bulk CSV).
export const CATEGORIES = [
  { slug: 'small-appliances', image: '/photos/categories/small-appliances.jpg', board: 'Small Kitchen Appliances', name: 'Small Appliances', emoji: '🍳', blurb: 'Air fryers, blenders, coffee makers and countertop helpers.' },
  { slug: 'gadgets', image: '/photos/categories/gadgets.jpg', board: 'Kitchen Gadgets You Need', name: 'Kitchen Gadgets', emoji: '🔪', blurb: 'Small tools that make prep faster and more fun.' },
  { slug: 'cookware', image: '/photos/categories/cookware.jpg', board: 'Cookware & Cast Iron', name: 'Cookware', emoji: '🥘', blurb: 'Pans, pots and skillets for everyday cooking.' },
  { slug: 'bakeware', image: '/photos/categories/bakeware.jpg', board: 'Baking Tools & Bakeware', name: 'Bakeware', emoji: '🧁', blurb: 'Everything for bread, cookies and cakes.' },
  { slug: 'organization', image: '/photos/categories/organization.jpg', board: 'Kitchen Organization Ideas', name: 'Kitchen Organization', emoji: '🗄️', blurb: 'Storage and organizers for a tidy kitchen.' },
  { slug: 'coffee', image: '/photos/categories/coffee.jpg', board: 'Coffee Station Ideas', name: 'Coffee Station', emoji: '☕', blurb: 'Coffee bar essentials, from grinders and frothers to organizers and mugs.' },
  { slug: 'gifts', image: '/photos/categories/gifts.jpg', board: 'Gifts for Home Cooks', name: 'Gifts for Cooks', emoji: '🎁', blurb: 'Gift ideas the home cook in your life will actually use.' },
  { slug: 'upgrades', image: '/photos/categories/upgrades.jpg', board: 'Kitchen Upgrades', name: 'Kitchen Upgrades', emoji: '✨', blurb: 'Budget, renter-friendly upgrades: lighting, hardware, shelves and counter decor.' },
] as const;

// Homepage "Trending on Pinterest" guides, in order. Update these from the Pinterest analytics (top pins).
export const POPULAR = [
  'coffee-station-essentials',
  'meal-prep-must-haves',
  'kitchen-cleaning-gadgets-worth-having',
  'kitchen-organization-ideas',
];

export type CategorySlug = (typeof CATEGORIES)[number]['slug'];

export const DISCLOSURE =
  'As an Amazon Associate I earn from qualifying purchases. Some links on this site are affiliate links - if you buy through them I may earn a small commission at no extra cost to you.';

/** Build an Amazon affiliate URL from an ASIN (preferred) or a search phrase. */
export function amazonUrl(p: { asin?: string; search?: string }): string {
  const tag = encodeURIComponent(SITE.amazonTag);
  if (p.asin) return `https://${SITE.amazonDomain}/dp/${p.asin}?tag=${tag}`;
  return `https://${SITE.amazonDomain}/s?k=${encodeURIComponent(p.search ?? '')}&tag=${tag}`;
}
