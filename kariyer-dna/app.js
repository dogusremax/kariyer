/* DOĞUŞ EXPERIENCE · Kariyer DNA'n — ön yüz uygulaması
 * Ekranlar hash ile yönetilir (#alan, #bilgi, #soru-3, #sonuc, #marka, #ofis, #ortaklik, #ekip, #form, #tesekkur, #izinler).
 * Test ilerlemesi bu cihazda saklanır (yenileme / bağlantı kopması). Kişisel bilgiler (ad, telefon) cihazda SAKLANMAZ.
 */
(function () {
  "use strict";
  var M = window.KariyerDNA, AYAR = window.DNA_AYAR || {};
  var $ = function (s, k) { return (k || document).querySelector(s); };
  var ekranEl = $("#ekran");
  var DURUM_ANAHTAR = "dna_durum_v1";

  /* ---------- yardımcılar ---------- */
  function e(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function kimlik(n) {
    var a = new Uint8Array(n), h = "abcdefghijklmnopqrstuvwxyz0123456789", s = "";
    (window.crypto || window.msCrypto).getRandomValues(a);
    for (var i = 0; i < n; i++) s += h[a[i] % 36];
    return s;
  }
  function oku(k, v) { try { var x = localStorage.getItem(k); return x ? JSON.parse(x) : v; } catch (_) { return v; } }
  function yaz(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { } }
  function sil(k) { try { localStorage.removeItem(k); } catch (_) { } }
  function cihaz() { var w = Math.min(screen.width, screen.height); return /Mobi|Android|iPhone/i.test(navigator.userAgent) ? "mobil" : w < 900 ? "tablet" : "masaustu"; }
  function bildirim(m) {
    var b = document.createElement("div"); b.className = "bildirim"; b.setAttribute("role", "status"); b.textContent = m;
    document.body.appendChild(b); setTimeout(function () { b.remove(); }, 3200);
  }

  var IKON = {
    GR: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19L19 5"/><path d="M9 5h10v10"/></svg>',
    IM: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="12" r="5.5"/><circle cx="15" cy="12" r="5.5"/></svg>',
    SA: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/></svg>',
    ST: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 4L20 18H4z"/><circle cx="12" cy="4" r="1.6" fill="currentColor"/><circle cx="20" cy="18" r="1.6" fill="currentColor"/><circle cx="4" cy="18" r="1.6" fill="currentColor"/><path d="M12 4v14"/></svg>',
    FK: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 6l2.6 6L12 18l-2.6-6z"/></svg>',
    gayrimenkul: '<svg viewBox="0 0 24 24" fill="none" stroke="#67B7FF" stroke-width="1.8" stroke-linejoin="round"><path d="M4 20V9l8-5 8 5v11"/><path d="M9 20v-6h6v6"/></svg>',
    diger: '<svg viewBox="0 0 24 24" fill="none" stroke="#67B7FF" stroke-width="1.8" stroke-linejoin="round"><rect x="4" y="7" width="16" height="12" rx="2"/><path d="M9 7V5h6v2"/></svg>',
    calismiyor: '<svg viewBox="0 0 24 24" fill="none" stroke="#67B7FF" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/></svg>',
    ok: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 5l7 7-7 7"/></svg>',
    paylas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 002 2h10a2 2 0 002-2v-6"/></svg>',
    indir: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 10l5 5 5-5"/><path d="M5 21h14"/></svg>'
  };
  window.DNA_IKON = IKON;

  /* ---------- ziyaretçi, kaynak, durum ---------- */
  var ziyaretci = oku("dna_ziyaretci", null);
  if (!ziyaretci || !/^[a-z0-9]{16}$/.test(ziyaretci)) { ziyaretci = kimlik(16); yaz("dna_ziyaretci", ziyaretci); }
  var url = new URL(location.href), q = url.searchParams;
  var davetKarakter = M.KARAKTERLER[q.get("k")] ? q.get("k") : null;
  var temiz = function (v) { return String(v || "").toLowerCase().replace(/[^a-z0-9_\-]/g, "").slice(0, 60); };
  var kaynak = oku("dna_kaynak", null);
  if (q.get("utm_source") || q.get("kaynak") || davetKarakter || !kaynak) {
    kaynak = { s: temiz(q.get("utm_source") || q.get("kaynak") || (davetKarakter ? "paylasim" : "")), m: temiz(q.get("utm_medium")), c: temiz(q.get("utm_campaign")) };
    yaz("dna_kaynak", kaynak);
  }
  var durum = oku(DURUM_ANAHTAR, null);
  function yeniDurum() { return { oturum: kimlik(20), alan: null, akis: null, cevaplar: [], basla: 0, bitis: 0, sonuc: null, sunucu: false, ilgi: "" }; }
  if (!durum || !durum.oturum) durum = yeniDurum();
  function kaydet() { yaz(DURUM_ANAHTAR, durum); }

  /* ---------- sunucu ---------- */
  function cagir(action, veri, ms) {
    if (!AYAR.API) return Promise.reject(new Error("API yok"));
    var ctrl = window.AbortController ? new AbortController() : null;
    var t = ctrl ? setTimeout(function () { ctrl.abort(); }, ms || 20000) : null;
    var govde = Object.assign({ action: action }, veri);
    return fetch(AYAR.API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(govde), redirect: "follow", signal: ctrl ? ctrl.signal : undefined, credentials: "omit" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .finally(function () { if (t) clearTimeout(t); });
  }

  // Anonim olay kuyruğu: toplu gönderim, bağlantı yoksa sonra tekrar
  var kuyruk = oku("dna_kuyruk", []);
  var gonderiliyor = false;
  function olay(o, d) {
    kuyruk.push({ o: o, a: durum.akis || "", d: d || "", ot: durum.oturum });
    if (kuyruk.length > 200) kuyruk = kuyruk.slice(-200);
    yaz("dna_kuyruk", kuyruk);
    clearTimeout(olay.t); olay.t = setTimeout(bosalt, 1500);
  }
  function paket() {
    // Aynı oturuma ait olaylar birlikte gider
    if (!kuyruk.length) return null;
    var ot = kuyruk[0].ot, parca = [], kalan = [];
    kuyruk.forEach(function (x) { (x.ot === ot && parca.length < 40 ? parca : kalan).push(x); });
    return { parca: parca, kalan: kalan, veri: { ziyaretci: ziyaretci, oturum: ot, kaynak: kaynak, olaylar: parca.map(function (x) { return { o: x.o, a: x.a, d: x.d }; }) } };
  }
  function bosalt() {
    if (gonderiliyor || !navigator.onLine) return;
    var p = paket(); if (!p) return;
    gonderiliyor = true;
    cagir("dna.olaylar", p.veri, 15000).then(function (r) {
      if (r && (r.success || !r.sinir)) { kuyruk = kuyruk.filter(function (x) { return p.parca.indexOf(x) < 0; }); yaz("dna_kuyruk", kuyruk); }
    }).catch(function () { }).finally(function () { gonderiliyor = false; if (kuyruk.length) setTimeout(bosalt, 4000); });
  }
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState !== "hidden" || !kuyruk.length || !navigator.sendBeacon || !AYAR.API) return;
    var p = paket(); if (!p) return;
    var ok = navigator.sendBeacon(AYAR.API, new Blob([JSON.stringify(Object.assign({ action: "dna.olaylar" }, p.veri))], { type: "text/plain;charset=utf-8" }));
    if (ok) { kuyruk = kuyruk.filter(function (x) { return p.parca.indexOf(x) < 0; }); yaz("dna_kuyruk", kuyruk); }
  });
  window.addEventListener("online", bosalt);

  function sonucuSunucuyaYaz() {
    if (durum.sunucu || !durum.sonuc) return Promise.resolve();
    return cagir("dna.sonuc", { ziyaretci: ziyaretci, oturum: durum.oturum, alan: durum.alan, cevaplar: durum.cevaplar, kaynak: kaynak, sure_ms: durum.bitis - durum.basla, cihaz: cihaz() }, 20000)
      .then(function (r) {
        if (r && r.success) {
          durum.sunucu = true;
          // Sunucunun hesapladığı sonuç esastır
          if (r.birincil !== durum.sonuc.birincil || r.ikincil !== durum.sonuc.ikincil) durum.sonuc = M.puanla(r.akis, durum.cevaplar);
          kaydet();
        }
      }).catch(function () { });
  }

  /* ---------- yönlendirme ---------- */
  var gecerli = "", ilerlemeZaman = null;
  function git(h, degistir) {
    if (("#" + h) === location.hash) return goster();
    if (degistir) history.replaceState(null, "", "#" + h); else location.hash = h;
    if (degistir) goster();
  }
  window.addEventListener("hashchange", goster);
  $("#geri").addEventListener("click", function () { history.length > 1 ? history.back() : git("", true); });

  function ust(ayar) {
    $("#geri").disabled = !ayar.geri;
    $("#ilerleme").hidden = ayar.ilerleme == null;
    $("#imza").hidden = ayar.ilerleme != null;
    if (ayar.ilerleme != null) {
      var n = M.TESTLER[durum.akis].sorular.length;
      $("#ilerleme-dolu").style.width = ((ayar.ilerleme + 1) / n * 100) + "%";
      $("#ilerleme-sayi").textContent = (ayar.ilerleme + 1) + " / " + n;
      $("#ilerleme-cubuk").setAttribute("aria-valuenow", ayar.ilerleme + 1);
    }
  }

  function ciz(html, ayar, sonra) {
    ust(ayar || {});
    ekranEl.classList.remove("ekran"); void ekranEl.offsetWidth; ekranEl.classList.add("ekran");
    ekranEl.innerHTML = html;
    window.scrollTo(0, 0);
    var h = ekranEl.querySelector("h1,h2");
    if (h) { h.setAttribute("tabindex", "-1"); try { h.focus({ preventScroll: true }); } catch (_) { } }
    if (sonra) sonra();
  }

  function goster() {
    var h = (location.hash || "").replace(/^#/, "");
    gecerli = h;
    clearTimeout(ilerlemeZaman); // kullanıcı geçiş sırasında geri bastıysa otomatik ilerleme iptal
    durdurDna();
    var m = h.match(/^soru-(\d{1,2})$/);
    if (m) return soruEkrani(+m[1] - 1);
    switch (h) {
      case "alan": return alanEkrani();
      case "bilgi": return durum.akis ? bilgiEkrani() : git("alan", true);
      case "analiz": return durum.cevaplar.length === 12 ? analizEkrani() : git("", true);
      case "sonuc": return durum.sonuc ? sonucEkrani() : git("", true);
      case "marka": return durum.sonuc ? markaEkrani() : git("", true);
      case "ofis": return durum.sonuc ? ofisEkrani() : git("", true);
      case "ekip": return durum.sonuc ? ekipEkrani() : git("", true);
      case "ortaklik": return durum.sonuc ? ortaklikEkrani() : git("", true);
      case "form": return durum.sonuc ? formEkrani() : git("", true);
      case "tesekkur": return tesekkurEkrani();
      case "izinler": return izinEkrani();
      default: return acilisEkrani();
    }
  }

  /* ---------- Ekran 1: açılış ---------- */
  function acilisEkrani() {
    var yarim = !durum.sonuc && durum.akis && durum.cevaplar.length > 0;
    var davet = davetKarakter ? '<div class="davet"><span style="color:' + M.KARAKTERLER[davetKarakter].renk + ';width:22px;height:22px;flex:none">' + IKON[davetKarakter] + '</span><span>Arkadaşın <b>' + e(M.KARAKTERLER[davetKarakter].ad) + '</b> çıktı. Peki sen hangi çalışma karakterisin?</span></div>' : "";
    ciz(
      '<div class="hero" aria-hidden="true"><canvas id="dna"></canvas></div>' + davet +
      '<div class="yigin"><span class="etiket">Kariyer DNA\'n</span>' +
      '<h1 class="dev">Kendini ne kadar <span class="vurgu">tanıyorsun?</span></h1>' +
      '<p class="alt">İş hayatındaki karakterini keşfetmeye hazır mısın?</p>' +
      '<p class="alt" style="opacity:.75">3 dakikalık bir deneyimle seni harekete geçiren şeyleri keşfet.</p></div>' +
      '<div class="bosluk" style="min-height:22px"></div>' +
      '<div class="btn-grup">' +
      (yarim ? '<button class="btn btn-ana" id="devam">Kaldığın yerden devam et (' + Math.min(durum.cevaplar.length + 1, 12) + ' / 12)</button>' :
        durum.sonuc ? '<button class="btn btn-ana" id="sonucum">Sonucumu tekrar gör</button>' : '<button class="btn btn-ana" id="basla">DNA\'mı Keşfet</button>') +
      ((yarim || durum.sonuc) ? '<button class="btn btn-ikincil" id="yeniden">Testi baştan çöz</button>' : '') +
      '</div><div class="meta"><span>12 soru</span><span>Yaklaşık 3 dakika</span><span>Kişisel keşif deneyimi</span></div>' +
      altBilgi(), {}, function () {
        baslatDna($("#dna"));
        var b = $("#basla"), d = $("#devam"), s = $("#sonucum"), y = $("#yeniden");
        if (b) b.onclick = function () { git("alan"); };
        if (d) d.onclick = function () { git("soru-" + Math.min(durum.cevaplar.length + 1, 12)); };
        if (s) s.onclick = function () { git("sonuc"); };
        if (y) y.onclick = function () { durum = yeniDurum(); kaydet(); olay("yeniden_coz"); git("alan"); };
      });
    olay("acilis");
  }

  function altBilgi() {
    return '<p class="alt-bilgi">Cevapların anonim olarak işlenir; sonucunu görmek için iletişim bilgisi istemiyoruz. <a href="kvkk.html">Aydınlatma metni</a></p>';
  }

  /* ---------- Ekran 2: çalışma alanı ---------- */
  function alanEkrani() {
    var html = '<div class="yigin" style="margin-top:18px"><span class="etiket">Başlarken</span><h1 class="baslik">Şu anda hangi alanda çalışıyorsun?</h1>' +
      '<p class="alt">Sana daha anlamlı bir kariyer keşif deneyimi sunabilmek için önce seni biraz tanıyalım.</p></div>' +
      '<div class="secenekler" style="margin-top:24px">' +
      Object.keys(M.ALANLAR).map(function (k) {
        return '<button class="secenek" data-alan="' + k + '" aria-pressed="' + (durum.alan === k) + '"><span class="ikon">' + IKON[k] + '</span><span>' + e(M.ALANLAR[k].ad) + '</span><span class="ok">' + IKON.ok + '</span></button>';
      }).join("") + '</div>';
    ciz(html, { geri: true }, function () {
      ekranEl.querySelectorAll("[data-alan]").forEach(function (b) {
        b.onclick = function () {
          var k = b.getAttribute("data-alan"), akis = M.ALANLAR[k].akis;
          if (durum.akis && durum.akis !== akis) { durum.cevaplar = []; } // akış değişti: cevaplar sıfırlanır
          durum.alan = k; durum.akis = akis; durum.sonuc = null; durum.sunucu = false; kaydet();
          b.setAttribute("aria-pressed", "true");
          olay("alan_sec", k);
          setTimeout(function () { git("bilgi"); }, 180);
        };
      });
    });
  }

  /* ---------- Ekran 3: test bilgilendirmesi ---------- */
  function bilgiEkrani() {
    var t = M.TESTLER[durum.akis];
    ciz('<div class="yigin" style="margin-top:18px"><span class="etiket">' + e(t.ad) + '</span>' +
      '<p class="alt" style="opacity:.8">' + e(t.aciklama) + '</p>' +
      '<h1 class="baslik" style="margin-top:28px">Hazırsan başlayalım.</h1>' +
      '<p class="alt">Sana en yakın cevabı seç. Doğru veya yanlış cevap yok. Burada önemli olan seni en iyi anlatan seçeneği bulmak.</p></div>' +
      '<div class="kart" style="margin-top:24px"><div class="ozet-satir"><span>Soru</span><b>12</b></div><div class="ozet-satir"><span>Süre</span><b>Yaklaşık 3 dakika</b></div><div class="ozet-satir"><span>İletişim bilgisi</span><b>Gerekmez</b></div></div>' +
      '<div class="bosluk" style="min-height:24px"></div><button class="btn btn-ana" id="basla">Teste Başla</button>', { geri: true }, function () {
        $("#basla").onclick = function () {
          if (!durum.basla) durum.basla = Date.now();
          kaydet(); olay("test_basla");
          git("soru-" + Math.min(durum.cevaplar.length + 1, 12));
        };
      });
  }

  /* ---------- Ekran 4: sorular ---------- */
  function soruEkrani(i) {
    if (!durum.akis) return git("alan", true);
    var t = M.TESTLER[durum.akis];
    if (i < 0 || i >= t.sorular.length) return git("", true);
    if (i > durum.cevaplar.length) return git("soru-" + (durum.cevaplar.length + 1), true); // atlama yok
    if (!durum.basla) { durum.basla = Date.now(); kaydet(); }
    var s = t.sorular[i], secili = durum.cevaplar[i];
    ciz('<h1 class="soru-metni" id="soru-baslik">' + e(s.s) + '</h1><div class="secenekler" role="group" aria-labelledby="soru-baslik">' +
      s.c.map(function (c, j) { return '<button class="secenek" data-c="' + j + '" aria-pressed="' + (secili === j) + '"><span class="harf">' + M.HARFLER[j] + '</span><span>' + e(c) + '</span></button>'; }).join("") +
      '</div><div class="bosluk"></div>' +
      (secili != null && i < 11 ? '<button class="btn btn-metin" id="sonraki" style="margin-top:16px">Sonraki soru ' + IKON.ok + '</button>' : ''),
      { geri: true, ilerleme: i }, function () {
        var kilit = false;
        ekranEl.querySelectorAll("[data-c]").forEach(function (b) {
          b.onclick = function () {
            if (kilit) return; kilit = true;
            var c = +b.getAttribute("data-c");
            ekranEl.querySelectorAll("[data-c]").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
            b.setAttribute("aria-pressed", "true");
            durum.cevaplar[i] = c;
            durum.cevaplar = durum.cevaplar.slice(0, Math.max(i + 1, durum.cevaplar.length));
            if (durum.sonuc) { durum.sonuc = null; durum.sunucu = false; }
            kaydet();
            olay("soru_cevap", "s" + (i + 1));
            clearTimeout(ilerlemeZaman);
            ilerlemeZaman = setTimeout(function () {
              var bos = durum.cevaplar.length < 12 ? durum.cevaplar.length : -1;
              if (i < 11) git("soru-" + (bos >= 0 && bos < i + 1 ? bos + 1 : i + 2));
              else git("analiz");
            }, 260);
          };
        });
        var sn = $("#sonraki"); if (sn) sn.onclick = function () { git("soru-" + (i + 2)); };
      });
  }

  /* ---------- Ekran 5: analiz ---------- */
  function analizEkrani() {
    if (!durum.bitis || !durum.sonuc) durum.bitis = Date.now();
    durum.sonuc = M.puanla(durum.akis, durum.cevaplar);
    durum.sunucu = false; kaydet();
    olay("test_bitir");
    ciz('<div class="analiz"><div class="halka" aria-hidden="true"><svg viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#2F80ED"/><stop offset="1" stop-color="#67B7FF" stop-opacity=".1"/></linearGradient></defs><circle cx="60" cy="60" r="52" stroke="rgba(255,255,255,.08)" stroke-width="6" fill="none"/><circle cx="60" cy="60" r="52" stroke="url(#g)" stroke-width="6" fill="none" stroke-linecap="round" stroke-dasharray="230 400"/></svg></div>' +
      '<h1 class="baslik">DNA\'n analiz ediliyor...</h1><p class="alt">Çalışma karakterin ortaya çıkıyor.</p></div>', {}, null);
    var bekle = sonucuSunucuyaYaz();
    var zaman = new Promise(function (r) { setTimeout(r, 1300); });
    var sinir = new Promise(function (r) { setTimeout(r, 4000); }); // sunucu yavaşsa kullanıcıyı bekletme
    Promise.all([zaman, Promise.race([bekle, sinir])]).then(function () { if (gecerli === "analiz") git("sonuc", true); });
  }

  /* ---------- Ekran 6: sonuç ---------- */
  function sonucEkrani() {
    var s = durum.sonuc, met = M.sonucMetni(durum.akis, s), K = M.KARAKTERLER, b = K[s.birincil], ik = K[s.ikincil];
    var dengeliBaslik = s.dengeli ? s.esitler.map(function (k) { return K[k].ad; }).join(" + ") : b.ad;
    var html = '<div class="yigin" style="margin-top:10px"><span class="etiket">' + e(M.TESTLER[durum.akis].ad) + '</span><h1 class="baslik">Senin Kariyer DNA\'n ortaya çıktı!</h1></div>' +
      '<section class="sonuc-ana" style="margin-top:20px"><span class="yuzde">%' + s.yuzde[s.birincil] + '</span><div class="glif" style="color:' + b.renk + '">' + IKON[s.birincil] + '</div>' +
      '<div class="kucuk" style="color:var(--acik-mavi);font-weight:800;letter-spacing:.14em;text-transform:uppercase">' + (s.dengeli ? "Dengeli sonuç" : "Birincil karakterin") + '</div>' +
      '<h2 style="margin:6px 0 10px">' + e(dengeliBaslik) + '</h2><p style="font-size:16px;color:var(--metin)">' + e(b.aciklama) + '</p>' +
      (met.dengeNotu ? '<p class="kucuk" style="margin-top:10px">' + e(met.dengeNotu) + '</p>' : '') + '</section>' +
      '<div class="kart ikincil-kart" style="margin-top:12px"><div class="glif" style="color:' + ik.renk + '">' + IKON[s.ikincil] + '</div><div><span class="kucuk">İkincil karakterin</span><br><b>' + e(ik.ad) + '</b><p class="kucuk" style="margin-top:2px">' + e(ik.kisaAciklama) + '</p></div></div>' +
      '<div class="kart" style="margin-top:12px"><h3>Güçlü üç özelliğin</h3><div class="cipler" style="margin-top:8px">' + met.ucOzellik.map(function (x) { return '<span class="cip">' + e(x) + '</span>'; }).join("") + '</div></div>' +
      '<div class="kart" style="margin-top:12px"><h3>Seni motive eden şey</h3><p>' + e(met.motivasyon) + '</p></div>' +
      '<div class="kart" style="margin-top:12px"><h3>Çalışma yaklaşımın</h3><p>' + e(met.yaklasim) + '</p></div>' +
      '<div class="kart" style="margin-top:12px"><h3>Güçlü yönlerin</h3><ul class="liste-tik" style="margin-top:8px">' + met.gucluYonler.map(function (x) { return '<li>' + e(x) + '</li>'; }).join("") + '</ul></div>' +
      '<div class="kart" style="margin-top:12px"><h3>Gelişim alanın</h3><p>' + e(met.gelisim) + '</p></div>' +
      '<div class="kart" style="margin-top:12px"><h3>Sana uygun olabilecek çalışma modeli</h3><p>' + e(met.model) + '</p></div>' +
      '<div class="kart" style="margin-top:12px"><h3>Karakter haritan</h3><div class="puanlar" style="margin-top:10px">' +
      s.sira.map(function (k) { return '<div class="puan-satir"><span>' + e(K[k].ad) + '</span><span class="cubuk"><i style="--renk:' + K[k].renk + '" data-w="' + s.yuzde[k] + '"></i></span><b>%' + s.yuzde[k] + '</b></div>'; }).join("") +
      '</div><p class="kucuk" style="margin-top:10px">Yüzde, her karakterde bu testte alınabilecek en yüksek puana göre hesaplanır.</p></div>' +
      '<div class="btn-grup" style="margin-top:20px"><button class="btn btn-ana" id="paylas">' + IKON.paylas + 'Sonucumu Paylaş</button>' +
      '<button class="btn btn-ikincil" id="kaydet">' + IKON.indir + 'Sonucumu Görsel Olarak Kaydet</button>' +
      '<button class="btn btn-ikincil" id="devam">Devam Et ' + IKON.ok + '</button></div>' +
      '<p class="uyari" style="margin-top:16px">' + e(met.uyari) + '</p>' +
      '<button class="btn btn-metin" id="yeniden" style="margin-top:6px">Testi yeniden çöz</button>';
    ciz(html, { geri: false }, function () {
      requestAnimationFrame(function () { ekranEl.querySelectorAll("[data-w]").forEach(function (i) { i.style.width = i.getAttribute("data-w") + "%"; }); });
      $("#paylas").onclick = function () { kartAc("paylas"); };
      $("#kaydet").onclick = function () { kartAc("kaydet"); };
      $("#devam").onclick = function () { git("marka"); };
      $("#yeniden").onclick = function () { durum = yeniDurum(); kaydet(); olay("yeniden_coz"); git("alan"); };
    });
    olay("sonuc_gor", s.birincil.toLowerCase());
    if (!durum.sunucu) sonucuSunucuyaYaz();
  }

  /* ---------- Ekran 7: paylaşım kartı ---------- */
  function paylasimLinki() {
    return (AYAR.SITE || location.href.split("#")[0].split("?")[0]) + "?k=" + durum.sonuc.birincil + "&utm_source=paylasim&utm_medium=arkadas&utm_campaign=kariyer-dna";
  }
  function kartAc(niyet) {
    var s = durum.sonuc, K = M.KARAKTERLER;
    var perde = document.createElement("div");
    perde.className = "perde"; perde.setAttribute("role", "dialog"); perde.setAttribute("aria-modal", "true"); perde.setAttribute("aria-label", "Paylaşım kartı");
    perde.innerHTML = '<div class="sayfa"><div class="kucuk" style="text-align:center">Instagram Story ve WhatsApp için hazır</div><img alt="Kariyer DNA paylaşım kartı önizlemesi" id="kart-img">' +
      '<div class="btn-grup"><button class="btn btn-ana" id="k-paylas" disabled>' + IKON.paylas + 'Paylaş</button><button class="btn btn-ikincil" id="k-indir" disabled>' + IKON.indir + 'Görseli kaydet</button><button class="btn btn-metin" id="k-kapat">Kapat</button></div></div>';
    document.body.appendChild(perde);
    var kapat = function () { perde.remove(); document.removeEventListener("keydown", esc); };
    var esc = function (ev) { if (ev.key === "Escape") kapat(); };
    document.addEventListener("keydown", esc);
    perde.addEventListener("click", function (ev) { if (ev.target === perde) kapat(); });
    $("#k-kapat", perde).onclick = kapat;
    window.DNAPaylas.kartUret({
      akisAd: M.TESTLER[durum.akis].ad,
      birincil: s.dengeli ? s.esitler.map(function (k) { return K[k].ad; }).join(" + ") : K[s.birincil].ad,
      birincilKod: s.birincil, ikincil: K[s.ikincil].ad, ikincilKod: s.ikincil,
      aciklama: K[s.birincil].kisaAciklama, renk: K[s.birincil].renk, ikon: IKON,
      puanlar: s.sira.map(function (k) { return { ad: K[k].ad, yuzde: s.yuzde[k], renk: K[k].renk }; })
    }).then(function (blob) {
      var u = URL.createObjectURL(blob), dosya;
      try { dosya = new File([blob], "kariyer-dna.png", { type: "image/png" }); } catch (_) { dosya = null; }
      $("#kart-img", perde).src = u;
      var pb = $("#k-paylas", perde), ib = $("#k-indir", perde);
      pb.disabled = false; ib.disabled = false;
      var metin = "Kariyer DNA'm: " + K[s.birincil].ad + " + " + K[s.ikincil].ad + ". Sen hangi çalışma karakterisin?";
      pb.onclick = function () {
        var link = paylasimLinki();
        if (dosya && navigator.canShare && navigator.canShare({ files: [dosya] })) {
          navigator.share({ files: [dosya], text: metin + " " + link }).then(function () { olay("paylas", "dosya"); }).catch(function () { });
        } else if (navigator.share) {
          navigator.share({ title: "Kariyer DNA'n", text: metin, url: link }).then(function () { olay("paylas", "link"); }).catch(function () { });
        } else {
          var kopya = metin + " " + link;
          (navigator.clipboard ? navigator.clipboard.writeText(kopya) : Promise.reject()).then(function () { bildirim("Paylaşım metni kopyalandı. Görseli de kaydedip paylaşabilirsin."); olay("paylas", "kopya"); })
            .catch(function () { bildirim("Bu tarayıcı doğrudan paylaşımı desteklemiyor. Görseli kaydedip paylaşabilirsin."); });
        }
      };
      ib.onclick = function () {
        var a = document.createElement("a"); a.href = u; a.download = "kariyer-dna-" + s.birincil.toLowerCase() + ".png";
        document.body.appendChild(a); a.click(); a.remove();
        if (/iPhone|iPad|iPod/i.test(navigator.userAgent)) bildirim("Görsel açılmazsa önizlemeye uzun basıp \"Fotoğraflara Ekle\"yi seçebilirsin.");
        olay("gorsel_kaydet");
      };
      if (niyet === "kaydet") ib.focus(); else pb.focus();
    }).catch(function () { bildirim("Görsel oluşturulamadı. Lütfen tekrar dene."); kapat(); });
  }

  /* ---------- Ekran 8: marka keşfi ---------- */
  function markaEkrani() {
    ciz('<div class="yigin" style="margin-top:14px"><span class="etiket">Sıradaki soru</span><h1 class="baslik">Peki, potansiyelini nerede büyütebilirsin?</h1></div>' +
      '<div class="paragraf" style="margin-top:16px"><p>Bazı insanlar bir iş arar.</p><p>Bazıları ise kendi işini büyütebileceği doğru ortamı arar.</p><p><b style="color:#fff">Biz ikinci gruptakilerle tanışmayı seviyoruz.</b></p>' +
      '<p>RE/MAX Doğuş olarak gayrimenkul sektöründe kendi işini geliştirmek isteyen, öğrenmeye açık, girişimci ve hedefleri olan insanlarla birlikte büyüyoruz.</p>' +
      '<p>Burada yalnızca bir masa veya ofis sunmuyoruz.</p><p>Eğitim, altyapı, iş geliştirme desteği, güçlü bir çevre ve kendi işini büyütebileceğin bir çalışma modeli sunuyoruz.</p></div>' +
      '<div class="marka-baslik" style="margin:20px 0 16px"><span class="nokta"></span>RE/MAX Doğuş — Kadıköy / Fikirtepe</div>' +
      '<div class="secenekler">' +
      '<button class="secenek" data-m="ofis"><span>Ofisimizi tanımak istiyorum.</span><span class="ok">' + IKON.ok + '</span></button>' +
      '<button class="secenek" data-m="ortaklik"><span>İş ortaklığı modelimizi merak ediyorum.</span><span class="ok">' + IKON.ok + '</span></button>' +
      '<button class="secenek" data-m="ekip"><span>Ekibimizi tanımak istiyorum.</span><span class="ok">' + IKON.ok + '</span></button></div>' +
      '<button class="btn btn-metin" id="sonuca" style="margin-top:14px">Sonucuma dön</button>', { geri: true }, function () {
        ekranEl.querySelectorAll("[data-m]").forEach(function (b) { b.onclick = function () { olay("marka_secim", b.getAttribute("data-m")); git(b.getAttribute("data-m")); }; });
        $("#sonuca").onclick = function () { git("sonuc"); };
      });
    olay("marka_gor");
  }

  function iletisimCta(ilgi, metin) {
    return '<div class="btn-grup" style="margin-top:22px"><button class="btn btn-ana" data-ilgi="' + e(ilgi) + '">' + e(metin) + '</button><button class="btn btn-ikincil" data-git="marka">Diğer seçeneklere dön</button></div>';
  }
  function ctaBagla() {
    ekranEl.querySelectorAll("[data-ilgi]").forEach(function (b) { b.onclick = function () { durum.ilgi = b.getAttribute("data-ilgi"); kaydet(); if (durum.ilgi === "İş ortaklığı modelini öğrenmek") olay("ortaklik_ilgi"); git("form"); }; });
    ekranEl.querySelectorAll("[data-git]").forEach(function (b) { b.onclick = function () { git(b.getAttribute("data-git")); }; });
  }

  function ortaklikEkrani() {
    ciz('<div class="yigin" style="margin-top:14px"><span class="etiket">İş ortaklığı modeli</span><h1 class="baslik">Kendi işini kurmak, güçlü bir sistemin parçası olmak.</h1></div>' +
      '<div class="paragraf" style="margin-top:16px"><p>Biz klasik bir maaşlı çalışan aramıyoruz.</p><p>Kendi işini geliştirmek isteyen, emeğinin ve performansının karşılığını almak isteyen girişimci iş ortakları arıyoruz.</p></div>' +
      '<div class="kart" style="margin-top:18px"><h3>RE/MAX Doğuş bünyesinde iş ortaklarımıza</h3><ul class="liste-tik" style="margin-top:10px">' +
      ["Ofis altyapısı", "Eğitim ve oryantasyon", "Mesleki gelişim", "İş geliştirme desteği", "Kriz çözümünde destek", "Network ve iş birliği", "Kurumsal marka gücü", "Operasyonel destek"].map(function (x) { return "<li>" + e(x) + "</li>"; }).join("") +
      '</ul><p class="kucuk" style="margin-top:12px">sunuyoruz.</p></div>' +
      '<div class="bilgi-kutu" style="margin-top:14px">İş modelinin mali ve sözleşmesel koşulları, ilgili kişiyle görüşmede açık ve şeffaf biçimde anlatılır.</div>' +
      iletisimCta("İş ortaklığı modelini öğrenmek", "Bu modeli daha yakından tanımak istiyorum."), { geri: true }, ctaBagla);
    olay("ortaklik_gor");
  }

  function ofisEkrani() {
    ciz('<div class="yigin" style="margin-top:14px"><span class="etiket">Ofisimiz</span><h1 class="baslik">Yeni Fikirtepe\'nin tam merkezinde.</h1>' +
      '<p class="alt">Türkiye\'nin en büyük kentsel dönüşüm bölgelerinden birinde, teknolojisini kendi geliştiren butik bir ofisiz.</p></div>' +
      '<div class="kart" style="margin-top:18px"><h3>Burada seni neler bekliyor?</h3><ul class="liste-tik" style="margin-top:10px">' +
      '<li>Kadıköy Fikirtepe\'de, sürekli yenilenen bir portföy ve alıcı trafiği</li>' +
      '<li>"Doğuşla 1. Vites": 11 derslik eğitim ve ardından 90 günlük mentorlu saha dönemi</li>' +
      '<li>Ofisin kendi geliştirdiği dijital araçlar: performans karnesi, müşteri takibi, değerleme ve ilan araçları</li>' +
      '<li>110\'dan fazla ülkede RE/MAX ağı; Kuzey Kıbrıs, Dubai ve Londra bağlantıları</li></ul></div>' +
      '<div class="kart" style="margin-top:12px"><h3>Adres</h3><p>Dumlupınar Mah. Özen Sk. Nuhoğlu Yenitepe Sitesi 2. Etap A Blok D:2, Kadıköy / İstanbul</p></div>' +
      iletisimCta("Ofisi tanımak", "Ofisi ziyaret etmek istiyorum"), { geri: true }, ctaBagla);
    olay("ofis_gor");
  }

  function ekipEkrani() {
    ciz('<div class="yigin" style="margin-top:14px"><span class="etiket">Ekibimiz</span><h1 class="baslik">Butik bir ekip, büyük bir hedef.</h1>' +
      '<p class="alt">Bugün 9 danışmanlık bir ekibiz. Doğru insanlarla birlikte büyüyerek 2027 sonunda 40 kişilik bir girişimci ekibe ulaşmayı hedefliyoruz.</p></div>' +
      '<div class="kart" style="margin-top:18px"><h3>Birlikte nasıl çalışıyoruz?</h3><ul class="liste-tik" style="margin-top:10px">' +
      '<li>Danışmanlarımızın çoğu bu işe başka sektörlerden geldi</li>' +
      '<li>Haftalık toplantılar, ortak nöbet takvimi ve ekip etkinlikleri</li>' +
      '<li>Yeni başlayanlara mentor eşliği</li>' +
      '<li>Başarının görünür olduğu, ödüllendiren bir kültür</li></ul></div>' +
      iletisimCta("Ekiple görüşmek", "Ekiple tanışmak istiyorum"), { geri: true }, ctaBagla);
    olay("ekip_gor");
  }

  /* ---------- İletişim formu (isteğe bağlı) ---------- */
  var formIstek = null;
  function formEkrani() {
    var s = durum.sonuc, K = M.KARAKTERLER;
    var ilgiler = ["Ofisi tanımak", "İş ortaklığı modelini öğrenmek", "Gayrimenkul sektörünü tanımak", "Ekiple görüşmek", "Sadece bilgi almak"];
    var acilis = Date.now();
    if (!formIstek) formIstek = kimlik(20);
    ciz('<div class="yigin" style="margin-top:14px"><span class="etiket">Tanışalım</span><h1 class="baslik">Seninle iletişime geçelim mi?</h1>' +
      '<p class="alt">Bu form tamamen isteğe bağlı. Bilgilerini yalnızca sen istersen alıyoruz.</p></div>' +
      '<form id="form" class="yigin" style="margin-top:18px" novalidate>' +
      '<div id="form-hata" class="hata-kutu" hidden role="alert"></div>' +
      '<div class="alan"><label for="ad">Ad soyad</label><input class="girdi" id="ad" name="ad" autocomplete="name" maxlength="80" required></div>' +
      '<div class="alan"><label for="tel">Telefon numarası</label><input class="girdi" id="tel" name="tel" type="tel" inputmode="tel" autocomplete="tel" placeholder="05xx xxx xx xx" maxlength="20" required></div>' +
      '<div class="alan"><label for="eposta">E-posta <small>(isteğe bağlı)</small></label><input class="girdi" id="eposta" name="eposta" type="email" inputmode="email" autocomplete="email" maxlength="120"></div>' +
      '<div class="alan"><label for="ilgi">İlgilendiğin konu</label><select class="girdi" id="ilgi" required><option value="">Seç</option>' +
      ilgiler.map(function (x) { return '<option' + (durum.ilgi === x ? " selected" : "") + '>' + e(x) + '</option>'; }).join("") + '</select></div>' +
      '<div class="alan"><label for="gorusme">Görüşme tercihi <small>(isteğe bağlı)</small></label><select class="girdi" id="gorusme"><option value="">Tercihim yok</option><option>Telefon</option><option>Yüz yüze (ofiste)</option><option>Online görüntülü</option></select></div>' +
      '<div class="kart"><h3>Talebinle birlikte iletilecek bilgiler</h3>' +
      '<div class="ozet-satir"><span>Çalışma alanın</span><b>' + e(M.ALANLAR[durum.alan].ad.replace(/\.$/, "")) + '</b></div>' +
      '<div class="ozet-satir"><span>Deneyim</span><b>' + e(M.TESTLER[durum.akis].ad) + '</b></div>' +
      '<div class="ozet-satir"><span>Birincil karakter</span><b>' + e(K[s.birincil].ad) + '</b></div>' +
      '<div class="ozet-satir"><span>İkincil karakter</span><b>' + e(K[s.ikincil].ad) + '</b></div></div>' +
      '<p class="kucuk">Lütfen <a href="kvkk.html" target="_blank" rel="noopener">Aydınlatma Metni</a>\'ni oku. Aşağıdaki onaylar birbirinden bağımsızdır.</p>' +
      '<label class="onay"><input type="checkbox" id="izin-iletisim"><span><b>İletişim talebi (gerekli):</b> Bu talebimi yanıtlamak için RE/MAX Doğuş\'un yukarıdaki bilgilerimi kullanarak benimle iletişime geçmesini istiyorum.<small>Yalnızca bu talep için kullanılır. Aday havuzu izni vermezsen kaydın en geç 90 gün sonra silinir.</small></span></label>' +
      '<label class="onay"><input type="checkbox" id="izin-havuz"><span><b>Aday havuzu (isteğe bağlı):</b> Bilgilerimin ve test sonucumun RE/MAX Doğuş aday havuzunda saklanmasına ve ileride iş ortaklığı fırsatları hakkında benimle iletişime geçilmesine açık rıza veriyorum.<small>En fazla 2 yıl saklanır; dilediğin zaman geri alabilirsin.</small></span></label>' +
      '<label class="onay"><input type="checkbox" id="izin-pazarlama"><span><b>Duyurular (isteğe bağlı):</b> Etkinlik, eğitim ve kampanya duyurularının bana telefon, WhatsApp veya e-posta ile gönderilmesine izin veriyorum.<small>Dilediğin zaman geri alabilirsin.</small></span></label>' +
      '<div class="tuzak" aria-hidden="true"><label>Web sitesi<input tabindex="-1" autocomplete="off" id="web_sitesi"></label></div>' +
      '<button class="btn btn-ana" type="submit" id="gonder">Talebimi Gönder</button>' +
      '<button class="btn btn-metin" type="button" data-git="marka">Vazgeç</button></form>', { geri: true }, function () {
        ekranEl.querySelector("[data-git]").onclick = function () { git("marka"); };
        $("#form").addEventListener("submit", function (ev) { ev.preventDefault(); formGonder(acilis); });
      });
    olay("form_ac");
  }

  function telGecerli(t) {
    var d = String(t).replace(/\D/g, "");
    if (d.indexOf("90") === 0 && d.length === 12) d = d.slice(2);
    if (d.indexOf("0") === 0 && d.length === 11) d = d.slice(1);
    return /^[2-5]\d{9}$/.test(d);
  }

  function formGonder(acilis) {
    var hataEl = $("#form-hata"), hatalar = [];
    var alanlar = { ad: $("#ad"), tel: $("#tel"), eposta: $("#eposta"), ilgi: $("#ilgi") };
    Object.keys(alanlar).forEach(function (k) { alanlar[k].removeAttribute("aria-invalid"); });
    var ad = alanlar.ad.value.trim().replace(/\s+/g, " ");
    if (ad.length < 3 || ad.indexOf(" ") < 0) { hatalar.push("Adını ve soyadını yaz."); alanlar.ad.setAttribute("aria-invalid", "true"); }
    if (!telGecerli(alanlar.tel.value)) { hatalar.push("Geçerli bir telefon numarası yaz."); alanlar.tel.setAttribute("aria-invalid", "true"); }
    var ep = alanlar.eposta.value.trim();
    if (ep && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(ep)) { hatalar.push("E-posta adresini kontrol et."); alanlar.eposta.setAttribute("aria-invalid", "true"); }
    if (!alanlar.ilgi.value) { hatalar.push("İlgilendiğin konuyu seç."); alanlar.ilgi.setAttribute("aria-invalid", "true"); }
    if (!$("#izin-iletisim").checked) hatalar.push("Sana dönüş yapabilmemiz için iletişim talebi onayını işaretle.");
    if (hatalar.length) { hataEl.textContent = hatalar.join(" "); hataEl.hidden = false; hataEl.scrollIntoView({ block: "center", behavior: "smooth" }); return; }
    hataEl.hidden = true;
    var btn = $("#gonder"); btn.disabled = true; btn.textContent = "Gönderiliyor...";
    if (!navigator.onLine) { hataEl.textContent = "İnternet bağlantın yok gibi görünüyor. Bağlantı gelince tekrar gönderebilirsin; bilgilerin bu sayfada duruyor."; hataEl.hidden = false; btn.disabled = false; btn.textContent = "Talebimi Gönder"; return; }
    var gorusme = $("#gorusme").value;
    cagir("dna.iletisim", {
      ziyaretci: ziyaretci, oturum: durum.oturum, istek: formIstek, ad_soyad: ad, telefon: alanlar.tel.value, eposta: ep, ilgi: alanlar.ilgi.value, gorusme: gorusme,
      izin: { iletisim: true, havuz: $("#izin-havuz").checked, pazarlama: $("#izin-pazarlama").checked }, metin_surumu: AYAR.KVKK_SURUM,
      web_sitesi: $("#web_sitesi").value, form_sure_ms: Date.now() - acilis,
      alan: durum.alan, cevaplar: durum.cevaplar, kaynak: kaynak, sure_ms: durum.bitis - durum.basla, cihaz: cihaz()
    }, 30000).then(function (r) {
      if (r && r.success) {
        formIstek = null; durum.sunucu = true; kaydet();
        if (r.anahtar) yaz("dna_anahtar", { a: r.anahtar, havuz: $("#izin-havuz").checked, pazarlama: $("#izin-pazarlama").checked });
        olay("form_gonder", alanlar.ilgi.value === "İş ortaklığı modelini öğrenmek" ? "ortaklik" : "");
        if (gorusme) olay("gorusme_talebi", gorusme === "Telefon" ? "telefon" : gorusme === "Online görüntülü" ? "online" : "yuzyuze");
        git("tesekkur", true);
      } else {
        hataEl.textContent = (r && r.error) || "Talebin gönderilemedi. Lütfen tekrar dene."; hataEl.hidden = false;
        btn.disabled = false; btn.textContent = "Talebimi Gönder";
      }
    }).catch(function () {
      hataEl.textContent = "Şu anda bağlantı kurulamadı. Bilgilerin bu sayfada duruyor; birkaç saniye sonra tekrar gönderebilirsin.";
      hataEl.hidden = false; btn.disabled = false; btn.textContent = "Talebimi Gönder";
    });
  }

  function tesekkurEkrani() {
    ciz('<div class="analiz" style="gap:14px"><div class="glif" style="width:72px;height:72px;border-radius:22px;display:grid;place-items:center;background:rgba(79,209,197,.12);border:1px solid rgba(79,209,197,.4);color:#4FD1C5"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>' +
      '<h1 class="baslik">Talebin bize ulaştı.</h1><p class="alt">Genellikle 2 iş günü içinde seninle iletişime geçiyoruz. Fikirtepe\'de görüşmek üzere.</p></div>' +
      '<div class="btn-grup"><button class="btn btn-ikincil" data-git="sonuc">Sonucuma dön</button><button class="btn btn-metin" data-git="izinler">İzinlerimi yönet</button></div>', {}, function () {
        ekranEl.querySelectorAll("[data-git]").forEach(function (b) { b.onclick = function () { git(b.getAttribute("data-git")); }; });
      });
  }

  /* ---------- İzin yönetimi (bu cihazdan) ---------- */
  function izinEkrani() {
    var k = oku("dna_anahtar", null);
    if (!k) {
      return ciz('<div class="yigin" style="margin-top:14px"><span class="etiket">İzinlerin</span><h1 class="baslik">Bu cihazda kayıtlı bir talep yok.</h1>' +
        '<p class="alt">İzinlerini geri almak veya bilgilerini sildirmek için <a href="mailto:' + e(AYAR.ILETISIM) + '">' + e(AYAR.ILETISIM) + '</a> adresine yazabilirsin.</p></div>' +
        '<div class="bosluk"></div><button class="btn btn-ikincil" data-git="">Ana sayfa</button>', { geri: true }, function () { ekranEl.querySelector("[data-git]").onclick = function () { git(""); }; });
    }
    ciz('<div class="yigin" style="margin-top:14px"><span class="etiket">İzinlerin</span><h1 class="baslik">İzinlerini yönet</h1><p class="alt">Verdiğin izinleri buradan geri alabilir ya da bilgilerinin silinmesini isteyebilirsin.</p></div>' +
      '<div id="iz-hata" class="hata-kutu" hidden role="alert" style="margin-top:14px"></div>' +
      '<div class="kart" style="margin-top:16px"><div class="ozet-satir"><span>Aday havuzu</span><b>' + (k.havuz ? "Verildi" : "Verilmedi") + '</b></div><div class="ozet-satir"><span>Duyurular</span><b>' + (k.pazarlama ? "Verildi" : "Verilmedi") + '</b></div></div>' +
      '<div class="btn-grup" style="margin-top:16px">' +
      (k.havuz ? '<button class="btn btn-ikincil" data-iz="havuz">Aday havuzu iznimi geri al</button>' : '') +
      (k.pazarlama ? '<button class="btn btn-ikincil" data-iz="pazarlama">Duyuru iznimi geri al</button>' : '') +
      '<button class="btn btn-ikincil" data-iz="sil" style="border-color:rgba(255,138,138,.4)">Bilgilerimi sil</button></div>' +
      '<p class="kucuk" style="margin-top:14px">Diğer KVKK başvuruların için: <a href="mailto:' + e(AYAR.ILETISIM) + '">' + e(AYAR.ILETISIM) + '</a></p>', { geri: true }, function () {
        ekranEl.querySelectorAll("[data-iz]").forEach(function (b) {
          b.onclick = function () {
            var t = b.getAttribute("data-iz");
            if (t === "sil" && b.getAttribute("data-onay") !== "1") { b.setAttribute("data-onay", "1"); b.textContent = "Emin misin? Silmek için tekrar dokun"; return; }
            b.disabled = true;
            var veri = { anahtar: k.a };
            if (t === "havuz") veri.havuz = false; if (t === "pazarlama") veri.pazarlama = false; if (t === "sil") veri.sil = true;
            cagir("dna.izinGuncelle", veri, 20000).then(function (r) {
              if (!r || !r.success) throw new Error((r && r.error) || "");
              olay("izin_geri_al", t);
              if (r.silindi) { sil("dna_anahtar"); bildirim("Bilgilerin silindi."); git("", true); return; }
              yaz("dna_anahtar", { a: k.a, havuz: r.havuz, pazarlama: r.pazarlama }); bildirim("İznin geri alındı."); izinEkrani();
            }).catch(function (x) { var h = $("#iz-hata"); h.textContent = x.message || "İşlem yapılamadı. Lütfen tekrar dene."; h.hidden = false; b.disabled = false; });
          };
        });
      });
  }

  /* ---------- açılış animasyonu: DNA sarmalı ---------- */
  var dnaRaf = null;
  function durdurDna() { if (dnaRaf) cancelAnimationFrame(dnaRaf); dnaRaf = null; }
  function baslatDna(cv) {
    if (!cv || !cv.getContext) return;
    var ctx = cv.getContext("2d"), dpr = Math.min(window.devicePixelRatio || 1, 2), w, h;
    var azHareket = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    function boyut() { w = cv.clientWidth; h = cv.clientHeight; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    boyut(); window.addEventListener("resize", boyut, { passive: true });
    var son = 0;
    function kare(t) {
      if (!cv.isConnected) return durdurDna();
      dnaRaf = azHareket ? null : requestAnimationFrame(kare);
      if (t - son < 33 && !azHareket) return; son = t;
      ctx.clearRect(0, 0, w, h);
      var n = 26, faz = (t || 0) / 1400, cx = w / 2, gen = Math.min(w * .32, 150);
      for (var i = 0; i < n; i++) {
        var y = h * .06 + (h * .88) * i / (n - 1), a = i * .42 + faz;
        var x1 = cx + Math.sin(a) * gen, x2 = cx + Math.sin(a + Math.PI) * gen, z1 = (Math.cos(a) + 1) / 2, z2 = 1 - z1;
        ctx.strokeStyle = "rgba(103,183,255," + (0.08 + 0.18 * Math.min(z1, z2) * 2) + ")"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke();
        [[x1, z1], [x2, z2]].forEach(function (p, j) {
          var r = 1.6 + p[1] * 3.2;
          ctx.fillStyle = j ? "rgba(103,183,255," + (0.35 + p[1] * .65) + ")" : "rgba(255,255,255," + (0.3 + p[1] * .7) + ")";
          ctx.shadowColor = "#2F80ED"; ctx.shadowBlur = p[1] * 14;
          ctx.beginPath(); ctx.arc(p[0], y, r, 0, Math.PI * 2); ctx.fill();
        });
        ctx.shadowBlur = 0;
      }
    }
    kare(0); if (!azHareket) dnaRaf = requestAnimationFrame(kare);
  }

  /* ---------- başlat ---------- */
  goster();
  bosalt();
  if (durum.sonuc && !durum.sunucu) sonucuSunucuyaYaz();
})();
