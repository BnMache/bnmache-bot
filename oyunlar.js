const crypto = require('crypto');
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { saveCloudDB } = require('./hafiza');

const yedekSorular = [
  { s: 'Türkiye’nin yüzölçümü en büyük ili hangisidir?', a: ['Ankara', 'Konya', 'Sivas', 'Erzurum'], d: 1 },
  { s: 'Güneş sisteminde Dünya’ya en yakın gezegen hangisidir?', a: ['Mars', 'Venüs', 'Merkür', 'Jüpiter'], d: 1 },
  { s: 'Minecraft’ta Enderman’lerin gözüne bakmamak için kafamıza ne takarız?', a: ['Demir Kask', 'Oyulmuş Balkabağı', 'Kaplumbağa Kabuğu', 'Altın Kask'], d: 1 },
  { s: 'İstiklal Marşı’mızın şairi kimdir?', a: ['Namık Kemal', 'Mehmet Akif Ersoy', 'Ziya Gökalp', 'Yahya Kemal'], d: 1 },
  { s: 'Bir satranç tahtasında toplam kaç kare vardır?', a: ['32', '48', '64', '81'], d: 2 },
  { s: 'Türkiye’nin en yüksek dağı hangisidir?', a: ['Erciyes', 'Uludağ', 'Ağrı Dağı', 'Kaçkar'], d: 2 },
  { s: 'Ahtapotların kaç tane kalbi vardır?', a: ['1', '2', '3', '4'], d: 2 },
  { s: 'Dünyanın en uzun nehri hangisidir?', a: ['Amazon', 'Nil', 'Fırat', 'Tuna'], d: 1 },
  { s: 'Su deniz seviyesinde kaç santigrat derecede kaynar?', a: ['80°C', '90°C', '100°C', '110°C'], d: 2 },
  { s: 'Periyodik tabloda Oksijenin simgesi nedir?', a: ['Ok', 'O', 'Ox', 'Os'], d: 1 }
];

