# DOĞUŞ EXPERIENCE · KARİYER DNA'N

RE/MAX Doğuş'un dijital iş ortaklığı ve kariyer keşif deneyimi. Bu klasör (`_belgeler`) GitHub Pages'te yayınlanmaz.

- Deneyim: `https://dogusremax.github.io/kariyer/kariyer-dna/`
- Yönetim paneli: `https://dogusremax.github.io/kariyer/kariyer-dna/panel/`
- Kampanya bağlantısı örneği: `.../kariyer-dna/?utm_source=instagram&utm_medium=social&utm_campaign=dna`

## 1. Mimari ve teknoloji seçimi

| Katman | Teknoloji | Neden |
|---|---|---|
| Ön yüz | Statik HTML/CSS/JS (çerçevesiz), GitHub Pages, `kariyer` reposu | Ofisin mevcut kariyer sitesiyle aynı yer ve yayın hattı. Derleme adımı yok, ilk açılış hafif (~60 KB JS/CSS + 40 KB font). |
| Sunucu | Google Apps Script, `apps-script` reposu → `projects/danisman-takip` | Mevcut web uygulaması (aynı `/exec` adresi) ve otomatik dağıtım hattı. Yeni servis, ek ücret veya yeni anahtar gerektirmez. |
| Veri tabanı | **Ayrı** Google tablosu: "DOĞUŞ EXPERIENCE · Kariyer DNA Veritabanı" | Danışman Takip tablosuna dokunulmaz. İlk istekte kendiliğinden oluşur, kimliği Script Properties → `DNA_SHEET_ID`. Ofisin zaten kullandığı ve yedeklediği Google altyapısı. |
| Puanlama | `dna-motor.js` (tek dosya, iki kopya) | Tarayıcıda anında sonuç; sunucu aynı motorla **yeniden hesaplar**, kaydedilen sonuç her zaman sunucununkidir. Kopyaların aynılığı testte kontrol edilir. |

Supabase/Vercel değerlendirildi; bu hacimde (pilot: 100 ziyaretçi, yıl: binler) gerek görülmedi. İleride hacim on binlere çıkarsa veri katmanı (`dnaOku_ / dnaEkle_ / dnaGuncelle_`) tek yerde olduğu için Postgres'e taşımak kolaydır.

**Genişletilebilirlik:** Tüm uçlar `dna.*` önekiyle ayrı dosyada (`KariyerDna.js`); yeni bir deneyim (yarışma, başka test) aynı kalıpla `experience-adi/` klasörü + ayrı önek olarak eklenir. Tasarım sistemi `app.css` içindeki değişkenlerdedir.

