// Balık Havası © 2026 Berat Hayta. Tüm hakları saklıdır. Bkz. LICENSE.txt
// Tür, yem, rota ve kural bilgileri. Yeni tür eklemek için TURLER listesine bir satır eklemek yeterli.
// deniz: K Karadeniz, M Marmara, E Ege, A Akdeniz. ay: iyi av ayları (1-12). boy: asgari cm (null: tebliğde ayrı satırı yok)
// yasak: [başlangıç [ay,gün], bitiş [ay,gün]]. sekil: çizim. tehlike: varsa uyarı.
const TURLER = [
  { ad: "Çipura", latin: "Sparus aurata", deniz: "MEA", ay: [4,5,6,7,8,9,10,11], yem: ["Sülünes", "Boru kurdu", "Midye", "Karides", "Yengeç", "Mamun"], yapay: "Genelde doğal yem", takim: "Gezer kurşunlu dip takımı, uzun köstek", yer: "Kumlu ve midyeli dip, lagün ağzı, balık çiftliği çevresi", boy: 20, sinir: "kg", sekil: "yuksek", not: "Yemi önce ezer, kamış yatınca vur. Lidaki çipuranın yavrusudur; 20 cm altını geri bırak." },
  { ad: "Levrek", latin: "Dicentrarchus labrax", deniz: "KMEA", ay: [3,4,5,9,10,11,12], yem: ["Canlı karides (teke)", "Sülünes", "Canlı kefal yavrusu", "Mamun"], yapay: "Maket balık (rapala), silikon, jig", takim: "Spin takımı ya da şamandıralı canlı yem", yer: "Köpüklü kayalık kıyı, dere ve lagün ağzı, liman içi", boy: 25, sinir: "kg", sekil: "uzun", not: "Şafakta, alacakaranlıkta ve dalgalı bulanık suda daha rahat sokulur." },
  { ad: "Lüfer / Çinekop", latin: "Pomatomus saltatrix", deniz: "KMEA", ay: [9,10,11,12], yem: ["Zargana", "Canlı istavrit", "Hamsi", "Sardalya"], yapay: "Kaşık, maket balık, popper", takim: "Çelik telli mantarlı takım, zoka, kaşık", yer: "Akıntılı boğazlar, burunlar, yem balığı sürülerinin altı", boy: 18, sinir: "kg", sekil: "uzun", not: "Dişleri misinayı keser; çelik tel ya da kalın köstek kullan." },
  { ad: "Palamut / Torik", latin: "Sarda sarda", deniz: "KMEA", ay: [8,9,10,11,12], yem: ["Hamsi", "İstavrit"], yapay: "Çapari, kaşık, jig", takim: "Palamut çaparisi, sırtı", yer: "Açıkta yüzeye yakın sürüler; martıların toplandığı yer", boy: 25, sinir: "kg", yasak: [[4,1],[8,14]], sekil: "torpil", not: "Kırçıl ve kırmızı tüylü çapari yaygın seçim." },
  { ad: "İstavrit", latin: "Trachurus mediterraneus", deniz: "KMEA", ay: [1,2,3,4,5,6,7,8,9,10,11,12], yem: ["Tavuk göğsü", "Karides parçası", "Boru kurdu", "Kalamar şeridi"], yapay: "İnce çapari, küçük silikon (LRF)", takim: "Hafif çapari ya da LRF", yer: "Liman, iskele, mendirek; gece ışık altı", boy: 12, sinir: "kg", sekil: "uzun", not: "Lüfer, akya ve sinarit için en iyi canlı yemlerden." },
  { ad: "Mırmır", latin: "Lithognathus mormyrus", deniz: "MEA", ay: [5,6,7,8,9,10,11], yem: ["Boru kurdu", "Mamun", "Sülünes", "Karides"], yapay: "Yok", takim: "Surf: ince uzun köstek, gezer kurşun", yer: "Kumsal ve kumlu dip", boy: null, sinir: "kg", sekil: "yuksek", not: "Gece kumsalda kıyıya çok yaklaşır." },
  { ad: "Karagöz", latin: "Diplodus vulgaris", deniz: "KMEA", ay: [1,2,3,4,10,11,12], yem: ["Mamun", "Boru kurdu", "Karides", "Midye", "Ekmek/hamur"], yapay: "Yok", takim: "Şamandıralı ya da dip takımı", yer: "Kayalık, mendirek, eriştelik", boy: 18, sinir: "kg", sekil: "yuksek", not: "Dalga köpüğünün kayaya vurduğu yerde dolaşır." },
  { ad: "Sargos", latin: "Diplodus sargus", deniz: "KMEA", ay: [1,2,3,4,10,11,12], yem: ["Yengeç", "Mamun", "Midye", "Karides", "Deniz kestanesi"], yapay: "Yok", takim: "Şamandıralı takım, sağlam köstek", yer: "Köpüklü kayalık kıyı", boy: 21, sinir: "kg", sekil: "yuksek", not: "Dalgalı havanın balığı; kaygan kayada tek başına avlanma." },
  { ad: "İsparoz", latin: "Diplodus annularis", deniz: "KMEA", ay: [3,4,5,6,7,8,9,10,11,12], yem: ["Boru kurdu", "Karides", "Midye", "Ekmek/hamur"], yapay: "Yok", takim: "İnce dip ya da şamandıralı takım, küçük iğne", yer: "Eriştelik, sahil, iskele", boy: null, sinir: "kg", sekil: "yuksek", not: "Aliağa sahilinde sık gelir; başlangıç için kolay bir tür." },
  { ad: "Has kefal", latin: "Mugil cephalus", deniz: "KMEA", ay: [4,5,6,7,8,9,10,11], yem: ["Ekmek", "Hamur", "Sardalyalı ekmek"], yapay: "Yok", takim: "Şamandıralı ince takım, küçük iğne", yer: "Liman içi, dere ağzı, lagün", boy: 30, sinir: "kg", sekil: "uzun", not: "Önce ekmekle yemleme yap, sürü alışınca at." },
  { ad: "Sarıkulak kefal", latin: "Chelon auratus", deniz: "KMEA", ay: [5,6,7,8,9,10,11], yem: ["Ekmek", "Hamur", "Boru kurdu"], yapay: "Yok", takim: "Şamandıralı ince takım", yer: "Kumlu sığlık, liman", boy: 30, sinir: "kg", sekil: "uzun", not: "Solungaç kapağındaki sarı lekeden tanınır." },
  { ad: "Kırma mercan", latin: "Pagellus erythrinus", deniz: "MEA", ay: [6,7,8,9,10,11], yem: ["Karides", "Boru kurdu", "Midye", "Kalamar", "Sardalya"], yapay: "Küçük jig, inchiku", takim: "Tekneden dip takımı", yer: "20-100 m çamurlu ve kumlu dip", boy: 15, sinir: "kg", sekil: "yuksek", not: "Bulunca aynı yerde kal, sürü halindedir." },
  { ad: "Sinarit", latin: "Dentex dentex", deniz: "MEA", ay: [5,8,9,10,11], yem: ["Canlı kalamar", "Sübye", "Canlı kupes ya da istavrit"], yapay: "Jig, silikon, derin maket balık", takim: "Canlı yemli sırtı, kalın misina", yer: "Taşlık kırıklar, batıklar, burunlar", boy: 35, sinir: "kg", sekil: "yuksek", not: "Yem canlı ve sağlıklı olmalı; yavaş gez." },
  { ad: "Barbunya", latin: "Mullus barbatus", deniz: "KMEA", ay: [7,8,9,10], yem: ["Boru kurdu", "Karides"], yapay: "Yok", takim: "İnce dip takımı, küçük iğne", yer: "Çamurlu dip", boy: 12, sinir: "kg", sekil: "uzun", not: "Bıyıklarıyla dipte yem arar; yem dibe değmeli." },
  { ad: "Tekir", latin: "Mullus surmuletus", deniz: "KMEA", ay: [7,8,9,10,11], yem: ["Boru kurdu", "Karides"], yapay: "Yok", takim: "İnce dip takımı, küçük iğne", yer: "Taşlık ve kumlu karışık dip", boy: 12, sinir: "kg", sekil: "uzun", not: "Sırt yüzgecindeki çizgiyle barbunyadan ayrılır." },
  { ad: "Melanur", latin: "Oblada melanura", deniz: "MEA", ay: [5,6,7,8,9,10], yem: ["Ekmek", "Karides parçası", "Sardalya parçası"], yapay: "Küçük sinek, LRF silikon", takim: "Şamandıralı, ince misina", yer: "Kayalık, yüzeye yakın", boy: null, sinir: "kg", sekil: "yuksek", not: "Alacakaranlıkta yüzeye çıkar." },
  { ad: "Kupes", latin: "Boops boops", deniz: "MEA", ay: [3,4,5,6,7,8,9,10], yem: ["Ekmek", "Karides", "Tavuk göğsü"], yapay: "Çapari", takim: "Hafif çapari ya da şamandıra", yer: "Kıyı ve orta su", boy: null, sinir: "kg", sekil: "uzun", not: "Sinarit ve akya için canlı yem olarak da kullanılır." },
  { ad: "İzmarit", latin: "Spicara smaris", deniz: "KMEA", ay: [3,4,5,6,9,10,11], yem: ["Karides", "Boru kurdu", "Tavuk göğsü"], yapay: "Çapari", takim: "Hafif çapari, dip takımı", yer: "Eriştelik kenarı, iskele", boy: null, sinir: "kg", sekil: "uzun", not: "Yeni başlayanlar için kolay bir tür." },
  { ad: "Kolyoz", latin: "Scomber colias", deniz: "MEA", ay: [6,7,8,9,10], yem: ["Sardalya parçası", "Hamsi"], yapay: "Çapari, küçük kaşık", takim: "Çapari", yer: "Kıyıya yakın yaz sürüleri", boy: 18, sinir: "kg", sekil: "torpil", not: "Yazın kıyıya yaklaşır, kışın derine çekilir." },
  { ad: "Sardalya", latin: "Sardina pilchardus", deniz: "MEA", ay: [6,7,8,9,10], yem: ["—"], yapay: "İnce çapari", takim: "İnce çapari", yer: "Orta su, gece yüzey", boy: null, sinir: "kg", sekil: "torpil", not: "Lüfer, levrek ve mercan için çok iyi yemdir. Yazın kıyıda, kışın derindedir." },
  { ad: "Hamsi", latin: "Engraulis encrasicolus", deniz: "KMEA", ay: [10,11,12,1,2,3], yem: ["—"], yapay: "İnce çapari", takim: "İnce çapari", yer: "Kışın Karadeniz kıyısı", boy: null, sinir: "kg", sekil: "torpil", not: "Hamsi sürüsü görünen yerde lüfer ve palamut da ara." },
  { ad: "Zargana", latin: "Belone belone", deniz: "KMEA", ay: [5,6,7,8,9,10,11], yem: ["Hamsi parçası", "Tavuk göğsü", "İpek"], yapay: "İpek floş, küçük kaşık", takim: "Su dolu şamandıra ile yüzey", yer: "Yüzey, durgun su", boy: null, sinir: "kg", sekil: "igne", not: "Lüferin en sevdiği yemlerden; ağzı sert, ipek iğnesiz yakalar." },
  { ad: "Eşkina", latin: "Sciaena umbra", deniz: "KMEA", ay: [5,6,7,8,9,10], yem: ["Mamun", "Karides", "Yengeç", "Canlı teke"], yapay: "Yok", takim: "Gece dip ya da şamandıra", yer: "Kaya kovukları", boy: 35, sinir: "3 adet", sekil: "yuksek", not: "Gece avlanır. Yavaş büyür, sınırı az." },
  { ad: "Minekop (kötek)", latin: "Umbrina cirrosa", deniz: "KMEA", ay: [5,6,7,8,9,10], yem: ["Mamun", "Boru kurdu", "Sülünes", "Yengeç"], yapay: "Yok", takim: "Surf takımı", yer: "Dalgalı kumsal", boy: 45, sinir: "kg", sekil: "yuksek", not: "Dalga sonrası bulanık kumsalda ara." },
  { ad: "Sarıağız (granyöz)", latin: "Argyrosomus regius", deniz: "MEA", ay: [4,5,6,9,10,11], yem: ["Canlı kefal", "Kalamar", "Sardalya"], yapay: "Büyük silikon, maket balık", takim: "Ağır surf ya da canlı yem", yer: "Nehir ağzı, bulanık kumlu kıyı", boy: 25, sinir: "kg", sekil: "uzun", not: "Büyük Menderes gibi nehir ağızlarında gece." },
  { ad: "Akya", latin: "Lichia amia", deniz: "MEA", ay: [6,7,8,9,10], yem: ["Canlı kefal", "Canlı zargana", "Canlı kupes"], yapay: "Popper, su üstü maket", takim: "Güçlü spin ya da canlı yem", yer: "Burunlar, nehir ağzı, sığlık", boy: 40, sinir: "1 adet", yasak: [[4,15],[5,15]], sekil: "yuksek", not: "Çok güçlü çeker; kaloma ayarını önceden yap." },
  { ad: "Sarıkuyruk (kuzu)", latin: "Seriola dumerili", deniz: "EA", ay: [6,7,8,9,10], yem: ["Canlı kalamar", "Canlı istavrit", "Canlı kupes"], yapay: "Jig, popper", takim: "Ağır jig ya da canlı yemli sırtı", yer: "Kayalık yükselti, batık", boy: 30, sinir: "1 adet", yasak: [[4,15],[5,15]], sekil: "torpil", not: "İlk koşuda kayaya kaçar; sert tut." },
  { ad: "Lambuka", latin: "Coryphaena hippurus", deniz: "EA", ay: [8,9,10,11], yem: ["Sardalya", "Kalamar"], yapay: "Sırtı tüyü, küçük popper", takim: "Hafif sırtı", yer: "Açıkta yüzen cisimlerin altı", boy: 50, sinir: "1 adet", yasak: [[1,1],[8,14]], sekil: "uzun", not: "Şamandıra, kütük gibi yüzen şeylerin altına bak." },
  { ad: "Lagos", latin: "Epinephelus aeneus", deniz: "EA", ay: [4,5,9,10,11], yem: ["Canlı kupes", "Kalamar", "Sübye"], yapay: "Ağır jig, inchiku", takim: "Kalın dip takımı", yer: "Kumlu taşlık, 20-100 m", boy: 50, sinir: "1 adet", yasak: [[6,1],[8,31]], sekil: "uzun", not: "Orfoza benzer; orfoz tamamen yasak, karıştırma." },
  { ad: "Kalamar", latin: "Loligo vulgaris", deniz: "MEA", ay: [10,11,12,1,2,3], yem: ["—"], yapay: "Kalamar zokası (egi)", takim: "Eging takımı ya da gece ışıklı tekne", yer: "Eriştelik, liman ağzı, gece", boy: null, sinir: "kg", sekil: "kalamar", not: "Av amaçlı ışık yasak; güvenlik için en çok 50 watt serbest." },
  { ad: "Sübye", latin: "Sepia officinalis", deniz: "MEA", ay: [2,3,4,5,10,11], yem: ["—"], yapay: "Egi, sübye zokası", takim: "Eging, dibe yakın yavaş çekiş", yer: "Eriştelik ve kumlu sığlık", boy: null, sinir: "kg", sekil: "kalamar", not: "Sudan çıkarınca mürekkebi boşalsın diye bekle." },
  { ad: "Mezgit", latin: "Merlangius merlangus", deniz: "KM", ay: [10,11,12,1,2,3], yem: ["Hamsi", "Karides", "Midye"], yapay: "Çapari", takim: "Dip çaparisi", yer: "Çamurlu dip, 20-80 m", boy: null, sinir: "kg", sekil: "uzun", not: "Soğuk ayların dip balığı." },
  { ad: "Kalkan", latin: "Scophthalmus maximus", deniz: "KM", ay: [2,3,4,6,10,11], yem: ["Canlı istavrit", "Mezgit", "Hamsi"], yapay: "Yok", takim: "Dip takımı", yer: "Kumlu dip", boy: 45, sinir: "1 adet", yasak: [[4,15],[6,15]], sekil: "yassi", not: "Yem dipte kıpırdamalı." },
  { ad: "Dil balığı", latin: "Solea solea", deniz: "KMEA", ay: [3,4,5,9,10,11], yem: ["Boru kurdu", "Mamun"], yapay: "Yok", takim: "Gece ince dip takımı", yer: "Kumlu ve çamurlu dip, lagün ağzı", boy: 20, sinir: "kg", yasak: [[2,1],[3,14]], sekil: "yassi", not: "Ekim-kasımda lagünlerden denize döner." },
  { ad: "Bakalyaro (berlam)", latin: "Merluccius merluccius", deniz: "MEA", ay: [1,2,3,4,10,11,12], yem: ["Sardalya", "İstavrit", "Kalamar"], yapay: "Jig", takim: "Derin dip takımı", yer: "70 m ve daha derin", boy: 20, sinir: "kg", sekil: "uzun", not: "Tekneden, derin suda avlanır." },
  { ad: "Sarpa", latin: "Sarpa salpa", deniz: "MEA", ay: [4,5,6,7,8,9,10], yem: ["Yosun", "Ekmek"], yapay: "Yok", takim: "Şamandıra", yer: "Yosunlu sığ kayalık", boy: null, sinir: "kg", sekil: "yuksek", not: "İç organları seyrek de olsa sanrıya yol açabilir; hemen temizle." },
  { ad: "İskorpit / Lipsöz", latin: "Scorpaena scrofa", deniz: "KMEA", ay: [4,5,6,7,8,9,10], yem: ["Karides", "Sardalya", "Kalamar"], yapay: "LRF silikon, jig", takim: "Dip takımı", yer: "Kaya aralıkları", boy: 15, sinir: "kg", sekil: "yuksek", tehlike: "Dikenleri zehirli. Eldiven ve pense kullan.", not: "Çorbası makbuldür." },
  { ad: "Trakonya", latin: "Trachinus draco", deniz: "KMEA", ay: [5,6,7,8,9,10], yem: ["Karides", "Boru kurdu"], yapay: "—", takim: "İstenmeden dip takımına gelir", yer: "Kumlu dip, kuma gömülü", boy: null, sinir: "kg", sekil: "uzun", tehlike: "Sırt ve solungaç dikenleri çok zehirli. Elle tutma; misinayı kes.", not: "Sokarsa Rehber > İlk yardım." },
  { ad: "Sokar (çarpan)", latin: "Siganus luridus", deniz: "EA", ay: [5,6,7,8,9,10], yem: ["Ekmek", "Yosun", "Hamur"], yapay: "—", takim: "Şamandıra", yer: "Yosunlu kayalık", boy: null, sinir: "kg", sekil: "yuksek", tehlike: "Yüzgeç dikenleri zehirli. Çıplak elle tutma.", not: "İzmir çevresinde de kayıtlı, istilacı tür." },
  { ad: "Aslan balığı", latin: "Pterois miles", deniz: "EA", ay: [5,6,7,8,9,10], yem: ["Karides", "Küçük balık"], yapay: "—", takim: "Dip takımı", yer: "Kaya, mağara", boy: null, sinir: "kg", sekil: "yuksek", tehlike: "Dikenleri zehirli. Çıplak elle tutma.", not: "İzmir çevresinde de kayıtlı, istilacı tür." },
  { ad: "Balon balığı", latin: "Lagocephalus sceleratus", deniz: "EA", ay: [], yem: ["—"], yapay: "—", takim: "—", yer: "Kıyı ve açık", boy: null, sinir: "yeme", sekil: "balon", tehlike: "ÖLÜMCÜL ZEHİRLİ. Yeme, kimseye verme, hayvana yedirme. Güçlü dişleri parmak koparabilir.", not: "Pişirmek zehrini yok etmez." },
  { ad: "Orfoz", latin: "Epinephelus marginatus", deniz: "EA", ay: [], yem: ["—"], yapay: "—", takim: "—", yer: "Kayalık", boy: null, sinir: "yasak", sekil: "uzun", tehlike: "AVLANMASI TAMAMEN YASAK. Gelirse hemen geri bırak.", not: "Lagosla karıştırma." },
];

