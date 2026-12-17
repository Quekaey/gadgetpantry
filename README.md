# The Gadget Pantry: Pinterest + Amazon Associates site

A static website (Astro) for your Pinterest Business account. Pins link to roundup pages here, and those pages link to Amazon with your affiliate tag.

## The simple routine (about 15 minutes a week)
1. **Find 10 products:** search Amazon, copy each SiteStripe short link and the product title, and send them to Claude with a guide topic.
2. **Claude builds everything:** the guide page, pin images, titles, descriptions, links and boards, then publishes the site.
3. **Upload once:** in Pinterest, go to Create → Create Pins in bulk and upload `pins/pinterest-bulk.csv`. Every pin has a publish date, so Pinterest posts them about 5 a day by itself.
   - To post by hand instead, follow `pins/posting-plan.md`, which lists each day's pins with the image, title, description, link and board.
   - To change the schedule, run `npm run pins -- --start 2026-12-20 --per-day 6`.

## 1. First-time setup (about 10 minutes)
1. **Edit `src/config.ts`.** Set your brand `name`, domain `url`, `amazonTag` (your tracking ID, such as `yourname-20`), `pinterestUrl` and `contactEmail`.
2. **Edit `astro.config.mjs`.** Set `site:` to the same domain.
3. Run `npm run build`. This regenerates the pin images (they show your domain) and builds the site into `dist/`.

## 2. Deploy for free (Vercel)
1. The code lives at https://github.com/Quekaey/gadgetpantry.
2. On vercel.com, sign in with GitHub, choose Add New → Project, and import `gadgetpantry`. The build settings come from `vercel.json`, so just click **Deploy**.
3. Every push to `main` redeploys the site automatically.
4. When you have a domain, add it under Project → Settings → Domains. Then set it in `src/config.ts` (`url`) and `astro.config.mjs` (`site`), and push.
4. In **Amazon Associates**, go to Account → Edit Account Info → Websites and Mobile Apps and add your domain **and** your Pinterest profile URL.

## 3. Connect Pinterest
1. In Pinterest Business, go to Settings → Claimed accounts → Claim website, and choose the **HTML tag** method.
2. Copy the `content="..."` value into `pinterestVerify` in `src/config.ts`, rebuild and deploy, then click Verify.
3. Create 8–12 boards that match the categories, for example "Kitchen Gadgets", "Air Fryer Accessories" and "Gifts for Cooks".

## 4. Daily workflow (3–6 products a day)
1. **Add products** to `src/data/products.json`:
   ```json
   { "id": "veggie-chopper", "name": "Vegetable Chopper", "category": "gadgets",
     "emoji": "🥕", "blurb": "Dice onions in seconds without tears.",
     "asin": "B0XXXXXXXX", "badge": "Under $25" }
   ```
   - `asin`: the exact product. Copy it from the Amazon product page, or from SiteStripe's link. If you leave out `asin` and use `"search": "vegetable chopper"` instead, the button links to Amazon search results.
   - `image` (optional): your own photo in `public/images/`, or an image link from Amazon SiteStripe. **Don't download and re-upload Amazon's photos.**
   - `category`: one of `small-appliances`, `gadgets`, `cookware`, `bakeware`, `organization`, `gifts`.
2. **Add new roundups each week:** copy any file in `src/content/posts/` and change the title and the `products:` list.
3. **Make pins:** run `npm run pins`.
   - `public/pins/<post>.png` is the pin for each roundup and links to your site. About 70% of your pins should be these.
   - `public/pins/products/<id>.png` is the pin for each product and links straight to Amazon. About 30% of your pins should be these.
   - `pins/pinterest-bulk.csv` can be uploaded in Pinterest under Create → Create Pins in bulk. Deploy the site first, because Pinterest downloads the images from your domain. Fill in the "Publish date" column to schedule pins.
4. **Better pins:** the generated text pins are a good start. Pins with real photos usually get more clicks. Use them as a base in Canva with your own product or lifestyle photos, and make 2–3 different designs for each popular product.
5. Rebuild and deploy. On Cloudflare Pages, pushing to GitHub deploys automatically.

## Rules to remember
- Keep the disclosure. It is built into every page, so don't remove it from `Base.astro`. Add `#affiliate` or `#ad` to pin descriptions; the CSV does this already.
- Never type prices. Write "Check price on Amazon".
- Don't click your own links to buy, and don't ask friends to buy through them.
- You need 3 qualifying sales within 180 days of joining Associates, or the account is closed.

## Commands
| Command | What it does |
|---|---|
| `npm run dev` | Local preview at http://localhost:4321 with live reload |
| `npm run pins` | Regenerate pin images and the bulk CSV |
| `npm run build` | Pins plus a production build into `dist/` |
| `npm run preview` | Serve the built `dist/` |

## Photos for guide pins
Put a free stock photo (Unsplash or Pexels) or your own photo in `public/photos/<guide-slug>.jpg`. Add `photo: /photos/<guide-slug>.jpg`, plus `photoCredit` and `photoCreditUrl`, to the guide's front matter. `npm run pins` then makes two pins per guide: `<slug>.png`, the photo pin and main one, and `<slug>-list.png`, the text list pin. Never use Amazon product photos for pins.