**Görsel yön (Umut Bey seçimi, 15 Ara 2026): "Poster / Wrapped".** Siyah zemin (#0A0A0B), hareketli neon ışık lekeleri (pembe #FF4D8D, amber #FFB13D, mor #5B5BFF, mercan #FF7A59; yalnız transform animasyonu, `prefers-reduced-motion` açıkken durur), dev rakamlar (başlıklar Archivo Black, metin Archivo; Umut Bey seçimi), beyaz hap butonlar. Sonuç ekranında ana leke kullanıcının karakter rengine döner. Uzun metinli ekranlarda (form, ofis, ekip, ortaklık) lekeler sakinleşir (`body.sakin`).

### Dosyalar

```
kariyer/kariyer-dna/
  index.html, app.css, app.js     Deneyim (ekranlar hash ile: #alan, #bilgi, #soru-N, #sonuc, #marka, #ofis, #ortaklik, #ekip, #form, #tesekkur, #izinler)
  dna-motor.js                    Sorular, karakterler, sonuç metinleri, puanlama (sunucuyla ortak)
  paylas.js                       1080×1920 paylaşım kartı (canvas)
  ayar.js                         API adresi, KVKK metin sürümü, iletişim e-postası
  kvkk.html                       Aydınlatma metni + rıza metinleri (TASLAK)
  panel/                          Yönetim paneli
  font/                           Archivo + Archivo Black (ikisi de SIL OFL), kendi sunucumuzdan (Google Fonts'a istek yok)
  og.png                          Sosyal paylaşım önizleme görseli 1200×630
  _test/                          Testler (yayınlanmaz)
apps-script/projects/danisman-takip/
  KariyerDna.js                   Uç noktalar, kimlik doğrulama, panel raporları, saklama süresi
  KariyerDnaMotor.js              dna-motor.js'in birebir kopyası
  Kod.js                          doPost'a tek satır yönlendirme: action "dna.*" → kariyerDna_
```

## 2. Puanlama ve denge raporu

Tablolar talimattaki gibi, **değiştirilmeden** kodlandı (testte metinle birebir karşılaştırılır).

Analiz (her iki test):

| | GR | İM | SA | ST | FK |
|---|---|---|---|---|---|
| Girişimci: birincil olduğu cevap sayısı (48'de) | 11 | 12 | 11 | 12 | **2** |
| Girişimci: alınabilecek en yüksek puan | 23 | 24 | 23 | 23 | **14** |
| Profesyonel: birincil olduğu cevap sayısı | 11 | 12 | 12 | 12 | **1** |
| Profesyonel: alınabilecek en yüksek puan | 23 | 24 | 24 | 24 | **13** |

Ham puanla rastgele cevaplarda Fırsat Kaşifi birincil çıkma oranı: Girişimci %0,6, Profesyonel %0,2. Tamamen "fırsat" yönünde cevap veren biri bile Profesyonel testte yalnız %20 ihtimalle Fırsat Kaşifi çıkıyordu.

**Karar (Umut Bey, 14 Ara 2026):** tablo aynı kalır, puan **oransal** hesaplanır: her karakterin ham puanı, o testte alabileceği en yüksek puana bölünür. Sonuç: o yönde cevap veren kişide her karakter %87–98 doğru çıkıyor; rastgele cevaplarda her karakter %12–26 aralığında. Ham puan da kaydedilir ve panelde gösterilir. Eski davranış gerekirse `PUANLAMA_MODU = "ham"`.

Eşitlik: 1) birincil eşleşme sayısı, 2) ham puan; hâlâ eşitse **dengeli sonuç** (eşit karakterler birlikte gösterilir, sabit sıra avantajı yok). Rastgele karakter atanmaz.

## 3. Veri modeli (Google tablosu sekmeleri)

| Sekme | Amaç | Kişisel veri |
|---|---|---|
| Oturumlar | Test oturumu: alan, akış, kanal/kaynak/kampanya, cevaplar (A-D), ham ve yüzde puanlar, birincil/ikincil, motor sürümü, süre, cihaz türü | Yok |
| Olaylar | Analitik olaylar (açılış, başlatma, soru, bitirme, sonuç, paylaşım, marka, iş ortaklığı, form, görüşme talebi) | Yok (rastgele ziyaret kimliği) |
| Kampanyalar | İlk kez görülen utm kaynakları | Yok |
| Adaylar | İletişim talebi bırakanlar: ad, telefon, e-posta, ilgi, görüşme tercihi, akış, karakterler, izin özeti, durum, son görüşme, sonraki takip, son not | **Var** (cevaplar burada değil, oturum kimliğiyle bağlı) |
| Izinler | Her izin kararı ayrı satır: amaç (iletisim_talebi / aday_havuzu / pazarlama), karar (Verdi / Vermedi / Geri aldı / Silindi), metin sürümü, tarih, kanal | Aday kimliği |
| Notlar | Yönetici notları | Olabilir |
| DurumGecmisi | Her durum değişikliği: eski, yeni, kim, ne zaman | Aday kimliği |
| Yoneticiler | Kullanıcı adı, PBKDF2-SHA256 parola özeti + tuz + tekrar sayısı | Parola saklanmaz |
| Denetim | Giriş, hatalı giriş, aday görüntüleme, CSV indirme, silme | Kullanıcı adı |
| Ayarlar | Pilot hedefleri | Yok |

**Göç ve geri dönüş planı:** Değişiklik yeni bir tablo ve yeni sekmeler oluşturur; mevcut tablolara yazmaz. `Kod.js`'teki değişiklik tek satırlık yönlendirmedir. Geri almak için o satır ve iki yeni dosya silinir; veri tablosu Drive'da kalır. Sekme şeması değişirse yeni sütun **sona** eklenmelidir (okuma başlık sırasına göre yapılır).