// Göç koridorları. Noktalar [enlem, boylam]; çizim yönü göç yönüdür.
const BOGAZ_YOLU = [[39.2,25.3],[39.75,25.9],[40.02,26.12],[40.1,26.36],[40.16,26.39],[40.22,26.5],[40.34,26.65],[40.45,26.85],[40.62,27.5],[40.78,28.2],[40.92,28.85],[41.0,29.0],[41.08,29.06],[41.14,29.07],[41.22,29.13],[41.4,29.25]];
const ANADOLU = [[41.4,29.25],[41.35,30.4],[41.65,31.4],[42.05,32.7],[42.15,34.3],[42.2,35.1],[41.9,36.1],[41.45,37.3],[41.2,38.5],[41.2,39.7],[41.45,41.1]];
const BATI = [[41.4,29.25],[41.9,28.5],[42.6,28.2],[43.3,28.6],[44.2,29.3],[45.2,30.3]];
const ROTALAR = [
  { tur: "Palamut", renk: "#D8572A", ay: [4,5,6,7,8], yon: "Karadeniz'e çıkış", yol: [BOGAZ_YOLU, BATI, ANADOLU], bilgi: "Nisan sonundan ağustos ortasına kadar beslenmek ve yumurtlamak için Ege ve Marmara'dan Karadeniz'e girer.", kaynak: "TrJFAS, Güney Karadeniz palamut çalışması; FAO W5020E" },
  { tur: "Palamut", renk: "#D8572A", ay: [9,10,11,12], yon: "Marmara ve Ege'ye dönüş", yol: [[...ANADOLU].reverse(), [...BATI].reverse(), [...BOGAZ_YOLU].reverse()], bilgi: "Eylül sonunda dönmeye başlar, en yoğun geçiş kasım ve aralıkta. Kışı Marmara ve Ege'de geçirir.", kaynak: "TrJFAS, Güney Karadeniz palamut çalışması; FAO W5020E" },
  { tur: "Lüfer", renk: "#2F6FB0", ay: [4,5,6], yon: "Karadeniz'e çıkış", yol: [BOGAZ_YOLU, BATI], bilgi: "İlkbaharda beslenme ve yumurtlama için Karadeniz'e girer; yumurtlama temmuz-ağustos başı en yoğun.", kaynak: "FAO W5020E; ICES J. Mar. Sci. 64" },
  { tur: "Lüfer", renk: "#2F6FB0", ay: [9,10,11,12], yon: "Güneye dönüş", yol: [[...BATI].reverse(), [...BOGAZ_YOLU].reverse()], bilgi: "Sonbaharda Boğazlardan güneye iner. Boğaz'da lüfer mevsimi bu geçiştir.", kaynak: "ICES J. Mar. Sci. 64; FAO W5020E" },
  { tur: "Hamsi", renk: "#6C7A89", ay: [10,11,12], yon: "Kışlamaya iniş", yol: [[...BATI].reverse(), ANADOLU, [[45.0,37.0],[44.0,38.6],[42.8,40.8],[41.7,41.3]]], bilgi: "Sular soğuyunca kuzeyden Anadolu kıyısına, daha sıcak güneydoğu Karadeniz'e iner. Sıcak geçen sonbaharda gecikebilir.", kaynak: "Frontiers in Marine Science 2017, 4:275" },
  { tur: "İstavrit", renk: "#3C8D6E", ay: [10,11,12], yon: "Güneye geçiş", yol: [[...BOGAZ_YOLU].reverse()], bilgi: "Sonbaharda palamut ve lüferin ardından Boğazlardan güneye geçer.", kaynak: "TÜBİTAK Bilim Çocuk, balık göçü" },
  { tur: "Sardalya, istavrit, kolyoz", renk: "#8A5BB0", ay: [6,7,8,9], yon: "Kıyıya yaklaşma", yol: [[[39.42,26.0],[39.45,26.65]],[[38.85,26.2],[38.87,26.8]],[[38.75,26.2],[38.6,26.72]],[[38.05,26.2],[38.1,26.75]],[[37.55,26.75],[37.8,27.15]],[[36.75,27.2],[36.95,27.9]]], bilgi: "Ege'de yazın kıyı sularına yaklaşır.", kaynak: "MDPI J. Mar. Sci. Eng. 13(9) 1807" },
  { tur: "Sardalya, istavrit, kolyoz", renk: "#8A5BB0", ay: [12,1,2], yon: "Derine çekilme", yol: [[[39.45,26.65],[39.42,26.0]],[[38.87,26.8],[38.85,26.2]],[[38.6,26.72],[38.75,26.2]],[[38.1,26.75],[38.05,26.2]],[[37.8,27.15],[37.55,26.75]],[[36.95,27.9],[36.75,27.2]]], bilgi: "Ege'de kışın daha derin sulara çekilir. Sardalya en çok aralık-şubatta yumurtlar.", kaynak: "MDPI J. Mar. Sci. Eng. 13(9) 1807; Turkish J. Zoology 20" },
  { tur: "Levrek, dil", renk: "#B07A1E", ay: [10,11,12], yon: "Lagünden denize çıkış", nokta: [["Homa Dalyanı, Gediz", 38.5, 26.83], ["Karina, Büyük Menderes", 37.6, 27.17], ["Güllük Dalyanı", 37.24, 27.6], ["Köyceğiz-Dalyan", 36.79, 28.61]], bilgi: "Akdeniz genelinde ergin levrek ekim-aralıkta, dil balığı ekim-kasımda lagünden denize çıkar. Lagün ağızları bu dönemde hareketlidir. Dalyanın içi işletmeye ait olabilir, girmeden sor.", kaynak: "Homa Dalyanı ön çalışması, 2024 (DergiPark)" },
  { tur: "Çipura, kefal, dil", renk: "#B07A1E", ay: [3,4,5], yon: "Lagüne giriş", nokta: [["Homa Dalyanı, Gediz", 38.5, 26.83], ["Karina, Büyük Menderes", 37.6, 27.17], ["Güllük Dalyanı", 37.24, 27.6], ["Köyceğiz-Dalyan", 36.79, 28.61]], bilgi: "Havalar ısınınca balıklar denizden lagünlere girer; genç çipura ilkbahar başında gelir.", kaynak: "Homa Dalyanı ön çalışması, 2024 (DergiPark)" },
];

