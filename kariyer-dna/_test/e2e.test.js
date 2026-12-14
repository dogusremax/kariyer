/* Kariyer DNA'n — uçtan uca testler (Playwright + bellek içi Apps Script)
 * Çalıştırma: node --test kariyer-dna/_test/e2e.test.js
 * Gerçek tarayıcıda gerçek ön yüz kodu; sunucu tarafında gerçek KariyerDna.js (gas-mock ile). */
"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path");
const { chromium, devices } = require("playwright");
const { statikSunucu, apiBagla, olustur } = require("./yardimci.js");
const M = require("../dna-motor.js");
const CIKTI = process.env.DNA_EKRAN_DIR || path.join(require("os").tmpdir(), "kariyer-dna-ekran");
fs.mkdirSync(CIKTI, { recursive: true });

let tarayici, sunucu, adres;
test.before(async () => { tarayici = await chromium.launch(); ({ sunucu, adres } = await statikSunucu()); });
test.after(async () => { await tarayici.close(); sunucu.close(); });

async function yeniSayfa(g, cihaz = devices["iPhone SE"], ayar) {
  const ctx = await tarayici.newContext({ ...cihaz, acceptDownloads: true });
  await apiBagla(ctx, g, ayar);
  const p = await ctx.newPage();
  p.hatalar = [];
  p.on("pageerror", (e) => p.hatalar.push(e.message));
  p.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|ERR_INTERNET_DISCONNECTED/.test(m.text())) p.hatalar.push(m.text()); });
  return { ctx, p };
}
async function cevapla(p, cevaplar, bas = 0) {
  for (let i = bas; i < cevaplar.length; i++) {
    await p.waitForSelector(`#ilerleme-sayi:text("${i + 1} / 12")`);
    await p.click(`[data-c="${cevaplar[i]}"]`);
  }
}
async function testiCoz(p, alan, cevaplar, url = "/kariyer-dna/?utm_source=instagram&utm_medium=social&utm_campaign=dna") {
  await p.goto(adres + url);
  await p.click("#basla");
  await p.click(`[data-alan="${alan}"]`);
  await p.click("#basla");
  await cevapla(p, cevaplar);
  await p.waitForSelector("#paylas", { timeout: 10000 });
}
async function yatayTasmaYok(p) { return p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1); }

test("Girişimci DNA: 12 soru, geri dönüş, yenileme sonrası devam, doğru sonuç, sunucuda kayıt", async () => {
  const g = olustur(); const { ctx, p } = await yeniSayfa(g);
  const cevap = [0, 1, 2, 3, 1, 1, 2, 0, 3, 1, 2, 1];
  await p.goto(adres + "/kariyer-dna/?utm_source=whatsapp");
  assert.match(await p.textContent("h1"), /Kariyer\s*DNA/);
  assert.match(await p.textContent(".ekran"), /Kendini ne kadar tanıyorsun/);
  assert.match(await p.textContent(".meta"), /12 soru.*Yaklaşık 3 dakika/);
  await p.click("#basla");
  await p.waitForSelector("[data-alan]");
  assert.equal(await p.locator("[data-alan]").count(), 3);
  await p.click('[data-alan="calismiyor"]');
  await p.waitForSelector('.etiket:has-text("GİRİŞİMCİ DNA")');
  await p.click("#basla");
  await cevapla(p, cevap.slice(0, 5));
  await p.waitForSelector('#ilerleme-sayi:text("6 / 12")');
  // geri dön: önceki cevap işaretli kalmalı
  await p.click("#geri");
  await p.waitForSelector('#ilerleme-sayi:text("5 / 12")');
  assert.equal(await p.getAttribute(`[data-c="${cevap[4]}"]`, "aria-pressed"), "true");
  assert.match(await p.textContent(".soru-metni"), new RegExp(M.TESTLER.girisimci.sorular[4].s.slice(0, 20).replace(/[?.]/g, ".")));
  // yenile: kaldığı yerden
  await p.reload();
  await p.waitForSelector('#ilerleme-sayi:text("5 / 12")');
  await cevapla(p, cevap, 4);
  await p.waitForSelector("#paylas", { timeout: 10000 });
  const beklenen = M.puanla("girisimci", cevap);
  assert.match(await p.textContent(".sonuc-ana h1"), new RegExp(M.KARAKTERLER[beklenen.birincil].ad));
  assert.match(await p.textContent(".ikincil-kart"), new RegExp(M.KARAKTERLER[beklenen.ikincil].ad));
  for (const b of ["Güçlü üç özelliğin", "Seni motive eden şey", "Çalışma yaklaşımın", "Güçlü yönlerin", "Gelişim alanın", "Sana uygun olabilecek çalışma modeli"]) assert.ok((await p.textContent("#ekran")).includes(b), b);
  await p.waitForTimeout(1600);
  const ot = g.tablo("Oturumlar");
  assert.equal(ot.length, 2); assert.equal(ot[1][4], "girisimci"); assert.equal(ot[1][5], "whatsapp"); assert.equal(ot[1][12], beklenen.birincil);
  // Kişisel veri gönderilmedi
  assert.ok(!g.istekler.some((r) => r.ad_soyad || r.telefon));
  assert.ok(await yatayTasmaYok(p));
  assert.deepEqual(p.hatalar, []);
  await ctx.close();
});

