const {
  Client, GatewayIntentBits, EmbedBuilder, ActionRowBuilder,
  ButtonBuilder, ButtonStyle, REST, Routes, SlashCommandBuilder,
  PermissionFlagsBits, ChannelType
} = require('discord.js');
const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.get('/', (req, res) => res.send('BnMache Bot 7/24 Aktif!'));
app.listen(process.env.PORT || 3000);

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildVoiceStates
  ]
});

const db = {
  girisKanal: null,
  cikisKanal: null,
  tikCarpiKanal: null,
  sonCekilisKatilanlar: [],
  sonCekilisOdul: ''
};

const SITE_URL = ['https://', 'bnmachedc', '.netlify.app'].join('');
const KICK_URL = ['https://', 'https://kick.com', 'bnmache'].join('');
const MC_IP = ['oyna.', 'chickennw', '.com'].join('');

const commands = [
  new SlashCommandBuilder().setName('yardım').setDescription('Botun tüm komutlarını listeler.'),
  new SlashCommandBuilder().setName('ping').setDescription('Botun gecikme süresini gösterir.'),
  new SlashCommandBuilder().setName('sunucuistatistik').setDescription('Sunucunun güncel üye ve boost istatistiklerini gösterir.'),
  new SlashCommandBuilder().setName('davet').setDescription('Sunucu davet ve web site bilgilerini gösterir.'),
  new SlashCommandBuilder().setName('giris-ayarla').setDescription('Giriş mesajı kanalını ayarlar.')
    .addChannelOption(o => o.setName('kanal').setDescription('Giriş kanalı').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('cikis-ayarla').setDescription('Çıkış mesajı kanalını ayarlar.')
    .addChannelOption(o => o.setName('kanal').setDescription('Çıkış kanalı').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('tikcarpi').setDescription('Yeni mesajlara otomatik ✅ ve ❌ eklenen kanalı ayarlar.')
    .addChannelOption(o => o.setName('kanal').setDescription('Öneri/oylama kanalı').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('çekiliş').setDescription('Butonlu çekiliş başlatır.')
    .addStringOption(o => o.setName('odul').setDescription('Çekiliş ödülü').setRequired(true))
    .addIntegerOption(o => o.setName('dakika').setDescription('Süre (dakika)').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents),
  new SlashCommandBuilder().setName('reroll').setDescription('Son çekiliş için yeniden kazanan seçer.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents),
  new SlashCommandBuilder().setName('drop').setDescription('İlk basanın kazandığı hızlı ödül başlatır.')
    .addStringOption(o => o.setName('odul').setDescription('Drop ödülü').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents),
  new SlashCommandBuilder().setName('çark').setDescription('Yazdığın seçenekler arasından çark çevirir.')
    .addStringOption(o => o.setName('secenekler').setDescription('Virgülle ayır (Örn: 7M, VIP, Kasa)').setRequired(true)),
  new SlashCommandBuilder().setName('ticket').setDescription('Bulunduğun kanala butonlu Ticket paneli kurar.')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('ticket-ekle').setDescription('Açık olan ticketa kullanıcı ekler.')
    .addUserOption(o => o.setName('kullanici').setDescription('Eklenecek kişi').setRequired(true)),
  new SlashCommandBuilder().setName('ticket-çıkar').setDescription('Açık olan tickettan kullanıcı çıkarır.')
    .addUserOption(o => o.setName('kullanici').setDescription('Çıkarılacak kişi').setRequired(true)),
  new SlashCommandBuilder().setName('kick-yayin').setDescription('Kick canlı yayın duyurusu paylaşır.')
    .addStringOption(o => o.setName('baslik').setDescription('Yayın başlığı').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
  new SlashCommandBuilder().setName('youtube-video').setDescription('Yeni YouTube videosu duyurur.')
    .addStringOption(o => o.setName('link').setDescription('Video linki').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
  new SlashCommandBuilder().setName('temizle').setDescription('Belirtilen sayıda mesajı toplu siler.')
    .addIntegerOption(o => o.setName('sayi').setDescription('Silinecek mesaj sayısı (1-100)').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
  new SlashCommandBuilder().setName('kilit').setDescription('Bulunduğun kanalı mesajlara kilitler.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  new SlashCommandBuilder().setName('kilit-aç').setDescription('Bulunduğun kanalın kilidini açar.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  new SlashCommandBuilder().setName('yasakla').setDescription('Kullanıcıyı sunucudan yasaklar.')
    .addUserOption(o => o.setName('kullanici').setDescription('Yasaklanacak kişi').setRequired(true))
    .addStringOption(o => o.setName('sebep').setDescription('Yasaklama sebebi'))
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),
  new SlashCommandBuilder().setName('zamanasimi').setDescription('Kullanıcıya süreli susturma (timeout) verir.')
    .addUserOption(o => o.setName('kullanici').setDescription('Susturulacak kişi').setRequired(true))
    .addIntegerOption(o => o.setName('dakika').setDescription('Kaç dakika?').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
  new SlashCommandBuilder().setName('zamanasimi-kaldir').setDescription('Kullanıcının zaman aşımını kaldırır.')
    .addUserOption(o => o.setName('kullanici').setDescription('Kişi').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
  new SlashCommandBuilder().setName('ses-mute').setDescription('Kullanıcıyı ses kanalında susturur.')
    .addUserOption(o => o.setName('kullanici').setDescription('Kişi').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.MuteMembers),
  new SlashCommandBuilder().setName('ses-mute-kaldir').setDescription('Kullanıcının ses susturmasını kaldırır.')
    .addUserOption(o => o.setName('kullanici').setDescription('Kişi').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.MuteMembers)
];

client.once('ready', async () => {
  console.log(`${client.user.tag} aktif!`);
  client.user.setActivity(`${MC_IP} | BnMache`);
  const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);
  await rest.put(Routes.applicationCommands(client.user.id), { body: commands });
});

client.on('messageCreate', async message => {
  if (message.author.bot) return;
  if (db.tikCarpiKanal && message.channel.id === db.tikCarpiKanal) {
    await message.react('✅').catch(() => {});
    await message.react('❌').catch(() => {});
  }
  const msg = message.content.toLowerCase().trim();
  if (['sa', 'selam', 'slm', 'selamın aleyküm', 'sea'].includes(msg)) {
    message.reply('Aleyküm selam Hoşgeldin! 👋');
  } else if (msg === '!ip' || msg === 'ip ne') {
    message.reply(`🎮 **ChickenSMP IP:** \`${MC_IP}\``);
  } else if (msg === '!site') {
    message.reply(`🌐 **Web Sitemiz:** ${SITE_URL}`);
  } else if (msg === '!kick') {
    message.reply(`🟢 **Kick Kanalımız:** ${KICK_URL}`);
  }
});

client.on('guildMemberAdd', member => {
  if (!db.girisKanal) return;
  const ch = member.guild.channels.cache.get(db.girisKanal);
  if (ch) {
    const emb = new EmbedBuilder().setColor('#22c55e').setTitle('📥 Hoş Geldin!')
      .setDescription(`${member} aramıza katıldı! Seninle birlikte **${member.guild.memberCount}** kişi olduk.`);
    ch.send({ embeds: [emb] });
  }
});

client.on('guildMemberRemove', member => {
  if (!db.cikisKanal) return;
  const ch = member.guild.channels.cache.get(db.cikisKanal);
  if (ch) {
    const emb = new EmbedBuilder().setColor('#ef4444').setTitle('📤 Görüşürüz!')
      .setDescription(`**${member.user.tag}** aramızdan ayrıldı. Kalan üye: **${member.guild.memberCount}**`);
    ch.send({ embeds: [emb] });
  }
});

client.on('interactionCreate', async i => {
  if (i.isButton()) {
    if (i.customId === 'ticket_ac') {
      const kanalAdi = `ticket-${i.user.username}`.toLowerCase().replace(/[^a-z0-9-]/g, '');
      const mevcut = i.guild.channels.cache.find(c => c.name === kanalAdi);
      if (mevcut) return i.reply({ content: `Zaten açık bir talebin var: ${mevcut}`, ephemeral: true });
      const ch = await i.guild.channels.create({
        name: kanalAdi,
        type: ChannelType.GuildText,
        permissionOverwrites: [
          { id: i.guild.id, deny: [PermissionFlagsBits.ViewChannel] },
          { id: i.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] }
        ]
      });
      const kapatBtn = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('ticket_kapat').setLabel('🔒 Talebi Kapat').setStyle(ButtonStyle.Danger)
      );
      await ch.send({ content: `${i.user} destek talebin oluşturuldu! Yetkililer en kısa sürede ilgilenecektir.`, components: [kapatBtn] });
      return i.reply({ content: `✅ Destek talebin açıldı: ${ch}`, ephemeral: true });
    }
    if (i.customId === 'ticket_kapat') {
      await i.reply('🔒 Ticket 3 saniye içinde kapatılıyor...');
      setTimeout(() => i.channel.delete().catch(() => {}), 3000);
    }
    return;
  }

  if (!i.isChatInputCommand()) return;
  const cmd = i.commandName;

  if (cmd === 'yardım') {
    const emb = new EmbedBuilder().setColor('#38bdf8').setTitle('🤖 BnMache Bot Komutları')
