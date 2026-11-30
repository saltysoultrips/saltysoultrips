// Renders the default social sharing image (1200x630) -> public/resto/og-saltysoultrips.jpg
// Usage: node scripts/make-og-image.mjs
import puppeteer from "puppeteer";
import fs from "node:fs";
import path from "node:path";

const logo = fs.readFileSync(path.resolve("public/resto/logo.png")).toString("base64");
const html = `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500&family=Playfair+Display:ital,wght@0,400;1,400&display=block" rel="stylesheet">
<style>
  * { margin: 0; box-sizing: border-box; }
  body { width: 1200px; height: 630px; overflow: hidden; font-family: Outfit, sans-serif; }
  .bg { position: absolute; inset: 0; background: url("https://images.unsplash.com/photo-1519046904884-53103b34b206?w=1600&q=80&auto=format&fit=crop") center/cover; }
  .shade { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0,0,0,.45), rgba(0,0,0,.35) 45%, rgba(0,0,0,.6)); }
  .content { position: relative; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; color: #fff; gap: 18px; }
  img { height: 150px; filter: brightness(0) invert(1) drop-shadow(0 2px 4px rgba(0,0,0,.4)); }
  h1 { font-family: "Playfair Display", serif; font-weight: 400; font-size: 64px; line-height: 1.1; text-shadow: 0 2px 6px rgba(0,0,0,.4); }
  h1 em { color: #eaddc5; }
  p { font-size: 26px; font-weight: 500; letter-spacing: .02em; text-shadow: 0 2px 4px rgba(0,0,0,.5); }
  .url { position: absolute; bottom: 28px; font-size: 20px; letter-spacing: .12em; text-transform: uppercase; opacity: .9; }
</style></head><body>
  <div class="bg"></div><div class="shade"></div>
  <div class="content">
    <img src="data:image/png;base64,${logo}" alt="">
    <h1>Viajes a medida <em>pensados para ti</em></h1>
    <p>Itinerarios personalizados a cualquier destino</p>
    <div class="url">saltysoultrips.com</div>
  </div>
</body></html>`;

const browser = await puppeteer.launch({ headless: true });
const page = await browser.newPage();
await page.setViewport({ width: 1200, height: 630 });
await page.setContent(html, { waitUntil: "networkidle0" });
await page.evaluate(() => document.fonts.ready);
const out = path.resolve("public/resto/og-saltysoultrips.jpg");
await page.screenshot({ path: out, type: "jpeg", quality: 85 });
await browser.close();
console.log(`${out}: ${(fs.statSync(out).size / 1024).toFixed(0)} KB`);