test("Profesyonel DNA akışı ayrı soru setiyle açılır", async () => {
  const g = olustur(); const { ctx, p } = await yeniSayfa(g, devices["Pixel 7"]);
  const cevap = Array(12).fill(3);
  await testiCoz(p, "gayrimenkul", cevap);
  await p.waitForSelector('.etiket:has-text("PROFESYONEL DNA")');
  assert.match(await p.textContent(".sonuc-ana h1"), /Stratejist/);
  await p.waitForTimeout(1200);
  assert.equal(g.tablo("Oturumlar")[1][4], "profesyonel");
  assert.deepEqual(p.hatalar, []);
  await ctx.close();
});

test("Paylaşım kartı 1080×1920 PNG olarak oluşur; marka, iş ortaklığı ve form akışı; izin yönetimi", async () => {
  const g = olustur(); const { ctx, p } = await yeniSayfa(g, devices["iPhone 13"]);
  await testiCoz(p, "diger", [0, 0, 1, 2, 3, 0, 1, 2, 0, 0, 1, 0]);
  await p.screenshot({ path: path.join(CIKTI, "sonuc-iphone13.png") });
  await p.click("#paylas");
  await p.waitForSelector('#kart-img[src^="blob:"]');
  const boyut = await p.$eval("#kart-img", async (i) => { await i.decode(); return [i.naturalWidth, i.naturalHeight]; });
  assert.deepEqual(boyut, [1080, 1920]);
  const dl = p.waitForEvent("download");
  await p.click("#k-indir");
  assert.match((await dl).suggestedFilename(), /^kariyer-dna-[a-z]{2}\.png$/);
  await p.click("#k-kapat");
  await p.click("#devam");
  await p.waitForSelector('h1:has-text("potansiyelini nerede büyütebilirsin")');
  assert.match(await p.textContent("#ekran"), /RE\/MAX Doğuş — Kadıköy \/ Fikirtepe/);
  await p.click('[data-m="ofis"]'); await p.waitForSelector('h1:has-text("Fikirtepe")'); await p.click('[data-git="marka"]');
  await p.click('[data-m="ekip"]'); await p.waitForSelector('h1:has-text("Butik")'); await p.click('[data-git="marka"]');
  await p.click('[data-m="ortaklik"]');
  await p.waitForSelector('h1:has-text("Kendi işini kurmak")');
  assert.equal(await p.locator(".liste-tik li").count(), 8);
  await p.click("[data-ilgi]");
  // Form: hiçbir onay kutusu önceden işaretli değil
  for (const id of ["#izin-iletisim", "#izin-havuz", "#izin-pazarlama"]) assert.equal(await p.isChecked(id), false);
  assert.equal(await p.inputValue("#ilgi"), "İş ortaklığı modelini öğrenmek");
  await p.click("#gonder");
  assert.match(await p.textContent("#form-hata"), /Adını ve soyadını.*telefon.*iletişim talebi onayını/);
  await p.fill("#ad", "Deniz Ak"); await p.fill("#tel", "0532 123 45 67"); await p.check("#izin-iletisim");
  await p.selectOption("#gorusme", "Yüz yüze (ofiste)");
  await p.waitForTimeout(1600);
  await p.screenshot({ path: path.join(CIKTI, "form-iphone13.png"), fullPage: true });
  await p.click("#gonder");
  await p.waitForSelector("text=Talebin bize ulaştı.");
  const ad = g.tablo("Adaylar"), b = ad[0];
  assert.equal(ad.length, 2);
  assert.equal(ad[1][b.indexOf("havuz_izni")], "Hayır");
  assert.equal(ad[1][b.indexOf("ilgi")], "İş ortaklığı modelini öğrenmek");
  assert.equal(ad[1][b.indexOf("gorusme_tercihi")], "Yüz yüze (ofiste)");
  // Kişisel veri cihazda saklanmadı
  const depo = await p.evaluate(() => JSON.stringify(localStorage));
  assert.ok(!/Deniz|532/.test(depo), depo);
  // İzin yönetimi: havuz izni zaten yok → yalnız sil seçeneği
  await p.click('[data-git="izinler"]');
  assert.equal(await p.locator('[data-iz="havuz"]').count(), 0);
  await p.click('[data-iz="sil"]'); await p.click('[data-iz="sil"]');
  await p.waitForSelector("text=Bilgilerin silindi.");
  assert.equal(g.tablo("Adaylar")[1][b.indexOf("ad_soyad")], "Silindi");
  await p.waitForTimeout(1800);
  const olaylar = g.tablo("Olaylar").slice(1).map((r) => r[3]);
  for (const o of ["acilis", "alan_sec", "test_basla", "soru_cevap", "test_bitir", "sonuc_gor", "gorsel_kaydet", "marka_gor", "marka_secim", "ofis_gor", "ekip_gor", "ortaklik_gor", "ortaklik_ilgi", "form_ac", "form_gonder", "gorusme_talebi"]) assert.ok(olaylar.includes(o), "olay yok: " + o);
  assert.deepEqual(p.hatalar, []);
  await ctx.close();
});

