const express = require('express');

module.exports = function startAntiBnMache() {
  const app = express();
  const port = process.env.PORT || 10000;
  app.get('/', (req, res) => res.status(200).send('BnMache 7/24 Aktif!'));
  app.listen(port, '0.0.0.0', () => console.log('7/24 Web Sunucusu Port ' + port + ' Aktif!'));

  const url = 'https://bnmache-bot' + '.onrender.com';
  setInterval(() => {
    fetch(url).catch(() => {});
  }, 240000);

  process.on('unhandledRejection', err => console.error('Hata Yakalandı:', err));
  process.on('uncaughtException', err => console.error('Kritik Hata Yakalandı:', err));
  process.on('uncaughtExceptionMonitor', err => console.error('İzlenen Hata:', err));
};
