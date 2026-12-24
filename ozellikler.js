const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, ChannelType, PermissionFlagsBits } = require('discord.js');
const { saveCloudDB } = require('./hafiza');
const LT = String.fromCharCode(60);

function parseSure(str) {
  const m = str.toLowerCase().match(/(\d+)\s*(saniye|sn|s|dakika|dk|d|saat|sa|h|gün|gun|g)/);
  if (!m) return 60000;
  const n = parseInt(m[1], 10), u = m[2];
  if (u.startsWith('g')) return n * 86400000;
  if (u.startsWith('sa') || u === 'h') return n * 3600000;
  if (u.startsWith('d')) return n * 60000;
  return n * 1000;
}

async function sendTicketPanel(i) {
  const icon = i.client.user.displayAvatarURL({ dynamic: true, size: 256 });
  const emb = new EmbedBuilder()
    .setColor('#0ea5e9')
    .setAuthor({ name: 'BnMache • Destek Sistemi', iconURL: icon })
    .setThumbnail(icon)
    .setTitle('🎫 Destek Talebi Oluştur')
    .setDescription('Bir sorununuz mu var veya yardıma mı ihtiyacınız var?\nAşağıdaki butonu veya menüyü kullanarak destek talebi açabilirsiniz.\n\n**Her kullanıcı aynı anda yalnızca 1 açık ticket bulundurabilir.**')
    .setFooter({ text: 'BnMache Destek Paneli' });

  const btnRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('ticket_ac').setLabel('Genel Ticket Oluştur').setEmoji('📩').setStyle(ButtonStyle.Primary)
  );
  const menuRow = new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId('ticket_menu')
      .setPlaceholder('🎫 Ticket türü seç')
      .addOptions([
        { label: 'Genel Destek', description: 'Sorularınız ve genel yardım talepleri', value: 'Genel Destek', emoji: '💬' },
        { label: 'Ödül & Çekiliş', description: 'Çekiliş ve etkinlik ödülü teslimatı', value: 'Ödül & Çekiliş', emoji: '🎁' },
        { label: 'Şikayet & Bildiri', description: 'Kural ihlali veya hata bildirimi', value: 'Şikayet & Bildiri', emoji: '⚠️' }
      ])
  );

  await i.channel.send({ embeds: [emb], components: [btnRow, menuRow] });
  return i.reply({ content: '✅ Yeni BnMache Ticket paneli kuruldu!', ephemeral: true });
}

async function openTicket(i, tur, db) {
  const mevcut = i.guild.channels.cache.find(c => c.topic === 'ticket_' + i.user.id);
  if (mevcut) return i.reply({ content: '⚠️ Zaten açık bir destek talebin bulunuyor: <#' + mevcut.id + '>', ephemeral: true });

  db.ticketSayac = (db.ticketSayac || 0) + 1;
  await saveCloudDB(i.client, db);

  const ch = await i.guild.channels.create({
    name: 'ticket-' + String(db.ticketSayac).padStart(3, '0') + '-' + i.user.username.slice(0, 10),
    type: ChannelType.GuildText,
    topic: 'ticket_' + i.user.id,
    permissionOverwrites: [
      { id: i.guild.id, deny: [PermissionFlagsBits.ViewChannel] },
      { id: i.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.AttachFiles] }
    ]
  });

  const emb = new EmbedBuilder()
    .setColor('#0ea5e9')
    .setTitle('🎫 Destek Talebi #' + db.ticketSayac)
    .setDescription('👋 Merhaba ' + LT + '@' + i.user.id + '>!\n\n📂 **Kategori:** `' + tur + '`\n⏳ Yetkililerimiz en kısa sürede ilgilenecektir. Sorununuzu detaylıca yazabilirsiniz.')
    .setTimestamp();

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('ticket_kapat').setLabel('Ticket Kapat').setEmoji('🔒').setStyle(ButtonStyle.Danger)
  );

  await ch.send({ content: LT + '@' + i.user.id + '>', embeds: [emb], components: [row] });
  const tLog = db.ticketLog && i.guild.channels.cache.get(db.ticketLog);
  if (tLog) tLog.send({ embeds: [new EmbedBuilder().setColor('#22c55e').setTitle('📩 Yeni Ticket Açıldı').setDescription('📍 Kanal: <#' + ch.id + '>\n👤 Açan: ' + LT + '@' + i.user.id + '>\n📂 Tür: `' + tur + '`').setTimestamp()] }).catch(() => {});

  return i.reply({ content: '✅ Destek talebin oluşturuldu: <#' + ch.id + '>', ephemeral: true });
}