test("Bağlantı yokken test sonucu yine görünür; bağlantı gelince form cevaplarla birlikte kaydedilir", async () => {
  const g = olustur(); let kapali = false;
  const { ctx, p } = await yeniSayfa(g, devices["iPhone SE"], { kapali: () => kapali });
  await p.goto(adres + "/kariyer-dna/");
  await p.click("#basla"); await p.click('[data-alan="diger"]'); await p.click("#basla");
  kapali = true;
  await cevapla(p, Array(12).fill(1));
  await p.waitForSelector("#paylas", { timeout: 10000 });
  assert.match(await p.textContent(".sonuc-ana h1"), /İlişki Mimarı/);
  assert.equal(g.tablo("Oturumlar"), null);
  kapali = false;
  await p.click("#devam"); await p.click('[data-m="ortaklik"]'); await p.click("[data-ilgi]");
  await p.fill("#ad", "Can Er"); await p.fill("#tel", "05551234567"); await p.check("#izin-iletisim"); await p.check("#izin-havuz");
  await p.waitForTimeout(1600);
  await p.click("#gonder");
  await p.waitForSelector("text=Talebin bize ulaştı.");
  assert.equal(g.tablo("Oturumlar").length, 2);
  assert.equal(g.tablo("Adaylar")[1][15], "Evet");
  await ctx.close();
});

test("Aynı kişi tekrar gelirse son sonucunu görür veya baştan çözer; paylaşım daveti görünür", async () => {
  const g = olustur(); const { ctx, p } = await yeniSayfa(g);
  await testiCoz(p, "diger", Array(12).fill(2));
  await p.goto(adres + "/kariyer-dna/?k=FK");
  assert.match(await p.textContent(".davet"), /Fırsat Kaşifi/);
  assert.equal(await p.locator("#sonucum").count(), 1);
  await p.click("#yeniden");
  await p.waitForSelector("[data-alan]");
  await ctx.close();
});

