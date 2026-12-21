const express = require('express');

module.exports = function startAntiBnMache(client) {
  const app = express();
  const port = process.env.PORT || 10000;

  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    next();
  });

  app.get('/', (req, res) => res.status(200).send('BnMache 7/24 Aktif!'));

  app.get('/api/durum', async (req, res) => {
    try {
      const g = client && client.guilds && client.guilds.cache.first();
      if (!g) return res.json({ aktif: false, toplam: 0, uyeler: [], ikon: '' });
      if (g.members.cache.size < 5) await g.members.fetch({ limit: 40 }).catch(() => {});
      const uyeler = g.members.cache
        .filter(m => !m.user.bot)
        .first(30)
        .map(m => ({
          ad: m.displayName || m.user.username,
          avatar: m.user.displayAvatarURL({ extension: 'png', size: 128 })
        }));
      const ikon = g.iconURL({ extension: 'png', size: 128 }) || client.user.displayAvatarURL({ extension: 'png', size: 128 });
      return res.json({ aktif: Boolean(client.readyAt), toplam: g.memberCount, uyeler, ikon });
    } catch (e) {
      return res.json({ aktif: true, toplam: 0, uyeler: [], ikon: '' });
    }
  });

  app.listen(port, '0.0.0.0', () => console.log('7/24 Web Sunucusu Port ' + port + ' Aktif!'));

  const url = ['https://bnmache-bot', 'onrender', 'com'].join('.');
  setInterval(() => fetch(url).catch(() => {}), 240000);

  process.on('unhandledRejection', err => console.error('Hata Yakalandı:', err));
  process.on('uncaughtException', err => console.error('Kritik Hata Yakalandı:', err));
};
