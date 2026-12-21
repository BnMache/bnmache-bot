const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { saveCloudDB } = require('./hafiza');

async function uretRastgeleSoru() {
  const konular = ['Dünya Tarihi', 'Astronomi', 'Coğrafya', 'Bilim ve Fizik', 'Edebiyat', 'Oyun Dünyası', 'Biyoloji', 'Mitoloji', 'Teknoloji'];
  const konu = konular[Math.floor(Math.random() * konular.length)];
  const modeller = ['gemini-3.5-flash-lite', 'gemini-2.5-flash'];
  const istem = 'Konu: ' + konu + '. Türkçe, zor ve özgün 1 adet bilgi yarışması sorusu üret. Şıklar en fazla 3-4 kelimelik kısa olsun. Sadece saf JSON döndür: {"s":"soru","a":["şık1","şık2","şık3","şık4"],"d":0}';

  for (const model of modeller) {
    try {
      const url = ['https://generativelanguage', 'googleapis', 'com/v1beta/models/' + model + ':generateContent?key='].join('.') + process.env.GEMINI_API_KEY;
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: istem }] }] }),
        signal: AbortSignal.timeout(3500)
      });
      const data = await r.json();
      const raw = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const eslesme = raw.match(/\{[\s\S]*\}/);
      if (eslesme) {
        const obj = JSON.parse(eslesme[0]);
        if (obj.s && Array.isArray(obj.a) && obj.a.length >= 4) return obj;
      }
    } catch (e) {}
  }

  const otdb = await (await fetch(['https://opentdb', 'com/api', 'php?amount=1&difficulty=hard&type=multiple'].join('.'), { signal: AbortSignal.timeout(3000) })).json();
  const item = otdb.results[0];
  const decode = t => t.replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&amp;/g, '&');
  const siklar = [...item.incorrect_answers.map(decode)];
  const dogruIdx = Math.floor(Math.random() * 4);
  siklar.splice(dogruIdx, 0, decode(item.correct_answer));
  return { s: decode(item.question), a: siklar, d: dogruIdx };
}

async function handleGamesMsg(m, db) {
  if (!db.oyun) db.oyun = { bomCh: null, bomSayi: 1, bomSon: null, kelCh: null, kelSon: '', kelSonUser: null, kelKullanilan: [], sayCh: null, sayNo: 1, saySon: null };
  const o = db.oyun, txt = m.content.trim(), low = txt.toLocaleLowerCase('tr-TR');

  if (o.bomCh && m.channel.id === o.bomCh) {
    const beklenen = o.bomSayi, isBom = beklenen % 5 === 0, dogruMu = isBom ? low === 'bom' : txt === String(beklenen);
    if (o.bomSon === m.author.id || !dogruMu) {
      await m.react('💥').catch(() => {});
      m.reply({ content: '💥 **PATLADIN!** ' + (o.bomSon === m.author.id ? 'Üst üste yazamazsın!' : 'Doğrusu **' + (isBom ? 'BOM' : beklenen) + '** olmalıydı!') + ' Oyun **1**\'den yeniden başladı.', allowedMentions: { repliedUser: false } });
      o.bomSayi = 1; o.bomSon = null; return saveCloudDB(m.client, db);
    }
    await m.react('✅').catch(() => {}); o.bomSayi++; o.bomSon = m.author.id; return saveCloudDB(m.client, db);
  }

  if (o.sayCh && m.channel.id === o.sayCh) {
    if (o.saySon === m.author.id || txt !== String(o.sayNo)) {
      await m.react('❌').catch(() => {});
      m.reply({ content: '❌ **HATA!** ' + (o.saySon === m.author.id ? 'Üst üste yazamazsın!' : 'Sıradaki sayı **' + o.sayNo + '** olmalıydı!') + ' Seri sıfırlandı, tekrar **1**!', allowedMentions: { repliedUser: false } });
      o.sayNo = 1; o.saySon = null; return saveCloudDB(m.client, db);
    }
    await m.react('✅').catch(() => {}); o.sayNo++; o.saySon = m.author.id; return saveCloudDB(m.client, db);
  }

  if (o.kelCh && m.channel.id === o.kelCh) {
    if (txt.includes(' ') || !/^[a-zçğıöşü]+$/i.test(txt) || txt.length < 2) return m.delete().catch(() => {});
    if (o.kelSonUser === m.author.id) { await m.delete().catch(() => {}); return m.channel.send('⚠️ <@' + m.author.id + '> üst üste kelime yazamazsın!').then(x => setTimeout(() => x.delete().catch(() => {}), 3000)); }
    if (o.kelSon) {
      const sonHarf = o.kelSon.slice(-1);
      if (low[0] !== sonHarf) { await m.delete().catch(() => {}); return m.channel.send('⚠️ <@' + m.author.id + '> kelime **' + sonHarf.toLocaleUpperCase('tr-TR') + '** harfi ile başlamalı!').then(x => setTimeout(() => x.delete().catch(() => {}), 3000)); }
      if (o.kelKullanilan.includes(low)) { await m.delete().catch(() => {}); return m.channel.send('⚠️ Bu kelime daha önce kullanıldı!').then(x => setTimeout(() => x.delete().catch(() => {}), 3000)); }
    }
    await m.react('✅').catch(() => {}); o.kelSon = low; o.kelSonUser = m.author.id; o.kelKullanilan.push(low);
    if (o.kelKullanilan.length > 200) o.kelKullanilan.shift();
    return saveCloudDB(m.client, db);
  }
}

