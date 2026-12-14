/* Kariyer DNA'n — 9:16 paylaşım kartı (Poster / Wrapped) (Instagram Story / WhatsApp), 1080×1920 PNG
 * Harici kütüphane yok; yalnız <canvas>. */
(function () {
  "use strict";
  var W = 1080, H = 1920;

  function svgResim(svg, renk) {
    return new Promise(function (ok, hata) {
      var s = svg.replace(/currentColor/g, renk).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" ');
      var img = new Image();
      img.onload = function () { ok(img); };
      img.onerror = hata;
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s);
    });
  }

  function satirlar(ctx, metin, genislik) {
    var kelime = metin.split(" "), out = [], s = "";
    kelime.forEach(function (k) {
      var t = s ? s + " " + k : k;
      if (ctx.measureText(t).width > genislik && s) { out.push(s); s = k; } else s = t;
    });
    if (s) out.push(s);
    return out;
  }

  function yuvarlak(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function leke(ctx, x, y, r, renk, alfa) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, hexA(renk, alfa)); g.addColorStop(1, hexA(renk, 0));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  function hexA(h, a) {
    var n = parseInt(h.slice(1), 16);
    return "rgba(" + (n >> 16 & 255) + "," + (n >> 8 & 255) + "," + (n & 255) + "," + a + ")";
  }

  /* "Poster / Wrapped" kartı: siyah zemin, neon lekeler, dev yüzde */
  function kartUret(v) {
    var cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    var ctx = cv.getContext("2d");
    var bas = '"Archivo Black", "Archivo", system-ui, sans-serif', font = '"Archivo", system-ui, -apple-system, "Segoe UI", sans-serif';
    var hazir = document.fonts && document.fonts.load ? Promise.all([document.fonts.load("400 80px 'Archivo Black'"), document.fonts.load("600 40px Archivo"), document.fonts.load("500 40px Archivo")]).catch(function () { }) : Promise.resolve();
    return hazir.then(function () { return svgResim(v.ikon[v.birincilKod], "#FFFFFF"); }).then(function (ikonB) {
      ctx.fillStyle = "#0A0A0B"; ctx.fillRect(0, 0, W, H);
      leke(ctx, 120, 420, 980, v.renk, .85);
      leke(ctx, 1020, 760, 820, "#FFB13D", .62);
      leke(ctx, 300, 40, 700, "#5B5BFF", .5);
      leke(ctx, 980, 1760, 760, "#FF4D8D", .35);
      // alt yarıyı okunur kılmak için koyulaştır
      var k = ctx.createLinearGradient(0, 900, 0, H); k.addColorStop(0, "rgba(10,10,11,0)"); k.addColorStop(.45, "rgba(10,10,11,.82)"); k.addColorStop(1, "rgba(10,10,11,.95)");
      ctx.fillStyle = k; ctx.fillRect(0, 0, W, H);

      var L = 88; ctx.textBaseline = "alphabetic";
      ctx.fillStyle = "rgba(255,255,255,.78)"; ctx.font = "600 30px " + font;
      ctx.fillText("K A R İ Y E R   D N A ' N", L, 170);
      ctx.textAlign = "right"; ctx.fillText(v.akisAd.toLocaleUpperCase("tr-TR"), W - L, 170); ctx.textAlign = "left";

      // dev yüzde
      ctx.fillStyle = "#FFFFFF"; ctx.font = "400 170px " + bas;
      ctx.fillText("%", L - 6, 500); var pw = ctx.measureText("%").width;
      ctx.font = "400 470px " + bas; ctx.fillText(String(v.yuzde), L + pw + 4, 690);

      // karakter adı
      var ic = W - 2 * L, fs = 150; ctx.font = "400 " + fs + "px " + bas;
      var kel = v.birincil.split(" "), satir = kel.length > 1 && !/\+/.test(v.birincil) ? [kel.slice(0, Math.ceil(kel.length / 2)).join(" "), kel.slice(Math.ceil(kel.length / 2)).join(" ")] : satirlar(ctx, v.birincil, ic);
      while (satir.some(function (t) { return ctx.measureText(t).width > ic; }) && fs > 70) { fs -= 6; ctx.font = "400 " + fs + "px " + bas; satir = satirlar(ctx, v.birincil, ic); }
      satir = satir.slice(0, 3);
      var y = 830;
      satir.forEach(function (t, j) { ctx.fillText(t, L, y + j * fs * .95); });
      y += (satir.length - 1) * fs * .95 + 90;

      // özellik hapları
      ctx.font = "600 34px " + font; var x = L;
      (v.ozellikler || []).slice(0, 3).forEach(function (o) {
        var w = ctx.measureText(o).width + 56;
        if (x + w > W - L) return;
        yuvarlak(ctx, x, y - 46, w, 70, 35); ctx.strokeStyle = "rgba(255,255,255,.4)"; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = "#FFFFFF"; ctx.fillText(o, x + 28, y + 2); x += w + 16;
      });
      y += 110;

      // açıklama
      ctx.fillStyle = "#D9D9E0"; ctx.font = "500 42px " + font;
      satirlar(ctx, v.aciklama, ic).slice(0, 3).forEach(function (t, j) { ctx.fillText(t, L, y + j * 58); });

      // puan listesi
      var py = Math.min(Math.max(y + 3 * 58 + 40, 1240), 1440);
      v.puanlar.forEach(function (p, j) {
        var yy = py + j * 52;
        ctx.fillStyle = j === 0 ? "#FFFFFF" : "#9A9AA6"; ctx.font = (j === 0 ? "700 " : "500 ") + "30px " + font; ctx.fillText(p.ad, L, yy);
        var bx = L + 300, bw = W - L - bx - 100;
        yuvarlak(ctx, bx, yy - 19, bw, 12, 6); ctx.fillStyle = "rgba(255,255,255,.1)"; ctx.fill();
        yuvarlak(ctx, bx, yy - 19, Math.max(12, bw * p.yuzde / 100), 12, 6); ctx.fillStyle = p.renk; ctx.fill();
        ctx.fillStyle = "#FFFFFF"; ctx.font = "400 30px " + bas; ctx.textAlign = "right"; ctx.fillText("%" + p.yuzde, W - L, yy); ctx.textAlign = "left";
      });

      // ikon + alt imza
      ctx.globalAlpha = .9; ctx.drawImage(ikonB, W - L - 110, 96 + 110, 110, 110); ctx.globalAlpha = 1;
      ctx.fillStyle = "#FFFFFF"; ctx.font = "400 46px " + bas; ctx.fillText("Sen hangisisin?", L, H - 150);
      ctx.fillStyle = "#9A9AA6"; ctx.font = "600 28px " + font; ctx.fillText("DOĞUŞ EXPERIENCE · RE/MAX Doğuş · Kadıköy", L, H - 96);
      var ng = ctx.createLinearGradient(W - L - 220, 0, W - L, 0); ng.addColorStop(0, "#FF4D8D"); ng.addColorStop(1, "#FFB13D");
      ctx.fillStyle = ng; yuvarlak(ctx, W - L - 220, H - 196, 220, 64, 32); ctx.fill();
      ctx.fillStyle = "#0A0A0B"; ctx.font = "600 30px " + font; ctx.textAlign = "center"; ctx.fillText("Testi çöz →", W - L - 110, H - 153); ctx.textAlign = "left";
      return new Promise(function (ok, hata) { cv.toBlob(function (b) { b ? ok(b) : hata(new Error("toBlob")); }, "image/png"); });
    });
  }

  window.DNAPaylas = { kartUret: kartUret };
})();
