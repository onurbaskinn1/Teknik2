# Teknik2 kurulumu

Tahmini süre: 20-30 dakika. Bilgisayardan yapmak daha kolaydır.

## 1. Veritabanı (Supabase)
1. supabase.com adresinde hesap aç, "New project" ile proje oluştur (yakın bölge: Frankfurt).
2. SQL Editor > veritabani.sql dosyasının tamamını yapıştır > Run.
3. Aynı yerde, e-postaları kendininkilerle değiştirip çalıştır:
   insert into public.staff (email) values ('sen@ornek.com'), ('calisan@ornek.com');

## 2. Kullanıcılar
1. Authentication > Users > Add user: her çalışan için e-posta ve şifre oluştur ("Auto confirm user" açık).
2. Authentication ayarlarında yeni üye kaydını kapat (Allow new users to sign up).

## 3. Ayar dosyası
Project Settings içinden Project URL ve Publishable (anon) key değerlerini config.js içine yaz.
"secret" veya "service_role" anahtarını hiçbir dosyaya yazma.

## 4. Yayınlama
1. app.netlify.com/drop adresine teknik2-uygulama klasörünü sürükleyip bırak, hesabınla sahiplen.
2. Sana https ile başlayan bir adres verir. İstersen site adını değiştir veya kendi alan adını bağla.

## 5. Telefonlara kurma
Adresi iPhone'da Safari ile aç > Paylaş > Ana Ekrana Ekle > simgeden açıp giriş yap.

## 6. Eski kayıtları taşıma
Eski uygulama: Profil > "Yedek metnini kopyala".
Yeni uygulama: Profil > metni yapıştır > "Yedeği içe aktar".
Fotoğraflar yedeğe dahil değildir; cihaz fotoğraflarını yeniden ekle.

## Bilmen gerekenler
- Başka telefonda yapılan değişiklik yaklaşık 8 saniye içinde görünür.
- İnternet gerekir. Kırmızı "Kaydedilemedi" uyarısı varken uygulamayı kapatma.
- Çalışan listesindeki herkes her şeyi (muhasebe ve kasa dahil) görür ve değiştirir.
- Ücretsiz Supabase planında bir hafta çok az kullanılan proje duraklatılır. Otomatik yedek ve kesintisiz çalışma için ücretli planı değerlendir.
- Bir çalışan ayrılırsa: delete from public.staff where email = 'calisan@ornek.com'; ve Users listesinden sil.
- Güncelleme gelince config.js dosyanı koru, diğer dosyaları değiştirip klasörü tekrar yükle.
- IMEI ekranı resmi kayıt sorgusu yapmaz.

## Vitrin paylaşımı
- Cihazlarım ekranında her cihazın sol üst köşesindeki yeşil paylaş düğmesi WhatsApp'ı açar; "Satıştaki cihazlar" başlığının yanındaki yeşil yuvarlak düğme bütün vitrini gönderir.
- Müşteri linke dokununca cihazın fotoğraflarını, özelliklerini, fiyatını ve altında "Diğer cihazlarımız" listesini görür. Hepsi veritabanından canlı okunur: cihaz ekleme/silme/satış anında görünür. Alış fiyatı ve IMEI gösterilmez.
- Her cihaz veritabanına ilk geldiğinde kalıcı bir link numarası alır (vitrin_kod tablosu). Link c/k/<numara>.html biçimindedir; bu sayfalar önceden hazırdır ve WhatsApp önizlemesindeki fotoğrafı Supabase'deki vitrin-foto fonksiyonundan canlı alır.
- Kurulum: paylasim.sql ve paylasim-anlik.sql dosyalarını SQL Editor'de sırayla bir kez çalıştır; supabase/functions/vitrin-foto fonksiyonunu "JWT doğrulaması kapalı" olarak yükle.
- GitHub'daki "Vitrin önizlemeleri" işi saatte bir c/k/ havuzunu gerekirse büyütür (scripts/vitrin-onizleme.mjs). c/ klasörünü elle düzenleme.
- Kısa vitrin linki: https://onurbaskinn1.github.io/Teknik2/vitrin (Instagram, Google İşletme için). vitrin/index.html otomatik üretilir.
- "Ara" ve "WhatsApp'tan yaz" düğmeleri Profil'deki işletme telefonunu kullanır.
