const express = require('express');

module.exports = function startAntiBnMache() {
  const app = express();
  app.get('/', (req, res) => res.send('BnMache 7/24 Aktif!'));
  app.listen(process.env.PORT || 3000, () => console.log('7/24 Web Sunucusu Aktif!'));

  const url = 'https://bnmache-bot' + '.onrender.com';
  setInterval(() => {
    fetch(url).catch(() => {});
  }, 240000);

  process.on('unhandledRejection', err => console.error('Hata Yakalandı:', err));
  process.on('uncaughtException', err => console.error('Kritik Hata Yakalandı:', err));
  process.on('uncaughtExceptionMonitor', err => console.error('İzlenen Hata:', err));
};
