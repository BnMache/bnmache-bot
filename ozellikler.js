const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { saveCloudDB } = require('./hafiza');
const LT = String.fromCharCode(60);

async function openTicket(i, tur, db) {
  const existing = i.guild.channels.cache.find(c => c.topic === 'ticket-' + i.user.id);
  if (existing) return i.reply({ content: '❌ Zaten açık bir talebin var: ' + LT + '#' + existing.id + '>', ephemeral: true });
  db.ticketSayac = (db.ticketSayac || 0) + 1;
  saveCloudDB(i.client, db);
  const slug = tur.toLowerCase().replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const ch = await i.guild.channels.create({ name: 'ticket-' + db.ticketSayac + '-' + slug, type: ChannelType.GuildText, topic: 'ticket-' + i.user.id, permissionOverwrites: [{ id: i.guild.id, deny: [PermissionFlagsBits.ViewChannel] }, { id: i.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] }] });
  const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('ticket_kapat').setLabel('🔒 Talebi Kapat').setStyle(ButtonStyle.Danger));
  await ch.send({ content: LT + '@' + i.user.id + '>', embeds: [new EmbedBuilder().setColor('#5865F2').setTitle('🎫 ' + tur).setDescription('Merhaba ' + LT + '@' + i.user.id + '>, talebin açıldı! Yetkililer ilgilenecektir.')], components: [row] });
  const tLog = db.ticketLog && i.guild.channels.cache.get(db.ticketLog);
  if (tLog) tLog.send({ embeds: [new EmbedBuilder().setColor('#38bdf8').setTitle('🎫 Ticket Açıldı').setDescription('👤 **Açan:** ' + LT + '@' + i.user.id + '>\n📂 **Tür:** ' + tur + '\n📍 **Kanal:** ' + LT + '#' + ch.id + '>').setTimestamp()] });
  return i.reply({ content: '✅ Talebin açıldı: ' + LT + '#' + ch.id + '>', ephemeral: true });
}

async function handleCekilis(i, db) {
  const odul = i.options.getString('odul'), kazananSayi = Math.max(1, i.options.getInteger('kazanan')), dk = i.options.getInteger('dakika');
  const r1 = i.options.getRole('sans-rol-1'), r2 = i.options.getRole('sans-rol-2'), gRol = i.options.getRole('gerekli-rol'), gDavet = i.options.getInteger('gerekli-davet') || 0;
  const bitis = Math.floor((Date.now() + dk * 60000) / 1000); db.sonOdul = odul;
  const sart = (gRol ? 'Rol: ' + LT + '@&' + gRol.id + '> ' : '') + (gDavet > 0 ? 'Min. ' + gDavet + ' Davet' : '') || 'Herkes katılabilir.';
  const sans = (r1 ? '\n🍀 **Şans Rolü 1 (2x):** ' + LT + '@&' + r1.id + '>' : '') + (r2 ? '\n🍀 **Şans Rolü 2 (3x):** ' + LT + '@&' + r2.id + '>' : '');
  const gwData = { channelId: i.channel.id, odul, kazananSayi, bitis, sart, sans, r1: r1 ? r1.id : null, r2: r2 ? r2.id : null, gRol: gRol ? gRol.id : null, gDavet, set: new Set(), isimler: new Map(), bitti: false };
  const btnK = new ButtonBuilder().setCustomId('gw_join').setLabel('🎉 0').setStyle(ButtonStyle.Primary), btnL = new ButtonBuilder().setCustomId('gw_list').setLabel('👥 Katılımcılar').setStyle(ButtonStyle.Secondary);
  const emb = new EmbedBuilder().setColor('#38bdf8').setTitle('🎉 Çekiliş Başladı').setDescription('**Ödül:** ' + odul + '\n**Kazanan Sayısı:** ' + kazananSayi + ' Kişi\n**Katılım Şartı:** ' + sart + sans + '\n**Bitiş:** ' + LT + 't:' + bitis + ':F> (' + LT + 't:' + bitis + ':R>)\n**Başlatan:** ' + LT + '@' + i.user.id + '>');
  const msg = await i.reply({ embeds: [emb], components: [new ActionRowBuilder().addComponents(btnK, btnL)], fetchReply: true });
  db.gwMap.set(msg.id, gwData);
  await saveCloudDB(i.client, db);
}

async function handleGwButton(b, db) {
  const gw = db.gwMap.get(b.message.id);
  if (!gw) return b.reply({ content: '⚠️ Bu çekiliş sona ermiş.', ephemeral: true });
  if (b.customId === 'gw_list') return b.reply({ content: '📋 **Katılımcılar (' + gw.set.size + '):**\n' + (Array.from(gw.set).map((id, x) => (x + 1) + '. ' + LT + '@' + id + '>').join('\n') || 'Henüz katılan yok.'), ephemeral: true });
  if (gw.bitti || Math.floor(Date.now() / 1000) >= gw.bitis) return b.reply({ content: '❌ Bu çekiliş sona erdi!', ephemeral: true });
  if (gw.gRol && !b.member.roles.cache.has(gw.gRol)) return b.reply({ content: '❌ Katılmak için ' + LT + '@&' + gw.gRol + '> rolü gerekli!', ephemeral: true });
  if (gw.gDavet > 0 && (db.userInvites.get(b.user.id) || 0) < gw.gDavet) return b.reply({ content: '❌ En az ' + gw.gDavet + ' davet gerekli!', ephemeral: true });
  if (gw.set.has(b.user.id)) return b.reply({ content: 'Zaten katıldın!', ephemeral: true });
  gw.set.add(b.user.id); gw.isimler.set(b.user.id, b.user.username);
  const btnK = new ButtonBuilder().setCustomId('gw_join').setLabel('🎉 ' + gw.set.size).setStyle(ButtonStyle.Primary), btnL = new ButtonBuilder().setCustomId('gw_list').setLabel('👥 Katılımcılar').setStyle(ButtonStyle.Secondary);
  await b.update({ components: [new ActionRowBuilder().addComponents(btnK, btnL)] });
  await saveCloudDB(b.client, db);
}