const YEMLER = [
  ["Sülünes", "Çipura, levrek, mırmır", "Kabuğundan çıkar, iğneye boydan geçir, lastik iple sar. Islak bezde buzlukta 1-2 gün dayanır."],
  ["Boru kurdu", "Mırmır, barbunya, dil, karagöz", "Yem iğnesiyle boydan geçir. Talaş ya da gazete içinde serin tut."],
  ["Mamun", "Karagöz, sargos, mırmır, levrek", "Kuyruktan gir, gövdeden çıkar. Canlı kalması için nemli yosun içinde, serinde taşı."],
  ["Teke / karides", "Levrek (canlı), karagöz, mercan, istavrit", "Canlıysa kuyruktan ya da alından tak. Havalandırmalı kovada tut."],
  ["Midye", "Çipura, karagöz, sargos", "Çok yumuşaktır; lastik iple sar ya da kabuğu aralık bütün kullan."],
  ["Yengeç", "Sargos, çipura, eşkina", "Küçük kıyı yengeci, arka bacak dibinden tak."],
  ["Kalamar / sübye", "Sinarit, mercan, lagos", "Şerit kes ya da canlı kullan. İğnede uzun kalır, küçük balık koparamaz."],
  ["Sardalya / hamsi", "Lüfer, palamut, mercan, kolyoz", "Taze olmalı. Fileto ya da bütün, lastik iple sabitle."],
  ["Zargana", "Lüfer, akya", "Bütün ya da şerit; çelik telli takımla."],
  ["Canlı istavrit / kupes / kefal", "Lüfer, akya, sinarit, sarıkuyruk", "Sırttan ya da burundan tak, omurgaya değdirme. Bol su ve hava ver."],
  ["Ekmek / hamur", "Kefal, melanur, sarpa", "Ekmek içini sıkıp küçük iğneye. Sardalya suyu eklemek çekiciliği artırır."],
  ["Tavuk göğsü", "İstavrit, izmarit, kupes", "İnce şerit; ucuz ve dayanıklı."],
];

