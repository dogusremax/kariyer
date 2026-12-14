/* =====================================================================
 *  KARİYER DNA'N — İçerik ve puanlama motoru (DOĞUŞ EXPERIENCE)
 *  Bu dosyanın AYNISI iki yerde çalışır:
 *    1) Tarayıcı:   kariyer/kariyer-dna/dna-motor.js   (anında sonuç gösterimi)
 *    2) Sunucu:     apps-script/projects/danisman-takip/KariyerDnaMotor.js (kayıt edilen sonuç)
 *  Sunucu sonucu her zaman YENİDEN hesaplar; tarayıcının gönderdiği puana güvenilmez.
 *  İki kopyanın birebir aynı olduğu testlerde (kariyer-dna/_test) kontrol edilir.
 *
 *  Puanlama (Umut Bey'in tablosu, değiştirilmeden):
 *    - Seçilen cevabın birincil karakteri 2, ikincil karakteri 1 puan alır.
 *    - "oransal" mod (14 Ara 2026, Umut Bey onayı): her karakterin ham puanı, o testte
 *      alabileceği en yüksek puana bölünür. Tabloda Fırsat Kaşifi yalnız 1-2 cevapta
 *      birincil olduğundan ham puanla neredeyse hiç birincil çıkamıyordu.
 *    - Eşitlikte: 1) birincil eşleşme sayısı, 2) ham puan; yine eşitse "dengeli sonuç".
 * ===================================================================== */
