const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { saveCloudDB } = require('./hafiza');
const LT = String.fromCharCode(60);

function parseSure(txt) {
  const m = String(txt).toLowerCase().trim().match(/^(\d+)\s*(saniye|sn|s|dakika|dk|d|saat|sa|h|gün|gun|g)?$/);
  if (!m) return null;
  const val = parseInt(m[1], 10), u = m[2] || 'dk';
  if (u.startsWith('s') && u !== 'saat' && u !== 'sa') return val;
  if (u === 'saat' || u === 'sa' || u === 'h') return val * 3600;
  if (u === 'gün' || u === 'gun' || u === 'g') return val * 86400;
  return val * 60;
}

function gwRow(cnt, dis = false) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('gw_join').setLabel('🎟️ Katıl • ' + cnt).setStyle(ButtonStyle.Primary).setDisabled(dis),
    new ButtonBuilder().setCustomId('gw_leave').setLabel('Çık').setStyle(ButtonStyle.Secondary).setDisabled(dis),
    new ButtonBuilder().setCustomId('gw_list').setLabel('Liste').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('gw_end').setLabel('Bitir').setStyle(ButtonStyle.Danger).setDisabled(dis)
  );
}

async function openTicket(i, tur, db) {
  const existing = i.guild.channels.cache.find(c => c.topic === 'ticket-' + i.user.id);
  if (existing) return i.reply({ content: '❌ Zaten açık bir talebin var: ' + LT + '#' + existing.id + '>', ephemeral: true });
  db.ticketSayac = (db.ticketSayac || 0) + 1;
  const slug = tur.toLowerCase().replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const ch = await i.guild.channels.create({
    name: 'ticket-' + db.ticketSayac + '-' + slug,
    type: ChannelType.GuildText,
    topic: 'ticket-' + i.user.id,
    permissionOverwrites: [
      { id: i.guild.id, deny: [PermissionFlagsBits.ViewChannel] },
      { id: i.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.AttachFiles] },
      { id: i.client.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks, PermissionFlagsBits.ManageChannels] }
    ]
  });
  await ch.send({ content: LT + '@' + i.user.id + '>', embeds: [new EmbedBuilder().setColor('#5865F2').setTitle('🎫 ' + tur).setDescription('Merhaba ' + LT + '@' + i.user.id + '>, talebin açıldı! Yetkililer ilgilenecektir.')], components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('ticket_kapat').setLabel('🔒 Talebi Kapat').setStyle(ButtonStyle.Danger))] });
  const tLog = db.ticketLog && (i.guild.channels.cache.get(db.ticketLog) || await i.guild.channels.fetch(db.ticketLog).catch(() => null));
  if (tLog) tLog.send({ embeds: [new EmbedBuilder().setColor('#38bdf8').setTitle('🎫 Ticket Açıldı').setDescription('👤 **Açan:** ' + LT + '@' + i.user.id + '>\n📂 **Tür:** ' + tur + '\n📍 **Kanal:** ' + LT + '#' + ch.id + '>').setTimestamp()] }).catch(() => {});
  saveCloudDB(i.client, db);
  return i.reply({ content: '✅ Talebin açıldı: ' + LT + '#' + ch.id + '>', ephemeral: true });
}

async function handleCekilis(i, db) {
  const odul = i.options.getString('odul'), kazananSayi = Math.max(1, i.options.getInteger('kazanan')), sn = parseSure(i.options.getString('sure'));
  if (!sn || sn < 5) return i.reply({ content: '❌ Geçersiz süre! Örnek: `1 gün`, `6 saat`, `30 dakika`, `45 saniye`', ephemeral: true });
  const r1 = i.options.getRole('sans-rol-1'), r2 = i.options.getRole('sans-rol-2'), gRol = i.options.getRole('gerekli-rol'), gDavet = i.options.getInteger('gerekli-davet') || 0;
  const bitis = Math.floor(Date.now() / 1000) + sn; db.sonOdul = odul;
  const sart = (gRol ? LT + '@&' + gRol.id + '> rolü ' : '') + (gDavet > 0 ? 'En az ' + gDavet + ' davet' : '') || 'Açık Katılım';
  const sans = (r1 ? '\n⚡ **Ekstra Şans (2x):** ' + LT + '@&' + r1.id + '>' : '') + (r2 ? '\n🔥 **VIP Şans (3x):** ' + LT + '@&' + r2.id + '>' : '');
  const gwData = { channelId: i.channel.id, odul, kazananSayi, bitis, sart, sans, r1: r1 ? r1.id : null, r2: r2 ? r2.id : null, gRol: gRol ? gRol.id : null, gDavet, set: new Set(), isimler: new Map(), bitti: false };
  const emb = new EmbedBuilder().setColor('#0ea5e9').setAuthor({ name: i.guild.name + ' • Ödül Havuzu', iconURL: i.guild.iconURL({ dynamic: true }) }).setTitle('👑 ' + odul).setDescription('⏳ **Kalan Süre:** ' + LT + 't:' + bitis + ':R> (' + LT + 't:' + bitis + ':f>)\n🏅 **Talihli Sayısı:** `' + kazananSayi + ' Kişi`\n📌 **Koşul:** ' + sart + sans + '\n🎙️ **Sponsor:** ' + LT + '@' + i.user.id + '>').setFooter({ text: 'Katılmak için aşağıdaki 🎟️ Katıl butonuna dokun!' });
  const msg = await i.reply({ embeds: [emb], components: [gwRow(0)], fetchReply: true });
  db.gwMap.set(msg.id, gwData); await saveCloudDB(i.client, db);
}

