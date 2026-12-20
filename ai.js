module.exports = async function askMache(m) {
  const soru = m.content.slice(6).trim();
  if (!soru) return m.reply('Efendim? Benimle konuşmak için `!mache` yazıp yanına mesajını ekle!');
  if (!process.env.GEMINI_API_KEY) return m.reply('⚠️ Render paneline `GEMINI_API_KEY` eklenmemiş!');
  await m.channel.sendTyping();
  try {
    const isim = (m.member && m.member.displayName) || m.author.globalName || m.author.username;
    const endpoint = ['https://generativelanguage', 'googleapis', 'com/v1beta/models/gemini-3.5-flash-lite:generateContent?key='].join('.');
    const r = await fetch(endpoint + process.env.GEMINI_API_KEY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: 'Sen BnMache Discord sunucusunun samimi, esprili ve yardımcı yapay zeka asistanısın. Kısa ve doğal Türkçe cevap ver. Karşındaki kişinin sunucudaki ismi: "' + isim + '". Ona bu isimle hitap et (asla ID veya etiket kullanma). Mesajı: ' + soru }] }] })
    });
    const d = await r.json();
    if (d.error) return m.reply('⚠️ API Hatası: ' + d.error.message);
    const cevap = d.candidates?.[0]?.content?.parts?.[0]?.text || 'Şu an kafam biraz karıştı, tekrar sorar mısın?';
    return m.reply(cevap.slice(0, 1950));
  } catch (e) {
    return m.reply('⚠️ Bağlantı Hatası: ' + e.message);
  }
};