var KariyerDNA = (function () {
  "use strict";

  var SURUM = "kdna-1.0";
  var PUANLAMA_MODU = "oransal"; // "oransal" | "ham"
  var KODLAR = ["GR", "IM", "SA", "ST", "FK"];

  var KARAKTERLER = {
    GR: {
      ad: "Girişimci Ruh", kisa: "GR", renk: "#2F80ED",
      ozellikler: ["Bağımsızlık", "Cesaret", "Harekete geçme", "Risk alma isteği", "Kendi kararlarını verme", "Yeni işler başlatma"],
      aciklama: "Sen beklemeyi değil, harekete geçmeyi seviyorsun. Kendi kararlarını verebildiğin, sınırlarını kendin belirlediğin ve emeğinin karşılığını doğrudan görebildiğin çalışma modelleri seni motive ediyor.",
      kisaAciklama: "Beklemez, harekete geçer. Kendi kararlarını vermeyi sever.",
      ikincilKatki: "cesaretin ve harekete geçme isteğin"
    },
    IM: {
      ad: "İlişki Mimarı", kisa: "İM", renk: "#67B7FF",
      ozellikler: ["İletişim", "Empati", "Güven oluşturma", "İnsan ilişkileri", "Network", "İş birliği"],
      aciklama: "Senin gücün insanlarla kurduğun bağlarda. İnsanları anlamak, güven oluşturmak ve uzun vadeli ilişkiler geliştirmek senin için önemli. Başarının yalnızca sonuçtan değil, kurduğun ilişkilerden de geldiğine inanıyorsun.",
      kisaAciklama: "Gücü insanlarla kurduğu güven bağlarında.",
      ikincilKatki: "insanlarla kurduğun güven bağı"
    },
    SA: {
      ad: "Sonuç Avcısı", kisa: "SA", renk: "#4FD1C5",
      ozellikler: ["Hedef odaklılık", "Performans", "Rekabet", "Disiplin", "Sonuç alma", "Başarı motivasyonu"],
      aciklama: "Sen hedefini gördüğünde ona ulaşmak için çalışırsın. Başarıyı ölçmeyi, ilerlemeyi görmeyi ve kendini geliştirmeyi seviyorsun. Senin için önemli olan yalnızca başlamak değil, sonucu almaktır.",
      kisaAciklama: "Hedefini görür, sonuca kadar gider.",
      ikincilKatki: "hedef disiplinin ve sonuç alma isteğin"
    },
    ST: {
      ad: "Stratejist", kisa: "ST", renk: "#A78BFA",
      ozellikler: ["Analiz", "Planlama", "Sistem", "Mantık", "Uzun vadeli düşünme", "Kontrollü karar alma"],
      aciklama: "Sen önce anlamak, sonra harekete geçmek istersin. Plan, bilgi ve doğru strateji senin için önemlidir. Rastgele hareket etmek yerine sağlam bir yapı kurmayı tercih ediyorsun.",
      kisaAciklama: "Önce anlar, sonra sağlam bir planla ilerler.",
      ikincilKatki: "planlı ve analitik bakışın"
    },
    FK: {
      ad: "Fırsat Kaşifi", kisa: "FK", renk: "#F2C94C",
      ozellikler: ["Merak", "Keşif", "Yenilik", "Öğrenme", "Değişime açıklık", "Yeni bağlantılar ve fırsatlar"],
      aciklama: "Sen yeni şeyler keşfetmekten ve farklı ihtimalleri değerlendirmekten hoşlanıyorsun. Değişim seni korkutmaktan çok heyecanlandırıyor. Yeni alanları öğrenmek ve fırsatları fark etmek seni harekete geçiriyor.",
      kisaAciklama: "Merakla keşfeder, fırsatı herkesten önce fark eder.",
      ikincilKatki: "merakın ve fırsatları fark etme becerin"
    }
  };

  /* Akışa göre sonuç metinleri (ayrı sonuç açıklamaları). Kesin hüküm yok, "olabilir" dili. */
  var SONUC_METNI = {
    girisimci: {
      GR: {
        guclu: ["İnisiyatif alma", "Belirsizlikte hızlı karar", "Kendi hedefini koyabilme"],
        motivasyon: "Kendi kararlarını verebildiğin ve emeğinin karşılığını doğrudan görebildiğin ortamlar sana enerji veriyor olabilir.",
        yaklasim: "Fırsatı gördüğünde uzun süre beklemeden ilk adımı atmayı tercih ediyorsun.",
        gelisim: "Hızlı başlamanın yanında takip ve süreklilik düzeni kurmak, enerjini daha kalıcı sonuçlara dönüştürebilir.",
        model: "Gelirin ve gelişiminin büyük ölçüde senin performansına bağlı olduğu, bağımsız ama destekli çalışma modelleri sana uygun olabilir."
      },
      IM: {
        guclu: ["Güven kurma", "Dinleme ve empati", "Uzun vadeli ilişki geliştirme"],
        motivasyon: "İnsanlarla anlamlı bağlar kurduğun, birlikte üretebildiğin ve sözüne güvenildiği ortamlar seni motive ediyor olabilir.",
        yaklasim: "Bir işe önce insanları anlayarak ve güven oluşturarak yaklaşıyorsun.",
        gelisim: "İlişkilerini net hedeflere ve düzenli takip adımlarına bağlamak, kurduğun güvenin sonuca dönüşmesini hızlandırabilir.",
        model: "İnsanlarla birebir temasın merkezde olduğu, güçlü bir ekip kültürü içinde kendi çevreni büyütebildiğin modeller sana enerji verebilir."
      },
      SA: {
        guclu: ["Hedef odaklılık", "Disiplinli çalışma", "Sonuca kadar gitme"],
        motivasyon: "İlerlemeni ölçebildiğin, başarının görünür olduğu ve emeğinle yükselebildiğin ortamlar sana enerji veriyor olabilir.",
        yaklasim: "Hedefi netleştirir, adımlarını planlar ve sonucu alana kadar takip edersin.",
        gelisim: "Sonuca odaklanırken ilişkilere ve dinlemeye de zaman ayırmak, başarını daha sürdürülebilir kılabilir.",
        model: "Net hedeflerin, ölçülebilir sonuçların ve performansla büyüyen kazancın olduğu çalışma modelleri sana uygun olabilir."
      },
      ST: {
        guclu: ["Analitik düşünme", "Planlama", "Sistem kurma"],
        motivasyon: "Bilgiye dayalı karar verebildiğin, işleyen bir sistemin ve öğrenme imkânının olduğu ortamlar seni motive ediyor olabilir.",
        yaklasim: "Önce durumu anlamaya, riskleri görmeye ve sağlam bir plan kurmaya öncelik veriyorsun.",
        gelisim: "Analizi bir noktada bırakıp harekete geçmek, planlarının gerçek hayatta sınanmasını sağlayabilir.",
        model: "Eğitim, altyapı ve net süreçlerle desteklenen, kendi uzmanlığını derinleştirebileceğin çalışma modelleri sana uygun olabilir."
      },
      FK: {
        guclu: ["Merak ve öğrenme hızı", "Değişime uyum", "Fırsatı erken fark etme"],
        motivasyon: "Her gün yeni bir şey öğrenebildiğin, farklı insanlarla tanışabildiğin ve rutine sıkışmadığın ortamlar sana enerji veriyor olabilir.",
        yaklasim: "Yeni ihtimallere açık davranır, farklı yolları denemekten çekinmezsin.",
        gelisim: "Keşfettiğin fırsatları seçip birkaçına odaklanmak, merakını somut sonuçlara dönüştürebilir.",
        model: "Çeşitliliğin bol olduğu, öğrenmenin sürdüğü ve yeni bağlantılar kurabildiğin esnek çalışma modelleri sana uygun olabilir."
      }
    },
    profesyonel: {
      GR: {
        guclu: ["Fırsatı hızlı yakalama", "Kendi işini sahiplenme", "Cesur iş geliştirme"],
        motivasyon: "Portföyünü ve kazancını kendi performansınla büyütebildiğin, kararlarında alan tanınan bir yapı sana enerji veriyor olabilir.",
        yaklasim: "Sahada hızlı hareket eder, fırsatı kaçırmadan ilk teması kurmayı seversin.",
        gelisim: "Hızını düzenli bir portföy takibi ve raporlama alışkanlığıyla desteklemek, işlem sayını daha öngörülebilir hâle getirebilir.",
        model: "Kendi gayrimenkul işini bir marka ve sistem desteğiyle bağımsız biçimde büyütebildiğin bir iş ortaklığı modeli sana uygun olabilir."
      },
      IM: {
        guclu: ["Mülk sahibiyle güven kurma", "Müşteri sadakati", "Referans ağı"],
        motivasyon: "Müşterilerinin önemli kararlarında yanlarında olabildiğin ve ilişkilerinin değer gördüğü bir ortam seni motive ediyor olabilir.",
        yaklasim: "Portföy ve satış süreçlerine önce güven ilişkisi kurarak yaklaşıyorsun.",
        gelisim: "Güçlü ilişkilerini düzenli bir arama ve takip planıyla desteklemek, referanslarını daha fazla işleme dönüştürebilir.",
        model: "Bölgende uzun vadeli müşteri ağı kurabildiğin, ekip içinde iş birliğinin teşvik edildiği bir çalışma modeli sana uygun olabilir."
      },
      SA: {
        guclu: ["Kapanış disiplini", "Aktivite ve işlem hedefleri", "Süreç takibi"],
        motivasyon: "Hedeflerinin net, performansının görünür olduğu ve başarının ölçüldüğü bir yapı sana enerji veriyor olabilir.",
        yaklasim: "Portföyü işlem potansiyeline göre değerlendirir, karar sürecini sonuca kadar yönetirsin.",
        gelisim: "Sonuç odağını kişisel marka ve uzun vadeli ilişkilerle dengelemek, işlem hacmini daha istikrarlı kılabilir.",
        model: "Performans takibinin, hedef sistemlerinin ve başarıya göre büyüyen kazancın olduğu bir iş ortaklığı modeli sana uygun olabilir."
      },
      ST: {
        guclu: ["Bölge ve piyasa analizi", "Doğru fiyatlama", "Planlı çalışma"],
        motivasyon: "Veriye dayalı çalışabildiğin, uzmanlığını derinleştirebildiğin ve sistemin işlediği bir ortam seni motive ediyor olabilir.",
        yaklasim: "Portföy ve müşteri kararlarına piyasa verileri, fiyat ve rekabet analiziyle yaklaşıyorsun.",
        gelisim: "Analizini sahada daha görünür kılmak, örneğin kişisel marka ve sosyal medya ile uzmanlığını anlatmak, sana yeni müşteriler getirebilir.",
        model: "Eğitim, altyapı ve profesyonel destek sunan, bölge uzmanlığını öne çıkarabileceğin bir çalışma modeli sana uygun olabilir."
      },
      FK: {
        guclu: ["Yeni fırsatları keşfetme", "Piyasa değişimine hızlı uyum", "Yeni bağlantılar kurma"],
        motivasyon: "Farklı portföy türlerini, yeni bölgeleri ve yeni çalışma yöntemlerini deneyebildiğin bir ortam sana enerji veriyor olabilir.",
        yaklasim: "Piyasadaki değişimleri erken fark eder, yeni fırsatları denemekten çekinmezsin.",
        gelisim: "Keşfettiğin fırsatları belirli bir bölge veya uzmanlık alanında derinleştirmek, tanınırlığını artırabilir.",
        model: "Yeni pazarlara, iş birliklerine ve öğrenmeye açık, esnek bir iş ortaklığı modeli sana uygun olabilir."
      }
    }
  };

  var TESTLER = {
    girisimci: {
      ad: "GİRİŞİMCİ DNA",
      aciklama: "Kariyerinde seni neyin harekete geçirdiğini keşfet. Çalışma karakterini ve potansiyelini tanı.",
      sorular: [
        { s: "Karşına daha önce denemediğin bir fırsat çıktığında ilk tepkin ne olur?", c: ["Fazla beklemeden harekete geçerim.", "Önce insanlarla konuşur, bağlantılar kurarım.", "Önce araştırır ve detayları incelerim.", "Riskleri değerlendirir, stratejimi belirlerim."] },
        { s: "İş hayatında seni en çok ne motive eder?", c: ["Kendi kazancımı kendim belirleyebilmek.", "İnsanlarla güçlü ilişkiler kurmak.", "Hedefleri aşmak ve başarılı olmak.", "Yeni şeyler keşfetmek ve öğrenmek."] },
        { s: "Yeni bir işe başlarken senin için en önemli şey nedir?", c: ["Özgürlük ve kendi kararlarımı verebilmek.", "Güvenilir insanlar ve iyi bir ekip.", "Net hedefler ve ölçülebilir sonuçlar.", "Sağlam bir plan ve işleyen bir sistem."] },
        { s: "Beklenmedik bir sorunla karşılaştığında nasıl davranırsın?", c: ["Hemen çözüm üretmeye çalışırım.", "İnsanlarla iletişim kurarak çözüm ararım.", "Mücadele eder, sonuç alana kadar bırakmam.", "Sorunun kaynağını analiz ederim."] },
        { s: "Daha önce tanımadığın biriyle aynı ortamdasın. Nasıl davranırsın?", c: ["İlk adımı ben atarım.", "Önce onu tanımaya çalışırım.", "Konuya doğrudan girerim.", "Önce ortamı gözlemlerim."] },
        { s: "Bir insanı bir fikre ikna etmen gerektiğinde en çok neye güvenirsin?", c: ["Cesaretime ve net konuşmama.", "Güven oluşturmama ve iletişimime.", "Sonucu ve sağlayacağı faydayı göstermeme.", "Bilgiye ve mantıklı açıklamalara."] },
        { s: "Bir müşteri karar vermekte zorlanıyorsa ne yaparsın?", c: ["Yeni bir fırsat göstererek heyecan yaratırım.", "Önce gerçek ihtiyacını anlamaya çalışırım.", "Karar sürecini yönetirim.", "Alternatifleri karşılaştırıp değerlendirmesine yardımcı olurum."] },
        { s: "Sence iyi bir satış insanını diğerlerinden ayıran en önemli özellik nedir?", c: ["Cesaret ve girişkenlik.", "Empati ve güven oluşturmak.", "Sonuç disiplini ve kararlılık.", "Analiz ve strateji geliştirmek."] },
        { s: "Gelirini kendi performansınla belirleyebileceğin bir çalışma modeli sunulsa ne düşünürsün?", c: ["Tam da aradığım çalışma modeli.", "Önce insanları ve çalışma ortamını tanımak isterim.", "Hedefimi belirler ve işe başlarım.", "Önce iş modelini ve sistemin nasıl çalıştığını incelerim."] },
        { s: "Başarıya ulaşmak için hangisini yapmaya daha yatkınsın?", c: ["Konfor alanımdan çıkarım.", "Yeni insanlarla tanışır, çevremi genişletirim.", "Disiplinli ve istikrarlı çalışırım.", "Öğrenir ve kendimi geliştiririm."] },
        { s: "Bir yıl sonra kendini nerede görmek istersin?", c: ["Kendi işini yöneten biri olarak.", "Güçlü bir çevreye ve müşteri ağına sahip olarak.", "Başarısıyla öne çıkan biri olarak.", "Alanında uzmanlaşmış biri olarak."] },
        { s: "Yeni bir kariyer fırsatında seni en çok ne etkiler?", c: ["Özgürlük ve kazanç potansiyeli.", "İnsanlar ve kurum kültürü.", "Başarı ve yükselme imkânı.", "Eğitim, altyapı ve güçlü bir sistem."] }
      ],
      // [birincil, ikincil] — Umut Bey'in tablosu, birebir
      tablo: [
        [["GR", "SA"], ["IM", "FK"], ["ST", "SA"], ["ST", "GR"]],
        [["GR", "SA"], ["IM", "FK"], ["SA", "GR"], ["FK", "ST"]],
        [["GR", "FK"], ["IM", "GR"], ["SA", "ST"], ["ST", "SA"]],
        [["GR", "SA"], ["IM", "FK"], ["SA", "GR"], ["ST", "FK"]],
        [["GR", "IM"], ["IM", "ST"], ["SA", "GR"], ["ST", "FK"]],
        [["GR", "SA"], ["IM", "GR"], ["SA", "ST"], ["ST", "FK"]],
        [["FK", "GR"], ["IM", "ST"], ["SA", "IM"], ["ST", "FK"]],
        [["GR", "FK"], ["IM", "GR"], ["SA", "ST"], ["ST", "SA"]],
        [["GR", "FK"], ["IM", "ST"], ["SA", "GR"], ["ST", "SA"]],
        [["GR", "FK"], ["IM", "FK"], ["SA", "ST"], ["ST", "FK"]],
        [["GR", "SA"], ["IM", "FK"], ["SA", "GR"], ["ST", "IM"]],
        [["GR", "FK"], ["IM", "FK"], ["SA", "GR"], ["ST", "IM"]]
      ]
    },
    profesyonel: {
      ad: "PROFESYONEL DNA",
      aciklama: "Gayrimenkul sektöründeki çalışma karakterini keşfet. Güçlü yönlerini, motivasyonunu ve iş geliştirme yaklaşımını gör.",
      sorular: [
        { s: "Yeni portföy fırsatlarını nasıl değerlendirirsin?", c: ["Hızlı hareket eder, fırsatı kaçırmamaya çalışırım.", "Önce mülk sahibiyle güven ilişkisi kurarım.", "Portföyün işlem potansiyelini ve sonuç ihtimalini değerlendiririm.", "Bölgeyi, fiyatı ve rekabeti analiz ederim."] },
        { s: "Gayrimenkul sektöründe seni en çok motive eden şey nedir?", c: ["Kendi işimi büyütmek ve kazancımı belirlemek.", "İnsanların önemli kararlarında yanlarında olmak.", "İşlem kapatmak ve hedeflerimi aşmak.", "Uzmanlaşmak ve doğru strateji geliştirmek."] },
        { s: "Bir bölgede güçlü bir gayrimenkul danışmanı olmak için neye öncelik verirsin?", c: ["Fırsatları hızlı yakalamaya.", "Bölge sakinleriyle ve müşterilerle ilişki kurmaya.", "Düzenli portföy ve işlem hedefleri oluşturmaya.", "Bölge verilerini, fiyatları ve piyasa hareketlerini analiz etmeye."] },
        { s: "Bir portföy sahibiyle yetki sözleşmesi konusunda zorlandığında nasıl davranırsın?", c: ["Kararlı davranır ve süreci ilerletirim.", "Önce endişelerini dinler, güven oluşturmaya çalışırım.", "Hizmetimin değerini ve sağlayacağım sonucu anlatırım.", "Piyasa verileri ve çalışma planıyla yaklaşırım."] },
        { s: "Müşteri ilişkilerinde seni en iyi anlatan yaklaşım hangisi?", c: ["İlk teması kurmakta ve harekete geçmekte iyiyim.", "Uzun vadeli güven ilişkileri kurarım.", "Süreci yönetir ve sonuç almaya odaklanırım.", "İhtiyaçları analiz eder, doğru çözümü sunarım."] },
        { s: "Bir gayrimenkul satışını başarıyla sonuçlandırmak için en önemli unsur sence nedir?", c: ["Cesaret ve girişkenlik.", "Müşteri güveni ve doğru iletişim.", "Takip, disiplin ve kapanış becerisi.", "Doğru fiyatlama ve strateji."] },
        { s: "Müşterin satın alma konusunda kararsız kaldığında ne yaparsın?", c: ["Yeni fırsatları gösteririm.", "Gerçek ihtiyacını ve çekincelerini anlamaya çalışırım.", "Karar sürecini takip eder ve ilerletirim.", "Alternatifleri ve piyasa koşullarını karşılaştırırım."] },
        { s: "Sence başarılı bir gayrimenkul danışmanının en önemli gücü nedir?", c: ["Girişimci ve cesur olması.", "İnsanlarla güçlü ilişkiler kurması.", "Düzenli işlem üretmesi ve hedeflerini gerçekleştirmesi.", "Bölgesini ve piyasayı iyi analiz etmesi."] },
        { s: "Kendi işini yönetebildiğin, gelirini performansına göre belirleyebildiğin bir gayrimenkul çalışma modeli sana nasıl geliyor?", c: ["Tam olarak istediğim model.", "Önce ekibi ve çalışma ortamını tanımak isterim.", "Hedeflerimi belirler ve hızlıca başlamak isterim.", "Sistemi ve işleyişi detaylı incelemek isterim."] },
        { s: "Gayrimenkul sektöründe gelişmek için hangisine daha fazla önem verirsin?", c: ["Yeni fırsatları denemeye.", "Çevremi ve müşteri ilişkilerimi geliştirmeye.", "Günlük aktivite ve işlem disiplinine.", "Eğitim, analiz ve uzmanlaşmaya."] },
        { s: "Bir yıl sonra gayrimenkul kariyerinde nerede olmak istersin?", c: ["Kendi işini büyüten bağımsız bir profesyonel olarak.", "Güçlü müşteri ağına ve çevreye sahip olarak.", "İşlem ve ciro hedeflerini aşmış olarak.", "Bölgesinde tanınan bir uzman olarak."] },
        { s: "Yeni bir ofis veya iş ortaklığı modeli seçerken senin için en önemli unsur nedir?", c: ["Özgürlük ve kazanç potansiyeli.", "Ekip, kültür ve insan ilişkileri.", "Performans, başarı ve gelişim fırsatı.", "Eğitim, altyapı, sistem ve profesyonel destek."] }
      ],
      tablo: [
        [["GR", "FK"], ["IM", "GR"], ["SA", "ST"], ["ST", "SA"]],
        [["GR", "SA"], ["IM", "FK"], ["SA", "GR"], ["ST", "FK"]],
        [["GR", "FK"], ["IM", "FK"], ["SA", "ST"], ["ST", "SA"]],
        [["GR", "SA"], ["IM", "FK"], ["SA", "GR"], ["ST", "IM"]],
        [["GR", "FK"], ["IM", "GR"], ["SA", "ST"], ["ST", "IM"]],
        [["GR", "SA"], ["IM", "GR"], ["SA", "ST"], ["ST", "FK"]],
        [["FK", "GR"], ["IM", "ST"], ["SA", "IM"], ["ST", "FK"]],
        [["GR", "FK"], ["IM", "GR"], ["SA", "ST"], ["ST", "SA"]],
        [["GR", "FK"], ["IM", "ST"], ["SA", "GR"], ["ST", "SA"]],
        [["GR", "FK"], ["IM", "FK"], ["SA", "ST"], ["ST", "IM"]],
        [["GR", "SA"], ["IM", "FK"], ["SA", "GR"], ["ST", "FK"]],
        [["GR", "FK"], ["IM", "FK"], ["SA", "GR"], ["ST", "IM"]]
      ]
    }
  };

  // Çalışma alanı seçimi → akış
  var ALANLAR = {
    gayrimenkul: { ad: "Gayrimenkul sektöründe çalışıyorum.", akis: "profesyonel" },
    diger: { ad: "Başka bir sektörde çalışıyorum.", akis: "girisimci" },
    calismiyor: { ad: "Şu anda çalışmıyorum, yeni bir kariyer arıyorum.", akis: "girisimci" }
  };

  var HARFLER = ["A", "B", "C", "D"];

  function bos_() { var o = {}; KODLAR.forEach(function (k) { o[k] = 0; }); return o; }

  /** Her karakterin bu testte alabileceği en yüksek puan (her soruda o karakter için en iyi cevap). */
  function maksimumlar(akis) {
    var t = TESTLER[akis].tablo, m = bos_();
    KODLAR.forEach(function (k) {
      t.forEach(function (soru) {
        var en = 0;
        soru.forEach(function (c) { var p = c[0] === k ? 2 : c[1] === k ? 1 : 0; if (p > en) en = p; });
        m[k] += en;
      });
    });
    return m;
  }

  /** Cevapları doğrular. cevaplar: 12 elemanlı dizi, her biri 0-3 (A-D). Hata yoksa null döner. */
  function dogrula(akis, cevaplar) {
    if (!TESTLER[akis]) return "Geçersiz test türü.";
    if (!Array.isArray(cevaplar) || cevaplar.length !== TESTLER[akis].sorular.length) return "Cevaplar eksik.";
    for (var i = 0; i < cevaplar.length; i++) {
      var c = cevaplar[i];
      if (typeof c !== "number" || c !== Math.floor(c) || c < 0 || c > 3) return "Geçersiz cevap: " + (i + 1) + ". soru.";
    }
    return null;
  }

  /** Puanlama. Dönüş: { ham, birincilSayisi, yuzde, sira, birincil, ikincil, dengeli, esitler, mod, surum } */
  function puanla(akis, cevaplar, mod) {
    var hata = dogrula(akis, cevaplar);
    if (hata) throw new Error(hata);
    mod = mod || PUANLAMA_MODU;
    var t = TESTLER[akis].tablo, ham = bos_(), bSay = bos_(), mx = maksimumlar(akis);
    cevaplar.forEach(function (c, i) {
      var e = t[i][c];
      ham[e[0]] += 2; bSay[e[0]] += 1;
      ham[e[1]] += 1;
    });
    var oran = {}, yuzde = {};
    KODLAR.forEach(function (k) {
      oran[k] = mod === "ham" ? ham[k] : ham[k] / mx[k];
      yuzde[k] = Math.round(ham[k] / mx[k] * 100);
    });
    var EPS = 1e-9;
    function karsilastir(a, b) {
      if (Math.abs(oran[a] - oran[b]) > EPS) return oran[b] - oran[a];
      if (bSay[a] !== bSay[b]) return bSay[b] - bSay[a];
      if (ham[a] !== ham[b]) return ham[b] - ham[a];
      return 0;
    }
    // Sabit sıra avantajı olmasın: eşitler "esit" olarak işaretlenir, sıralama yalnız gösterim içindir.
    var sira = KODLAR.slice().sort(function (a, b) { return karsilastir(a, b) || (KODLAR.indexOf(a) - KODLAR.indexOf(b)); });
    var esitler = sira.filter(function (k) { return karsilastir(k, sira[0]) === 0; });
    var dengeli = esitler.length > 1;
    var birincil = sira[0], ikincil = sira[1];
    return {
      ham: ham, birincilSayisi: bSay, maks: mx, yuzde: yuzde, sira: sira,
      birincil: birincil, ikincil: ikincil, dengeli: dengeli, esitler: esitler,
      mod: mod, surum: SURUM + "-" + mod
    };
  }

  /** Sonuç ekranı içeriği (akışa özel). */
  function sonucMetni(akis, sonuc) {
    var b = KARAKTERLER[sonuc.birincil], i = KARAKTERLER[sonuc.ikincil];
    var m = SONUC_METNI[akis][sonuc.birincil];
    var baslik = sonuc.dengeli
      ? sonuc.esitler.map(function (k) { return KARAKTERLER[k].ad; }).join(" + ")
      : b.ad;
    var dengeNotu = sonuc.dengeli
      ? "Cevapların " + sonuc.esitler.map(function (k) { return KARAKTERLER[k].ad; }).join(" ve ") +
        " karakterlerinde eşit güçte çıktı. Tek bir kalıba sığmayan, dengeli bir çalışma karakterin olabilir."
      : "";
    return {
      baslik: baslik,
      birincil: { kod: sonuc.birincil, ad: b.ad, aciklama: b.aciklama, ozellikler: b.ozellikler },
      ikincil: { kod: sonuc.ikincil, ad: i.ad, kisaAciklama: i.kisaAciklama },
      dengeNotu: dengeNotu,
      ucOzellik: m.guclu,
      motivasyon: m.motivasyon,
      yaklasim: m.yaklasim + " Bu yaklaşım, " + i.ikincilKatki + " ile destekleniyor.",
      gucluYonler: b.ozellikler.slice(0, 3).concat([KARAKTERLER[sonuc.ikincil].ozellikler[0]]),
      gelisim: m.gelisim,
      model: m.model,
      uyari: "Bu sonuç eğlenceli bir öz değerlendirmedir; bilimsel bir kişilik tanısı veya mesleki başarı garantisi değildir."
    };
  }

  /** Puan tablosunun denge analizi (rapor ve test için). */
  function dengeAnalizi(akis) {
    var t = TESTLER[akis].tablo, b = bos_(), ik = bos_();
    t.forEach(function (soru) { soru.forEach(function (c) { b[c[0]]++; ik[c[1]]++; }); });
    return { birincilSlot: b, ikincilSlot: ik, maks: maksimumlar(akis) };
  }

  return {
    SURUM: SURUM, PUANLAMA_MODU: PUANLAMA_MODU, KODLAR: KODLAR, HARFLER: HARFLER,
    KARAKTERLER: KARAKTERLER, TESTLER: TESTLER, ALANLAR: ALANLAR, SONUC_METNI: SONUC_METNI,
    maksimumlar: maksimumlar, dogrula: dogrula, puanla: puanla, sonucMetni: sonucMetni, dengeAnalizi: dengeAnalizi
  };
})();
if (typeof module !== "undefined" && module.exports) module.exports = KariyerDNA;