async function checkGiveaways(client, db) {
  const simdi = Math.floor(Date.now() / 1000);
  for (const [msgId, gw] of db.gwMap.entries()) {
    if (!gw.bitti && simdi >= gw.bitis) {
      gw.bitti = true;
      const ch = client.channels.cache.get(gw.channelId);
      const msg = ch ? await ch.messages.fetch(msgId).catch(() => null) : null;
      if (msg) {
        const havuz = [];
        for (const uid of gw.set) { havuz.push(uid); const mem = msg.guild.members.cache.get(uid); if (mem && gw.r1 && mem.roles.cache.has(gw.r1)) havuz.push(uid); if (mem && gw.r2 && mem.roles.cache.has(gw.r2)) { havuz.push(uid); havuz.push(uid); } }
        db.sonHavuz = havuz; db.sonOdul = gw.odul;
        const kazananlar = [], secilenIds = new Set();
        while (kazananlar.length < gw.kazananSayi && secilenIds.size < gw.set.size && havuz.length > 0) { const rnd = havuz[Math.floor(Math.random() * havuz.length)]; if (!secilenIds.has(rnd)) { secilenIds.add(rnd); kazananlar.push(LT + '@' + rnd + '>'); } }
        const winText = kazananlar.length ? kazananlar.join(', ') : 'Katılım olmadı';
        const btnK = new ButtonBuilder().setCustomId('gw_join').setLabel('🎉 ' + gw.set.size).setStyle(ButtonStyle.Primary).setDisabled(true), btnL = new ButtonBuilder().setCustomId('gw_list').setLabel('👥 Katılımcılar').setStyle(ButtonStyle.Secondary);
        const endEmb = new EmbedBuilder().setColor('#22c55e').setTitle('🎊 Çekiliş Bitti').setDescription('**Ödül:** ' + gw.odul + '\n**Kazanan Sayısı:** ' + gw.kazananSayi + ' Kişi\n**Katılım Şartı:** ' + gw.sart + '\n**Bitiş:** ' + LT + 't:' + gw.bitis + ':F>\n**Kazanan(lar):** ' + winText);
        await msg.edit({ content: kazananlar.length ? '🎊 Tebrikler ' + winText + '! **' + gw.odul + '** kazandınız!' : '❌ Katılım olmadı.', embeds: [endEmb], components: [new ActionRowBuilder().addComponents(btnK, btnL)] }).catch(() => {});
      }
      await saveCloudDB(client, db);
    }
  }
}

async function sendTicketPanel(i) {
  const emb = new EmbedBuilder().setColor('#2b2d31').setAuthor({ name: i.guild.name + ' • Destek Sistemi', iconURL: i.guild.iconURL({ dynamic: true }) }).setTitle('🎟️ Destek Talebi').setThumbnail(i.guild.iconURL({ dynamic: true })).setDescription('Bir sorununuz mu var veya yardıma mı ihtiyacınız var?\nAşağıdaki menüden ticket türünü seçerek destek talebi açabilirsiniz.\n\n**Her kullanıcı aynı anda yalnızca 1 açık ticket bulundurabilir.**').setFooter({ text: i.guild.name + ' • Ticket paneli' });
  const rowBtn = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('ticket_ac').setLabel('📩 Genel Ticket Oluştur').setStyle(ButtonStyle.Primary));
  const menu = new StringSelectMenuBuilder().setCustomId('ticket_menu').setPlaceholder('🎫 Ticket türü seç').addOptions({ label: 'Genel Destek', description: 'Sunucu ve oyun hakkında yardım alın', value: 'Genel Destek', emoji: '📩' }, { label: 'Ödül & Çekiliş Teslimi', description: 'Kazandığınız ödülleri teslim alın', value: 'Ödül Teslimi', emoji: '🎉' }, { label: 'Şikayet & Bildiri', description: 'Kural ihlallerini yetkililere bildirin', value: 'Şikayet & Bildiri', emoji: '⚠️' }, { label: 'Ortaklık & Yetkili Başvurusu', description: 'Ekibe katılmak veya ortaklık için yazın', value: 'Ortaklık & Başvuru', emoji: '🤝' });
  await i.channel.send({ embeds: [emb], components: [rowBtn, new ActionRowBuilder().addComponents(menu)] });
  return i.reply({ content: '✅ Ticket paneli kuruldu!', ephemeral: true });
}

module.exports = { openTicket, handleCekilis, handleGwButton, checkGiveaways, sendTicketPanel };
