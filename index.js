const { Client, GatewayIntentBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, REST, Routes, SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const express = require('express');
const app = express();
app.get('/', (req, res) => res.send('Aktif!'));
app.listen(process.env.PORT || 3000);

const client = new Client({ intents: new Array(GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent, GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildVoiceStates) });
const db = { giris: null, cikis: null, tik: null, msgTotal: 0, msgDay: 0, voiceMins: 0, voiceDay: 0, voiceJoin: new Map(), invites: new Map() };
const SITE = 'https://bnmachedc' + '.netlify.app';
const KICK = 'https://kick.com' + '/bnmache';
const IP = 'oyna.' + 'chickennw.com';

const commands = new Array(
  new SlashCommandBuilder().setName('yardım').setDescription('Komutları gösterir.'),
  new SlashCommandBuilder().setName('sunucuistatistik').setDescription('Detaylı sunucu bilgilerini gösterir.'),
  new SlashCommandBuilder().setName('davet').setDescription('Site ve IP bilgisini verir.'),
  new SlashCommandBuilder().setName('giris-ayarla').setDescription('Giriş kanalı').addChannelOption(o => o.setName('kanal').setDescription('Kanal').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('cikis-ayarla').setDescription('Çıkış kanalı').addChannelOption(o => o.setName('kanal').setDescription('Kanal').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('tikcarpi').setDescription('Oylama kanalı').addChannelOption(o => o.setName('kanal').setDescription('Kanal').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('çekiliş').setDescription('Gelişmiş çekiliş başlatır')
    .addStringOption(o => o.setName('ad').setDescription('Çekiliş adı').setRequired(true))
    .addStringOption(o => o.setName('odul').setDescription('Ödül').setRequired(true))
    .addIntegerOption(o => o.setName('dakika').setDescription('Süre (dakika)').setRequired(true))
    .addRoleOption(o => o.setName('sans-rol-1').setDescription('2x Şans Rolü'))
    .addRoleOption(o => o.setName('sans-rol-2').setDescription('3x Şans Rolü'))
    .addRoleOption(o => o.setName('gerekli-rol').setDescription('Katılım için zorunlu rol'))
    .addIntegerOption(o => o.setName('gerekli-davet').setDescription('Gerekli davet sayısı'))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents),
  new SlashCommandBuilder().setName('drop').setDescription('Hızlı ödül').addStringOption(o => o.setName('odul').setDescription('Ödül').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents),
  new SlashCommandBuilder().setName('çark').setDescription('Çark çevirir').addStringOption(o => o.setName('secenekler').setDescription('Virgülle ayır').setRequired(true)),
  new SlashCommandBuilder().setName('ticket').setDescription('Ticket kurar').setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('kick-yayin').setDescription('Yayın duyurusu').addStringOption(o => o.setName('baslik').setDescription('Başlık').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
  new SlashCommandBuilder().setName('temizle').setDescription('Mesaj siler').addIntegerOption(o => o.setName('sayi').setDescription('Sayı').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
  new SlashCommandBuilder().setName('kilit').setDescription('Kanalı kilitler').setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  new SlashCommandBuilder().setName('yasakla').setDescription('Banlar').addUserOption(o => o.setName('kullanici').setDescription('Üye').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
);

client.once('ready', async () => {
  console.log(client.user.tag + ' aktif!');
  client.user.setActivity(IP);
  const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);
  await rest.put(Routes.applicationCommands(client.user.id), { body: commands });
});

client.on('voiceStateUpdate', (o, n) => {
  if (!o.channelId && n.channelId) db.voiceJoin.set(n.id, Date.now());
  else if (o.channelId && !n.channelId && db.voiceJoin.has(o.id)) {
    const mins = Math.max(1, Math.floor((Date.now() - db.voiceJoin.get(o.id)) / 60000));
    db.voiceMins += mins; db.voiceDay += mins; db.voiceJoin.delete(o.id);
  }
});

client.on('messageCreate', async m => {
  if (m.author.bot) return;
  db.msgTotal++; db.msgDay++;
  if (db.tik && m.channel.id === db.tik) { await m.react('✅').catch(() => {}); await m.react('❌').catch(() => {}); }
  const t = m.content.toLowerCase().trim();
  if (t === 'sa' || t === 'selam' || t === 'slm' || t === 'sea') m.reply('Aleyküm selam Hoşgeldin! 👋');
  else if (t === '!ip') m.reply('🎮 **IP:** `' + IP + '`');
  else if (t === '!site') m.reply('🌐 **Site:** ' + SITE);
  else if (t === '!kick') m.reply('🟢 **Kick:** ' + KICK);
});

client.on('guildMemberAdd', m => { const ch = db.giris && m.guild.channels.cache.get(db.giris); if (ch) ch.send(`📥 Hoş geldin ${m}! Toplam: **${m.guild.memberCount}**`); });
client.on('guildMemberRemove', m => { const ch = db.cikis && m.guild.channels.cache.get(db.cikis); if (ch) ch.send(`📤 **${m.user.tag}** ayrıldı. Kalan: **${m.guild.memberCount}**`); });

client.on('interactionCreate', async i => {
  if (i.isButton()) {
    if (i.customId === 'ticket_ac') {
      const ch = await i.guild.channels.create({ name: 'ticket-' + i.user.username.toLowerCase().replace(/[^a-z0-9]/g, ''), type: ChannelType.GuildText, permissionOverwrites: new Array({ id: i.guild.id, deny: new Array(PermissionFlagsBits.ViewChannel) }, { id: i.user.id, allow: new Array(PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages) }) });
      const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('ticket_kapat').setLabel('🔒 Kapat').setStyle(ButtonStyle.Danger));
      await ch.send({ content: `${i.user} talebin açıldı!`, components: new Array(row) });
      return i.reply({ content: `✅ Açıldı: ${ch}`, ephemeral: true });
    }
    if (i.customId === 'ticket_kapat') { await i.reply('🔒 Kapatılıyor...'); return setTimeout(() => i.channel.delete().catch(() => {}), 3000); }
    return;
  }
  if (!i.isChatInputCommand()) return;
  const c = i.commandName;
  if (c === 'yardım') return i.reply({ content: '**Komutlar:** `/çekiliş`, `/drop`, `/çark`, `/ticket`, `/sunucuistatistik`, `/davet`, `/giris-ayarla`, `/cikis-ayarla`, `/tikcarpi`, `/kick-yayin`, `/temizle`, `/kilit`, `/yasakla`', ephemeral: true });
  if (c === 'davet') return i.reply(`🔗 **Site:** ${SITE}\n🎮 **IP:** \`${IP}\``);
  if (c === 'sunucuistatistik') {
    const g = i.guild, chs = g.channels.cache;
    const yazi = chs.filter(x => x.type === ChannelType.GuildText).size;
    const ses = chs.filter(x => x.type === ChannelType.GuildVoice).size;
    const kat = chs.filter(x => x.type === ChannelType.GuildCategory).size;
    const kurulus = Math.floor(g.createdTimestamp / 1000);
    const emb = new EmbedBuilder().setColor('#2b2d31').setTitle(`${g.name} | Sunucu Bilgileri`).setThumbnail(g.iconURL({ dynamic: true }))
      .setDescription(`👑 **Sunucu Sahibi**\n<@${g.ownerId}>\n\n🆔 **Sunucu ID**\n${g.id}\n\n📅 **Oluşturulma Tarihi**\n<t:${kurulus}:F>\n\n📁 **Kanal Sayısı [${chs.size}]**\n${yazi} Yazı | ${ses} Ses | ${kat} Kategori\n\n👥 **Üye Sayısı**\n${g.memberCount}\n\n🎉 **Rol Sayısı**\n${g.roles.cache.size}\n\n💎 **Boost sayısı**\n${g.premiumSubscriptionCount || 0}\n\n💬 **Toplam Mesaj Sayısı**\n📅 Son 1 gün: **${db.msgDay}**\n📊 Toplam: **${db.msgTotal}**\n\n🔊 **Toplam Ses Aktivitesi**\n📅 Son 1 gün: **${db.voiceDay}d**\n📊 Toplam: **${db.voiceMins}d**`)
      .setTimestamp();
    return i.reply({ embeds: new Array(emb) });
  }
  if (c === 'giris-ayarla') { db.giris = i.options.getChannel('kanal').id; return i.reply('✅ Ayarlandı.'); }
  if (c === 'cikis-ayarla') { db.cikis = i.options.getChannel('kanal').id; return i.reply('✅ Ayarlandı.'); }
  if (c === 'tikcarpi') { db.tik = i.options.getChannel('kanal').id; return i.reply('✅ Ayarlandı.'); }
  if (c === 'çekiliş') {
    const ad = i.options.getString('ad'), odul = i.options.getString('odul'), dk = i.options.getInteger('dakika');
    const r1 = i.options.getRole('sans-rol-1'), r2 = i.options.getRole('sans-rol-2'), gRol = i.options.getRole('gerekli-rol'), gDavet = i.options.getInteger('gerekli-davet') || 0;
    const set = new Set();
    const bitis = Math.floor((Date.now() + dk * 60000) / 1000);
    const sartMetin = `${gRol ? `Rol: ${gRol} ` : ''}${gDavet > 0 ? `Min. ${gDavet} Davet` : ''}` || 'Herkes katılabilir.';
    const sansMetin = `${r1 ? `\n🍀 **Şans Rolü 1 (2x):** ${r1}` : ''}${r2 ? `\n🍀 **Şans Rolü 2 (3x):** ${r2}` : ''}`;
    const btnKatil = new ButtonBuilder().setCustomId('gw_join').setLabel('🎉 0').setStyle(ButtonStyle.Primary);
    const btnListe = new ButtonBuilder().setCustomId('gw_list').setLabel('👥 Katılımcılar').setStyle(ButtonStyle.Secondary);
    const row = new ActionRowBuilder().addComponents(btnKatil, btnListe);
    const emb = new EmbedBuilder().setColor('#38bdf8').setTitle('🎉 Çekiliş Başladı')
      .setDescription(`**Çekiliş Adı:** ${ad}\n**Ödül:** ${odul}\n**Katılım Şartı:** ${sartMetin}${sansMetin}\n**Bitiş:** <t:${bitis}:F> (<t:${bitis}:R>)\n**Başlatan:** ${i.user}`);
    const msg = await i.reply({ embeds: new Array(emb), components: new Array(row), fetchReply: true });
    const col = msg.createMessageComponentCollector({ time: dk * 60000 });
    col.on('collect', async b => {
      if (b.customId === 'gw_list') {
        const isimler = Array.from(set).map((id, idx) => `${idx + 1}. <@${id}>`).join('\n') || 'Henüz katılan yok.';