const TAKIMLAR = [
  ["Gezer kurşunlu dip", "Çipura, mırmır, mercan", "Ana misina → gezer kurşun (30-100 g) → boncuk → fırdöndü → 1-2 m köstek → iğne. Balık kurşunu hissetmez."],
  ["Şamandıralı", "Karagöz, kefal, levrek, melanur", "Ana misina → stoper → şamandıra → kurşun → fırdöndü → 80-150 cm ince köstek → iğne. Stoper derinliği ayarlar."],
  ["Çapari", "İstavrit, kolyoz, palamut", "Tüylü iğneler dizisi, altta kurşun. En çok 15 iğne serbest."],
  ["Spin", "Levrek, lüfer, akya", "2,1-2,7 m kamış, ip misina, fluorokarbon lider, maket balık ya da silikon. Lüfere çelik tel."],
  ["LRF", "İstavrit, melanur, iskorpit", "Çok hafif kamış, 1-5 g jighead, küçük silikon. Liman ve iskelede yıl boyu."],
  ["Surf", "Mırmır, minekop, çipura", "3,9-4,5 m kamış, 100-150 g kurşun, kumsaldan uzağa atış."],
  ["Eging", "Kalamar, sübye", "Egi zokası dibe indir, 2-3 sert çek, bekle. Vuruş beklerken gelir."],
  ["Sırtı", "Sinarit, palamut, sarıkuyruk", "Tekneyle 1,5-4 mil hızda çek. Canlı yemde en yavaş."],
];

