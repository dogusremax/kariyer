/* Kariyer DNA'n — motor + sunucu testleri (node --test)
 * Çalıştırma: node --test kariyer-dna/_test/   (apps-script reposu yan klasörde olmalı ya da DNA_GAS_DIR verilmeli) */
"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const M = require("../dna-motor.js");
const { olustur, GAS_DIR } = require("./gas-mock.js");

/* Umut Bey'in talimatındaki tablolar, metin olarak (koddaki tabloyla birebir karşılaştırmak için) */
const SPEC = {
  girisimci: `GR+SA İM+FK ST+SA ST+GR|GR+SA İM+FK SA+GR FK+ST|GR+FK İM+GR SA+ST ST+SA|GR+SA İM+FK SA+GR ST+FK|GR+İM İM+ST SA+GR ST+FK|GR+SA İM+GR SA+ST ST+FK|FK+GR İM+ST SA+İM ST+FK|GR+FK İM+GR SA+ST ST+SA|GR+FK İM+ST SA+GR ST+SA|GR+FK İM+FK SA+ST ST+FK|GR+SA İM+FK SA+GR ST+İM|GR+FK İM+FK SA+GR ST+İM`,
  profesyonel: `GR+FK İM+GR SA+ST ST+SA|GR+SA İM+FK SA+GR ST+FK|GR+FK İM+FK SA+ST ST+SA|GR+SA İM+FK SA+GR ST+İM|GR+FK İM+GR SA+ST ST+İM|GR+SA İM+GR SA+ST ST+FK|FK+GR İM+ST SA+İM ST+FK|GR+FK İM+GR SA+ST ST+SA|GR+FK İM+ST SA+GR ST+SA|GR+FK İM+FK SA+ST ST+İM|GR+SA İM+FK SA+GR ST+FK|GR+FK İM+FK SA+GR ST+İM`
};

test("motor: eşleştirme tabloları talimattaki tabloyla birebir aynı", () => {
  for (const akis of ["girisimci", "profesyonel"]) {
    const beklenen = SPEC[akis].split("|").map((s) => s.split(" ").map((c) => c.replace(/İ/g, "I").split("+")));
    assert.deepEqual(M.TESTLER[akis].tablo, beklenen, akis);
    assert.equal(M.TESTLER[akis].sorular.length, 12);
    M.TESTLER[akis].sorular.forEach((q) => assert.equal(q.c.length, 4));
  }
});

test("motor: ham puan kuralı (birincil 2, ikincil 1) ve toplam 36", () => {
  const s = M.puanla("girisimci", Array(12).fill(0), "ham");
  // Tüm A: GR birincil 11 kez (22), FK birincil 1 kez (Soru 7) ...
  assert.equal(Object.values(s.ham).reduce((a, b) => a + b, 0), 36);
  assert.equal(s.ham.GR, 11 * 2 + 1); // 11 kez birincil + S7'de ikincil
  assert.equal(s.birincil, "GR");
});

test("motor: maksimum puanlar ve Fırsat Kaşifi dengesizliği raporu", () => {
  assert.deepEqual(M.maksimumlar("girisimci"), { GR: 23, IM: 24, SA: 23, ST: 23, FK: 14 });
  assert.deepEqual(M.maksimumlar("profesyonel"), { GR: 23, IM: 24, SA: 24, ST: 24, FK: 13 });
  assert.deepEqual(M.dengeAnalizi("girisimci").birincilSlot, { GR: 11, IM: 12, SA: 11, ST: 12, FK: 2 });
  assert.deepEqual(M.dengeAnalizi("profesyonel").birincilSlot, { GR: 11, IM: 12, SA: 12, ST: 12, FK: 1 });
});

test("motor: her karakter, o yönde cevap veren kişide birincil çıkabiliyor (oransal mod)", () => {
  for (const akis of ["girisimci", "profesyonel"]) {
    for (const k of M.KODLAR) {
      const cevap = M.TESTLER[akis].tablo.map((q) => { let en = 0, ei = 0; q.forEach((c, i) => { const p = c[0] === k ? 2 : c[1] === k ? 1 : 0; if (p > en) { en = p; ei = i; } }); return ei; });
      const s = M.puanla(akis, cevap);
      assert.ok(s.esitler.includes(k), akis + " " + k + " → " + s.birincil);
    }
  }
});

