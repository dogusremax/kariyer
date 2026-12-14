/* Kariyer DNA Paneli (Recruiter Dashboard)
 * Oturum anahtarı yalnız bu sekmede (sessionStorage) tutulur; sekme kapanınca biter.
 * Tüm yetki kontrolleri sunucudadır; bu sayfa yalnızca gösterir. */
(function () {
  "use strict";
  var AYAR = window.DNA_AYAR || {};
  var $ = function (s, k) { return (k || document).querySelector(s); };
  var $$ = function (s, k) { return Array.prototype.slice.call((k || document).querySelectorAll(s)); };
  var icerik = $("#icerik");
  var token = sessionStorage.getItem("dna_panel_token") || "";
  var RENK = { GR: "var(--s-gr)", IM: "var(--s-im)", SA: "var(--s-sa)", ST: "var(--s-st)", FK: "var(--s-fk)" };
  var KAD = { GR: "Girişimci Ruh", IM: "İlişki Mimarı", SA: "Sonuç Avcısı", ST: "Stratejist", FK: "Fırsat Kaşifi" };
  var AKIS = { profesyonel: "Profesyonel DNA", girisimci: "Girişimci DNA" };
  var ALAN = { gayrimenkul: "Gayrimenkul", diger: "Başka sektör", calismiyor: "Çalışmıyor" };
  var DURUMLAR = ["Yeni", "İlgili", "Görüşme Planlandı", "Görüşüldü", "Takipte", "Sonuçlandı", "Olumsuz"];
  var ILGILER = ["Ofisi tanımak", "İş ortaklığı modelini öğrenmek", "Gayrimenkul sektörünü tanımak", "Ekiple görüşmek", "Sadece bilgi almak"];
  var filtre = { bas: "", bit: "", akis: "", kanal: "", grup: "gun", hizli: "tum" };
  var adayFiltre = { q: "", akis: "", karakter: "", ilgi: "", izin: "", durum: "", bas: "", bit: "" };

  function e(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function tarih(iso, saat) {
    if (!iso) return "";
    var d = new Date(iso); if (isNaN(d)) return e(iso);
    return d.toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul", day: "2-digit", month: "2-digit", year: "numeric" }) + (saat ? " " + d.toLocaleTimeString("tr-TR", { timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit" }) : "");
  }
  function gunStr(d) { return new Date(d.getTime() + 3 * 3600000).toISOString().slice(0, 10); }
  function sayi(n) { return n == null ? "–" : Number(n).toLocaleString("tr-TR"); }
  function yuzde(n) { return n == null ? "–" : "%" + Number(n).toLocaleString("tr-TR"); }

  function cagir(action, veri) {
    var govde = Object.assign({ action: "dna." + action, token: token }, veri || {});
    return fetch(AYAR.API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(govde), redirect: "follow", credentials: "omit" })
      .then(function (r) { if (!r.ok) throw new Error("Sunucuya ulaşılamadı."); return r.json(); })
      .then(function (r) {
        if (r && r.yetki === false) { cikisYap(true); throw new Error(r.error); }
        return r;
      }, function (x) { throw new Error(x.message && x.message !== "Failed to fetch" ? x.message : "Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin."); });
  }
  function hataGoster(el, m) { el.innerHTML = '<div class="hata-kutu" role="alert">' + e(m) + '</div>'; }

  /* ---------------- giriş / kurulum ---------------- */
  function cikisYap(sessiz) {
    if (token && !sessiz) cagir("cikis").catch(function () { });
    token = ""; sessionStorage.removeItem("dna_panel_token");
    $("#kullanici").hidden = true; $("#sekmeler").hidden = true;
    girisEkrani(sessiz ? "Oturumunuz sona erdi. Lütfen yeniden giriş yapın." : "");
  }
  $("#cikis").onclick = function () { cikisYap(false); };

  function girisEkrani(mesaj) {
    icerik.innerHTML = '<div class="p-yukleniyor">Yükleniyor...</div>';
    cagir("durum").then(function (r) {
      if (!r.kurulu) return kurulumEkrani();
      icerik.innerHTML = '<form class="p-giris kart yigin" id="giris" novalidate><h1 class="baslik" style="font-size:26px">Yönetici girişi</h1>' +
        (mesaj ? '<div class="bilgi-kutu">' + e(mesaj) + '</div>' : '') + '<div id="g-hata"></div>' +
        '<div class="alan"><label for="k">Kullanıcı adı</label><input class="girdi" id="k" autocomplete="username" autocapitalize="none" required></div>' +
        '<div class="alan"><label for="p">Parola</label><input class="girdi" id="p" type="password" autocomplete="current-password" required></div>' +
        '<button class="btn btn-ana" id="g-btn">Giriş yap</button></form>';
      $("#giris").onsubmit = function (ev) {
        ev.preventDefault(); var b = $("#g-btn"); b.disabled = true; b.textContent = "Kontrol ediliyor...";
        cagir("giris", { kullanici: $("#k").value, parola: $("#p").value }).then(function (r) {
          if (!r.success) throw new Error(r.error);
          token = r.token; sessionStorage.setItem("dna_panel_token", token); sessionStorage.setItem("dna_panel_kullanici", r.kullanici);
          basla();
        }).catch(function (x) { hataGoster($("#g-hata"), x.message); b.disabled = false; b.textContent = "Giriş yap"; $("#p").value = ""; });
      };
    }).catch(function (x) { hataGoster(icerik, x.message); });
  }

  function kurulumEkrani() {
    icerik.innerHTML = '<div class="p-giris kart yigin"><h1 class="baslik" style="font-size:26px">İlk kurulum</h1>' +
      '<p>Henüz yönetici yok. Güvenlik için tek kullanımlık kurulum kodu ofisin bildirim e-posta adresine gönderilir.</p><div id="k-hata"></div>' +
      '<button class="btn btn-ikincil" id="kod-iste">Kurulum kodu gönder</button>' +
      '<form class="yigin" id="kurulum" novalidate><div class="alan"><label for="kod">Kurulum kodu</label><input class="girdi" id="kod" inputmode="numeric" autocomplete="one-time-code"></div>' +
      '<div class="alan"><label for="kk">Kullanıcı adı</label><input class="girdi" id="kk" autocapitalize="none" autocomplete="username"></div>' +
      '<div class="alan"><label for="kp">Parola <small>(en az 10 karakter, harf ve rakam)</small></label><input class="girdi" id="kp" type="password" autocomplete="new-password"></div>' +
      '<button class="btn btn-ana">Yöneticiyi oluştur</button></form></div>';
    $("#kod-iste").onclick = function () {
      var b = this; b.disabled = true;
      cagir("kurulumKodu").then(function (r) { if (!r.success) throw new Error(r.error); $("#k-hata").innerHTML = '<div class="bilgi-kutu">' + e(r.mesaj) + '</div>'; })
        .catch(function (x) { hataGoster($("#k-hata"), x.message); b.disabled = false; });
    };
    $("#kurulum").onsubmit = function (ev) {
      ev.preventDefault();
      cagir("kurulum", { kod: $("#kod").value, kullanici: $("#kk").value, parola: $("#kp").value }).then(function (r) {
        if (!r.success) throw new Error(r.error);
        girisEkrani("Kurulum tamamlandı. Şimdi giriş yapabilirsiniz.");
      }).catch(function (x) { hataGoster($("#k-hata"), x.message); });
    };
  }

  /* ---------------- sekmeler ---------------- */
  var aktif = "gosterge";
  $$("#sekmeler [data-sekme]").forEach(function (b) {
    b.onclick = function () { aktif = b.getAttribute("data-sekme"); $$("#sekmeler [data-sekme]").forEach(function (x) { x.setAttribute("aria-selected", x === b); }); goster(); };
  });
  function basla() {
    $("#kullanici").hidden = false; $("#sekmeler").hidden = false;
    $("#kullanici-ad").textContent = sessionStorage.getItem("dna_panel_kullanici") || "";
    goster();
  }
  function goster() { if (aktif === "gosterge") gosterge(); else if (aktif === "adaylar") adaylar(); else ayarlar(); }

  /* ---------------- gösterge paneli ---------------- */
  function hizliAralik(k) {
    var bugun = new Date();
    if (k === "tum") return { bas: "", bit: "" };
    if (k === "bugun") return { bas: gunStr(bugun), bit: gunStr(bugun) };
    var gun = k === "7" ? 6 : 29;
    return { bas: gunStr(new Date(bugun.getTime() - gun * 86400000)), bit: gunStr(bugun) };
  }
  function filtreHtml() {
    return '<div class="p-filtre"><div class="p-hizli" role="group" aria-label="Tarih aralığı">' +
      [["bugun", "Bugün"], ["7", "Son 7 gün"], ["30", "Son 30 gün"], ["tum", "Tümü"]].map(function (x) { return '<button type="button" data-hizli="' + x[0] + '" aria-pressed="' + (filtre.hizli === x[0]) + '">' + x[1] + '</button>'; }).join("") + '</div>' +
      '<div class="alan"><label for="f-bas">Başlangıç</label><input class="girdi" type="date" id="f-bas" value="' + e(filtre.bas) + '"></div>' +
      '<div class="alan"><label for="f-bit">Bitiş</label><input class="girdi" type="date" id="f-bit" value="' + e(filtre.bit) + '"></div>' +
      '<div class="alan"><label for="f-akis">Test türü</label><select class="girdi" id="f-akis"><option value="">Tümü</option><option value="profesyonel"' + (filtre.akis === "profesyonel" ? " selected" : "") + '>Profesyonel DNA</option><option value="girisimci"' + (filtre.akis === "girisimci" ? " selected" : "") + '>Girişimci DNA</option></select></div>' +
      '<div class="alan"><label for="f-kanal">Kanal</label><select class="girdi" id="f-kanal"><option value="">Tümü</option>' +
      [["instagram", "Instagram"], ["whatsapp", "WhatsApp"], ["linkedin", "LinkedIn"], ["facebook", "Facebook"], ["qr", "QR"], ["paylasim", "Arkadaş paylaşımı"], ["dogrudan", "Doğrudan bağlantı"], ["diger", "Diğer"]].map(function (x) { return '<option value="' + x[0] + '"' + (filtre.kanal === x[0] ? " selected" : "") + '>' + x[1] + '</option>'; }).join("") + '</select></div>' +
      '<div class="alan"><label for="f-grup">Rapor</label><select class="girdi" id="f-grup"><option value="gun">Günlük</option><option value="hafta"' + (filtre.grup === "hafta" ? " selected" : "") + '>Haftalık</option><option value="ay"' + (filtre.grup === "ay" ? " selected" : "") + '>Aylık</option></select></div></div>';
  }
  function filtreBagla(yenile) {
    $$("[data-hizli]").forEach(function (b) { b.onclick = function () { filtre.hizli = b.getAttribute("data-hizli"); Object.assign(filtre, hizliAralik(filtre.hizli)); yenile(); }; });
    ["bas", "bit", "akis", "kanal", "grup"].forEach(function (k) {
      var el = $("#f-" + k); if (!el) return;
      el.onchange = function () { filtre[k] = el.value; if (k === "bas" || k === "bit") filtre.hizli = ""; yenile(); };
    });
  }

  function bar(ad, deger, maks, etiket, renk, ipucu) {
    var w = maks ? Math.max(0, Math.min(100, deger / maks * 100)) : 0;
    return '<div class="p-bar" title="' + e(ipucu || (ad.replace(/<[^>]+>/g, "") + ": " + etiket)) + '"><span>' + ad + '</span><span class="iz"><i style="width:' + w + '%;--renk:' + (renk || "#338ced") + '"></i></span><b>' + e(etiket) + '</b></div>';
  }

  function gosterge() {
    icerik.innerHTML = filtreHtml() + '<div id="g-govde"><div class="p-yukleniyor">Veriler yükleniyor...</div></div>';
    filtreBagla(gosterge);
    cagir("panel", { bas: filtre.bas, bit: filtre.bit, akis: filtre.akis, kanal: filtre.kanal, grup: filtre.grup }).then(function (r) {
      if (!r.success) throw new Error(r.error);
      var s = r.sayilar;
      var kpi = [["Toplam ziyaretçi", s.ziyaretci], ["Testi başlatan", s.baslatan], ["Testi tamamlayan", s.tamamlayan], ["Tamamlama oranı", yuzde(s.tamamlama_orani)],
        ["Profesyonel DNA", s.profesyonel], ["Girişimci DNA", s.girisimci], ["Sonuç ekranını gören", s.sonuc], ["Marka ekranını gören", s.marka],
        ["İş ortaklığını inceleyen", s.ortaklik], ["İletişim talebi", s.iletisim], ["Aday havuzu izni", s.havuz], ["Görüşme talebi", s.gorusme_talebi]];
      var maksD = Math.max.apply(null, Object.keys(r.dagilim).map(function (k) { return r.dagilim[k]; }).concat([1]));
      var topD = Object.keys(r.dagilim).reduce(function (a, k) { return a + r.dagilim[k]; }, 0);
      var huni = [["Ziyaretçi", s.ziyaretci], ["Test başlatan", s.baslatan], ["Tamamlayan", s.tamamlayan], ["Marka ekranı", s.marka], ["İş ortaklığı", s.ortaklik], ["İletişim talebi", s.iletisim], ["Görüşme", s.gorusme]];
      var maksH = Math.max(s.ziyaretci, 1);
      var kanalSatir = Object.keys(r.kanallar).map(function (k) { return r.kanallar[k]; }).filter(function (k) { return k.ziyaretci || k.tamamlayan || k.iletisim; });
      $("#g-govde").innerHTML =
        '<div class="p-izgara">' + kpi.map(function (k) { return '<div class="p-kpi"><span>' + e(k[0]) + '</span><b>' + (typeof k[1] === "string" ? e(k[1]) : sayi(k[1])) + '</b></div>'; }).join("") + '</div>' +
        '<div class="p-iki">' +
        '<section class="p-kart"><h2>Dönüşüm hunisi</h2>' + huni.map(function (h) { return bar(e(h[0]), h[1], maksH, sayi(h[1])); }).join("") +
        '<table class="p-tablo" style="margin-top:12px"><thead><tr><th>Aşama</th><th class="sayi">Oran</th></tr></thead><tbody>' + r.donusum.map(function (d) { return '<tr><td>' + e(d.ad) + '</td><td class="sayi">' + yuzde(d.oran) + '</td></tr>'; }).join("") + '</tbody></table></section>' +
        '<section class="p-kart"><h2>Karakter dağılımı<small>' + (filtre.akis ? e(AKIS[filtre.akis]) : "tüm testler") + ', birincil karakter</small></h2>' +
        Object.keys(KAD).map(function (k) { var v = r.dagilim[k] || 0; return bar('<span class="p-nokta" style="--renk:' + RENK[k] + '"></span>' + e(KAD[k]), v, maksD, sayi(v) + (topD ? " · %" + Math.round(v / topD * 100) : ""), RENK[k]); }).join("") +
        '<table class="p-tablo" style="margin-top:12px"><thead><tr><th>Karakter</th><th class="sayi">Profesyonel</th><th class="sayi">Girişimci</th></tr></thead><tbody>' +
        Object.keys(KAD).map(function (k) { return '<tr><td>' + e(KAD[k]) + '</td><td class="sayi">' + sayi(r.dagilimAkis.profesyonel[k]) + '</td><td class="sayi">' + sayi(r.dagilimAkis.girisimci[k]) + '</td></tr>'; }).join("") +
        '</tbody></table><p class="kucuk" style="margin-top:8px">Dengeli (eşit) sonuç: ' + sayi(r.dengeli) + ' kişi. Eşitlikte tabloda ilk sıradaki karakter sayılır.</p></section>' +
        '<section class="p-kart"><h2>Pilot hedef karşılaştırması</h2><table class="p-tablo"><thead><tr><th>Ölçüm</th><th class="sayi">Hedef</th><th class="sayi">Gerçekleşen</th><th class="sayi">Oran</th></tr></thead><tbody>' +
        r.hedefKarsilastirma.map(function (h) { return '<tr><td>' + e(h.ad) + '</td><td class="sayi">' + sayi(h.hedef) + '</td><td class="sayi">' + sayi(h.gercek) + '</td><td class="sayi">' + (h.hedef ? yuzde(Math.round(h.gercek / h.hedef * 100)) : "–") + '</td></tr>'; }).join("") +
        '</tbody></table><p class="kucuk" style="margin-top:8px">Hedefler garanti değil, ilk kampanyayı değerlendirmek için belirlenmiştir. Ayarlar sekmesinden değiştirilebilir.</p></section>' +
        '<section class="p-kart"><h2>Kanallar ve marka seçimleri</h2>' +
        (kanalSatir.length ? '<div class="p-kaydir"><table class="p-tablo"><thead><tr><th>Kanal</th><th class="sayi">Ziyaretçi</th><th class="sayi">Tamamlayan</th><th class="sayi">İletişim</th></tr></thead><tbody>' +
          kanalSatir.map(function (k) { return '<tr><td>' + e(k.ad) + '</td><td class="sayi">' + sayi(k.ziyaretci) + '</td><td class="sayi">' + sayi(k.tamamlayan) + '</td><td class="sayi">' + sayi(k.iletisim) + '</td></tr>'; }).join("") + '</tbody></table></div>' : '<p class="p-bos">Bu aralıkta veri yok.</p>') +
        '<table class="p-tablo" style="margin-top:12px"><thead><tr><th>Marka ekranı seçimi</th><th class="sayi">Kişi</th></tr></thead><tbody>' +
        '<tr><td>Ofisimizi tanımak istiyorum</td><td class="sayi">' + sayi(r.markaSecim.ofis) + '</td></tr><tr><td>İş ortaklığı modelimizi merak ediyorum</td><td class="sayi">' + sayi(r.markaSecim.ortaklik) + '</td></tr><tr><td>Ekibimizi tanımak istiyorum</td><td class="sayi">' + sayi(r.markaSecim.ekip) + '</td></tr></tbody></table></section>' +
        '</div>' +
        '<section class="p-kart" style="margin-top:14px"><h2>' + ({ gun: "Günlük", hafta: "Haftalık", ay: "Aylık" }[r.grup]) + ' rapor</h2>' +
        (r.seri.length ? '<div class="p-kaydir"><table class="p-tablo"><thead><tr><th>Dönem</th><th class="sayi">Ziyaretçi</th><th class="sayi">Tamamlayan</th><th class="sayi">İletişim talebi</th></tr></thead><tbody>' +
          r.seri.slice().reverse().map(function (x) { return '<tr><td>' + e(r.grup === "hafta" ? x.donem + " haftası" : x.donem) + '</td><td class="sayi">' + sayi(x.ziyaretci) + '</td><td class="sayi">' + sayi(x.tamamlayan) + '</td><td class="sayi">' + sayi(x.iletisim) + '</td></tr>'; }).join("") +
          '</tbody></table></div>' : '<p class="p-bos">Bu aralıkta veri yok.</p>') + '</section>';
    }).catch(function (x) { hataGoster($("#g-govde"), x.message); });
  }

  /* ---------------- adaylar ---------------- */
  function adaylar() {
    var secim = function (id, liste, deger, bos) { return '<select class="girdi" id="' + id + '"><option value="">' + bos + '</option>' + liste.map(function (x) { return '<option value="' + e(x[0]) + '"' + (deger === x[0] ? " selected" : "") + '>' + e(x[1]) + '</option>'; }).join("") + '</select>'; };
    icerik.innerHTML = '<div class="p-filtre">' +
      '<div class="alan" style="flex:2 1 220px"><label for="a-q">Ara</label><input class="girdi" id="a-q" type="search" placeholder="Ad, telefon, e-posta" value="' + e(adayFiltre.q) + '"></div>' +
      '<div class="alan"><label for="a-akis">Test türü</label>' + secim("a-akis", [["profesyonel", "Profesyonel DNA"], ["girisimci", "Girişimci DNA"]], adayFiltre.akis, "Tümü") + '</div>' +
      '<div class="alan"><label for="a-karakter">Karakter</label>' + secim("a-karakter", Object.keys(KAD).map(function (k) { return [k, KAD[k]]; }), adayFiltre.karakter, "Tümü") + '</div>' +
      '<div class="alan"><label for="a-ilgi">İlgilendiği konu</label>' + secim("a-ilgi", ILGILER.map(function (x) { return [x, x]; }), adayFiltre.ilgi, "Tümü") + '</div>' +
      '<div class="alan"><label for="a-izin">İzin durumu</label>' + secim("a-izin", [["havuz", "Aday havuzu izni var"], ["talep", "Yalnız iletişim talebi"], ["pazarlama", "Duyuru izni var"]], adayFiltre.izin, "Tümü") + '</div>' +
      '<div class="alan"><label for="a-durum">Aday durumu</label>' + secim("a-durum", DURUMLAR.map(function (x) { return [x, x]; }), adayFiltre.durum, "Tümü") + '</div>' +
      '<div class="alan"><label for="a-bas">Katılım başlangıç</label><input class="girdi" type="date" id="a-bas" value="' + e(adayFiltre.bas) + '"></div>' +
      '<div class="alan"><label for="a-bit">Katılım bitiş</label><input class="girdi" type="date" id="a-bit" value="' + e(adayFiltre.bit) + '"></div>' +
      '<button class="p-btn" id="a-csv" type="button" style="min-height:44px">CSV indir</button></div>' +
      '<p class="kucuk" style="margin:-6px 0 12px">CSV yalnızca aday havuzuna izin vermiş kişileri içerir.</p><div id="a-govde"><div class="p-yukleniyor">Yükleniyor...</div></div>';
    var zaman = null;
    ["q", "akis", "karakter", "ilgi", "izin", "durum", "bas", "bit"].forEach(function (k) {
      var el = $("#a-" + k);
      el.addEventListener(k === "q" ? "input" : "change", function () { adayFiltre[k] = el.value; clearTimeout(zaman); zaman = setTimeout(listeYukle, k === "q" ? 350 : 0); });
    });
    $("#a-csv").onclick = csvIndir;
    listeYukle();
  }

  function listeYukle() {
    cagir("adaylar", { filtre: adayFiltre }).then(function (r) {
      if (!r.success) throw new Error(r.error);
      var g = $("#a-govde"); if (!g) return;
      if (!r.liste.length) { g.innerHTML = '<div class="p-kart p-bos">Bu filtrelere uyan kayıt yok.</div>'; return; }
      g.innerHTML = '<div class="p-kart p-kaydir"><table class="p-tablo p-adaylar"><thead><tr><th>Ad soyad</th><th>Telefon</th><th>E-posta</th><th>Katılım</th><th>Test</th><th>Birincil</th><th>İkincil</th><th>İlgi</th><th>İzin</th><th>Durum</th><th>Son görüşme</th><th>Sonraki takip</th><th>Not</th></tr></thead><tbody>' +
        r.liste.map(function (a) {
          return '<tr class="tik" tabindex="0" data-id="' + e(a.id) + '">' +
            '<td data-b="Ad soyad"><b style="color:#fff">' + e(a.ad) + '</b></td><td data-b="Telefon">' + e(a.telefon) + '</td><td data-b="E-posta">' + e(a.eposta || "–") + '</td>' +
            '<td data-b="Katılım">' + tarih(a.tarih) + '</td><td data-b="Test">' + e(AKIS[a.akis] || "") + '</td>' +
            '<td data-b="Birincil"><span><span class="p-nokta" style="--renk:' + (RENK[a.birincil] || "#888") + '"></span>' + e(KAD[a.birincil] || "") + '</span></td><td data-b="İkincil">' + e(KAD[a.ikincil] || "") + '</td>' +
            '<td data-b="İlgi">' + e(a.ilgi) + '</td><td data-b="İzin"><span class="p-rozet ' + (a.izin.havuz ? "evet" : "hayir") + '">' + (a.izin.havuz ? "Aday havuzu" : "Yalnız talep") + '</span></td>' +
            '<td data-b="Durum">' + e(a.durum) + '</td><td data-b="Son görüşme">' + e(a.son_gorusme || "–") + '</td><td data-b="Sonraki takip">' + e(a.sonraki_takip || "–") + '</td><td data-b="Not">' + e(String(a.not || "").slice(0, 60)) + '</td></tr>';
        }).join("") + '</tbody></table></div><p class="kucuk" style="margin-top:8px">' + r.liste.length + ' kayıt</p>';
      $$("tr[data-id]", g).forEach(function (tr) {
        var ac = function () { adayDetay(tr.getAttribute("data-id")); };
        tr.onclick = ac; tr.onkeydown = function (ev) { if (ev.key === "Enter") ac(); };
      });
    }).catch(function (x) { var g = $("#a-govde"); if (g) hataGoster(g, x.message); });
  }

  function csvIndir() {
    var b = $("#a-csv"); b.disabled = true;
    cagir("csv", { filtre: adayFiltre }).then(function (r) {
      if (!r.success) throw new Error(r.error);
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([r.csv], { type: "text/csv;charset=utf-8" }));
      a.download = "kariyer-dna-adaylar-" + gunStr(new Date()) + ".csv";
      document.body.appendChild(a); a.click(); a.remove();
    }).catch(function (x) { alert(x.message); }).finally(function () { b.disabled = false; });
  }

  function adayDetay(id) {
    icerik.innerHTML = '<div class="p-yukleniyor">Yükleniyor...</div>';
    cagir("aday", { id: id }).then(function (r) {
      if (!r.success) throw new Error(r.error);
      var a = r.aday, t = r.test, telRakam = String(a.telefon || "").replace(/\D/g, "").replace(/^0/, "90");
      var izinAd = { iletisim_talebi: "İletişim talebi", aday_havuzu: "Aday havuzu", pazarlama: "Duyurular" };
      icerik.innerHTML = '<button class="p-btn" id="d-geri" type="button">← Aday listesi</button>' +
        '<h1 class="baslik" style="font-size:26px;margin:14px 0 4px">' + e(a.ad) + '</h1><p class="kucuk">' + tarih(a.tarih, true) + ' · ' + e(AKIS[a.akis] || "") + ' · ' + e(ALAN[a.alan] || "") + '</p>' +
        '<div class="p-detay" style="margin-top:14px"><div class="yigin">' +
        '<section class="p-kart"><h2>İletişim</h2>' + (a.silindi ? '<p class="kucuk">Bu kaydın kişisel verileri silinmiş.</p>' :
          '<div class="ozet-satir"><span>Telefon</span><b><a href="tel:' + e(a.telefon.replace(/\s/g, "")) + '">' + e(a.telefon) + '</a></b></div>' +
          '<div class="ozet-satir"><span>WhatsApp</span><b><a href="https://wa.me/' + e(telRakam) + '" target="_blank" rel="noopener noreferrer">Mesaj yaz</a></b></div>' +
          '<div class="ozet-satir"><span>E-posta</span><b>' + (a.eposta ? '<a href="mailto:' + e(a.eposta) + '">' + e(a.eposta) + '</a>' : "–") + '</b></div>') +
        '<div class="ozet-satir"><span>İlgilendiği konu</span><b>' + e(a.ilgi) + '</b></div><div class="ozet-satir"><span>Görüşme tercihi</span><b>' + e(a.gorusme || "Belirtilmedi") + '</b></div>' +
        '<div class="ozet-satir"><span>Kanal</span><b>' + e(a.kanal || "") + '</b></div></section>' +
        (t ? '<section class="p-kart"><h2>' + e(t.ad) + ' sonucu</h2><p style="color:#fff;font-weight:800;font-size:18px">' + e(t.metin.baslik) + ' <span class="kucuk">/ ikincil: ' + e(KAD[t.ikincil]) + '</span></p>' +
          '<div style="margin-top:10px">' + Object.keys(KAD).map(function (k) { return bar('<span class="p-nokta" style="--renk:' + RENK[k] + '"></span>' + e(KAD[k]), t.yuzde[k], 100, "%" + t.yuzde[k] + " (" + t.ham[k] + " p)", RENK[k]); }).join("") + '</div>' +
          '<p class="kucuk" style="margin-top:8px">' + e(t.metin.dengeNotu || "") + '</p>' +
          '<div class="ozet-satir"><span>Motivasyon</span><b style="font-weight:600;max-width:65%">' + e(t.metin.motivasyon) + '</b></div>' +
          '<div class="ozet-satir"><span>Gelişim alanı</span><b style="font-weight:600;max-width:65%">' + e(t.metin.gelisim) + '</b></div>' +
          '<div class="ozet-satir"><span>Test süresi</span><b>' + (t.sure_sn ? Math.round(t.sure_sn / 6) / 10 + " dk" : "–") + '</b></div></section>' +
          '<section class="p-kart"><h2>Verdiği cevaplar</h2>' + t.cevaplar.map(function (c, i) { return '<div class="p-cevap"><small>' + (i + 1) + '. ' + e(c.soru) + '</small><br><b>' + e(c.harf) + '. ' + e(c.cevap) + '</b> <small>(' + e(c.eslesme.replace(/IM/g, "İM")) + ')</small></div>'; }).join("") + '</section>' : '<section class="p-kart"><p class="p-bos">Test kaydı bulunamadı.</p></section>') +
        '</div><div class="yigin">' +
        (a.silindi ? '' : '<section class="p-kart"><h2>Durum ve takip</h2><form id="d-form" class="yigin" novalidate><div id="d-hata"></div>' +
          '<div class="alan"><label for="d-durum">Aday durumu</label><select class="girdi" id="d-durum">' + DURUMLAR.map(function (x) { return '<option' + (a.durum === x ? " selected" : "") + '>' + e(x) + '</option>'; }).join("") + '</select></div>' +
          '<div class="p-satir"><div class="alan" style="flex:1"><label for="d-son">Son görüşme</label><input class="girdi" type="date" id="d-son" value="' + e(a.son_gorusme) + '"></div>' +
          '<div class="alan" style="flex:1"><label for="d-takip">Sonraki takip</label><input class="girdi" type="date" id="d-takip" value="' + e(a.sonraki_takip) + '"></div></div>' +
          '<div class="alan"><label for="d-not">Yönetici notu ekle</label><textarea class="girdi" id="d-not" maxlength="2000"></textarea></div>' +
          '<button class="p-btn ana" id="d-kaydet">Kaydet</button></form></section>') +
        '<section class="p-kart"><h2>İzinler</h2><div class="ozet-satir"><span>İletişim talebi</span><b>' + (a.izin.iletisim ? "Var" : "Yok") + '</b></div><div class="ozet-satir"><span>Aday havuzu</span><b>' + (a.izin.havuz ? "Var" : "Yok") + '</b></div><div class="ozet-satir"><span>Duyurular</span><b>' + (a.izin.pazarlama ? "Var" : "Yok") + '</b></div>' +
        '<table class="p-tablo" style="margin-top:10px"><thead><tr><th>Tarih</th><th>Amaç</th><th>Karar</th><th>Metin sürümü</th></tr></thead><tbody>' +
        r.izinler.map(function (z) { return '<tr><td>' + tarih(z.zaman, true) + '</td><td>' + e(izinAd[z.amac] || z.amac) + '</td><td>' + e(z.karar) + '</td><td class="kucuk">' + e(z.surum) + '</td></tr>'; }).join("") + '</tbody></table></section>' +
        '<section class="p-kart"><h2>Notlar</h2>' + (r.notlar.length ? r.notlar.map(function (n) { return '<div class="p-cevap"><small>' + tarih(n.zaman, true) + ' · ' + e(n.yazan) + '</small><br>' + e(n.not) + '</div>'; }).join("") : '<p class="kucuk">Henüz not yok.</p>') + '</section>' +
        '<section class="p-kart"><h2>Görüşme ve durum geçmişi</h2>' + r.gecmis.map(function (g) { return '<div class="p-cevap"><small>' + tarih(g.zaman, true) + ' · ' + e(g.yazan) + '</small><br>' + (g.eski ? e(g.eski) + " → " : "") + '<b>' + e(g.yeni) + '</b>' + (g.aciklama ? ' <small>' + e(g.aciklama) + '</small>' : '') + '</div>'; }).join("") + '</section>' +
        (a.silindi ? '' : '<section class="p-kart"><h2>KVKK silme talebi</h2><p class="kucuk">Kişi verilerinin silinmesini isterse kişisel alanlar silinir; anonim test istatistiği kalır.</p><button class="p-btn tehlike" id="d-sil" style="margin-top:10px">Kişisel verileri sil</button></section>') +
        '</div></div>';
      $("#d-geri").onclick = function () { aktif = "adaylar"; adaylar(); };
      var f = $("#d-form");
      if (f) f.onsubmit = function (ev) {
        ev.preventDefault(); var b = $("#d-kaydet"); b.disabled = true;
        cagir("adayGuncelle", { id: a.id, durum: $("#d-durum").value, son_gorusme: $("#d-son").value, sonraki_takip: $("#d-takip").value, not: $("#d-not").value })
          .then(function (x) { if (!x.success) throw new Error(x.error); adayDetay(a.id); })
          .catch(function (x) { hataGoster($("#d-hata"), x.message); b.disabled = false; });
      };
      var s = $("#d-sil");
      if (s) s.onclick = function () {
        if (s.getAttribute("data-onay") !== "1") { s.setAttribute("data-onay", "1"); s.textContent = "Emin misiniz? Silmek için tekrar tıklayın"; return; }
        s.disabled = true;
        cagir("adaySil", { id: a.id }).then(function (x) { if (!x.success) throw new Error(x.error); adayDetay(a.id); }).catch(function (x) { alert(x.message); s.disabled = false; });
      };
    }).catch(function (x) { hataGoster(icerik, x.message); });
  }

  /* ---------------- ayarlar ---------------- */
  function ayarlar() {
    icerik.innerHTML = '<div class="p-iki" style="margin-top:0"><section class="p-kart"><h2>Pilot hedefleri</h2><form id="h-form" class="yigin" novalidate><div id="h-msj"></div><div id="h-alan" class="p-yukleniyor">Yükleniyor...</div><button class="p-btn ana">Hedefleri kaydet</button></form></section>' +
      '<section class="p-kart"><h2>Yöneticiler</h2><div id="y-liste" class="p-yukleniyor">Yükleniyor...</div>' +
      '<form id="y-form" class="yigin" style="margin-top:12px" novalidate><div id="y-msj"></div><div class="alan"><label for="y-k">Yeni kullanıcı adı</label><input class="girdi" id="y-k" autocapitalize="none" autocomplete="off"></div>' +
      '<div class="alan"><label for="y-p">Geçici parola</label><input class="girdi" id="y-p" type="password" autocomplete="new-password"></div><button class="p-btn">Yönetici ekle</button></form></section>' +
      '<section class="p-kart"><h2>Parolamı değiştir</h2><form id="p-form" class="yigin" novalidate><div id="p-msj"></div><div class="alan"><label for="p-e">Mevcut parola</label><input class="girdi" id="p-e" type="password" autocomplete="current-password"></div>' +
      '<div class="alan"><label for="p-y">Yeni parola</label><input class="girdi" id="p-y" type="password" autocomplete="new-password"></div><button class="p-btn">Parolayı değiştir</button></form></section></div>';
    var HAD = { ziyaretci: "Test ziyaretçisi", tamamlayan: "Testi tamamlayan", marka: "Marka ekranını gören", ortaklik: "İş ortaklığını inceleyen", iletisim: "İletişim talebi veren", gorusme: "Görüşme gerçekleştiren" };
    cagir("panel", { bas: "2999-01-01" }).then(function (r) {
      $("#h-alan").className = "yigin";
      $("#h-alan").innerHTML = Object.keys(HAD).map(function (k) { return '<div class="alan"><label for="h-' + k + '">' + HAD[k] + '</label><input class="girdi" type="number" min="0" id="h-' + k + '" value="' + e(r.hedef[k]) + '"></div>'; }).join("");
    }).catch(function (x) { hataGoster($("#h-alan"), x.message); });
    $("#h-form").onsubmit = function (ev) {
      ev.preventDefault(); var h = {}; Object.keys(HAD).forEach(function (k) { h[k] = Number($("#h-" + k).value); });
      cagir("hedefKaydet", { hedefler: h }).then(function (x) { if (!x.success) throw new Error(x.error); $("#h-msj").innerHTML = '<div class="bilgi-kutu">Kaydedildi.</div>'; }).catch(function (x) { hataGoster($("#h-msj"), x.message); });
    };
    function yListe() {
      cagir("yoneticiler").then(function (r) {
        $("#y-liste").className = "";
        $("#y-liste").innerHTML = '<table class="p-tablo"><thead><tr><th>Kullanıcı</th><th>Son giriş</th></tr></thead><tbody>' + r.liste.map(function (y) { return '<tr><td>' + e(y.kullanici) + '</td><td>' + tarih(y.son_giris, true) + '</td></tr>'; }).join("") + '</tbody></table>';
      }).catch(function (x) { hataGoster($("#y-liste"), x.message); });
    }
    yListe();
    $("#y-form").onsubmit = function (ev) {
      ev.preventDefault();
      cagir("yoneticiEkle", { kullanici: $("#y-k").value, parola: $("#y-p").value }).then(function (x) { if (!x.success) throw new Error(x.error); $("#y-msj").innerHTML = '<div class="bilgi-kutu">Yönetici eklendi.</div>'; $("#y-k").value = ""; $("#y-p").value = ""; yListe(); })
        .catch(function (x) { hataGoster($("#y-msj"), x.message); });
    };
    $("#p-form").onsubmit = function (ev) {
      ev.preventDefault();
      cagir("parolaDegistir", { eski: $("#p-e").value, yeni: $("#p-y").value }).then(function (x) { if (!x.success) throw new Error(x.error); $("#p-msj").innerHTML = '<div class="bilgi-kutu">Parolanız değiştirildi.</div>'; $("#p-e").value = ""; $("#p-y").value = ""; })
        .catch(function (x) { hataGoster($("#p-msj"), x.message); });
    };
  }

  if (token) basla(); else girisEkrani();
})();
