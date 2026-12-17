# Paisa Vasool

Two packs on one shelf. One of them is lying about how cheap it is.

Paisa Vasool takes the price and the pack size off both packets and turns them into a **price per 100 g**, so a `50% off` tag can be compared with `buy 2 get 1 free` honestly. One page, no login, no account, no ads.

**Live:** https://kyto.devanshx.com/paisa-vasool/

## What it does

1. **Two packs, one shelf.** Type (or scan) each pack: size, price, how many you are buying, and the offer. Offers it understands: no offer, % off, rupees off the bill, buy X get Y free, % off the 2nd item. Each offer is rewritten as a flat discount ("buy 2 get 1 free = 33.3% off"), because that is the number the sticker is hiding.
2. **The verdict.** A yellow shelf tag: which pack wins, the price per 100 g, how much less you pay, and a two-bar comparison. The losing pack gets a red **MEHENGA** stamp.
3. **Scan a pack with the camera.** Tap *Scan pack A*, shoot the front panel, and if the offer is on a separate board, shoot that too. Up to four photos per pack, all read together. The fields are filled in and you can correct them.
4. **Same pack online?** The grocery apps do not let a web page read their prices. Type the product name in a pack above and the buttons open that search on Blinkit, Zepto, BigBasket, Instamart, Flipkart, Amazon or JioMart. Then put the price you see, the pack size and the delivery fee in the online box: it works out the price per 100 g with delivery included and compares it with the cheaper shelf pack.

The pack box takes whatever is printed on the pack: `1000`, `1 kg`, `1.5 kg`, `750g`, `2 L`, `500 ml`. Type a unit and it switches the dropdown and converts for you (1 kg becomes 1000 g, 2 L becomes 2000 ml). Prices take `120`, `₹120` or `520/-`.

## The camera works with no key and no server

The OCR engine is [Tesseract.js](https://github.com/naptha/tesseract.js), which is Tesseract compiled to WebAssembly. It downloads into the browser once (about 11 MB for the English model, then it is cached) and runs on the phone itself.

- no API key, no account, no environment variables
- the photo is never uploaded; it is read in the page and thrown away
- the only network calls are the engine and the language model, from a public CDN
- if the CDN is blocked, the button says so and you type the numbers instead

It reads printed numbers, so it wants the MRP box and the net weight, not a crumpled packet shot in the dark. Always check what it filled in.

## Install it, use it with no signal

The page is a PWA: it has a web app manifest and a service worker (`sw.js`) that caches the four files it is made of, plus the two webfonts, on the first visit. After that it opens and calculates with the network completely off, which is the point, since shops have terrible signal.

On a phone, open the site in Chrome and choose **Add to Home screen** (or Share → Add to Home Screen on iOS). It then launches full screen like an app.

There is also a small Android app (`android/paisa-vasool.apk`, about 70 KB, Android 7+). The yellow strip at the top of the page links to it. It carries the whole page inside itself, so it needs no internet and no home-screen install; the only online part is the photo scan, which downloads the OCR engine the first time.

`sw.js` is a cache-first worker, versioned by the `CACHE` constant, so bump `paisa-vasool-v3` when the files change. Requests ending in `.apk` are passed straight to the browser so a download click never gets the cached page. The OCR engine is deliberately not cached: it is about 11 MB and only needed if you scan a pack.

This needs a host that serves real files (Vercel, GitHub Pages, Netlify). It does **not** work on my own host, which serves every page from a sandboxed origin, so `serviceWorker.register()` throws there and the app just carries on without offline support.

## Files

- `index.html` the page
- `styles.css` the whole look: black shelf strips, price-tag yellow, mono labels
- `app.js` the UI, the scan flow, share links
- `calc.js` all the maths, no DOM, tested in node
- `sw.js` the offline cache (service worker)
- `manifest.webmanifest` plus `icons/` so it installs to the home screen
- `test/deal.test.js`

## Run it

Open `index.html`. That is the whole app.

## Tests

```
node test/deal.test.js
```

40 checks: offer totals for every offer type, buy 2 get 1 free on 3/4/6 packs, the equivalent flat discount, price per 100 g, comparing two packs, unit mismatch, offer hints, and the online price with delivery.

## Put it on Vercel

1. Push this folder to a GitHub repo.
2. vercel.com, Add New, Project, import the repo.
3. Framework preset: **Other**. Build command: empty. Output directory: empty.
4. Deploy.

No environment variables, no database, no API keys anywhere.

## What to say when you present it

- **The idea:** a shop can change the price, the pack size and the offer. It cannot change the price per 100 g.
- **Demo:** press *Rice*, then change the 5 kg pack's offer to `% off` with 33. It lands on almost exactly the same unit price as "buy 2 get 1 free", which is the whole trick.
- **The camera:** shoot a packet's MRP box, watch the fields fill in. Nothing is uploaded; it runs in the phone.
- **One honest limitation:** the scanner reads printed numbers, so glare and folds break it. It is an assist, not a replacement for reading the pack.