test("motor: rastgele cevaplarda karakter dağılımı makul (hiçbiri %8 altında değil)", () => {
  let tohum = 42; const r = () => ((tohum = (tohum * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (const akis of ["girisimci", "profesyonel"]) {
    const say = {}; M.KODLAR.forEach((k) => (say[k] = 0));
    for (let i = 0; i < 20000; i++) { const s = M.puanla(akis, Array.from({ length: 12 }, () => Math.floor(r() * 4))); if (!s.dengeli) say[s.birincil]++; }
    M.KODLAR.forEach((k) => assert.ok(say[k] / 20000 > 0.08, akis + " " + k + " %" + (say[k] / 200).toFixed(1)));
  }
});

test("motor: eşitlik kuralları ve dengeli sonuç", () => {
  // Tüm cevaplar arasında en az bir dengeli sonuç örneği bulunmalı ve dengeli sonuçta esitler >= 2
  let bulundu = null;
  for (let n = 0; n < 4 ** 6 && !bulundu; n++) {
    const c = Array.from({ length: 12 }, (_, i) => Math.floor(n / 4 ** (i % 6)) % 4);
    const s = M.puanla("girisimci", c);
    if (s.dengeli) bulundu = s;
  }
  assert.ok(bulundu, "dengeli örnek bulunamadı");
  assert.ok(bulundu.esitler.length >= 2);
  // Eşitlikte önce birincil eşleşme sayısı: aynı oran, farklı birincil sayısı → çok olan önde
  const s = M.puanla("profesyonel", [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]);
  assert.equal(s.birincil, "ST");
});

test("motor: geçersiz cevaplar reddedilir", () => {
  assert.throws(() => M.puanla("girisimci", [0, 1]));
  assert.throws(() => M.puanla("girisimci", Array(12).fill(4)));
  assert.throws(() => M.puanla("girisimci", Array(12).fill("0")));
  assert.throws(() => M.puanla("yok", Array(12).fill(0)));
  assert.equal(M.dogrula("girisimci", Array(12).fill(1.5)) !== null, true);
});

test("motor: sonuç metinleri iki akış ve beş karakter için eksiksiz, kesin hüküm yok", () => {
  for (const akis of ["girisimci", "profesyonel"]) for (const k of M.KODLAR) {
    const m = M.SONUC_METNI[akis][k];
    ["motivasyon", "yaklasim", "gelisim", "model"].forEach((a) => assert.ok(m[a] && m[a].length > 40, akis + k + a));
    assert.equal(m.guclu.length, 3);
    assert.ok(!/kesinlikle|mutlaka .*olmalısın/i.test(JSON.stringify(m)));
  }
  assert.notDeepEqual(M.SONUC_METNI.girisimci.GR, M.SONUC_METNI.profesyonel.GR);
});

test("motor: tarayıcı ve sunucu kopyası birebir aynı", () => {
  assert.equal(fs.readFileSync(path.join(__dirname, "../dna-motor.js"), "utf8"), fs.readFileSync(path.join(GAS_DIR, "KariyerDnaMotor.js"), "utf8"));
});

test("sunucu: Kod.js yönlendiricisi dna.* işlemlerini KariyerDna.js'e iletiyor", () => {
  const kod = fs.readFileSync(path.join(GAS_DIR, "Kod.js"), "utf8");
  assert.match(kod, /indexOf\("dna\."\) === 0\) return jsonOut_\(kariyerDna_\(req\)\)/);
});

/* ---------------- sunucu akışları ---------------- */
const Z = "z" + "1".repeat(15);
function sonucGonder(g, ek) {
  return g.cagir(Object.assign({ action: "dna.sonuc", ziyaretci: Z, oturum: "o" + crypto.randomBytes(8).toString("hex"), alan: "diger", cevaplar: Array(12).fill(1), kaynak: { s: "instagram", m: "social", c: "dna" }, sure_ms: 95000, cihaz: "mobil" }, ek));
}
function iletisim(g, ek) {
  return g.cagir(Object.assign({ action: "dna.iletisim", ziyaretci: Z, istek: "i" + crypto.randomBytes(8).toString("hex"), ad_soyad: "Ayşe Yılmaz", telefon: "0532 111 22 33", eposta: "ayse@example.com",
    ilgi: "İş ortaklığı modelini öğrenmek", gorusme: "Telefon", izin: { iletisim: true, havuz: true, pazarlama: false }, form_sure_ms: 9000 }, ek));
}
function kur(g, k = "umut", p = "GucluParola2027") {
  g.cagir({ action: "dna.kurulumKodu" });
  const kod = g.giden.at(-1).htmlBody.match(/<b>(\d{8})<\/b>/)[1];
  assert.equal(g.cagir({ action: "dna.kurulum", kod, kullanici: k, parola: p }).success, true);
  const r = g.cagir({ action: "dna.giris", kullanici: k, parola: p });
  assert.equal(r.success, true);
  return r.token;
}

test("sunucu: puanlama sunucuda yapılır; akış istemciden değil alandan türetilir", () => {
  const g = olustur();
  const r = sonucGonder(g, { akis: "profesyonel", birincil: "FK", puan: 999, cevaplar: Array(12).fill(0) });
  assert.equal(r.success, true);
  assert.equal(r.akis, "girisimci");
  const beklenen = M.puanla("girisimci", Array(12).fill(0));
  assert.equal(r.birincil, beklenen.birincil);
  const satir = g.tablo("Oturumlar")[1];
  assert.equal(satir[4], "girisimci"); assert.equal(satir[9], "AAAAAAAAAAAA"); assert.equal(satir[12], beklenen.birincil);
  // Oturumlar sekmesinde kişisel veri sütunu yok
  assert.ok(!g.tablo("Oturumlar")[0].some((h) => /ad|telefon|eposta/.test(h) && h !== "kampanya"));
});

test("sunucu: aynı oturum ikinci kez gönderilirse ilk kayıt korunur (yenileme/çift gönderim)", () => {
  const g = olustur();
  const ot = "o" + "a".repeat(15);
  const a = sonucGonder(g, { oturum: ot, cevaplar: Array(12).fill(0) });
  const b = sonucGonder(g, { oturum: ot, cevaplar: Array(12).fill(3) });
  assert.equal(a.birincil, b.birincil);
  assert.equal(g.tablo("Oturumlar").length, 2);
});

test("sunucu: geçersiz sonuç istekleri reddedilir", () => {
  const g = olustur();
  assert.equal(sonucGonder(g, { cevaplar: [0, 1, 2] }).success, false);
  assert.equal(sonucGonder(g, { alan: "hacker" }).success, false);
  assert.equal(sonucGonder(g, { oturum: "<script>" }).success, false);
  assert.equal(sonucGonder(g, { cevaplar: Array(12).fill(7) }).success, false);
});

test("sunucu: iletişim formu doğrulaması", () => {
  const g = olustur();
  const ot = "o" + "b".repeat(15); sonucGonder(g, { oturum: ot });
  const h = (ek) => iletisim(g, Object.assign({ oturum: ot }, ek));
  assert.match(h({ ad_soyad: "A" }).error, /Adınızı/);
  assert.match(h({ ad_soyad: "=HYPERLINK(1)" }).error, /Adınızı/);
  assert.match(h({ telefon: "123" }).error, /telefon/);
  assert.match(h({ eposta: "x@" }).error, /E-posta/);
  assert.match(h({ ilgi: "Maaş" }).error, /konuyu/);
  assert.match(h({ izin: { iletisim: false, havuz: true } }).error, /iletişim onayını/);
  assert.match(h({ form_sure_ms: 300 }).error, /hızlı/);
  assert.equal(g.tablo("Adaylar"), null, "hatalı formda kayıt oluşmamalı");
});

test("sunucu: izin vermeyen kişi aday havuzuna düşmez; izinler ayrı ayrı ve sürümlü kaydedilir", () => {
  const g = olustur();
  const ot1 = "o" + "c".repeat(15), ot2 = "o" + "d".repeat(15);
  sonucGonder(g, { oturum: ot1 }); sonucGonder(g, { oturum: ot2, alan: "gayrimenkul" });
  assert.equal(iletisim(g, { oturum: ot1, izin: { iletisim: true, havuz: false, pazarlama: false } }).success, true);
  assert.equal(iletisim(g, { oturum: ot2, telefon: "05441112233", ad_soyad: "Mehmet Kaya", izin: { iletisim: true, havuz: true, pazarlama: true } }).success, true);
  const ad = g.tablo("Adaylar"), b = ad[0];
  assert.equal(ad.length, 3);
  assert.equal(ad[1][b.indexOf("havuz_izni")], "Hayır");
  assert.equal(ad[2][b.indexOf("havuz_izni")], "Evet");
  assert.equal(ad[2][b.indexOf("akis")], "profesyonel");
  assert.equal(ad[1][b.indexOf("telefon")], "0532 111 22 33");
  const iz = g.tablo("Izinler");
  assert.equal(iz.length, 7);
  assert.deepEqual(iz.slice(1, 4).map((r) => [r[3], r[4], r[5]]), [["iletisim_talebi", "Verdi", "kvkk-taslak-2026-12-14"], ["aday_havuzu", "Vermedi", "kvkk-taslak-2026-12-14"], ["pazarlama", "Vermedi", "kvkk-taslak-2026-12-14"]]);
  // Test cevapları Adaylar sekmesinde yok
  assert.ok(!b.includes("cevaplar"));
  // CSV yalnız izinli kişiyi içerir
  const tok = kur(g);
  const csv = g.cagir({ action: "dna.csv", token: tok }).csv;
  assert.ok(csv.includes("Mehmet Kaya")); assert.ok(!csv.includes("Ayşe Yılmaz"));
  assert.ok(csv.startsWith("﻿"));
  // Panel listesinde izin filtresi
  assert.equal(g.cagir({ action: "dna.adaylar", token: tok, filtre: { izin: "havuz" } }).liste.length, 1);
  assert.equal(g.cagir({ action: "dna.adaylar", token: tok, filtre: { izin: "talep" } }).liste.length, 1);
});

test("sunucu: bot tuzağı, aynı formun tekrar gönderimi ve aynı telefon", () => {
  const g = olustur();
  const ot = "o" + "e".repeat(15); sonucGonder(g, { oturum: ot });
  assert.equal(iletisim(g, { oturum: ot, web_sitesi: "http://spam" }).success, true);
  assert.equal(g.tablo("Adaylar"), null);
  const istek = "i" + "f".repeat(15);
  const a = iletisim(g, { oturum: ot, istek }), b = iletisim(g, { oturum: ot, istek });
  assert.deepEqual(a, b);
  assert.equal(g.tablo("Adaylar").length, 2);
  iletisim(g, { oturum: ot }); // aynı telefon, yeni istek → mevcut kayıt güncellenir
  assert.equal(g.tablo("Adaylar").length, 2);
  assert.equal(g.giden.filter((m) => /iletişim talebi/.test(m.subject)).length, 2);
  // Bildirim mailinde telefon yok (veri minimizasyonu)
  assert.ok(!g.giden.some((m) => /532/.test(m.htmlBody)));
});

test("sunucu: oturum sunucuda yoksa form cevaplarla birlikte kabul edilir (bağlantı kopması)", () => {
  const g = olustur();
  const r = iletisim(g, { oturum: "o" + "9".repeat(15), alan: "calismiyor", cevaplar: Array(12).fill(2) });
  assert.equal(r.success, true);
  assert.equal(g.tablo("Oturumlar").length, 2);
  const r2 = iletisim(g, { oturum: "o" + "8".repeat(15) });
  assert.equal(r2.success, false);
});

test("sunucu: kişi izinlerini geri alabilir ve kaydını sildirebilir", () => {
  const g = olustur();
  const ot = "o" + "g".repeat(15); sonucGonder(g, { oturum: ot });
  const { anahtar } = iletisim(g, { oturum: ot, izin: { iletisim: true, havuz: true, pazarlama: true } });
  const r1 = g.cagir({ action: "dna.izinGuncelle", anahtar, pazarlama: false });
  assert.equal(r1.success, true); assert.equal(r1.pazarlama, false); assert.equal(r1.havuz, true);
  const r2 = g.cagir({ action: "dna.izinGuncelle", anahtar, sil: true });
  assert.equal(r2.silindi, true);
  const ad = g.tablo("Adaylar"), b = ad[0];
  assert.equal(ad[1][b.indexOf("ad_soyad")], "Silindi"); assert.equal(ad[1][b.indexOf("telefon")], "");
  assert.equal(g.cagir({ action: "dna.izinGuncelle", anahtar, sil: true }).success, false);
  assert.ok(g.tablo("Izinler").some((r) => r[4] === "Geri aldı" && r[3] === "pazarlama"));
  assert.equal(g.cagir({ action: "dna.izinGuncelle", anahtar: "yanlis" }).success, false);
});

test("güvenlik: PBKDF2 uygulaması standart çıktıyla aynı", () => {
  const g = olustur();
  const tuz = crypto.randomBytes(16).toString("base64");
  const bizim = g.ctx.dnaPbkdf2_("Parola123ğ", tuz, 1000);
  const std = crypto.pbkdf2Sync(Buffer.from("Parola123ğ", "utf8"), Buffer.from(tuz, "base64"), 1000, 32, "sha256").toString("base64");
  assert.equal(bizim, std);
});

test("güvenlik: kurulum yalnız e-postaya giden kodla ve yalnız bir kez yapılır", () => {
  const g = olustur();
  assert.equal(g.cagir({ action: "dna.durum" }).kurulu, false);
  assert.equal(g.cagir({ action: "dna.kurulum", kod: "12345678", kullanici: "x", parola: "GucluParola2027" }).success, false);
  g.cagir({ action: "dna.kurulumKodu" });
  const kod = g.giden.at(-1).htmlBody.match(/<b>(\d{8})<\/b>/)[1];
  assert.match(g.cagir({ action: "dna.kurulum", kod, kullanici: "umut", parola: "kisa" }).error, /10 karakter/);
  assert.equal(g.cagir({ action: "dna.kurulum", kod, kullanici: "umut", parola: "GucluParola2027" }).success, true);
  assert.equal(g.cagir({ action: "dna.durum" }).kurulu, true);
  assert.equal(g.cagir({ action: "dna.kurulumKodu" }).success, false);
  // Parola düz metin saklanmaz
  const y = g.tablo("Yoneticiler");
  assert.ok(!JSON.stringify(y).includes("GucluParola2027"));
});

test("güvenlik: yetkisiz erişim, hatalı giriş kilidi ve oturum süresi", () => {
  const g = olustur();
  const tok = kur(g);
  for (const a of ["panel", "adaylar", "aday", "adayGuncelle", "csv", "adaySil", "yoneticiler", "yoneticiEkle", "parolaDegistir", "hedefKaydet", "cikis"]) {
    assert.equal(g.cagir({ action: "dna." + a }).yetki, false, a);
    assert.equal(g.cagir({ action: "dna." + a, token: "a".repeat(48) }).yetki, false, a);
  }
  for (let i = 0; i < 5; i++) assert.equal(g.cagir({ action: "dna.giris", kullanici: "umut", parola: "yanlis" + i }).success, false);
  assert.match(g.cagir({ action: "dna.giris", kullanici: "umut", parola: "GucluParola2027" }).error, /Çok fazla/);
  g.ileriSar(16 * 60 * 1000);
  assert.equal(g.cagir({ action: "dna.giris", kullanici: "umut", parola: "GucluParola2027" }).success, true);
  // 2 saat hareketsizlik → oturum düşer
  assert.equal(g.cagir({ action: "dna.panel", token: tok }).success, true);
  g.ileriSar(2 * 3600 * 1000 + 60000);
  assert.equal(g.cagir({ action: "dna.panel", token: tok }).yetki, false);
  // Çıkış sonrası token geçersiz
  const t2 = g.cagir({ action: "dna.giris", kullanici: "umut", parola: "GucluParola2027" }).token;
  g.cagir({ action: "dna.cikis", token: t2 });
  assert.equal(g.cagir({ action: "dna.adaylar", token: t2 }).yetki, false);
});

test("panel: aday durum, not, takip tarihi ve geçmiş kaydı; aday detayında cevaplar", () => {
  const g = olustur();
  const ot = "o" + "h".repeat(15); sonucGonder(g, { oturum: ot, cevaplar: [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3] });
  iletisim(g, { oturum: ot });
  const tok = kur(g);
  const id = g.cagir({ action: "dna.adaylar", token: tok }).liste[0].id;
  assert.match(g.cagir({ action: "dna.adayGuncelle", token: tok, id, durum: "Kazandı" }).error, /durum/);
  assert.equal(g.cagir({ action: "dna.adayGuncelle", token: tok, id, durum: "Görüşme Planlandı", sonraki_takip: "2026-12-20", not: "=1+1 ilk arama yapıldı" }).success, true);
  const d = g.cagir({ action: "dna.aday", token: tok, id });
  assert.equal(d.aday.durum, "Görüşme Planlandı"); assert.equal(d.aday.sonraki_takip, "2026-12-20");
  assert.equal(d.test.cevaplar.length, 12); assert.equal(d.test.cevaplar[1].harf, "B");
  assert.equal(d.gecmis[0].yeni, "Görüşme Planlandı"); assert.equal(d.gecmis[0].yazan, "umut");
  assert.equal(d.notlar[0].not, "=1+1 ilk arama yapıldı");
  assert.equal(d.izinler.length, 3);
  // Formül enjeksiyonu: tabloya kesme işaretiyle yazılmış (mock'ta düz metin kalmalı)
  assert.equal(g.tablo("Notlar")[1][3], "=1+1 ilk arama yapıldı");
  const csv = g.cagir({ action: "dna.csv", token: tok }).csv;
  assert.ok(csv.includes('"\'=1+1 ilk arama yapıldı"'));
  // Filtreler
  const f = (filtre) => g.cagir({ action: "dna.adaylar", token: tok, filtre }).liste.length;
  assert.equal(f({ durum: "Görüşme Planlandı" }), 1); assert.equal(f({ durum: "Yeni" }), 0);
  assert.equal(f({ akis: "profesyonel" }), 0); assert.equal(f({ akis: "girisimci" }), 1);
  assert.equal(f({ q: "ayşe" }), 1); assert.equal(f({ q: "5321112233" }), 1); assert.equal(f({ q: "zeynep" }), 0);
  assert.equal(f({ karakter: d.test.birincil }), 1);
  assert.equal(f({ ilgi: "Ofisi tanımak" }), 0);
  assert.equal(f({ bas: "2099-01-01" }), 0);
  // Yönetici silme
  assert.equal(g.cagir({ action: "dna.adaySil", token: tok, id }).success, true);
  assert.equal(f({}), 0);
  assert.equal(g.tablo("Notlar")[1][3], "(silindi)");
  assert.ok(g.tablo("Denetim").some((r) => r[2] === "aday_sil"));
});

test("panel: huni sayıları, dönüşüm oranları, karakter dağılımı ve kanal kırılımı", () => {
  const g = olustur();
  const olay = (z, ot, liste, s = "instagram") => g.cagir({ action: "dna.olaylar", ziyaretci: z, oturum: ot, kaynak: { s }, olaylar: liste.map((o) => (typeof o === "string" ? { o } : o)) });
  for (let i = 0; i < 10; i++) {
    const z = "z" + String(i).padStart(15, "0"), ot = "o" + String(i).padStart(15, "0");
    const k = i < 6 ? "instagram" : "whatsapp";
    olay(z, ot, ["acilis", "acilis"], k);
    if (i < 8) olay(z, ot, [{ o: "test_basla", a: i < 4 ? "profesyonel" : "girisimci" }], k);
    if (i < 7) { sonucGonder(g, { ziyaretci: z, oturum: ot, alan: i < 4 ? "gayrimenkul" : "diger", kaynak: { s: k } }); olay(z, ot, ["sonuc_gor", "marka_gor"], k); }
    if (i < 3) olay(z, ot, [{ o: "marka_secim", d: "ortaklik" }, "ortaklik_gor"], k);
    if (i < 2) iletisim(g, { ziyaretci: z, oturum: ot, telefon: "0532 000 00 0" + i, izin: { iletisim: true, havuz: i === 0 } });
  }
  assert.equal(olay("z" + "x".repeat(15), "", [{ o: "kotu_olay" }]).kayit, undefined);
  const tok = kur(g);
  const p = g.cagir({ action: "dna.panel", token: tok });
  assert.equal(p.sayilar.ziyaretci, 10); assert.equal(p.sayilar.baslatan, 8); assert.equal(p.sayilar.tamamlayan, 7);
  assert.equal(p.sayilar.profesyonel, 4); assert.equal(p.sayilar.girisimci, 3);
  assert.equal(p.sayilar.marka, 7); assert.equal(p.sayilar.ortaklik, 3); assert.equal(p.sayilar.iletisim, 2); assert.equal(p.sayilar.havuz, 1);
  assert.equal(p.sayilar.tamamlama_orani, 87.5);
  assert.equal(p.donusum[0].oran, 80); assert.equal(p.donusum[4].oran, 66.7);
  assert.equal(Object.values(p.dagilim).reduce((a, b) => a + b, 0), 7);
  assert.equal(p.kanallar.instagram.ziyaretci, 6); assert.equal(p.kanallar.whatsapp.ziyaretci, 4);
  assert.equal(p.markaSecim.ortaklik, 3);
  assert.equal(p.hedefKarsilastirma[0].hedef, 100);
  const pa = g.cagir({ action: "dna.panel", token: tok, akis: "profesyonel" });
  assert.equal(pa.sayilar.tamamlayan, 4);
  const pk = g.cagir({ action: "dna.panel", token: tok, kanal: "whatsapp" });
  assert.equal(pk.sayilar.ziyaretci, 4);
  assert.equal(g.cagir({ action: "dna.panel", token: tok, grup: "ay" }).seri.length, 1);
  assert.equal(g.cagir({ action: "dna.panel", token: tok, bas: "2099-01-01" }).sayilar.ziyaretci, 0);
  // Hedef güncelle
  assert.equal(g.cagir({ action: "dna.hedefKaydet", token: tok, hedefler: { ziyaretci: 250 } }).hedefler.ziyaretci, 250);
});

test("sunucu: hız sınırı", () => {
  const g = olustur();
  let son;
  for (let i = 0; i < 31; i++) son = sonucGonder(g, {});
  assert.equal(son.sinir, true);
});

test("sunucu: saklama süresi dolan yalnız-talep kayıtları anonimleşir", () => {
  const g = olustur();
  const ot = "o" + "k".repeat(15); sonucGonder(g, { oturum: ot });
  iletisim(g, { oturum: ot, izin: { iletisim: true, havuz: false } });
  iletisim(g, { oturum: ot, telefon: "05330000000", ad_soyad: "Ali Veli", izin: { iletisim: true, havuz: true } });
  g.ileriSar(91 * 86400000);
  assert.equal(g.ctx.dnaSaklamaTemizle(), 1);
  const ad = g.tablo("Adaylar");
  assert.equal(ad[1][3], "Silindi"); assert.equal(ad[2][3], "Ali Veli");
});

test("güvenlik: loglara kişisel veri yazılmaz", () => {
  const g = olustur();
  const ot = "o" + "m".repeat(15); sonucGonder(g, { oturum: ot });
  g.ctx.MailApp.sendEmail = () => { throw new Error("mail kotası: 0532 111 22 33 Ayşe"); };
  iletisim(g, { oturum: ot });
  const log = JSON.stringify(g.loglar);
  assert.ok(!/Ayşe|532|example\.com/.test(log), log);
});