const KURALLAR = [
  "Kıyıdan amatör olta avı için belge gerekmez; avlanan balık satılamaz.",
  "Zıpkınla (sualtı tüfeği) avlanan, 1 Ocak 2026'dan beri Amatör Balıkçı Belgesi taşımak zorunda. Belgeyi il ya da ilçe tarım müdürlüğü verir.",
  "Amatör balıkçı teknesine 1 Eylül 2027'den itibaren ruhsat zorunlu.",
  "Mavi yüzgeçli orkinos için ayrıca izin gerekir. İstanbul ve Çanakkale boğazlarında gemi trafik şeritlerinde avlanılmaz.",
  "Kilo ile sınırlı türlerin toplamı en çok 5 kg. En büyük balık hariç kalanı 4 kg'ı geçmiyorsa o büyük balık sayılmaz.",
  "Adetle sınırlı türlerin toplamı en çok 3 adet.",
  "En çok 4 olta takımı, her birinde en çok 6 iğne. Ayrıca 15 iğneye kadar 1 çapari.",
  "Boy sınırında küçük balık için %5 pay tanınır.",
  "Işıkla av yasak. Güvenlik aydınlatması en çok 50 watt.",
  "Zıpkın gün batımından gün doğumuna kadar yasak; tüple avlanılmaz, şamandıra zorunlu.",
  "Tamamen yasak: orfoz, köpekbalıklarının çoğu, vatoz türleri, yılan balığı, yunus, fok, deniz kaplumbağası.",
];

