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
- Cihazlarım ekranında her cihazın sol üst köşesindeki yeşil paylaş düğmesi WhatsApp'ı açar; kişiyi seçip gönder.
- Müşteri linke dokununca cihaz.html sayfasında fotoğrafları, model, hafıza, renk, pil sağlığı, garanti, kondisyon ve fiyatı görür. Alış fiyatı ve IMEI gösterilmez.
- Sayfadaki "WhatsApp'tan yaz" ve "Ara" düğmeleri Profil'deki işletme telefonunu kullanır.
- Kurulumda paylasim.sql dosyasını SQL Editor'de bir kez çalıştır (veritabani.sql içinde de var). cihaz.html dosyasını diğer dosyalarla birlikte yükle.
- WhatsApp önizlemesindeki fotoğraf, ad ve fiyat için GitHub'daki "Vitrin önizlemeleri" otomatik işi her 5 dakikada bir c/ klasörüne her cihaz için bir sayfa üretir (scripts/vitrin-onizleme.mjs). Yeni eklenen cihazın fotoğraflı önizlemesi 5-10 dakika içinde hazır olur; uygulama hazır olmayanı paylaşırken uyarır. c/ klasörünü elle düzenleme.
- Paylaşılan link önizleme sayfası henüz yoksa 404.html müşteriyi cihazın canlı sayfasına yönlendirir.
- Müşteri sayfasının altında "Diğer cihazlarımız" bölümü vitrinde satıştaki diğer cihazları gösterir (c/vitrin.json). Cihazlarım ekranındaki "Tüm vitrini WhatsApp ile gönder" düğmesi bütün vitrini tek linkle (c/vitrin.html) gönderir.
