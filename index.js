const { Client, GatewayIntentBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, REST, Routes, SlashCommandBuilder, PermissionFlagsBits, ChannelType, AttachmentBuilder } = require('discord.js');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const express = require('express');
const app = express();
app.get('/', (req, res) => res.send('BnMache Bot Aktif!'));
app.listen(process.env.PORT || 3000);

const client = new Client({ intents: new Array(GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent, GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildVoiceStates) });
const db = { giris: null, cikis: null, tik: null, msgTotal: 0, msgDay: 0, voiceMins: 0, voiceDay: 0, voiceJoin: new Map(), sonHavuz: new Array(), sonOdul: '' };
const SITE = 'https://bnmachedc' + '.netlify.app';
const KICK = 'https://kick.com' + '/bnmache';
const IP = 'oyna.' + 'chickennw.com';

async function makeBanner(member, isJoin) {
  const canvas = createCanvas(800, 300);
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 800, 300);
  if (isJoin) { grad.addColorStop(0, '#091e2c'); grad.addColorStop(0.5, '#0c3b5e'); grad.addColorStop(1, '#08263b'); }
  else { grad.addColorStop(0, '#2b090e'); grad.addColorStop(0.5, '#63141e'); grad.addColorStop(1, '#360a10'); }
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 800, 300);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.beginPath(); ctx.roundRect(24, 22, 752, 256, 22); ctx.fill();
  ctx.strokeStyle = isJoin ? 'rgba(56, 189, 248, 0.35)' : 'rgba(248, 113, 113, 0.35)';
  ctx.lineWidth = 2; ctx.stroke();

  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(isJoin ? 'SUNUCUMUZA HOŞ GELDİN!' : 'SUNUCUMUZDAN AYRILDI!', 400, 68);

  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(member.user.username, 400, 232);

  ctx.fillStyle = '#cbd5e1'; ctx.font = '18px sans-serif';
  const altYazi = isJoin ? `Üye #${member.guild.memberCount} • Aramıza hoş geldin!` : `Kalan Üye: #${member.guild.memberCount} • Görüşmek üzere!`;
  ctx.fillText(altYazi, 400, 260);

  try {
    const avatar = await loadImage(member.user.displayAvatarURL({ extension: 'png', size: 256 }));
    ctx.save(); ctx.beginPath(); ctx.arc(400, 142, 54, 0, Math.PI * 2); ctx.closePath(); ctx.clip();
    ctx.drawImage(avatar, 346, 88, 108, 108); ctx.restore();
    ctx.beginPath(); ctx.arc(400, 142, 56, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.stroke();
  } catch (e) {}
  return new AttachmentBuilder(await canvas.encode('png'), { name: isJoin ? 'hosgeldin.png' : 'gulegule.png' });
}