async function endSingleGw(msg, gw, db) {
  gw.bitti = true; const havuz = [];
  for (const uid of gw.set) { havuz.push(uid); const mem = msg.guild.members.cache.get(uid); const h1 = mem && gw.r1 && mem.roles.cache.has(gw.r1); const h2 = mem && gw.r2 && mem.roles.cache.has(gw.r2); if (h1 && h2) { havuz.push(uid, uid, uid, uid); } else if (h2) { havuz.push(uid, uid); } else if (h1) { havuz.push(uid); } }
  db.sonHavuz = havuz; db.sonOdul = gw.odul;
  const kazananlar = [], secilen = new Set();
  while (kazananlar.length < gw.kazananSayi && secilen.size < gw.set.size && havuz.length > 0) { const rnd = havuz[Math.floor(Math.random() * havuz.length)]; if (!secilen.has(rnd)) { secilen.add(rnd); kazananlar.push(LT + '@' + rnd + '>'); } }
  const winText = kazananlar.length ? kazananlar.join(', ') : 'Katılım olmadı';
  const endEmb = new EmbedBuilder().setColor('#f59e0b').setTitle('🏆 SONUÇLANDI • ' + gw.odul).setDescription('👑 **Kazanan Talihli(ler):** ' + winText + '\n🎟️ **Toplam Bilet:** `' + gw.set.size + ' Katılımcı`').setFooter({ text: 'BnMache Etkinlik Sistemi' });
  await msg.edit({ content: kazananlar.length ? '🎉 Tebrikler ' + winText + '! **' + gw.odul + '** ödülünü kazandınız!' : '❌ Yeterli katılım olmadı.', embeds: [endEmb], components: [gwRow(gw.set.size, true)] }).catch(() => {});
  await saveCloudDB(msg.client, db);
}

async function handleGwButton(b, db) {
  const gw = db.gwMap.get(b.message.id); if (!gw) return b.reply({ content: '⚠️ Bu etkinlik sona ermiş.', ephemeral: true });
  if (b.customId === 'gw_list') return b.reply({ content: '📋 **Katılımcı Listesi (' + gw.set.size + '):**\n' + (Array.from(gw.set).map((id, x) => (x + 1) + '. ' + LT + '@' + id + '>').join('\n') || 'Henüz katılan yok.'), ephemeral: true });
  if (gw.bitti) return b.reply({ content: '❌ Bu etkinlik sona erdi!', ephemeral: true });
  if (b.customId === 'gw_end') { if (!b.member.permissions.has(PermissionFlagsBits.ManageEvents)) return b.reply({ content: '❌ Sadece yetkililer bitirebilir!', ephemeral: true }); await b.deferUpdate(); return endSingleGw(b.message, gw, db); }
  if (b.customId === 'gw_leave') { if (!gw.set.has(b.user.id)) return b.reply({ content: 'Zaten listede değilsin.', ephemeral: true }); gw.set.delete(b.user.id); await b.update({ components: [gwRow(gw.set.size)] }); return saveCloudDB(b.client, db); }
  if (gw.gRol && !b.member.roles.cache.has(gw.gRol)) return b.reply({ content: '❌ Katılmak için ' + LT + '@&' + gw.gRol + '> rolü gerekli!', ephemeral: true });
  if (gw.gDavet > 0 && (db.userInvites.get(b.user.id) || 0) < gw.gDavet) return b.reply({ content: '❌ En az ' + gw.gDavet + ' davet gerekli!', ephemeral: true });
  if (gw.set.has(b.user.id)) return b.reply({ content: 'Zaten biletini aldın!', ephemeral: true });
  gw.set.add(b.user.id); gw.isimler.set(b.user.id, b.user.username);
  await b.update({ components: [gwRow(gw.set.size)] }); await saveCloudDB(b.client, db);
}

async function checkGiveaways(client, db) {
  const simdi = Math.floor(Date.now() / 1000);
  for (const [msgId, gw] of db.gwMap.entries()) {
    if (!gw.bitti && simdi >= gw.bitis) { const ch = client.channels.cache.get(gw.channelId); const msg = ch ? await ch.messages.fetch(msgId).catch(() => null) : null; if (msg) await endSingleGw(msg, gw, db); }
  }
}

