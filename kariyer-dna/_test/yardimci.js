/* E2E yardımcıları: statik sunucu + Apps Script uç noktasının taklitle değiştirilmesi */
"use strict";
const http = require("http"), fs = require("fs"), path = require("path");
const { olustur } = require("./gas-mock.js");
const KOK = path.resolve(__dirname, "../..");
const TIPLER = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".svg": "image/svg+xml" };

function statikSunucu() {
  return new Promise((ok) => {
    const s = http.createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
      if (p.endsWith("/")) p += "index.html";
      const f = path.join(KOK, p);
      if (!f.startsWith(KOK) || !fs.existsSync(f)) { res.writeHead(404); return res.end("yok"); }
      res.writeHead(200, { "Content-Type": TIPLER[path.extname(f)] || "application/octet-stream" });
      fs.createReadStream(f).pipe(res);
    });
    s.listen(0, "127.0.0.1", () => ok({ sunucu: s, adres: "http://127.0.0.1:" + s.address().port }));
  });
}

/** page/context üzerinde script.google.com isteklerini bellek içi Apps Script'e yönlendirir. */
async function apiBagla(hedef, g, ayar = {}) {
  g.istekler = g.istekler || [];
  // sendBeacon Playwright yönlendirmesine takılmaz: testte gerçek sunucuya gitmesin diye kapatılır (uygulama fetch'e düşer)
  await hedef.addInitScript(() => { try { Object.defineProperty(navigator, "sendBeacon", { value: () => false }); } catch (_) { } });
  await hedef.route("https://script.google.com/**", async (route) => {
    const req = route.request();
    if (ayar.kapali && ayar.kapali()) return route.abort("internetdisconnected");
    let govde = {};
    try { govde = JSON.parse(req.postData() || "{}"); } catch (_) { }
    g.istekler.push(govde);
    const cevap = g.cagir(govde);
    await route.fulfill({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify(cevap) });
  });
}

module.exports = { statikSunucu, apiBagla, olustur, KOK };