async function handleCekilis(i, db) {
  const odul = i.options.getString('odul');
  const kazananSayisi = i.options.getInteger('kazanan');
  const sureStr = i.options.getString('sure');
  const sRol1 = i.options.getRole('sans-rol-1');
  const sRol2 = i.options.getRole('sans-rol-2');
  const gRol = i.options.getRole('gerekli-rol');
  const gDavet = i.options.getInteger('gerekli-davet') || 0;
  const bitis = Date.now() + parseSure(sureStr);
  const id = 'gw_' + Date.now();

  const gw = { id, chId: i.channel.id, msgId: '', odul, kazananSayisi, bitis, sRol1: sRol1?.id || null, sRol2: sRol2?.id || null, gRol: gRol?.id || null, gDavet, set: new Set(), isimler: new Map(), bitti: false };
  const sartlar = [];
  if (gRol) sartlar.push('🎭 Gerekli Rol: <@&' + gRol.id + '>');
  if (gDavet > 0) sartlar.push('📨 Min Davet: **' + gDavet + '**');
  if (sRol1) sartlar.push('🍀 2x Şans: <@&' + sRol1.id + '>');
  if (sRol2) sartlar.push('🔥 3x Şans: <@&' + sRol2.id + '>');

  const emb = new EmbedBuilder()
    .setColor('#a855f7')
    .setTitle('🎉 ÇEKİLİŞ BAŞLADI!')
    .setDescription('🎁 **Ödül:** **' + odul + '**\n👑 **Kazanan Sayısı:** `' + kazananSayisi + '`\n⏳ **Bitiş:** <t:' + Math.floor(bitis / 1000) + ':R>\n👥 **Katılımcı:** `0`' + (sartlar.length ? '\n\n' + sartlar.join('\n') : ''))
    .setTimestamp(bitis);

  const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(id).setLabel('🎉 Katıl (0)').setStyle(ButtonStyle.Success));
  const msg = await i.reply({ embeds: [emb], components: [row], fetchReply: true });
  gw.msgId = msg.id;
  db.gwMap.set(msg.id, gw);
  await saveCloudDB(i.client, db);
}

async function handleGwButton(i, db) {
  const gw = db.gwMap.get(i.message.id);
  if (!gw || gw.bitti) return i.reply({ content: '⚠️ Bu çekiliş sona ermiş.', ephemeral: true });
  if (gw.gRol && !i.member.roles.cache.has(gw.gRol)) return i.reply({ content: '❌ Bu çekilişe katılmak için <@&' + gw.gRol + '> rolüne sahip olmalısın!', ephemeral: true });
  const uDavet = db.userInvites.get(i.user.id) || 0;
  if (gw.gDavet > 0 && uDavet < gw.gDavet) return i.reply({ content: '❌ En az **' + gw.gDavet + '** davetin olmalı! (Senin: **' + uDavet + '**)', ephemeral: true });

  if (gw.set.has(i.user.id)) {
    gw.set.delete(i.user.id);
    gw.isimler.delete(i.user.id);
    await saveCloudDB(i.client, db);
    const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(gw.id).setLabel('🎉 Katıl (' + gw.set.size + ')').setStyle(ButtonStyle.Success));
    await i.message.edit({ components: [row] }).catch(() => {});
    return i.reply({ content: '➖ Çekilişten ayrıldın.', ephemeral: true });
  }

  let bilet = 1;
  if (gw.sRol2 && i.member.roles.cache.has(gw.sRol2)) bilet = 3;
  else if (gw.sRol1 && i.member.roles.cache.has(gw.sRol1)) bilet = 2;

  gw.set.add(i.user.id);
  gw.isimler.set(i.user.id, bilet);
  await saveCloudDB(i.client, db);
  const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(gw.id).setLabel('🎉 Katıl (' + gw.set.size + ')').setStyle(ButtonStyle.Success));
  await i.message.edit({ components: [row] }).catch(() => {});
  return i.reply({ content: '✅ Çekilişe katıldın! (**' + bilet + 'x** bilet hakkı)', ephemeral: true });
}

async function checkGiveaways(client, db) {
  const now = Date.now();
  for (const [msgId, gw] of db.gwMap.entries()) {
    if (gw.bitti || now < gw.bitis) continue;
    gw.bitti = true;
    const ch = client.channels.cache.get(gw.chId);
    const msg = ch && await ch.messages.fetch(msgId).catch(() => null);
    const havuz = [];
    for (const [uid, b] of gw.isimler.entries()) { for (let k = 0; k < b; k++) havuz.push(uid); }
    db.sonHavuz = havuz; db.sonOdul = gw.odul;

    if (havuz.length === 0) {
      if (msg) await msg.edit({ embeds: [new EmbedBuilder().setColor('#ef4444').setTitle('🎉 ÇEKİLİŞ SONA ERDİ').setDescription('🎁 **Ödül:** ' + gw.odul + '\n❌ Yeterli katılım olmadığı için kazanan seçilemedi.')], components: [] }).catch(() => {});
    } else {
      const kazananlar = new Set();
      while (kazananlar.size < Math.min(gw.kazananSayisi, gw.set.size)) {
        kazananlar.add(havuz[Math.floor(Math.random() * havuz.length)]);
      }
      const etiketler = Array.from(kazananlar).map(id => LT + '@' + id + '>').join(', ');
      if (msg) await msg.edit({ embeds: [new EmbedBuilder().setColor('#22c55e').setTitle('🎊 ÇEKİLİŞ SONA ERDİ!').setDescription('🎁 **Ödül:** **' + gw.odul + '**\n🏆 **Kazanan(lar):** ' + etiketler)], components: [] }).catch(() => {});
      if (ch) await ch.send('🎊 Tebrikler ' + etiketler + '! **' + gw.odul + '** çekilişini kazandınız!').catch(() => {});
    }
    await saveCloudDB(client, db);
  }
}

module.exports = { sendTicketPanel, openTicket, handleCekilis, handleGwButton, checkGiveaways };
