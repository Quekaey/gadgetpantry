import { defineCollection } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';

const categories = ['small-appliances', 'gadgets', 'cookware', 'bakeware', 'organization', 'coffee', 'gifts', 'upgrades'] as const;

const products = defineCollection({
  loader: file('src/data/products.json'),
  schema: z.object({
    name: z.string(),
    category: z.enum(categories),
    blurb: z.string(),
    asin: z.string().optional(),      // e.g. B0XXXXXXX - preferred once you pick the exact product
    search: z.string().optional(),    // fallback: Amazon search phrase
    image: z.string().optional(),     // your own photo in /public/images, or a SiteStripe image URL
    emoji: z.string().default('🍽️'),
    badge: z.string().optional(),     // e.g. "Best seller", "Under $15"
    board: z.string().optional(),     // Pinterest board override (default: category board)
    pinName: z.string().optional(),   // shorter name for pin images
  }).refine((p) => p.asin || p.search, { message: 'Each product needs an asin or a search phrase' }),
});

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    seoTitle: z.string().optional(),       // Google-only <title> (keyword-rich). Pinterest/og:title keeps `title`
    ogTitle: z.string().optional(),        // keeps an older title for Pinterest Rich Pins when the page title changes
    seoDescription: z.string().optional(), // Google-only meta description. og:description keeps `description`
    category: z.enum(categories),
    date: z.coerce.date(),
    products: z.array(z.string()),    // product ids from products.json, in display order
    board: z.string().optional(),     // Pinterest board override (default: category board)
    pinTitle: z.string().optional(),  // short text for the generated pin image
    photo: z.string().optional(),     // /photos/<slug>.jpg - free stock photo (Unsplash/Pexels) or your own
    photoCredit: z.string().optional(),
    photoCreditUrl: z.string().optional(),
    featured: z.boolean().default(false),
    why: z.record(z.string(), z.string()).optional(), // product id -> "Why it's worth it" note for this guide
    labels: z.record(z.string(), z.string()).optional(), // product id -> label, e.g. "Best overall"
    faq: z.array(z.object({ q: z.string(), a: z.string() })).optional(),
  }),
});

export const collections = { products, posts };