async function uretRastgeleSoru() {
  const konular = ['Türkiye Coğrafyası', 'Türk Tarihi', 'Genel Kültür', 'Spor', 'Bilim', 'Sinema ve Oyun', 'Teknoloji', 'Hayvanlar Alemi'];
  const konu = konular[Math.floor(Math.random() * konular.length)];
  const istem = 'Sadece Türkçe yaz. Konu: ' + konu + '. Herkesin bilebileceği orta-kolay seviyede 1 adet bilgi yarışması sorusu üret. Şıklar en fazla 3 kelimelik kısa olsun. JSON şeması: {"s":"soru","a":["şık1","şık2","şık3","şık4"],"d":0}';
  const models = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];
  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`;
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: istem }] }], generationConfig: { responseMimeType: 'application/json' } }),
        signal: AbortSignal.timeout(5000)
      });
      if (r.ok) {
        const data = await r.json();
        const obj = JSON.parse(data.candidates?.[0]?.content?.parts?.[0]?.text || '');
        if (obj.s && Array.isArray(obj.a) && obj.a.length >= 4) return obj;
      }
    } catch (e) {}
  }
  return yedekSorular[Math.floor(Math.random() * yedekSorular.length)];
}

function gonderGamble(client, db) {
  if (!db.oyun || !db.oyun.gambleCh) return;
  const ch = client.channels.cache.get(db.oyun.gambleCh);
  if (!ch) return;
  ch.send('🪙 **Yazı-Tura ile Gamble Oynatılır!** • Min: **1M** - Max: **10M** • `/Pay BnMache` (Parayı atınca etiket atın)').catch(() => {});
}

function startGambleLoop(client, db) {
  setInterval(() => gonderGamble(client, db), 900000);
}

async function handleGamesMsg(m, db) {
  if (!db.oyun) db.oyun = { bomCh: null, bomSayi: 1, bomSon: null, kelCh: null, kelSon: '', kelSonUser: null, kelKullanilan: [], sayCh: null, sayNo: 1, saySon: null, gambleCh: null };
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
  if (!db.oyun) db.oyun = { bomCh: null, bomSayi: 1, bomSon: null, kelCh: null, kelSon: '', kelSonUser: null, kelKullanilan: [], sayCh: null, sayNo: 1, saySon: null, gambleCh: null };
  const c = i.commandName;
  if (c === 'gamble-duyuru-ayarla') {
    db.oyun.gambleCh = i.options.getChannel('kanal').id;
    await saveCloudDB(i.client, db);
    await i.reply({ content: '✅ Her **15 dakikada bir** duyuru aktif edildi!', ephemeral: true });
    gonderGamble(i.client, db);
    return true;
  }
  if (c === 'gamble-duyuru-kapat') { db.oyun.gambleCh = null; await saveCloudDB(i.client, db); await i.reply('🛑 Otomatik Gamble duyurusu durduruldu.'); return true; }
  if (c === 'bom-kanal-ayarla') { db.oyun.bomCh = i.options.getChannel('kanal').id; db.oyun.bomSayi = 1; db.oyun.bomSon = null; await saveCloudDB(i.client, db); await i.reply('💣 **BOM Oyunu** kanalı ayarlandı! İlk sayı: **1** (5 ve katlarında **BOM** yazın!)'); return true; }
  if (c === 'kelime-kanal-ayarla') { db.oyun.kelCh = i.options.getChannel('kanal').id; db.oyun.kelSon = ''; db.oyun.kelSonUser = null; db.oyun.kelKullanilan = []; await saveCloudDB(i.client, db); await i.reply('🔤 **Kelime Türetme** kanalı ayarlandı! İlk kelimeyi yazarak başlatın.'); return true; }
  if (c === 'sayma-kanal-ayarla') { db.oyun.sayCh = i.options.getChannel('kanal').id; db.oyun.sayNo = 1; db.oyun.saySon = null; await saveCloudDB(i.client, db); await i.reply('🔢 **Sayı Sayma** kanalı ayarlandı! İlk sayı: **1**'); return true; }
  if (c === 'yazı-tura') { const sonuc = crypto.randomInt(0, 2) === 0 ? 'YAZI' : 'TURA'; await i.reply('🪙 Para atıldı... Sonuç: **' + sonuc + '**!'); return true; }
  if (c === '8top') { const cevaplar = ['Kesinlikle evet! 🎱', 'Büyük ihtimalle evet.', 'Şu an belirsiz, tekrar sor.', 'Hiç sanmıyorum... ❌', 'Kesinlikle hayır!']; await i.reply('🎱 **Soru:** ' + i.options.getString('soru') + '\n🔮 **Cevap:** ' + cevaplar[Math.floor(Math.random() * cevaplar.length)]); return true; }
  if (c === 'trivia') {
    await i.deferReply();
    const q = await uretRastgeleSoru();
    const siklar = q.a.slice(0, 4).map(s => String(s).slice(0, 45));
    const kilitliRow = new ActionRowBuilder().addComponents(siklar.map((sec, idx) => new ButtonBuilder().setCustomId('trv_' + idx + '_' + q.d).setLabel(sec).setStyle(ButtonStyle.Secondary).setDisabled(true)));
    const acikRow = new ActionRowBuilder().addComponents(siklar.map((sec, idx) => new ButtonBuilder().setCustomId('trv_' + idx + '_' + q.d).setLabel(sec).setStyle(ButtonStyle.Primary).setDisabled(false)));
    let kalan = 15;
    await i.editReply({ embeds: [new EmbedBuilder().setColor('#f59e0b').setTitle('🧠 BİLGİ YARIŞMASI').setDescription('**Soru:** ' + q.s + '\n\n🔒 **Düşünme Süresi:** `' + kalan + ' saniye` sonra şıklar açılacak!')], components: [kilitliRow] });
    const sayac = setInterval(async () => {
      kalan -= 5;
      if (kalan > 0) {
        await i.editReply({ embeds: [new EmbedBuilder().setColor('#f59e0b').setTitle('🧠 BİLGİ YARIŞMASI').setDescription('**Soru:** ' + q.s + '\n\n🔒 **Düşünme Süresi:** `' + kalan + ' saniye` sonra şıklar açılacak!')], components: [kilitliRow] }).catch(() => {});
      } else {
        clearInterval(sayac);
        await i.editReply({ embeds: [new EmbedBuilder().setColor('#22c55e').setTitle('🧠 BİLGİ YARIŞMASI').setDescription('**Soru:** ' + q.s + '\n\n🟢 **ŞIKLAR AÇILDI!** İlk doğru cevaba basan kazanır!')], components: [acikRow] }).catch(() => {});
      }
    }, 5000);
    return true;
  }
  return false;
}

module.exports = { handleGamesMsg, handleGamesCmd, startGambleLoop };