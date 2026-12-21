const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { saveCloudDB } = require('./hafiza');

const sorular = [
  { s: 'Osmanlı Devleti’nde ilk resmi gazete olan Takvim-i Vekayi hangi padişah döneminde çıkarılmıştır?', a: ['III. Selim', 'II. Mahmud', 'Abdülmecid', 'II. Abdülhamid'], d: 1 },
  { s: 'Dünya üzerinde kendi uydusuna sahip olan ilk ve tek cüce gezegen Plüton’un en büyük uydusunun adı nedir?', a: ['Titan', 'Europa', 'Charon', 'Ganymede'], d: 2 },
  { s: 'Periyodik tabloda atom numarası 79 olan ve "Au" simgesiyle gösterilen element hangisidir?', a: ['Gümüş', 'Platin', 'Altın', 'Cıva'], d: 2 },
  { s: 'İstiklal Marşı’nın bestecisi Osman Zeki Üngör’den önceki ilk bestesini kim yapmıştır?', a: ['Ali Rıfat Çağatay', 'Cemal Reşit Rey', 'Ahmet Adnan Saygun', 'İsmail Zühtü'], d: 0 },
  { s: 'Yüzölçümü bakımından dünyanın en büyük gölü olan Hazar Denizi’ne kıyısı OLMAYAN ülke hangisidir?', a: ['Kazakistan', 'Türkmenistan', 'Özbekistan', 'Azerbaycan'], d: 2 },
  { s: 'Nobel Edebiyat Ödülü’nü reddeden ilk yazar kimdir?', a: ['Albert Camus', 'Jean-Paul Sartre', 'Ernest Hemingway', 'Samuel Beckett'], d: 1 },
  { s: 'İnsan vücudundaki en küçük kemik olan "Üzengi" kemiği hangi organımızda bulunur?', a: ['Burun', 'El Bileği', 'Orta Kulak', 'Ayak Parmağı'], d: 2 },
  { s: 'Minecraft tarihinde "Far Lands" (Uzak Diyarlar) hatası hangi sürümden itibaren tamamen kaldırılmıştır?', a: ['Beta 1.8', 'Release 1.0', 'Beta 1.7.3', 'Release 1.2.5'], d: 0 },
  { s: 'Fatih Sultan Mehmet’in İstanbul’u fethettiği 1453 yılında Bizans İmparatoru kimdi?', a: ['VIII. İoannis', 'XI. Konstantinos', 'II. Manuel', 'XIV. İoannis'], d: 1 },
  { s: 'Işığın boşluktaki hızı saniyede yaklaşık kaç kilometredir?', a: ['150.000 km', '300.000 km', '450.000 km', '600.000 km'], d: 1 }
];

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
    const q = sorular[Math.floor(Math.random() * sorular.length)];
    const row = new ActionRowBuilder().addComponents(q.a.map((sec, idx) => new ButtonBuilder().setCustomId('trv_' + idx + '_' + q.d).setLabel(sec).setStyle(ButtonStyle.Primary)));
    await i.reply({ embeds: [new EmbedBuilder().setColor('#f59e0b').setTitle('🧠 ZORLU BİLGİ YARIŞMASI • ÖDÜL: 5M 💰').setDescription('**Soru:** ' + q.s + '\n\n*İlk doğru cevaba basan 5M ödülü kapar!*')], components: [row] });
    return true;
  }
  return false;
}

module.exports = { handleGamesMsg, handleGamesCmd };
