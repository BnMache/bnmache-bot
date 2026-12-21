const express = require('express');

module.exports = function startAntiBnMache(client) {
  const app = express();
  const port = process.env.PORT || 10000;

  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    next();
  });

  app.get('/', (req, res) => res.status(200).send('BnMache 7/24 Aktif!'));

  app.get('/api/durum', (req, res) => {
    const g = client && client.guilds && client.guilds.cache.first();
    const uyeler = g
      ? g.members.cache.filter(m => !m.user.bot).first(25).map(m => ({
          ad: m.displayName || m.user.username,
          avatar: m.user.displayAvatarURL({ extension: 'png', size: 128 })
        }))
      : [];
    res.json({ aktif: Boolean(client && client.readyAt), toplam: g ? g.memberCount : 0, uyeler });
  });

  app.listen(port, '0.0.0.0', () => console.log('7/24 Web Sunucusu Port ' + port + ' Aktif!'));

  const url = 'https://bnmache-bot' + '.onrender.com';
  setInterval(() => fetch(url).catch(() => {}), 240000);

  process.on('unhandledRejection', err => console.error('Hata Yakalandı:', err));
  process.on('uncaughtException', err => console.error('Kritik Hata Yakalandı:', err));
};
