const gecmis = new Map();
const opt = { allowedMentions: { repliedUser: false } };
const modeller = ['gemini-3.5-flash-lite', 'gemini-3-flash', 'gemini-2.5-flash'];

module.exports = async function askMache(m) {
  const soru = m.content.slice(6).trim();
  if (!soru) return m.reply({ content: 'Efendim? Benimle konuşmak için `!mache` yazıp yanına mesajını ekle!', ...opt });
  if (!process.env.GEMINI_API_KEY) return m.reply({ content: '⚠️ Render paneline `GEMINI_API_KEY` eklenmemiş!', ...opt });
  await m.channel.sendTyping();

  const isim = (m.member && m.member.displayName) || m.author.globalName || m.author.username;
  const h = gecmis.get(m.channel.id) || [];
  h.push({ role: 'user', parts: [{ text: isim + ': ' + soru }] });
  if (h.length > 12) h.splice(0, h.length - 12);

  for (const model of modeller) {
    try {
      const endpoint = ['https://generativelanguage', 'googleapis', 'com/v1beta/models/' + model + ':generateContent?key='].join('.');
      const r = await fetch(endpoint + process.env.GEMINI_API_KEY, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: 'Sen BnMache Discord sunucusunun samimi, esprili ve yardımcı yapay zeka asistanısın. Kısa ve doğal Türkçe cevap ver. Kişilere sunucudaki isimleriyle hitap et (asla ID kullanma) ve önceki konuşma geçmişini hatırlayarak sohbete kaldığı yerden devam et.' }] },
          contents: h
        })
      });
      const d = await r.json();
      if (d.error) continue;
      const cevap = d.candidates?.[0]?.content?.parts?.[0]?.text;
      if (cevap) {
        h.push({ role: 'model', parts: [{ text: cevap }] });
        gecmis.set(m.channel.id, h);
        return m.reply({ content: cevap.slice(0, 1950), ...opt });
      }
    } catch (e) {}
  }
  return m.reply({ content: '⏳ Şu an sunucular çok yoğun, birkaç saniye sonra tekrar yaz!', ...opt });
};
