module.exports = async function askMache(m) {
  const soru = m.content.slice(6).trim();
  if (!soru) return m.reply('Efendim? Benimle konuşmak için `!mache` yazıp yanına mesajını ekle!');
  if (!process.env.GEMINI_API_KEY) return m.reply('⚠️ Render paneline `GEMINI_API_KEY` eklenmemiş!');
  await m.channel.sendTyping();
  try {
    const h = 'https://googleapis.com';
    const url = 'https://' + h + '/v1beta/models/gemini-2.5-flash:generateContent?key=' + process.env.GEMINI_API_KEY;
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: 'Sen BnMache Discord sunucusunun samimi, esprili ve yardımcı yapay zeka asistanısın. Kısa ve doğal Türkçe cevap ver. Kullanıcı (' + m.author.username + ') diyor ki: ' + soru }] }] })
    });
    const d = await r.json();
    const cevap = d.candidates?.[0]?.content?.parts?.[0]?.text || 'Şu an kafam biraz karıştı, tekrar sorar mısın?';
    return m.reply(cevap.slice(0, 1950));
  } catch (e) {
    return m.reply('⚠️ Yapay zekaya bağlanırken ufak bir sorun oluştu.');
  }
};