const ILKYARDIM = [
  ["Trakonya, iskorpit, sokar, aslan balığı sokması", "Sudan çık. Görünen dikeni pensle al. Yeri, yakmayacak kadar sıcak suda (yaklaşık 40-45 °C) 30-90 dakika tut; ağrı böyle azalır. Emme, kesme, sıkı bağlama yapma. Nefes darlığı, yaygın şişlik, baygınlık varsa 112. Belirti hafifse de aynı gün sağlık kuruluşuna görün."],
  ["Balon balığı yendi", "Dudakta uyuşma beklemeden hemen 112. Zehrin panzehiri yok, solunum durabilir."],
  ["İğne battı", "Derine battıysa ya da göze, ele yakın damara geldiyse çekme, sabitle, hastaneye git. Tetanos aşını sor."],
  ["Suya düşen", "Kendin atlama; can simidi, ip ya da kamış uzat. 112'yi ara, konumunu Hava sekmesindeki paylaş düğmesiyle gönder."],
  ["Üşüme", "Islak giysiyi çıkar, kuru ve sıcak tut, ılık şekerli içecek ver. Titreme durur ve bilinç bulanırsa 112."],
];

const CANTA = ["Can yeleği", "Telefon şarjı ve su geçirmez kılıf", "Hava ve rüzgâr kontrolü yapıldı", "Birine yer ve dönüş saati söylendi", "Kafa lambası", "Su, yiyecek", "Yağmurluk, yedek kuru giysi", "Kaymaz ayakkabı", "Kamış, makine, yedek misina", "İğne, kurşun, fırdöndü", "Pense, makas, boy ölçme cetveli", "Kepçe, kova, buz", "Yem", "İlk yardım çantası", "Çöp torbası"];