test("Ekran boyutları: yatay kaydırma yok (açılış, soru, sonuç, form)", async () => {
  const boyutlar = { "iphone-se": devices["iPhone SE"], "iphone-13": devices["iPhone 13"], "iphone-15-pro-max": devices["iPhone 15 Pro Max"], "android-pixel7": devices["Pixel 7"], "android-galaxy-s9": devices["Galaxy S9+"], tablet: devices["iPad (gen 7)"], masaustu: { viewport: { width: 1440, height: 900 } } };
  for (const [ad, cihaz] of Object.entries(boyutlar)) {
    const g = olustur(); const { ctx, p } = await yeniSayfa(g, cihaz);
    await p.goto(adres + "/kariyer-dna/"); await p.waitForTimeout(300);
    assert.ok(await yatayTasmaYok(p), ad + " açılış");
    await p.screenshot({ path: path.join(CIKTI, "acilis-" + ad + ".png") });
    await p.click("#basla"); await p.click('[data-alan="gayrimenkul"]'); await p.click("#basla");
    await p.waitForSelector(".soru-metni");
    assert.ok(await yatayTasmaYok(p), ad + " soru");
    const kutu = await p.locator("[data-c]").first().boundingBox();
    assert.ok(kutu.height >= 44, ad + " dokunma alanı " + kutu.height);
    const fs_ = await p.$eval(".secenek", (el) => parseFloat(getComputedStyle(el).fontSize));
    assert.ok(fs_ >= 15, ad + " yazı boyutu " + fs_);
    await p.screenshot({ path: path.join(CIKTI, "soru-" + ad + ".png") });
    await cevapla(p, Array(12).fill(0));
    await p.waitForSelector("#paylas", { timeout: 10000 });
    assert.ok(await yatayTasmaYok(p), ad + " sonuç");
    await p.screenshot({ path: path.join(CIKTI, "sonuc-" + ad + ".png") });
    await p.click("#devam"); await p.click('[data-m="ortaklik"]'); await p.click("[data-ilgi]");
    assert.ok(await yatayTasmaYok(p), ad + " form");
    assert.deepEqual(p.hatalar, [], ad);
    await ctx.close();
  }
});

