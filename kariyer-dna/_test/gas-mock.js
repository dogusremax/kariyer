/* Google Apps Script ortamının test için bellek içi taklidi.
 * KariyerDnaMotor.js + KariyerDna.js gerçek kodları bu ortamda çalıştırılır (vm).
 * Taklit edilenler: SpreadsheetApp, CacheService, LockService, PropertiesService, Utilities, MailApp, console.
 * Google Sheets davranışından taklit edilenler: "'" ile başlayan metin düz metin kalır; sayıya benzeyen metin sayıya,
 * ISO tarih metni Date'e çevrilir (bu yüzden sunucu kodu kesme işaretiyle yazmalıdır). */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), crypto = require("crypto");

const GAS_DIR = process.env.DNA_GAS_DIR || path.resolve(__dirname, "../../../apps-script/projects/danisman-takip");

function bytes(buf) { return Array.from(buf).map((b) => (b > 127 ? b - 256 : b)); }
function toBuf(v) { return Array.isArray(v) ? Buffer.from(v.map((b) => b & 0xff)) : Buffer.from(String(v), "utf8"); }

let DateCls = Date;
function sheetsDonustur(v) {
  if (typeof v !== "string") return v;
  if (v.startsWith("'")) return v.slice(1);
  if (/^-?\d+(\.\d+)?$/.test(v) && !/^0\d/.test(v)) return Number(v);
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v)) return new DateCls(v);
  return v;
}

function olustur() {
  let saat = 0; // ileri sarma (ms)
  const simdi = () => Date.now() + saat;
  const tablolar = {};
  const props = {};
  const cache = new Map();
  const giden = [];
  const loglar = [];

  class Range {
    constructor(sh, r, c, nr, nc) { Object.assign(this, { sh, r, c, nr: nr || 1, nc: nc || 1 }); }
    getValues() {
      const out = [];
      for (let i = 0; i < this.nr; i++) {
        const row = this.sh.data[this.r - 1 + i] || [];
        const o = [];
        for (let j = 0; j < this.nc; j++) { const v = row[this.c - 1 + j]; o.push(v === undefined ? "" : v); }
        out.push(o);
      }
      return out;
    }
    getValue() { return this.getValues()[0][0]; }
    setValues(vals) {
      if (vals.length !== this.nr || vals.some((x) => x.length !== this.nc)) throw new Error("setValues boyut uyuşmazlığı");
      vals.forEach((row, i) => {
        const ri = this.r - 1 + i;
        while (this.sh.data.length <= ri) this.sh.data.push([]);
        row.forEach((v, j) => { this.sh.data[ri][this.c - 1 + j] = sheetsDonustur(v); });
      });
      return this;
    }
    setValue(v) { return this.setValues([[v]]); }
    setFontWeight() { return this; } setBackground() { return this; } setFontColor() { return this; } setDataValidation() { return this; }
  }
  class Sheet {
    constructor(ad) { this.ad = ad; this.data = []; }
    getName() { return this.ad; }
    getRange(r, c, nr, nc) { return new Range(this, r, c, nr, nc); }
    getLastRow() { let n = this.data.length; while (n > 0 && !(this.data[n - 1] || []).some((v) => v !== "" && v !== undefined)) n--; return n; }
    appendRow(row) { this.data.push(row.map(sheetsDonustur)); }
    setFrozenRows() { }
  }
  class Spreadsheet {
    constructor(id, ad) { this.id = id; this.ad = ad; this.sheets = [new Sheet("Sheet1")]; }
    getId() { return this.id; }
    getSheetByName(n) { return this.sheets.find((s) => s.ad === n) || null; }
    insertSheet(n) { const s = new Sheet(n); this.sheets.push(s); return s; }
    getSheets() { return this.sheets.slice(); }
    deleteSheet(s) { this.sheets = this.sheets.filter((x) => x !== s); }
  }
  const SpreadsheetApp = {
    create(ad) { const id = "ss_" + crypto.randomBytes(6).toString("hex"); tablolar[id] = new Spreadsheet(id, ad); return tablolar[id]; },
    openById(id) { if (!tablolar[id]) throw new Error("Tablo yok"); return tablolar[id]; }
  };
  const c = {
    get(k) { const x = cache.get(k); if (!x) return null; if (x.son < simdi()) { cache.delete(k); return null; } return x.v; },
    put(k, v, sn) { if (String(v).length > 100000) throw new Error("cache değer çok büyük"); if (k.length > 250) throw new Error("cache anahtar çok uzun: " + k.length); cache.set(k, { v: String(v), son: simdi() + (sn || 600) * 1000 }); },
    remove(k) { cache.delete(k); }
  };
  const ctx = {
    SpreadsheetApp,
    CacheService: { getScriptCache: () => c },
    LockService: { getScriptLock: () => ({ waitLock() { }, tryLock() { return true; }, releaseLock() { } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    Utilities: {
      DigestAlgorithm: { SHA_256: "sha256" }, Charset: { UTF_8: "utf8" },
      getUuid: () => crypto.randomUUID(),
      computeDigest: (alg, v) => bytes(crypto.createHash(alg).update(toBuf(v)).digest()),
      computeHmacSha256Signature: (v, k) => bytes(crypto.createHmac("sha256", toBuf(k)).update(toBuf(v)).digest()),
      base64Encode: (b) => toBuf(b).toString("base64"),
      base64Decode: (s) => bytes(Buffer.from(s, "base64")),
      newBlob: (s) => ({ getBytes: () => bytes(Buffer.from(String(s), "utf8")) }),
      formatDate: (d) => new Date(d).toISOString()
    },
    MailApp: { sendEmail: (o) => giden.push(o) },
    BILDIRIM_MAIL: "test@example.com",
    console: { log: (...a) => loglar.push(["log", a.join(" ")]), error: (...a) => loglar.push(["error", a.join(" ")]), warn: (...a) => loglar.push(["warn", a.join(" ")]) },
    Date: class extends Date { constructor(...a) { if (a.length) super(...a); else super(simdi()); } static now() { return simdi(); } },
    Math, JSON, Object, Array, String, Number, Boolean, Error, RegExp, isNaN, parseInt, parseFloat, encodeURIComponent
  };
  vm.createContext(ctx);
  DateCls = ctx.Date;
  for (const f of ["KariyerDnaMotor.js", "KariyerDna.js"]) vm.runInContext(fs.readFileSync(path.join(GAS_DIR, f), "utf8"), ctx, { filename: f });
  return {
    ctx, giden, loglar, props, cache, tablolar,
    cagir(req) { return JSON.parse(JSON.stringify(ctx.kariyerDna_(req))); },
    ileriSar(ms) { saat += ms; },
    tablo(ad) { const ss = tablolar[props.DNA_SHEET_ID]; const sh = ss && ss.getSheetByName(ad); return sh ? sh.data : null; }
  };
}

module.exports = { olustur, GAS_DIR };
