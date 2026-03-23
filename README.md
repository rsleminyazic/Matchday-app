# MatchDay

Futbol severler için tasarlanmış bir sosyal ağ ve maç günlüğü platformu. Kullanıcılar izledikleri maçları kaydedebilir, puanlayabilir, yorum yapabilir ve bir topluluk içinde etkileşimde bulunabilir.

React Native (Expo) ve Supabase altyapısı üzerine inşa edilmiştir. Proje şu anda **MVP** aşamasındadır ve aktif geliştirme sürecindedir.

---

## İnceleyenler ve İşe Alım Uzmanları İçin Not

> Kod incelemesi ve test sürecini kolaylaştırmak amacıyla hazır bir demo hesabı sunulmaktadır.
> Giriş ekranında **"Demo Hesabı ile Giriş"** butonuna basarak aşağıdaki bilgilerle oturum açabilirsiniz.
>
> **E-posta:** `test@matchday.com`
> **Şifre:** `test123456`
>
> Apple ve Google ile giriş butonları arayüzde mevcuttur ancak MVP kapsamında henüz bir sağlayıcıya bağlanmamıştır. Bu butonlara basıldığında **"Çok Yakında"** bildirimi gösterilir.

---

## Teknoloji Yığını

| Katman             | Teknoloji                                        |
|--------------------|--------------------------------------------------|
| Framework          | React Native 0.81, Expo SDK 54                   |
| Yönlendirme        | Expo Router v6 (dosya tabanlı)                   |
| Dil                | TypeScript 5.9                                   |
| State Yönetimi     | Zustand 5 (modüler store yapısı)                 |
| Backend            | Supabase (Auth, Database, Storage, Realtime)     |
| Veritabanı         | PostgreSQL (Supabase tarafından yönetilen)       |
| Depolama           | Supabase Storage (avatar yüklemeleri)            |
| UI                 | Özel koyu tema StyleSheet, React Native Paper    |
| Bildirimler        | react-native-toast-message                       |
| İkonlar            | react-native-svg, lucide-react-native            |

---

## Temel Özellikler

### Kimlik Doğrulama

- Supabase Auth ile e-posta ve şifre tabanlı oturum yönetimi.
- AsyncStorage ile kalıcı oturumlar.
- Sürtünmesiz test için demo hesabı desteği.

### Maç Günlüğü

- **API-Football** servisi üzerinden canlı fikstür verileri.
- Tarihe göre maç tarama (dün, bugün, yarın) ve takım adıyla arama.
- Yıldız puanı (1-5), not yazma ve izleme bağlamı (stadyum veya ekran) seçimi.
- Kaydedilen maçlar Supabase'e yazılır ve profilden görüntülenebilir.

### Sosyal Akış ve Etkileşimler

- Topluluktan gelen maç değerlendirmelerini gösteren global akış.
- **İyimser UI güncellemeleri** ile beğeni/beğeniyi geri al; sunucu onayından önce anında geri bildirim.
- Yanıt destekli yorum sistemi ve gerçek zamanlı yorum sayacı.
- Gönderi kaydetme (bookmark) işlevi.

### İçerik Moderasyonu

- **Kullanıcı Engelleme**: Engellenen kullanıcının tüm içeriği akıştan kaldırılır.
- **Gönderi Gizleme**: Yazarı engellemeden belirli bir gönderiyi gizleme.
- **İçerik Bildirme**: Uygunsuz içeriği inceleme için işaretleme.
- Profil ayarlarından erişilebilen engellenen kullanıcılar yönetim ekranı.

### Oyunlaştırma ve Rozet Sistemi

Kural tabanlı bir rozet motoru, kullanıcı aktivitesini değerlendirir ve otomatik olarak rozet verir. Değerlendirme, kullanıcı eylemlerinden sonra **arka planda** tetiklenir ve ana UI iş parçacığını engellemez.

