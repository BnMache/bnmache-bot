const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const LT = String.fromCharCode(60);

async function openTicket(i, tur, db) {
  const existing = i.guild.channels.cache.find(c => c.topic === 'ticket-' + i.user.id);
  if (existing) return i.reply({ content: '❌ Zaten açık bir talebin var: ' + existing, ephemeral: true });
  const ch = await i.guild.channels.create({ name: 'ticket-' + i.user.username.toLowerCase().replace(/[^a-z0-9]/g, ''), type: ChannelType.GuildText, topic: 'ticket-' + i.user.id, permissionOverwrites: new Array({ id: i.guild.id, deny: new Array(PermissionFlagsBits.ViewChannel) }, { id: i.user.id, allow: new Array(PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages) }) });
  const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('ticket_kapat').setLabel('🔒 Talebi Kapat').setStyle(ButtonStyle.Danger));
  await ch.send({ content: LT + '@' + i.user.id + '>', embeds: new Array(new EmbedBuilder().setColor('#5865F2').setTitle('🎫 ' + tur).setDescription('Merhaba ' + LT + '@' + i.user.id + '>, talebin açıldı! Yetkililer ilgilenecektir.')), components: new Array(row) });
  const tLog = db.ticketLog && i.guild.channels.cache.get(db.ticketLog);
  if (tLog) tLog.send({ embeds: new Array(new EmbedBuilder().setColor('#38bdf8').setTitle('🎫 Ticket Açıldı').setDescription('👤 Açan: ' + LT + '@' + i.user.id + '>\n📂 Tür: ' + tur + '\n📍 Kanal: ' + ch).setTimestamp()) });
  return i.reply({ content: '✅ Talebin açıldı: ' + ch, ephemeral: true });
}

async function handleCekilis(i, db) {
  const ad = i.options.getString('ad'), odul = i.options.getString('odul'), dk = i.options.getInteger('dakika'), r1 = i.options.getRole('sans-rol-1'), r2 = i.options.getRole('sans-rol-2'), gRol = i.options.getRole('gerekli-rol'), gDavet = i.options.getInteger('gerekli-davet') || 0, set = new Set(), isimler = new Map(), bitis = Math.floor((Date.now() + dk * 60000) / 1000); db.sonOdul = odul;
  const sart = (gRol ? 'Rol: ' + LT + '@&' + gRol.id + '> ' : '') + (gDavet > 0 ? 'Min. ' + gDavet + ' Davet' : '') || 'Herkes katılabilir.';
  const sans = (r1 ? '\n🍀 **Şans Rolü 1 (2x):** ' + LT + '@&' + r1.id + '>' : '') + (r2 ? '\n🍀 **Şans Rolü 2 (3x):** ' + LT + '@&' + r2.id + '>' : '');
  db.aktifCekilis = { aktif: true, ad, odul, bitis, katilanlar: new Array(), kazanan: null };
  const btnK = new ButtonBuilder().setCustomId('gw_join').setLabel('🎉 0').setStyle(ButtonStyle.Primary), btnL = new ButtonBuilder().setCustomId('gw_list').setLabel('👥 Katılımcılar').setStyle(ButtonStyle.Secondary), row = new ActionRowBuilder().addComponents(btnK, btnL);
  const msg = await i.reply({ embeds: new Array(new EmbedBuilder().setColor('#38bdf8').setTitle('🎉 Çekiliş Başladı').setDescription('**Çekiliş Adı:** ' + ad + '\n**Ödül:** ' + odul + '\n**Katılım Şartı:** ' + sart + sans + '\n**Bitiş:** ' + LT + 't:' + bitis + ':F> (' + LT + 't:' + bitis + ':R>)\n**Başlatan:** ' + LT + '@' + i.user.id + '>')), components: new Array(row), fetchReply: true });
  const col = msg.createMessageComponentCollector({ time: dk * 60000 });
  col.on('collect', async b => {
    if (b.customId === 'gw_list') return b.reply({ content: '📋 **Katılımcılar (' + set.size + '):**\n' + (Array.from(set).map((id, x) => (x + 1) + '. ' + LT + '@' + id + '>').join('\n') || 'Henüz katılan yok.'), ephemeral: true });
    if (gRol && !b.member.roles.cache.has(gRol.id)) return b.reply({ content: '❌ Katılmak için ' + LT + '@&' + gRol.id + '> rolü gerekli!', ephemeral: true });
    if (gDavet > 0 && (db.userInvites.get(b.user.id) || 0) < gDavet) return b.reply({ content: '❌ En az ' + gDavet + ' davet gerekli!', ephemeral: true });
    if (set.has(b.user.id)) return b.reply({ content: 'Zaten katıldın!', ephemeral: true });
    set.add(b.user.id); isimler.set(b.user.id, b.user.username); db.aktifCekilis.katilanlar = Array.from(isimler.values()); btnK.setLabel('🎉 ' + set.size); await b.update({ components: new Array(row) });
  });
  col.on('end', () => {
    const havuz = new Array(); for (const uid of set) { havuz.push(uid); const mem = i.guild.members.cache.get(uid); if (mem && r1 && mem.roles.cache.has(r1.id)) havuz.push(uid); if (mem && r2 && mem.roles.cache.has(r2.id)) { havuz.push(uid); havuz.push(uid); } }
    db.sonHavuz = havuz; const winId = havuz.length ? havuz[Math.floor(Math.random() * havuz.length)] : null; const win = winId ? LT + '@' + winId + '>' : 'Katılım olmadı'; btnK.setDisabled(true);
    db.aktifCekilis = { aktif: false, ad, odul, bitis, katilanlar: Array.from(isimler.values()), kazanan: winId ? isimler.get(winId) : 'Katılım olmadı' };
    msg.edit({ content: havuz.length ? '🎊 Tebrikler ' + win + '! **' + odul + '** kazandın!' : '❌ Katılım olmadı.', embeds: new Array(new EmbedBuilder().setColor('#22c55e').setTitle('🎊 Çekiliş Bitti').setDescription('**Çekiliş Adı:** ' + ad + '\n**Ödül:** ' + odul + '\n**Katılım Şartı:** ' + sart + '\n**Bitiş:** ' + LT + 't:' + bitis + ':F>\n**Kazanan:** ' + win)), components: new Array(new ActionRowBuilder().addComponents(btnK, btnL)) });
  });
}