async function handleGamesCmd(i, db) {
  if (!db.oyun) db.oyun = { bomCh: null, bomSayi: 1, bomSon: null, kelCh: null, kelSon: '', kelSonUser: null, kelKullanilan: [], sayCh: null, sayNo: 1, saySon: null };
  const c = i.commandName;
  if (c === 'bom-kanal-ayarla') { db.oyun.bomCh = i.options.getChannel('kanal').id; db.oyun.bomSayi = 1; db.oyun.bomSon = null; await saveCloudDB(i.client, db); await i.reply('💣 **BOM Oyunu** kanalı ayarlandı! İlk sayı: **1** (5 ve katlarında **BOM** yazın!)'); return true; }
  if (c === 'kelime-kanal-ayarla') { db.oyun.kelCh = i.options.getChannel('kanal').id; db.oyun.kelSon = ''; db.oyun.kelSonUser = null; db.oyun.kelKullanilan = []; await saveCloudDB(i.client, db); await i.reply('🔤 **Kelime Türetme** kanalı ayarlandı! İlk kelimeyi yazarak başlatın.'); return true; }
  if (c === 'sayma-kanal-ayarla') { db.oyun.sayCh = i.options.getChannel('kanal').id; db.oyun.sayNo = 1; db.oyun.saySon = null; await saveCloudDB(i.client, db); await i.reply('🔢 **Sayı Sayma** kanalı ayarlandı! İlk sayı: **1**'); return true; }
  if (c === 'yazı-tura') { await i.reply('🪙 Para atıldı... Sonuç: **' + (Math.random() < 0.5 ? 'YAZI' : 'TURA') + '**!'); return true; }
  if (c === '8top') { const cevaplar = ['Kesinlikle evet! 🎱', 'Büyük ihtimalle evet.', 'Şu an belirsiz, tekrar sor.', 'Hiç sanmıyorum... ❌', 'Kesinlikle hayır!']; await i.reply('🎱 **Soru:** ' + i.options.getString('soru') + '\n🔮 **Cevap:** ' + cevaplar[Math.floor(Math.random() * cevaplar.length)]); return true; }
  if (c === 'trivia') {
    await i.deferReply();
    try {
      const q = await uretRastgeleSoru();
      const siklar = q.a.slice(0, 4).map(s => String(s).slice(0, 45));
      const kilitliRow = new ActionRowBuilder().addComponents(siklar.map((sec, idx) => new ButtonBuilder().setCustomId('trv_' + idx + '_' + q.d).setLabel(sec).setStyle(ButtonStyle.Secondary).setDisabled(true)));
      const acikRow = new ActionRowBuilder().addComponents(siklar.map((sec, idx) => new ButtonBuilder().setCustomId('trv_' + idx + '_' + q.d).setLabel(sec).setStyle(ButtonStyle.Primary).setDisabled(false)));
      let kalan = 15;
      await i.editReply({ embeds: [new EmbedBuilder().setColor('#f59e0b').setTitle('🧠 RASTGELE ZORLU TRIVIA • ÖDÜL: 5M 💰').setDescription('**Soru:** ' + q.s + '\n\n🔒 **Düşünme Süresi:** `' + kalan + ' saniye` sonra şıklar açılacak!')], components: [kilitliRow] });
      const sayac = setInterval(async () => {
        kalan -= 5;
        if (kalan > 0) {
          await i.editReply({ embeds: [new EmbedBuilder().setColor('#f59e0b').setTitle('🧠 RASTGELE ZORLU TRIVIA • ÖDÜL: 5M 💰').setDescription('**Soru:** ' + q.s + '\n\n🔒 **Düşünme Süresi:** `' + kalan + ' saniye` sonra şıklar açılacak!')], components: [kilitliRow] }).catch(() => {});
        } else {
          clearInterval(sayac);
          await i.editReply({ embeds: [new EmbedBuilder().setColor('#22c55e').setTitle('🧠 RASTGELE ZORLU TRIVIA • ÖDÜL: 5M 💰').setDescription('**Soru:** ' + q.s + '\n\n🟢 **ŞIKLAR AÇILDI!** İlk doğru cevaba basan 5M ödülü kapar!')], components: [acikRow] }).catch(() => {});
        }
      }, 5000);
    } catch (e) {
      await i.editReply('⚠️ Bağlantı gecikti, tekrar `/trivia` yaz!');
    }
    return true;
  }
  return false;
}

module.exports = { handleGamesMsg, handleGamesCmd };
