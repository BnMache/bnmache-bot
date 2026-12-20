const { Client, GatewayIntentBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, REST, Routes, SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const express = require('express');

const app = express();
app.get('/', (req, res) => res.send('BnMache Bot Aktif!'));
app.listen(process.env.PORT || 3000);

const client = new Client({
  intents: new Array(GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent, GatewayIntentBits.GuildMembers)
});

const db = { giris: null, cikis: null, tik: null, katilanlar: new Array(), odul: '' };
const SITE = 'https://bnmachedc' + '.netlify.app';
const KICK = 'https://kick.com' + '/bnmache';
const IP = 'oyna.' + 'chickennw.com';

const commands = new Array(
  new SlashCommandBuilder().setName('yardım').setDescription('Tüm komutları gösterir.'),
  new SlashCommandBuilder().setName('ping').setDescription('Bot gecikmesini gösterir.'),
  new SlashCommandBuilder().setName('sunucuistatistik').setDescription('Sunucu bilgilerini gösterir.'),
  new SlashCommandBuilder().setName('davet').setDescription('Site ve IP bilgisini verir.'),
  new SlashCommandBuilder().setName('giris-ayarla').setDescription('Giriş kanalını ayarlar.').addChannelOption(o => o.setName('kanal').setDescription('Kanal').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('cikis-ayarla').setDescription('Çıkış kanalını ayarlar.').addChannelOption(o => o.setName('kanal').setDescription('Kanal').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('tikcarpi').setDescription('Tik-çarpı kanalını ayarlar.').addChannelOption(o => o.setName('kanal').setDescription('Kanal').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('çekiliş').setDescription('Çekiliş başlatır.').addStringOption(o => o.setName('odul').setDescription('Ödül').setRequired(true)).addIntegerOption(o => o.setName('dakika').setDescription('Süre').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents),
  new SlashCommandBuilder().setName('reroll').setDescription('Yeniden kazanan seçer.').setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents),
  new SlashCommandBuilder().setName('drop').setDescription('Hızlı ödül başlatır.').addStringOption(o => o.setName('odul').setDescription('Ödül').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents),
  new SlashCommandBuilder().setName('çark').setDescription('Çark çevirir.').addStringOption(o => o.setName('secenekler').setDescription('Virgülle ayır').setRequired(true)),
  new SlashCommandBuilder().setName('ticket').setDescription('Ticket paneli kurar.').setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('ticket-ekle').setDescription('Ticketa üye ekler.').addUserOption(o => o.setName('kullanici').setDescription('Üye').setRequired(true)),
  new SlashCommandBuilder().setName('ticket-çıkar').setDescription('Tickettan üye çıkarır.').addUserOption(o => o.setName('kullanici').setDescription('Üye').setRequired(true)),
  new SlashCommandBuilder().setName('kick-yayin').setDescription('Kick yayın duyurusu yapar.').addStringOption(o => o.setName('baslik').setDescription('Başlık').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
  new SlashCommandBuilder().setName('temizle').setDescription('Mesaj siler.').addIntegerOption(o => o.setName('sayi').setDescription('Sayı').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
  new SlashCommandBuilder().setName('kilit').setDescription('Kanalı kilitler.').setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  new SlashCommandBuilder().setName('kilit-aç').setDescription('Kanal kilidini açar.').setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  new SlashCommandBuilder().setName('yasakla').setDescription('Üyeyi banlar.').addUserOption(o => o.setName('kullanici').setDescription('Üye').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),
  new SlashCommandBuilder().setName('zamanasimi').setDescription('Süreli susturur.').addUserOption(o => o.setName('kullanici').setDescription('Üye').setRequired(true)).addIntegerOption(o => o.setName('dakika').setDescription('Dakika').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
);

client.once('ready', async () => {
  console.log(client.user.tag + ' aktif!');
  client.user.setActivity(IP + ' | BnMache');
  const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);
  await rest.put(Routes.applicationCommands(client.user.id), { body: commands });
});

client.on('messageCreate', async m => {
  if (m.author.bot) return;
  if (db.tik && m.channel.id === db.tik) { await m.react('✅').catch(() => {}); await m.react('❌').catch(() => {}); }
  const t = m.content.toLowerCase().trim();
  if (t === 'sa' || t === 'selam' || t === 'slm' || t === 'sea' || t === 'selamın aleyküm') m.reply('Aleyküm selam Hoşgeldin! 👋');
  else if (t === '!ip') m.reply('🎮 **ChickenSMP IP:** `' + IP + '`');
  else if (t === '!site') m.reply('🌐 **Web Sitemiz:** ' + SITE);
  else if (t === '!kick') m.reply('🟢 **Kick Kanalımız:** ' + KICK);
});

client.on('guildMemberAdd', m => {
  const ch = db.giris && m.guild.channels.cache.get(db.giris);
  if (ch) ch.send({ embeds: new Array(new EmbedBuilder().setColor('#22c55e').setTitle('📥 Hoş Geldin!').setDescription(`${m} aramıza katıldı! Toplam: **${m.guild.memberCount}**`)) });
});

client.on('guildMemberRemove', m => {
  const ch = db.cikis && m.guild.channels.cache.get(db.cikis);
  if (ch) ch.send({ embeds: new Array(new EmbedBuilder().setColor('#ef4444').setTitle('📤 Görüşürüz!').setDescription(`**${m.user.tag}** ayrıldı. Kalan: **${m.guild.memberCount}**`)) });
});

client.on('interactionCreate', async i => {
  if (i.isButton()) {
    if (i.customId === 'ticket_ac') {
      const name = ('ticket-' + i.user.username).toLowerCase().replace(/[^a-z0-9-]/g, '');
      const ch = await i.guild.channels.create({ name, type: ChannelType.GuildText, permissionOverwrites: new Array({ id: i.guild.id, deny: new Array(PermissionFlagsBits.ViewChannel) }, { id: i.user.id, allow: new Array(PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages) }) });
      const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('ticket_kapat').setLabel('🔒 Kapat').setStyle(ButtonStyle.Danger));
      await ch.send({ content: `${i.user} destek talebin açıldı!`, components: new Array(row) });
      return i.reply({ content: `✅ Ticket açıldı: ${ch}`, ephemeral: true });
    }
    if (i.customId === 'ticket_kapat') { await i.reply('🔒 Kapatılıyor...'); return setTimeout(() => i.channel.delete().catch(() => {}), 3000); }
    return;
  }
  if (!i.isChatInputCommand()) return;
  const c = i.commandName;
  if (c === 'yardım') return i.reply({ content: '**Komutlar:** `/çekiliş`, `/reroll`, `/drop`, `/çark`, `/ticket`, `/ticket-ekle`, `/ticket-çıkar`, `/sunucuistatistik`, `/davet`, `/giris-ayarla`, `/cikis-ayarla`, `/tikcarpi`, `/kick-yayin`, `/temizle`, `/kilit`, `/kilit-aç`, `/yasakla`, `/zamanasimi`', ephemeral: true });
  if (c === 'ping') return i.reply(`🏓 **${client.ws.ping}ms**`);
  if (c === 'davet') return i.reply(`🔗 **Site:** ${SITE}\n🎮 **IP:** \`${IP}\``);
  if (c === 'sunucuistatistik') return i.reply(`📊 **${i.guild.name}** — Üye: **${i.guild.memberCount}** | Boost: **${i.guild.premiumTier}. Seviye**`);
  if (c === 'giris-ayarla') { db.giris = i.options.getChannel('kanal').id; return i.reply('✅ Giriş kanalı ayarlandı.'); }
  if (c === 'cikis-ayarla') { db.cikis = i.options.getChannel('kanal').id; return i.reply('✅ Çıkış kanalı ayarlandı.'); }
  if (c === 'tikcarpi') { db.tik = i.options.getChannel('kanal').id; return i.reply('✅ Tik/Çarpı kanalı ayarlandı.'); }
  if (c === 'çekiliş') {
    const odul = i.options.getString('odul'), dk = i.options.getInteger('dakika'), set = new Set();
    db.odul = odul;
    const btn = new ButtonBuilder().setCustomId('gw').setLabel('🎉 Katıl (0)').setStyle(ButtonStyle.Success);
    const row = new ActionRowBuilder().addComponents(btn);
    const msg = await i.reply({ content: `🎉 **ÇEKİLİŞ:** ${odul} (${dk} dk)`, components: new Array(row), fetchReply: true });
    const col = msg.createMessageComponentCollector({ time: dk * 60000 });
    col.on('collect', async b => {
      if (set.has(b.user.id)) return b.reply({ content: 'Zaten katıldın!', ephemeral: true });
      set.add(b.user.id); db.katilanlar = Array.from(set);
      btn.setLabel(`🎉 Katıl (${set.size})`); await b.update({ components: new Array(row) });
    });
    col.on('end', () => {
      const a = Array.from(set);
      if (!a.length) return msg.edit({ content: '❌ Katılım olmadı.', components: new Array() });
      msg.edit({ content: `🎊 Kazanan: <@${a[Math.floor(Math.random() * a.length)]}> (**${odul}**)`, components: new Array() });
    });
  }
  if (c === 'reroll') {
    if (!db.katilanlar.length) return i.reply({ content: 'Önceki çekiliş yok.', ephemeral: true });
    return i.reply(`🎊 Yeni kazanan: <@${db.katilanlar[Math.floor(Math.random() * db.katilanlar.length)]}>!`);
  }
  if (c === 'drop') {
    const odul = i.options.getString('odul');
    const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('dr').setLabel('⚡ KAP!').setStyle(ButtonStyle.Danger));
    const msg = await i.reply({ content: `🎁 **DROP:** ${odul}`, components: new Array(row), fetchReply: true });
    msg.createMessageComponentCollector({ max: 1, time: 60000 }).on('collect', async b => b.update({ content: `🏆 Kazanan: ${b.user} (**${odul}**)`, components: new Array() }));
  }
  if (c === 'çark') {
    const l = i.options.getString('secenekler').split(',');