async function sendTicketPanel(i) {
  const emb = new EmbedBuilder().setColor('#2b2d31').setAuthor({ name: i.guild.name + ' • Destek Sistemi', iconURL: i.guild.iconURL({ dynamic: true }) }).setTitle('🎟️ Destek Talebi').setThumbnail(i.guild.iconURL({ dynamic: true })).setDescription('Bir sorununuz mu var veya yardıma mı ihtiyacınız var?\nAşağıdaki menüden ticket türünü seçerek destek talebi açabilirsiniz.\n\n**Her kullanıcı aynı anda yalnızca 1 açık ticket bulundurabilir.**').setFooter({ text: i.guild.name + ' • Ticket paneli' });
  const rowBtn = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('ticket_ac').setLabel('📩 Genel Ticket Oluştur').setStyle(ButtonStyle.Primary));
  const menu = new StringSelectMenuBuilder().setCustomId('ticket_menu').setPlaceholder('🎫 Ticket türü seç').addOptions({ label: 'Genel Destek', description: 'Sunucu ve oyun hakkında yardım alın', value: 'Genel Destek', emoji: '📩' }, { label: 'Ödül & Çekiliş Teslimi', description: 'Kazandığınız ödülleri teslim alın', value: 'Ödül Teslimi', emoji: '🎉' }, { label: 'Şikayet & Bildiri', description: 'Kural ihlallerini yetkililere bildirin', value: 'Şikayet & Bildiri', emoji: '⚠️' }, { label: 'Ortaklık & Yetkili Başvurusu', description: 'Ekibe katılmak veya ortaklık için yazın', value: 'Ortaklık & Başvuru', emoji: '🤝' });
  await i.channel.send({ embeds: [emb], components: [rowBtn, new ActionRowBuilder().addComponents(menu)] });
  return i.reply({ content: '✅ Ticket paneli kuruldu!', ephemeral: true });
}

async function handleToplulukCmd(i, db) {
  const c = i.commandName;
  if (c === 'anket') {
    const soru = i.options.getString('soru');
    const secenekler = [
      i.options.getString('secenek1'),
      i.options.getString('secenek2'),
      i.options.getString('secenek3'),
      i.options.getString('secenek4')
    ].filter(Boolean);
    const emojiler = ['1️⃣', '2️⃣', '3️⃣', '4️⃣'];
    const desc = secenekler.map((s, idx) => emojiler[idx] + ' ' + s).join('\n\n');
    const emb = new EmbedBuilder()
      .setColor('#38bdf8')
      .setAuthor({ name: i.user.username + ' • Anket Başlattı', iconURL: i.user.displayAvatarURL({ dynamic: true }) })
      .setTitle('📊 ' + soru)
      .setDescription(desc)
      .setFooter({ text: 'Oy vermek için aşağıdaki emojilere tıkla!' })
      .setTimestamp();
    const msg = await i.reply({ embeds: [emb], fetchReply: true });
    for (let idx = 0; idx < secenekler.length; idx++) {
      await msg.react(emojiler[idx]).catch(() => {});
    }
    return true;
  }
  if (c === 'oneri') {
    const fikir = i.options.getString('fikir');
    const hedef = (db.oneriCh && (i.guild.channels.cache.get(db.oneriCh) || await i.guild.channels.fetch(db.oneriCh).catch(() => null))) || i.channel;
    const emb = new EmbedBuilder()
      .setColor('#22c55e')
      .setAuthor({ name: i.user.username + ' • Yeni Öneri', iconURL: i.user.displayAvatarURL({ dynamic: true }) })
      .setDescription('💡 ' + fikir)
      .setFooter({ text: 'Beğendiysen 👍, beğenmediysen 👎 tepkisi bırak!' })
      .setTimestamp();
    if (hedef.id === i.channel.id) {
      const msg = await i.reply({ embeds: [emb], fetchReply: true });
      await msg.react('👍').catch(() => {});
      await msg.react('👎').catch(() => {});
    } else {
      const msg = await hedef.send({ embeds: [emb] }).catch(() => null);
      if (!msg) {
        await i.reply({ content: '❌ Öneri kanalına mesaj gönderilemedi. Yetkileri kontrol edin.', ephemeral: true });
        return true;
      }
      await msg.react('👍').catch(() => {});
      await msg.react('👎').catch(() => {});
      await i.reply({ content: '✅ Önerin oylamaya açıldı: ' + LT + '#' + hedef.id + '>', ephemeral: true });
    }
    return true;
  }
  if (c === 'oneri-kanal-ayarla') {
    await i.deferReply({ ephemeral: true });
    const ch = i.options.getChannel('kanal');
    db.oneriCh = ch.id;
    await saveCloudDB(i.client, db);
    await i.editReply('✅ Öneri kanalı ' + LT + '#' + ch.id + '> olarak ayarlandı! Artık `/oneri` mesajları buraya düşecek.');
    return true;
  }
  return false;
}

module.exports = { openTicket, handleCekilis, handleGwButton, checkGiveaways, sendTicketPanel, handleToplulukCmd };