// Mera türleri: haritadaki kıyı ve dip özelliklerine göre hangi balık aranır. [ad, renk, balıklar, öneri]
const MERATUR = {
  bilinen: ["Bilinen mera", "#B4481C", [], ""],
  mendirek: ["Mendirek", "#0E4A6B", ["İstavrit", "İzmarit", "Karagöz", "Sargos", "Levrek", "Has kefal", "Melanur", "Kalamar", "Eşkina"], "Dışı dalga köpüğünde sargos ve levrek, içi istavrit ve kefal. Dalgalı havada çıkma."],
  iskele: ["İskele", "#2F6FB0", ["İstavrit", "İzmarit", "Kupes", "Has kefal", "Sarıkulak kefal", "Melanur", "Zargana", "Kalamar", "Sübye"], "Akşam ve gece hafif takım, LRF, kalamar zokası."],
  burun: ["Burun", "#8A5BB0", ["Levrek", "Sargos", "Karagöz", "Lüfer / Çinekop", "Akya", "Sinarit", "Sarıkuyruk (kuzu)", "Palamut / Torik", "Zargana"], "Akıntı yem balığını toplar; şafakta spin."],
  tas: ["Taşlık, sığlık", "#3C6E57", ["Sinarit", "Lagos", "Sarıkuyruk (kuzu)", "Eşkina", "Karagöz", "Sargos", "Kırma mercan", "İskorpit / Lipsöz", "Melanur", "Tekir"], "Kenarını tara, tam üstüne demir atma. Seyirde tehlikelidir."],
  batik: ["Batık", "#5B4A3F", ["Sinarit", "Sarıkuyruk (kuzu)", "Lagos", "Karagöz", "Kırma mercan", "İskorpit / Lipsöz", "Eşkina"], "Tekneyle; takım takılır, yedek götür. Tarihî batıkta avlanma ve demirleme yasak olabilir."],
  kumsal: ["Kumsal", "#B07A1E", ["Mırmır", "Çipura", "Minekop (kötek)", "Dil balığı", "Sarıkulak kefal", "Levrek", "Trakonya"], "Akşamdan sonra surf. Yüzenler varken atma."],
  ciftlik: ["Balık çiftliği", "#6C7A89", ["Çipura", "Levrek", "Kupes", "Melanur", "Sarıkuyruk (kuzu)"], "Çevresinde balık toplanır. Tesise yaklaşma yasağı olabilir, uzak dur."],
};
// Bilinen meralar: Aliağa çevresi izmirdesondakika.com ve rekreasyon.org, Çandarlı izgazete.net, diğer İzmir noktaları yenibakishaber.com ve izgazete.net. Konumlar yaklaşıktır.
const KIRLI = "İç Körfez'de kirlilik ve toplu balık ölümleri görüldü; tuttuğunu yemeden önce il müdürlüğünün uyarılarına bak.";
const SANAYI = "Rafineri, gemi söküm ve liman tesislerinin önünde avlanma, levhalara uy. Suda yağ, köpük ya da koku varsa tuttuğunu yeme.";
const MERALAR = [
  ["Aliağa Uğur Mumcu Sahili", 38.8046, 26.9668, ["Çipura", "Levrek", "Mırmır", "İsparoz", "Kupes", "Has kefal", "İstavrit", "Sargos"], "Kıyıdan rahat, yeni başlayan için uygun. " + SANAYI],
  ["Aliağa Ağapark", 38.8432, 26.9695, ["Çipura", "Mırmır", "İstavrit", "Has kefal", "Levrek", "İsparoz"], SANAYI],
  ["Güzelhisar Çayı ağzı", 38.8456, 26.9768, ["Levrek", "Has kefal", "Çipura", "Mırmır", "Sargos"], "Tatlı suyun karıştığı yer; levrek için şafağı dene."],
  ["Myrina Limanı", 38.8483, 26.9826, ["Has kefal", "Sargos", "Çipura", "Mırmır"], "Antik kent alanı: kazma, taş oynatma, levhalara uy."],
  ["Nemrut Körfezi", 38.7655, 26.929, ["Mırmır", "Karagöz", "Sargos", "Çipura", "İsparoz"], SANAYI],
  ["Çaltılıdere burnu", 38.8716, 27.0255, ["Çipura", "Mırmır"], "Yanındaki liman inşaatına girme."],
  ["Yenişakran sahili", 38.8872, 27.0615, ["Mırmır", "Çipura", "İsparoz", "İstavrit", "Kırma mercan", "Karagöz", "Kupes"], ""],
  ["Yenişakran adaları", 38.8855, 27.0398, ["İstavrit", "Kırma mercan", "Kupes", "Karagöz", "Sargos", "Sarıağız (granyöz)"], "Tekneyle gidilir; önce rüzgâra bak."],
  ["Çandarlı", 38.929, 26.936, ["Çipura", "Karagöz", "Levrek", "Sinarit", "Kalamar"], ""],
  ["Güzelbahçe sahili", 38.376, 26.885, ["İstavrit", "Karagöz", "Çipura", "Levrek"], KIRLI],
  ["Urla İskele", 38.366, 26.772, ["Çipura", "Mırmır", "Karagöz"], ""],
  ["Çeşmealtı", 38.389, 26.758, ["Çipura", "Levrek", "Sargos", "Karagöz", "İstavrit", "İzmarit", "Has kefal"], ""],
  ["Ildır", 38.385, 26.474, ["Çipura", "Levrek", "Sargos", "Karagöz", "İstavrit", "İzmarit", "Has kefal"], ""],
  ["Eski Foça", 38.67, 26.748, ["Has kefal", "Çipura", "Karagöz", "Mırmır", "Levrek", "Sargos"], "Foça kıyısının bir bölümü koruma alanı; levhalara bak."],
  ["Yeni Foça", 38.745, 26.838, ["Çipura", "Karagöz", "Mırmır", "Has kefal", "Levrek", "Sargos"], ""],
  ["Karaburun", 38.64, 26.518, ["Levrek", "Sargos", "Karagöz", "Çipura"], ""],
  ["Sığacık ve Teos", 38.19, 26.782, ["Çipura", "Levrek", "Mırmır", "Karagöz"], ""],
  ["Bostanlı mendireği", 38.451, 27.09, ["İstavrit", "Sardalya", "İzmarit", "Karagöz"], KIRLI],
  ["Konak ve Karataş", 38.408, 27.118, ["İstavrit", "İzmarit", "Has kefal", "Karagöz"], KIRLI],
  ["Dikili sahili", 39.071, 26.885, ["Çipura", "Mırmır", "Levrek", "Karagöz", "Kolyoz", "Kırma mercan", "Sinarit", "Lüfer / Çinekop", "Kalamar"], ""],
  ["Gümüldür", 38.055, 27.01, ["Mırmır", "Çipura", "Levrek", "Has kefal"], ""],
  ["Özdere", 38.012, 27.13, ["Mırmır", "Çipura", "Levrek", "Has kefal"], ""],
];

