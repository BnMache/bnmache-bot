const { Client, GatewayIntentBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, REST, Routes, SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const express = require('express');
const app = express();
app.get('/', (req, res) => res.send('BnMache Bot Aktif!'));
app.listen(process.env.PORT || 3000);

const client = new Client({ intents: new Array(GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent, GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildVoiceStates) });
const db = { giris: null, cikis: null, tik: null, msgTotal: 0, msgDay: 0, voiceMins: 0, voiceDay: 0, voiceJoin: new Map(), sonHavuz: new Array(), sonOdul: '' };
const SITE = 'https://bnmachedc' + '.netlify.app';
const KICK = 'https://kick.com' + '/bnmache';
const IP = 'oyna.' + 'chickennw.com';

const commands = new Array(
  new SlashCommandBuilder().setName('yardım').setDescription('Botun tüm komutlarını gösterir.'),
  new SlashCommandBuilder().setName('sunucuistatistik').setDescription('Detaylı sunucu bilgilerini gösterir.'),
  new SlashCommandBuilder().setName('davet').setDescription('Site, Kick ve IP bilgisini verir.'),
  new SlashCommandBuilder().setName('giris-ayarla').setDescription('Giriş kanalını ayarlar.').addChannelOption(o => o.setName('kanal').setDescription('Kanal').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('cikis-ayarla').setDescription('Çıkış kanalını ayarlar.').addChannelOption(o => o.setName('kanal').setDescription('Kanal').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('tikcarpi').setDescription('Otomatik tik-çarpı kanalını ayarlar.').addChannelOption(o => o.setName('kanal').setDescription('Kanal').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('çekiliş').setDescription('Şans rollü gelişmiş çekiliş başlatır.')
    .addStringOption(o => o.setName('ad').setDescription('Çekiliş adı').setRequired(true))
    .addStringOption(o => o.setName('odul').setDescription('Ödül').setRequired(true))
    .addIntegerOption(o => o.setName('dakika').setDescription('Süre (dk)').setRequired(true))
    .addRoleOption(o => o.setName('sans-rol-1').setDescription('2x Şans Rolü'))
    .addRoleOption(o => o.setName('sans-rol-2').setDescription('3x Şans Rolü'))
    .addRoleOption(o => o.setName('gerekli-rol').setDescription('Zorunlu rol'))
    .addIntegerOption(o => o.setName('gerekli-davet').setDescription('Gerekli davet'))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents),
  new SlashCommandBuilder().setName('reroll').setDescription('Son çekiliş için yeniden kazanan seçer.').setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents),
  new SlashCommandBuilder().setName('drop').setDescription('Hızlı ödül başlatır.').addStringOption(o => o.setName('odul').setDescription('Ödül').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents),
  new SlashCommandBuilder().setName('çark').setDescription('Çark çevirir.').addStringOption(o => o.setName('secenekler').setDescription('Virgülle ayır').setRequired(true)),
  new SlashCommandBuilder().setName('ticket').setDescription('Kategorili Ticket paneli kurar.').setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('ticket-ekle').setDescription('Ticketa üye ekler.').addUserOption(o => o.setName('kullanici').setDescription('Üye').setRequired(true)),
  new SlashCommandBuilder().setName('ticket-çıkar').setDescription('Tickettan üye çıkarır.').addUserOption(o => o.setName('kullanici').setDescription('Üye').setRequired(true)),
  new SlashCommandBuilder().setName('kick-yayin').setDescription('Kick yayın duyurusu yapar.').addStringOption(o => o.setName('baslik').setDescription('Başlık').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
  new SlashCommandBuilder().setName('temizle').setDescription('Mesajları toplu siler.').addIntegerOption(o => o.setName('sayi').setDescription('Sayı').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
  new SlashCommandBuilder().setName('kilit').setDescription('Kanalı kilitler.').setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  new SlashCommandBuilder().setName('kilit-aç').setDescription('Kanal kilidini açar.').setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  new SlashCommandBuilder().setName('yasakla').setDescription('Üyeyi banlar.').addUserOption(o => o.setName('kullanici').setDescription('Üye').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
);

client.once('ready', async () => {
  console.log(client.user.tag + ' aktif!');
  client.user.setActivity(IP + ' | BnMache');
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
  else if (t === '!ip') m.reply('🎮 **ChickenSMP IP:** `' + IP + '`');
  else if (t === '!site') m.reply('🌐 **Site:** ' + SITE);
  else if (t === '!kick') m.reply('🟢 **Kick:** ' + KICK);
});

client.on('guildMemberAdd', m => {
  const ch = db.giris && m.guild.channels.cache.get(db.giris);
  if (!ch) return;
  const emb = new EmbedBuilder().setColor('#0ea5e9').setAuthor({ name: 'SUNUCUMUZA HOŞ GELDİN!', iconURL: m.guild.iconURL({ dynamic: true }) })
    .setThumbnail(m.user.displayAvatarURL({ dynamic: true, size: 256 }))
    .setTitle(m.user.username).setDescription('📥 ' + m + ' aramıza katıldı!\n👥 **Üye #' + m.guild.memberCount + '** • Aramıza hoş geldin!').setTimestamp();
  ch.send({ embeds: new Array(emb) });
});

client.on('guildMemberRemove', m => {
  const ch = db.cikis && m.guild.channels.cache.get(db.cikis);
  if (!ch) return;
  const emb = new EmbedBuilder().setColor('#ef4444').setAuthor({ name: 'SUNUCUMUZDAN AYRILDI!', iconURL: m.guild.iconURL({ dynamic: true }) })
    .setThumbnail(m.user.displayAvatarURL({ dynamic: true, size: 256 }))
    .setTitle(m.user.username).setDescription('📤 **' + m.user.tag + '** aramızdan ayrıldı.\n👥 **Kalan Üye: #' + m.guild.memberCount + '** • Görüşmek üzere!').setTimestamp();
  ch.send({ embeds: new Array(emb) });
});

async function openTicket(i, tur) {
  const existing = i.guild.channels.cache.find(c => c.topic === 'ticket-' + i.user.id);
  if (existing) return i.reply({ content: '❌ Zaten açık bir talebin var: ' + existing, ephemeral: true });
  const ch = await i.guild.channels.create({ name: 'ticket-' + i.user.username.toLowerCase().replace(/[^a-z0-9]/g, ''), type: ChannelType.GuildText, topic: 'ticket-' + i.user.id, permissionOverwrites: new Array({ id: i.guild.id, deny: new Array(PermissionFlagsBits.ViewChannel) }, { id: i.user.id, allow: new Array(PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages) }) });
  const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('ticket_kapat').setLabel('🔒 Talebi Kapat').setStyle(ButtonStyle.Danger));
  const emb = new EmbedBuilder().setColor('#5865F2').setTitle('🎫 ' + tur).setDescription('Merhaba ' + i.user + ', talebin açıldı!\nYetkililer en kısa sürede seninle ilgilenecektir.');
  await ch.send({ content: '' + i.user, embeds: new Array(emb), components: new Array(row) });
  return i.reply({ content: '✅ Talebin açıldı: ' + ch, ephemeral: true });
}

client.on('interactionCreate', async i => {
  if (i.isStringSelectMenu() && i.customId === 'ticket_menu') return openTicket(i, i.values[0]);
  if (i.isButton()) {
    if (i.customId === 'ticket_ac') return openTicket(i, 'Genel Destek Talebi');
    if (i.customId === 'ticket_kapat') { await i.reply('🔒 Kapatılıyor...'); return setTimeout(() => i.channel.delete().catch(() => {}), 3000); }
    return;
  }
  if (!i.isChatInputCommand()) return;
  const c = i.commandName;
  if (c === 'yardım') return i.reply({ content: '**Komutlar:** `/çekiliş`, `/reroll`, `/drop`, `/çark`, `/ticket`, `/ticket-ekle`, `/ticket-çıkar`, `/sunucuistatistik`, `/davet`, `/giris-ayarla`, `/cikis-ayarla`, `/tikcarpi`, `/kick-yayin`, `/temizle`, `/kilit`, `/kilit-aç`, `/yasakla`', ephemeral: true });
  if (c === 'davet') return i.reply('🌐 **Site:** ' + SITE + '\n🟢 **Kick:** ' + KICK + '\n🎮 **IP:** `' + IP + '`');
  if (c === 'sunucuistatistik') {
    const g = i.guild, chs = g.channels.cache;
    const yazi = chs.filter(x => x.type === ChannelType.GuildText).size, ses = chs.filter(x => x.type === ChannelType.GuildVoice).size, kat = chs.filter(x => x.type === ChannelType.GuildCategory).size;
    const emb = new EmbedBuilder().setColor('#2b2d31').setTitle(g.name + ' | Sunucu Bilgileri').setThumbnail(g.iconURL({ dynamic: true }))