**Yedekleme:** Tablo Google Drive'da sürüm geçmişiyle tutulur. Önerilen: ayda bir Dosya → Kopya oluştur, ya da mevcut yedekleme düzeni varsa bu tabloyu da eklemek.

## 4. Uç noktalar (POST, `text/plain` JSON gövde)

Açık: `dna.durum`, `dna.olaylar`, `dna.sonuc`, `dna.iletisim`, `dna.izinGuncelle`, `dna.kurulumKodu`, `dna.kurulum`, `dna.giris`.
Yetkili (token): `dna.cikis`, `dna.panel`, `dna.adaylar`, `dna.aday`, `dna.adayGuncelle`, `dna.csv`, `dna.adaySil`, `dna.yoneticiler`, `dna.yoneticiEkle`, `dna.parolaDegistir`, `dna.hedefKaydet`.

## 5. Güvenlik

- Puanlama sunucuda; akış istemciden alınmaz, seçilen alandan türetilir. Gönderilen "puan/birincil" alanları yok sayılır.
- Yönetici parolası PBKDF2-HMAC-SHA256 (3000 tekrar, 16 bayt tuz), sabit süreli karşılaştırma. En az 10 karakter, harf+rakam.
- İlk yönetici yalnızca ofis bildirim e-postasına giden 8 haneli, 15 dakikalık kodla oluşturulabilir; yönetici varsa kurulum kapanır.
- Oturum: 48 karakter rastgele token, sunucuda yalnız özeti tutulur; 2 saat hareketsizlikte, en geç 12 saatte biter; tarayıcıda yalnız o sekmede (sessionStorage).
- Hatalı giriş: kullanıcı başına 5 denemede 15 dk kilit; genel 10 dakikada 60 hatalı denemede geçici kısıt.
- Hız sınırı: ziyaret ve genel sayaçlar (Apps Script istemci IP'si göremediği için IP tabanlı sınır yok).
- Bot: gizli tuzak alanı, formun 1,5 sn'den hızlı gönderimi reddi, aynı isteğin tekrarına aynı cevap (çift kayıt yok), aynı telefon tek kayıt.
- XSS: tüm dinamik metin kaçışlı; sıkı Content-Security-Policy (satır içi script yok). CSRF: çerez kullanılmaz, token gövdede.
- Tablo ve CSV formül enjeksiyonuna karşı `=`, `+`, `-`, `@` ile başlayan değerler metin olarak yazılır.
- Loglara kişisel veri yazılmaz (yalnız işlem adı ve kısa hata). Bildirim e-postasında telefon yok, panel bağlantısı var.
- CSV yalnız aday havuzu izni olan, silinmemiş kayıtları içerir; her indirme denetim kaydına yazılır.

## 6. KVKK ve izinler

- Test sonucu için hiçbir kişisel bilgi istenmez. Form tamamen isteğe bağlıdır.
- Üç ayrı onay, hiçbiri önceden işaretli değil: iletişim talebi (formu göndermek için gerekli), aday havuzu (isteğe bağlı açık rıza), duyurular (isteğe bağlı).
- Aday havuzu izni vermeyen kişi panelde "Yalnız talep" olarak görünür, CSV'ye girmez ve 90 gün sonra (süreçte değilse) kişisel alanları otomatik silinir. Aday havuzu kayıtları en fazla 2 yıl. Temizlik, panel her açıldığında günde en fazla bir kez çalışır (`dnaSaklamaTemizle`; istenirse günlük tetikleyici kurulabilir).
- Kişi, formu gönderdiği cihazdan "İzinlerimi yönet" ile izinlerini geri alabilir veya kaydını sildirebilir; yönetici de panelden silebilir. Silmede kişisel alanlar ve notlar silinir, anonim istatistik kalır.
- **`kvkk.html` taslaktır.** Yayından önce KVKK konusunda yetkin bir hukukçu kontrol etmelidir. Özellikle: yurt dışına aktarım dayanağı (Google sunucuları), saklama süreleri, 6563 sayılı Kanun kapsamındaki ticari ileti onayı ve İYS kaydı, VERBİS yükümlülüğü.

## 7. Analitik

UTM: `utm_source` → kanal (instagram, whatsapp, linkedin, facebook, qr, paylasim, dogrudan, diger), `utm_medium`, `utm_campaign`. Sonuç paylaşımları `?k=<karakter>&utm_source=paylasim` ile gelir ve arkadaşına "Arkadaşın X çıktı" daveti gösterir.
Olaylar kuyrukta toplanıp toplu gönderilir; bağlantı yoksa cihazda bekler, sayfa kapanırken `sendBeacon` ile gider. Cevaplar pazarlama platformlarına gönderilmez; üçüncü taraf analitik/piksel yok.

Panel: 12 gösterge, dönüşüm hunisi ve 6 oran, karakter dağılımı (akışa göre), pilot hedef karşılaştırması (hedefler panelden değişir), kanal kırılımı, marka ekranı seçimleri, günlük/haftalık/aylık rapor; tarih, test türü ve kanal filtreleri.

## 8. Yayına alma adımları

1. **Hukuk kontrolü:** `kvkk.html` ve formdaki üç onay metni. Onaydan sonra `ayar.js` ve `KariyerDna.js` içindeki metin sürümü (`kvkk-taslak-2026-12-14`) yeni sürümle değiştirilir, `kvkk.html`'deki taslak uyarısı kaldırılır.
2. **İletişim e-postası teyidi:** `ayar.js` → `ILETISIM` ve `kvkk.html` şu an `info@remaxdogus.com.tr`.
3. **Sunucu:** `apps-script` PR'ı birleştirilince deploy iş akışı Danışman Takip projesini otomatik günceller (aynı `/exec` adresi). Ek izin gerekmez (Tablolar, Önbellek, Kilit, Mail zaten kullanılıyor).
4. **Ön yüz:** `kariyer` PR'ı birleştirilince GitHub Pages yayınlar.
5. **İlk yönetici:** `/kariyer-dna/panel/` → "Kurulum kodu gönder" → dogusremax@gmail.com'a gelen kod ile kullanıcı adı ve parola belirlenir.
6. **Duman testi:** bir test çöz, form gönder (kendi numaranla), panelde gör, sonra panelden "Kişisel verileri sil".

Sıra önemli: sunucu önce, ön yüz sonra (ön yüz yeni uçları çağırır).

## 9. Testler

```
cd kariyer
node --test kariyer-dna/_test/sunucu.test.js   # motor + sunucu (26 test)
node --test kariyer-dna/_test/e2e.test.js      # Playwright uçtan uca (8 test, 7 cihaz boyutu)
```
`apps-script` reposu `kariyer`'in yanında olmalı ya da `DNA_GAS_DIR` verilmelidir. E2E testleri gerçek tarayıcıda gerçek kodu, sunucu tarafında gerçek `KariyerDna.js`'i bellek içi Google taklidiyle çalıştırır; gerçek tabloya veya internete istek atmaz.

Sınırlar: Taklit, Apps Script'in yanıt süresini (~1-3 sn) ve kota davranışını yansıtmaz. Gerçek iPhone/Android cihazda Instagram ve WhatsApp uygulama içi tarayıcılarında paylaşım düğmesi elle denenmelidir.

## 10. Eksik / bekleyen

- Hukukçu onayı (KVKK, ticari ileti/İYS).
- İletişim e-postası teyidi.
- Gerçek cihazda (Instagram/WhatsApp uygulama içi tarayıcı) paylaşım ve kaydetme denemesi.
- Gelişmiş bot koruması istenirse Cloudflare Turnstile (ücretsiz, site/gizli anahtar gerekir).
- Ofis ve ekip ekranlarında gerçek fotoğraf yok (stok fotoğraf kullanılmadı); Umut Bey ofis/ekip fotoğrafı verirse eklenir.
- Özel alan adı (ör. `kariyerdna.remaxdogus.com.tr`) istenirse DNS ve Pages ayarı.