test("Yönetim paneli: kurulum, giriş, gösterge, aday listesi, filtre, detay, durum, CSV, yetkisiz erişim", async () => {
  const g = olustur();
  // Önce iki kişi testi çözüp form bıraksın (biri havuz izinli)
  for (const [ad, tel, havuz, alan] of [["Ece Tan", "05321112233", true, "gayrimenkul"], ["Mert Su", "05334445566", false, "diger"]]) {
    const { ctx, p } = await yeniSayfa(g);
    await testiCoz(p, alan, Array(12).fill(alan === "diger" ? 1 : 0));
    await p.click("#devam"); await p.click('[data-m="ortaklik"]'); await p.click("[data-ilgi]");
    await p.fill("#ad", ad); await p.fill("#tel", tel); await p.check("#izin-iletisim"); if (havuz) await p.check("#izin-havuz");
    await p.waitForTimeout(1600); await p.click("#gonder"); await p.waitForSelector("text=Talebin bize ulaştı.");
    await p.waitForTimeout(1600);
    await ctx.close();
  }
  const { ctx, p } = await yeniSayfa(g, { viewport: { width: 1366, height: 900 } });
  await p.goto(adres + "/kariyer-dna/panel/");
  await p.waitForSelector("text=İlk kurulum");
  await p.click("#kod-iste");
  await p.waitForSelector("text=Kurulum kodu ofis e-posta adresine gönderildi.");
  const kod = g.giden.at(-1).htmlBody.match(/<b>(\d{8})<\/b>/)[1];
  await p.fill("#kod", kod); await p.fill("#kk", "umut"); await p.fill("#kp", "GucluParola2027");
  await p.click("text=Yöneticiyi oluştur");
  await p.waitForSelector("text=Kurulum tamamlandı");
  await p.fill("#k", "umut"); await p.fill("#p", "yanlisparola1"); await p.click("#g-btn");
  await p.waitForSelector("text=Kullanıcı adı veya parola hatalı.");
  await p.fill("#k", "umut"); await p.fill("#p", "GucluParola2027"); await p.click("#g-btn");
  await p.waitForSelector(".p-kpi");
  const kpi = await p.$$eval(".p-kpi", (k) => Object.fromEntries(k.map((x) => [x.querySelector("span").textContent, x.querySelector("b").textContent])));
  assert.equal(kpi["Toplam ziyaretçi"], "2"); assert.equal(kpi["Testi tamamlayan"], "2"); assert.equal(kpi["İletişim talebi"], "2");
  assert.equal(kpi["Aday havuzu izni"], "1"); assert.equal(kpi["Profesyonel DNA"], "1"); assert.equal(kpi["Girişimci DNA"], "1");
  await p.screenshot({ path: path.join(CIKTI, "panel-gosterge.png"), fullPage: true });
  await p.selectOption("#f-akis", "profesyonel");
  await p.waitForFunction(() => [...document.querySelectorAll(".p-kpi")].some((x) => x.textContent.includes("Testi tamamlayan1")));
  // Adaylar
  await p.click('[data-sekme="adaylar"]');
  await p.waitForSelector("tr[data-id]");
  assert.equal(await p.locator("tr[data-id]").count(), 2);
  await p.selectOption("#a-izin", "havuz");
  await p.waitForFunction(() => document.querySelectorAll("tr[data-id]").length === 1);
  await p.selectOption("#a-izin", "");
  await p.fill("#a-q", "mert");
  await p.waitForFunction(() => document.querySelectorAll("tr[data-id]").length === 1 && document.querySelector("tr[data-id]").textContent.includes("Mert"));
  await p.fill("#a-q", "");
  await p.waitForFunction(() => document.querySelectorAll("tr[data-id]").length === 2);
  await p.screenshot({ path: path.join(CIKTI, "panel-adaylar.png"), fullPage: true });
  // CSV: yalnız izinli kişi
  const dl = p.waitForEvent("download"); await p.click("#a-csv");
  const csv = fs.readFileSync(await (await dl).path(), "utf8");
  assert.ok(csv.includes("Ece Tan")); assert.ok(!csv.includes("Mert Su"));
  // Detay + durum + XSS denemesi notta
  await p.click("tr[data-id] >> text=Ece Tan");
  await p.waitForSelector("text=Verdiği cevaplar");
  assert.equal(await p.locator(".p-cevap small").filter({ hasText: /^\d+\. / }).count() >= 12, true);
  await p.selectOption("#d-durum", "Görüşme Planlandı"); await p.fill("#d-takip", "2026-12-21");
  await p.fill("#d-not", '<img src=x onerror="window.__xss=1">ilk arama');
  await p.click("#d-kaydet");
  await p.waitForSelector("text=Yeni → ");
  assert.equal(await p.evaluate(() => window.__xss), undefined);
  assert.ok((await p.textContent("#icerik")).includes('<img src=x onerror="window.__xss=1">ilk arama'));
  await p.screenshot({ path: path.join(CIKTI, "panel-detay.png"), fullPage: true });
  assert.equal(g.tablo("DurumGecmisi").at(-1)[3], "Görüşme Planlandı");
  // Oturum düşünce giriş ekranına döner (yetkisiz)
  g.ileriSar(3 * 3600 * 1000);
  await p.click("#d-geri");
  await p.waitForSelector("text=Oturumunuz sona erdi");
  assert.deepEqual(p.hatalar, []);
  await ctx.close();
  // Mobil panel görünümü
  const m = await yeniSayfa(g, devices["iPhone 13"]);
  await m.p.goto(adres + "/kariyer-dna/panel/");
  await m.p.fill("#k", "umut"); await m.p.fill("#p", "GucluParola2027"); await m.p.click("#g-btn");
  await m.p.waitForSelector(".p-kpi");
  assert.ok(await yatayTasmaYok(m.p));
  await m.p.screenshot({ path: path.join(CIKTI, "panel-mobil.png"), fullPage: true });
  await m.p.click('[data-sekme="adaylar"]'); await m.p.waitForSelector("tr[data-id]");
  assert.ok(await yatayTasmaYok(m.p));
  await m.p.screenshot({ path: path.join(CIKTI, "panel-mobil-adaylar.png"), fullPage: true });
  await m.ctx.close();
});

test("Güvenlik: panel sayfası token olmadan veri göstermez; sahte token reddedilir", async () => {
  const g = olustur(); const { ctx, p } = await yeniSayfa(g, { viewport: { width: 1200, height: 800 } });
  await p.addInitScript(() => sessionStorage.setItem("dna_panel_token", "a".repeat(48)));
  await p.goto(adres + "/kariyer-dna/panel/");
  await p.waitForSelector("text=İlk kurulum");
  assert.equal(await p.locator(".p-kpi").count(), 0);
  await ctx.close();
});