const commands = new Array(
  new SlashCommandBuilder().setName('yardım').setDescription('Botun tüm komutlarını gösterir.'),
  new SlashCommandBuilder().setName('ping').setDescription('Botun gecikme süresini gösterir.'),
  new SlashCommandBuilder().setName('sunucuistatistik').setDescription('Detaylı sunucu bilgilerini ve aktiflik verilerini gösterir.'),
  new SlashCommandBuilder().setName('davet').setDescription('Web site, Kick ve ChickenSMP IP bilgilerini paylaşır.'),
  new SlashCommandBuilder().setName('giris-ayarla').setDescription('Resimli giriş kanalını ayarlar.').addChannelOption(o => o.setName('kanal').setDescription('Giriş kanalı').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('cikis-ayarla').setDescription('Resimli çıkış kanalını ayarlar.').addChannelOption(o => o.setName('kanal').setDescription('Çıkış kanalı').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('tikcarpi').setDescription('Otomatik ✅ ve ❌ oylama kanalını ayarlar.').addChannelOption(o => o.setName('kanal').setDescription('Kanal').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('çekiliş').setDescription('Şans rolleri ve şartlı gelişmiş çekiliş başlatır.')
    .addStringOption(o => o.setName('ad').setDescription('Çekiliş adı').setRequired(true))
    .addStringOption(o => o.setName('odul').setDescription('Verilecek ödül').setRequired(true))
    .addIntegerOption(o => o.setName('dakika').setDescription('Süre (dakika)').setRequired(true))
    .addRoleOption(o => o.setName('sans-rol-1').setDescription('2x Şans Rolü'))
    .addRoleOption(o => o.setName('sans-rol-2').setDescription('3x Şans Rolü'))
    .addRoleOption(o => o.setName('gerekli-rol').setDescription('Katılım için zorunlu rol'))
    .addIntegerOption(o => o.setName('gerekli-davet').setDescription('Katılım için gereken davet sayısı'))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents),
  new SlashCommandBuilder().setName('reroll').setDescription('Son biten çekiliş için yeni bir kazanan seçer.').setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents),
  new SlashCommandBuilder().setName('drop').setDescription('İlk basanın kazandığı hızlı ödül başlatır.').addStringOption(o => o.setName('odul').setDescription('Drop ödülü').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents),
  new SlashCommandBuilder().setName('çark').setDescription('Seçenekler arasından şans çarkı çevirir.').addStringOption(o => o.setName('secenekler').setDescription('Virgülle ayır (Örn: 7M, VIP, Kasa)').setRequired(true)),
  new SlashCommandBuilder().setName('ticket').setDescription('Kategorili gelişmiş Ticket destek panelini kurar.').setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('ticket-ekle').setDescription('Ticket kanalına üye ekler.').addUserOption(o => o.setName('kullanici').setDescription('Eklenecek üye').setRequired(true)),
  new SlashCommandBuilder().setName('ticket-çıkar').setDescription('Ticket kanalından üye çıkarır.').addUserOption(o => o.setName('kullanici').setDescription('Çıkarılacak üye').setRequired(true)),
  new SlashCommandBuilder().setName('kick-yayin').setDescription('Kick canlı yayın duyurusu paylaşır.').addStringOption(o => o.setName('baslik').setDescription('Yayın başlığı').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
  new SlashCommandBuilder().setName('temizle').setDescription('Kanaldaki mesajları toplu siler.').addIntegerOption(o => o.setName('sayi').setDescription('Sayı (1-100)').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
  new SlashCommandBuilder().setName('kilit').setDescription('Kanalı üye mesajlarına kapatır.').setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  new SlashCommandBuilder().setName('kilit-aç').setDescription('Kilitli kanalın mesaj iznini açar.').setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  new SlashCommandBuilder().setName('yasakla').setDescription('Kullanıcıyı sunucudan yasaklar.').addUserOption(o => o.setName('kullanici').setDescription('Üye').setRequired(true)).addStringOption(o => o.setName('sebep').setDescription('Sebep')).setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),
  new SlashCommandBuilder().setName('zamanasimi').setDescription('Kullanıcıya süreli susturma uygular.').addUserOption(o => o.setName('kullanici').setDescription('Üye').setRequired(true)).addIntegerOption(o => o.setName('dakika').setDescription('Dakika').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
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
  if (t === 'sa' || t === 'selam' || t === 'slm' || t === 'sea' || t === 'selamın aleyküm') m.reply('Aleyküm selam Hoşgeldin! 👋');
  else if (t === '!ip' || t === 'ip ne') m.reply('🎮 **ChickenSMP Sunucu IP:** `' + IP + '`');
  else if (t === '!site') m.reply('🌐 **Resmi Web Sitemiz:** ' + SITE);
  else if (t === '!kick') m.reply('🟢 **Kick Yayın Kanalımız:** ' + KICK);
});

client.on('guildMemberAdd', async m => {
  const ch = db.giris && m.guild.channels.cache.get(db.giris);
  if (ch) { const file = await makeBanner(m, true); ch.send({ content: `📥 ${m} aramıza katıldı!`, files: new Array(file) }); }
});

client.on('guildMemberRemove', async m => {
  const ch = db.cikis && m.guild.channels.cache.get(db.cikis);
  if (ch) { const file = await makeBanner(m, false); ch.send({ content: `📤 **${m.user.tag}** sunucudan ayrıldı.`, files: new Array(file) }); }
});

async function openTicket(i, tur) {
  const existing = i.guild.channels.cache.find(c => c.topic === 'ticket-' + i.user.id);
  if (existing) return i.reply({ content: `❌ Zaten açık bir destek talebin bulunuyor: ${existing}`, ephemeral: true });
  const name = 'ticket-' + i.user.username.toLowerCase().replace(/[^a-z0-9]/g, '');
  const ch = await i.guild.channels.create({
    name, type: ChannelType.GuildText, topic: 'ticket-' + i.user.id,
    permissionOverwrites: new Array({ id: i.guild.id, deny: new Array(PermissionFlagsBits.ViewChannel) }, { id: i.user.id, allow: new Array(PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.AttachFiles) })
  });
