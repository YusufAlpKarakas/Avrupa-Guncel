const express = require('express');
const bodyParser = require('body-parser');
const { Expo } = require('expo-server-sdk');
const fetch = require('node-fetch'); // node-fetch yüklü olmalı (npm install node-fetch)

const app = express();
app.use(bodyParser.json());

const expo = new Expo();
let savedTokens = []; // Tokenları burada tutuyoruz (şimdilik hafızada)
let sonHaberBaslik = ''; // En son gönderilen haber başlığı

// Kullanıcıdan gelen push token'ı kayıt et
app.post('/kayit-token', (req, res) => {
  const { token } = req.body;
  if (token && !savedTokens.includes(token)) {
    savedTokens.push(token);
    console.log('Yeni token kaydedildi:', token);
  }
  res.json({ success: true });
});

// Manuel olarak push gönderme (isteğe bağlı)
app.post('/push-gonder', async (req, res) => {
  const { title, body } = req.body;

  let messages = [];
  for (let pushToken of savedTokens) {
    if (!Expo.isExpoPushToken(pushToken)) {
      console.error('Geçersiz token:', pushToken);
      continue;
    }
    messages.push({
      to: pushToken,
      sound: 'default',
      title: title || 'Bildirim',
      body: body || 'Yeni bir bildirim var!',
      data: { withSome: 'data' },
    });
  }

  let chunks = expo.chunkPushNotifications(messages);
  let tickets = [];

  for (let chunk of chunks) {
    try {
      let ticketChunk = await expo.sendPushNotificationsAsync(chunk);
      tickets.push(...ticketChunk);
    } catch (error) {
      console.error(error);
    }
  }

  res.json({ success: true, tickets });
});

// Otomatik olarak her dakika haber kontrol et
const haberKontrolEt = async () => {
  try {
    const response = await fetch("https://api.zeytinburnu.bel.tr:17443/v1/mobil_anasayfa/haberler");
    const json = await response.json();

    if (!Array.isArray(json)) return;

    const sonHaber = json[0];

    if (sonHaber?.baslik && sonHaber.baslik !== sonHaberBaslik) {
      console.log('Yeni haber bulundu:', sonHaber.baslik);
      sonHaberBaslik = sonHaber.baslik;

      let messages = [];
      for (let pushToken of savedTokens) {
        if (!Expo.isExpoPushToken(pushToken)) continue;

        messages.push({
          to: pushToken,
          sound: 'default',
          title: 'Yeni Haber!',
          body: sonHaber.baslik,
          data: { haberId: sonHaber.id || null },
        });
      }

      let chunks = expo.chunkPushNotifications(messages);
      for (let chunk of chunks) {
        try {
          await expo.sendPushNotificationsAsync(chunk);
        } catch (error) {
          console.error('Push gönderim hatası:', error);
        }
      }
    }
  } catch (err) {
    console.error('Haber kontrol hatası:', err);
  }
};

// Her 1 dakikada bir çalıştır
setInterval(haberKontrolEt, 60 * 1000);

// Sunucuyu başlat
const PORT = 3000;
app.listen(PORT, () => console.log(`Backend ${PORT} portunda çalışıyor`));