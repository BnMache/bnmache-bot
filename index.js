const { Client, GatewayIntentBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, REST, Routes, SlashCommandBuilder, PermissionFlagsBits, ChannelType, AttachmentBuilder } = require('discord.js');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const express = require('express');
const app = express();
app.get('/', (req, res) => res.send('Aktif!'));
app.listen(process.env.PORT || 3000);

const client = new Client({ intents: new Array(GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent, GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildVoiceStates) });
const db = { giris: null, cikis: null, tik: null, msgTotal: 0, msgDay: 0, voiceMins: 0, voiceDay: 0, voiceJoin: new Map(), sonHavuz: new Array(), sonOdul: '' };
const SITE = 'https://bnmachedc' + '.netlify.app';
const KICK = 'https://kick.com' + '/bnmache';
const IP = 'oyna.' + 'chickennw.com';

async function makeBanner(m, isJoin) {
  const canvas = createCanvas(800, 300), ctx = canvas.getContext('2d'), grad = ctx.createLinearGradient(0, 0, 800, 300);
  if (isJoin) { grad.addColorStop(0, '#091e2c'); grad.addColorStop(0.5, '#0c3b5e'); grad.addColorStop(1, '#08263b'); }
  else { grad.addColorStop(0, '#2b090e'); grad.addColorStop(0.5, '#63141e'); grad.addColorStop(1, '#360a10'); }
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 800, 300);
  ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.beginPath(); ctx.roundRect(24, 22, 752, 256, 22); ctx.fill();
  ctx.strokeStyle = isJoin ? 'rgba(56,189,248,0.4)' : 'rgba(248,113,113,0.4)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = 'bold 28px sans-serif';
  ctx.fillText(isJoin ? 'SUNUCUMUZA HOŞ GELDİN!' : 'SUNUCUMUZDAN AYRILDI!', 400, 68);
  ctx.font = 'bold 26px sans-serif'; ctx.fillText(m.user.username, 400, 232);
  ctx.fillStyle = '#cbd5e1'; ctx.font = '18px sans-serif';
  ctx.fillText(isJoin ? 'Üye #' + m.guild.memberCount + ' • Aramıza hoş geldin!' : 'Kalan Üye: #' + m.guild.memberCount + ' • Görüşmek üzere!', 400, 260);
  try {
    const av = await loadImage(m.user.displayAvatarURL({ extension: 'png', size: 256 }));
    ctx.save(); ctx.beginPath(); ctx.arc(400, 142, 54, 0, Math.PI * 2); ctx.closePath(); ctx.clip();
    ctx.drawImage(av, 346, 88, 108, 108); ctx.restore();
    ctx.beginPath(); ctx.arc(400, 142, 56, 0, Math.PI * 2); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.stroke();
  } catch (e) {}
  return new AttachmentBuilder(await canvas.encode('png'), { name: isJoin ? 'hosgeldin.png' : 'gulegule.png' });
}

