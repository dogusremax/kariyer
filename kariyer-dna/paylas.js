/* Kariyer DNA'n — 9:16 paylaşım kartı (Instagram Story / WhatsApp), 1080×1920 PNG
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

  function kartUret(v) {
    var cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    var ctx = cv.getContext("2d");
    var font = '"Manrope", system-ui, -apple-system, "Segoe UI", sans-serif';
    var hazir = document.fonts && document.fonts.load ? Promise.all([document.fonts.load("800 80px Manrope"), document.fonts.load("600 40px Manrope")]).catch(function () { }) : Promise.resolve();
    return hazir.then(function () { return Promise.all([svgResim(v.ikon[v.birincilKod], v.renk), svgResim(v.ikon[v.ikincilKod], "#67B7FF")]); }).then(function (r) {
      var ikonB = r[0], ikonI = r[1];
      // zemin
      var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#071426"); g.addColorStop(1, "#0D2038");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      var rg = ctx.createRadialGradient(W * .9, 80, 10, W * .9, 80, 900); rg.addColorStop(0, "rgba(47,128,237,.55)"); rg.addColorStop(1, "rgba(47,128,237,0)");
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
      var rg2 = ctx.createRadialGradient(0, H, 10, 0, H, 800); rg2.addColorStop(0, "rgba(103,183,255,.22)"); rg2.addColorStop(1, "rgba(103,183,255,0)");
      ctx.fillStyle = rg2; ctx.fillRect(0, 0, W, H);
      // ızgara
      ctx.strokeStyle = "rgba(216,226,239,.05)"; ctx.lineWidth = 1;
      for (var x = 0; x <= W; x += 72) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (var y = 0; y <= H; y += 72) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      // DNA sarmalı (sağ üst köşe, başlığın yanında)
      for (var i = 0; i < 11; i++) {
        var yy = 130 + i * 42, a = i * .55, cx = W - 190, gen = 80;
        var x1 = cx + Math.sin(a) * gen, x2 = cx - Math.sin(a) * gen, z = (Math.cos(a) + 1) / 2;
        ctx.strokeStyle = "rgba(103,183,255,.18)"; ctx.beginPath(); ctx.moveTo(x1, yy); ctx.lineTo(x2, yy); ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255," + (.25 + z * .6) + ")"; ctx.beginPath(); ctx.arc(x1, yy, 3 + z * 6, 0, 7); ctx.fill();
        ctx.fillStyle = "rgba(103,183,255," + (.25 + (1 - z) * .6) + ")"; ctx.beginPath(); ctx.arc(x2, yy, 3 + (1 - z) * 6, 0, 7); ctx.fill();
      }
      var L = 96;
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = "#8FA3BD"; ctx.font = "800 30px " + font;
      ctx.fillText("D O Ğ U Ş   E X P E R I E N C E", L, 200);
      ctx.fillStyle = "#FFFFFF"; ctx.font = "800 104px " + font;
      ctx.fillText("KARİYER", L, 350); ctx.fillText("DNA'N", L, 462);
      ctx.fillStyle = "#67B7FF"; ctx.font = "700 34px " + font; ctx.fillText(v.akisAd, L, 530);

      // birincil kart (yükseklik içeriğe göre)
      var ky = 600, ic = W - 2 * L - 40;
      var fs = 92; ctx.font = "800 " + fs + "px " + font;
      while (ctx.measureText(v.birincil).width > ic && fs > 56) { fs -= 4; ctx.font = "800 " + fs + "px " + font; }
      var bs = satirlar(ctx, v.birincil, ic).slice(0, 2);
      ctx.font = "600 40px " + font;
      var as = satirlar(ctx, v.aciklama, ic).slice(0, 3);
      var adY = ky + 236 + (fs + 6) * bs.length, ay = adY + 66, kh = ay + (as.length - 1) * 54 + 56 - ky;
      yuvarlak(ctx, L - 16, ky, W - 2 * L + 32, kh, 44);
      var kg = ctx.createLinearGradient(0, ky, 0, ky + kh); kg.addColorStop(0, "rgba(28,64,112,.96)"); kg.addColorStop(1, "rgba(13,32,58,.96)");
      ctx.fillStyle = kg; ctx.fill(); ctx.strokeStyle = "rgba(103,183,255,.5)"; ctx.lineWidth = 2; ctx.stroke();
      ctx.drawImage(ikonB, L + 24, ky + 48, 120, 120);
      ctx.fillStyle = "#67B7FF"; ctx.font = "800 28px " + font; ctx.fillText("BİRİNCİL KARAKTERİM", L + 24, ky + 236);
      ctx.fillStyle = "#FFFFFF"; ctx.font = "800 " + fs + "px " + font;
      bs.forEach(function (t, j) { ctx.fillText(t, L + 24, ky + 236 + (fs + 6) * (j + 1)); });
      ctx.fillStyle = "#D8E2EF"; ctx.font = "600 40px " + font;
      as.forEach(function (t, j) { ctx.fillText(t, L + 24, ay + j * 54); });

      // ikincil
      var iy = ky + kh + 36;
      yuvarlak(ctx, L - 16, iy, W - 2 * L + 32, 150, 36);
      ctx.fillStyle = "rgba(13,32,56,.85)"; ctx.fill(); ctx.strokeStyle = "rgba(103,183,255,.25)"; ctx.stroke();
      ctx.drawImage(ikonI, L + 20, iy + 39, 72, 72);
      ctx.fillStyle = "#8FA3BD"; ctx.font = "700 28px " + font; ctx.fillText("İkincil karakterim", L + 120, iy + 64);
      ctx.fillStyle = "#FFFFFF"; ctx.font = "800 46px " + font; ctx.fillText(v.ikincil, L + 120, iy + 118);

      // puan çubukları
      var py = iy + 222;
      v.puanlar.forEach(function (p, j) {
        var yy2 = py + j * 56;
        ctx.fillStyle = "#D8E2EF"; ctx.font = "700 30px " + font; ctx.fillText(p.ad, L, yy2);
        var bx = L + 330, bw = W - L - bx - 110;
        yuvarlak(ctx, bx, yy2 - 22, bw, 16, 8); ctx.fillStyle = "rgba(255,255,255,.08)"; ctx.fill();
        yuvarlak(ctx, bx, yy2 - 22, Math.max(16, bw * p.yuzde / 100), 16, 8); ctx.fillStyle = p.renk; ctx.fill();
        ctx.fillStyle = "#FFFFFF"; ctx.font = "800 30px " + font; ctx.textAlign = "right"; ctx.fillText("%" + p.yuzde, W - L, yy2); ctx.textAlign = "left";
      });

      // alt imza
      ctx.fillStyle = "#FFFFFF"; ctx.font = "800 44px " + font; ctx.fillText("Sen hangi çalışma karakterisin?", L, H - 196);
      ctx.fillStyle = "#67B7FF"; ctx.font = "700 32px " + font; ctx.fillText("Kendini keşfet. Potansiyelini gör.", L, H - 146);
      ctx.strokeStyle = "rgba(103,183,255,.3)"; ctx.beginPath(); ctx.moveTo(L, H - 112); ctx.lineTo(W - L, H - 112); ctx.stroke();
      ctx.fillStyle = "#8FA3BD"; ctx.font = "700 28px " + font; ctx.fillText("DOĞUŞ EXPERIENCE · RE/MAX Doğuş · Kadıköy / Fikirtepe", L, H - 66);
      return new Promise(function (ok, hata) { cv.toBlob(function (b) { b ? ok(b) : hata(new Error("toBlob")); }, "image/png"); });
    });
  }

  window.DNAPaylas = { kartUret: kartUret };
})();