// Haritadaki tek dokunuşluk yerler. İlki uygulamanın açılış yeridir.
const HIZLI = [["Aliağa", 38.8085, 26.962], ["Yenişakran", 38.886, 27.057], ["Çandarlı", 38.929, 26.936], ["Yeni Foça", 38.747, 26.838], ["Nemrut Körfezi", 38.7655, 26.929], ["Dikili", 39.071, 26.88], ["Eski Foça", 38.67, 26.745]];

// Öğretici tur: [sekme, gösterilecek öğe, başlık, anlatım]
const TUR = [
  ["hava", ".kahraman", "Burası hava durumu", "Büyük sayı basınçtır. Altındaki çizgi, basıncın yarına kadar nasıl değişeceğini gösterir."],
  ["hava", ".uyari", "Önce buraya bak", "Yeşil: belirgin bir engel yok. Turuncu: dikkatli ol. Kırmızı: küçük tekneyle çıkma."],
  ["hava", "#oneri", "Bugün ne yapayım?", "Uygulama saati, balığı, yemi ve yakındaki merayı senin için seçer. Satıra dokununca ayrıntısı açılır."],
  ["hava", "#cikisAc", "Balığa çıkarken", "Bu düğmeye bas, dönüş saatini seç. Yakınına yerin gider; vaktinde \"Döndüm\" demeyi unutma."],
  ["hava", "#hafta", "Hangi gün çıkılır", "Haftanın her günü için uygun, dikkat ya da çıkma yazar."],
  ["harita", "#hizli", "Yerini seç", "Bana yakın'a basınca en yakın noktalar çıkar. Haritada denize dokunursan derinliğini de yazar."],
  ["harita", "#turKutu", "Balığını seç", "Listeden bir balık seç; harita yalnızca o balığın aranacağı yerleri gösterir."],
  ["harita", "#haritaCip", "Haritada ne görünsün", "Kuytu kıyılar'a bas: rüzgâr almayan yerler yeşil görünür. Meralar, göç yolları ve kendi yerlerin de burada."],
  ["balik", "#karar", "Alabilir miyim?", "Tuttuğun balığı seç, boyunu yaz. Alabilir misin, bırakman mı gerekir hemen söyler."],
  ["balik", "#turListe .tur", "Yemini öğren", "Balığın üstüne dokun. Yemi, takımı, nerede durduğu ve yasal boyu açılır."],
  ["defter", "#s-defter .dugme", "Tuttuğunu yaz", "Balığı, yemi ve boyu gir. Zamanla hangi yemin ve yerin daha iyi olduğunu görürsün."],
  ["hava", "#yardim", "Takılırsan", "Bu soru işaretine bas, anlatım yeniden başlar. Rastgele!"],
];