const commands = new Array(
  new SlashCommandBuilder().setName('yardım').setDescription('Komutları gösterir.'),
  new SlashCommandBuilder().setName('sunucuistatistik').setDescription('Detaylı sunucu bilgilerini gösterir.'),
  new SlashCommandBuilder().setName('davet').setDescription('Site, Kick ve IP bilgisini verir.'),
  new SlashCommandBuilder().setName('giris-ayarla').setDescription('Resimli giriş kanalı').addChannelOption(o => o.setName('kanal').setDescription('Kanal').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('cikis-ayarla').setDescription('Resimli çıkış kanalı').addChannelOption(o => o.setName('kanal').setDescription('Kanal').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('tikcarpi').setDescription('Oylama kanalı').addChannelOption(o => o.setName('kanal').setDescription('Kanal').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('çekiliş').setDescription('Gelişmiş çekiliş başlatır')
    .addStringOption(o => o.setName('ad').setDescription('Çekiliş adı').setRequired(true))
    .addStringOption(o => o.setName('odul').setDescription('Ödül').setRequired(true))
    .addIntegerOption(o => o.setName('dakika').setDescription('Süre (dk)').setRequired(true))
    .addRoleOption(o => o.setName('sans-rol-1').setDescription('2x Şans Rolü'))
    .addRoleOption(o => o.setName('sans-rol-2').setDescription('3x Şans Rolü'))
    .addRoleOption(o => o.setName('gerekli-rol').setDescription('Zorunlu rol'))
    .addIntegerOption(o => o.setName('gerekli-davet').setDescription('Gerekli davet'))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents),
  new SlashCommandBuilder().setName('reroll').setDescription('Yeniden kazanan seçer').setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents),
  new SlashCommandBuilder().setName('drop').setDescription('Hızlı ödül').addStringOption(o => o.setName('odul').setDescription('Ödül').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents),
  new SlashCommandBuilder().setName('çark').setDescription('Çark çevirir').addStringOption(o => o.setName('secenekler').setDescription('Virgülle ayır').setRequired(true)),
  new SlashCommandBuilder().setName('ticket').setDescription('Ticket paneli kurar').setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('ticket-ekle').setDescription('Ticketa üye ekler').addUserOption(o => o.setName('kullanici').setDescription('Üye').setRequired(true)),
  new SlashCommandBuilder().setName('ticket-çıkar').setDescription('Tickettan üye çıkarır').addUserOption(o => o.setName('kullanici').setDescription('Üye').setRequired(true)),
  new SlashCommandBuilder().setName('kick-yayin').setDescription('Yayın duyurusu').addStringOption(o => o.setName('baslik').setDescription('Başlık').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
  new SlashCommandBuilder().setName('temizle').setDescription('Mesaj siler').addIntegerOption(o => o.setName('sayi').setDescription('Sayı').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
  new SlashCommandBuilder().setName('kilit').setDescription('Kanalı kilitler').setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  new SlashCommandBuilder().setName('kilit-aç').setDescription('Kilidi açar').setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  new SlashCommandBuilder().setName('yasakla').setDescription('Banlar').addUserOption(o => o.setName('kullanici').setDescription('Üye').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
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
  else if (t === '!ip') m.reply('🎮 **IP:** `' + IP + '`');
  else if (t === '!site') m.reply('🌐 **Site:** ' + SITE);
  else if (t === '!kick') m.reply('🟢 **Kick:** ' + KICK);
});

client.on('guildMemberAdd', async m => { const ch = db.giris && m.guild.channels.cache.get(db.giris); if (ch) ch.send({ content: '📥 ' + m + ' aramıza katıldı!', files: new Array(await makeBanner(m, true)) }); });
client.on('guildMemberRemove', async m => { const ch = db.cikis && m.guild.channels.cache.get(db.cikis); if (ch) ch.send({ content: '📤 **' + m.user.tag + '** ayrıldı.', files: new Array(await makeBanner(m, false)) }); });

async function openTicket(i, tur) {
  const existing = i.guild.channels.cache.find(c => c.topic === 'ticket-' + i.user.id);
  if (existing) return i.reply({ content: '❌ Zaten açık bir talebin var: ' + existing, ephemeral: true });
  const ch = await i.guild.channels.create({
    name: 'ticket-' + i.user.username.toLowerCase().replace(/[^a-z0-9]/g, ''), type: ChannelType.GuildText, topic: 'ticket-' + i.user.id,
    permissionOverwrites: new Array({ id: i.guild.id, deny: new Array(PermissionFlagsBits.ViewChannel) }, { id: i.user.id, allow: new Array(PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages) })
  });
  const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('ticket_kapat').setLabel('🔒 Talebi Kapat').setStyle(ButtonStyle.Danger));
  const emb = new EmbedBuilder().setColor('#5865F2').setTitle('🎫 ' + tur).setDescription('Merhaba ' + i.user + ', talebin açıldı!\nYetkililer en kısa sürede ilgilenecektir.');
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