| Rozet             | Koşul                       |
|-------------------|-----------------------------|
| Çaylak            | 1 maç kaydet                |
| Kombineli         | 10 maç kaydet               |
| Deplasman Otobüsü | 50 maç kaydet              |
| Efsane            | 100 maç kaydet              |
| Amigo             | 20 yorum yap                |
| Sevilen Yazar     | 50 beğeni al                |
| İlk 11            | 3 takipçiye ulaş            |

### Profil Yönetimi

- Ad, kullanıcı adı ve biyografi alanları düzenlenebilir.
- Expo Image Picker ile avatar yükleme; Supabase Storage entegrasyonu.
- Fotoğrafı olmayan kullanıcılar için **hash tabanlı baş harf avatarları** (tutarlı renk paleti).
- Herkese açık profil ekranları (istatistikler, rozetler, maç geçmişi).

### Arama ve Keşif

- API-Football üzerinden takım arama, Supabase ile kullanıcı arama.
- AsyncStorage ile kalıcı yerel arama geçmişi.
- Debounce uygulanmış giriş alanı.

### Bildirimler ve Sosyal Ağ

- Supabase Realtime ile gerçek zamanlı bildirim sistemi.
- Takip etme/takipten çıkma; takipçi ve takip edilen listeleri.
- Ana ekran başlığında okunmamış bildirim sayacı.

---

## Mimari

Uygulama katmanlı bir mimari izler:

- **Zustand Store'ları** -- Global state yönetimi (`matchStore`, `feedStore`, `notificationStore`, `themeStore`). Derin prop drilling sorununu ortadan kaldırır.
- **lib/** -- Tüm Supabase etkileşimleri özel modüllerde kapsüllenmiştir (`feed.ts`, `comments.ts`, `moderation.ts`, `badges.ts`, `interactions.ts`).
- **hooks/** -- Ekran düzeyinde iş mantığı (`useFeedLogic`, `useSocial`, `useDiscussion`, `useDebounce`).
- **providers/** -- `AuthProvider` ile oturum yaşam döngüsü yönetimi.
- **services/** -- Dış API entegrasyonları (`apiFootball.ts`).

Rozet motoru gibi kritik olmayan işlemler **fire-and-forget** yaklaşımıyla yürütülür; ana UI iş parçacığı hiçbir zaman engellenmez.

---

## Veritabanı ve Güvenlik

| Tablo            | Amaç                                              |
|------------------|----------------------------------------------------|
| `profiles`       | Kullanıcı profili (ad, avatar, biyografi, rozetler)|
| `logs`           | Maç kayıtları (puan, notlar, izleme bağlamı)      |
| `comments`       | Yorumlar; `parent_id` ile yanıtlama desteği        |
| `interactions`   | Beğeni ve yer imi kayıtları                        |
| `relationships`  | Takip grafı                                        |
| `user_blocks`    | Engelleme kayıtları                                |
| `hidden_posts`   | Gizlenmiş gönderi kayıtları                        |
| `notifications`  | Bildirim kayıtları (tür ve okunma durumu)          |

Tüm tablolarda **Row Level Security (RLS)** politikaları etkindir.

---

## Kurulum

### Ön Koşullar

- Node.js v18+
- npm
- Expo Go uygulaması veya iOS/Android simülatörü

### Adımlar

```bash
git clone <repository-url>
cd MatchDay
npm install
```

Ortam değişkenlerini yapılandırın:

```bash
cp .env.example .env
```

`.env` dosyasını doldurun:

```
EXPO_PUBLIC_SUPABASE_URL=<supabase-proje-url>
EXPO_PUBLIC_SUPABASE_ANON_KEY=<supabase-anon-anahtar>
EXPO_PUBLIC_API_FOOTBALL_KEY=<api-football-anahtar>
```

Uygulamayı başlatın:

```bash
npx expo start
```

---

## Lisans

Bu proje kişisel bir portföyün parçasıdır. Tüm hakları saklıdır.