async function sendTicketPanel(i) {
  const emb = new EmbedBuilder().setColor('#2b2d31').setAuthor({ name: i.guild.name + ' • Destek Sistemi', iconURL: i.guild.iconURL({ dynamic: true }) }).setTitle('🎟️ Destek Talebi').setThumbnail(i.guild.iconURL({ dynamic: true })).setDescription('Bir sorununuz mu var veya yardıma mı ihtiyacınız var?\nAşağıdaki menüden ticket türünü seçerek destek talebi açabilirsiniz.\n\n**Her kullanıcı aynı anda yalnızca 1 açık ticket bulundurabilir.**').setFooter({ text: i.guild.name + ' • Ticket paneli' });
  const rowBtn = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('ticket_ac').setLabel('📩 Genel Ticket Oluştur').setStyle(ButtonStyle.Primary));
  const menu = new StringSelectMenuBuilder().setCustomId('ticket_menu').setPlaceholder('🎫 Ticket türü seç').addOptions({ label: 'Genel Destek', description: 'Sunucu ve oyun hakkında yardım alın', value: 'Genel Destek', emoji: '📩' }, { label: 'Ödül & Çekiliş Teslimi', description: 'Kazandığınız ödülleri teslim alın', value: 'Ödül Teslimi', emoji: '🎉' }, { label: 'Şikayet & Bildiri', description: 'Kural ihlallerini yetkililere bildirin', value: 'Şikayet & Bildiri', emoji: '⚠️' }, { label: 'Ortaklık & Yetkili Başvurusu', description: 'Ekibe katılmak veya ortaklık için yazın', value: 'Ortaklık & Başvuru', emoji: '🤝' });
  await i.channel.send({ embeds: new Array(emb), components: new Array(rowBtn, new ActionRowBuilder().addComponents(menu)) });
  return i.reply({ content: '✅ Ticket paneli kuruldu!', ephemeral: true });
}

module.exports = { openTicket, handleCekilis, sendTicketPanel };
