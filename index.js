const { Client, GatewayIntentBits, EmbedBuilder, REST, Routes, ActivityType } = require('discord.js');
const commands = require('./komutlar');
const { openTicket, handleCekilis, handleGwButton, checkGiveaways, sendTicketPanel } = require('./ozellikler');
const { loadCloudDB, saveCloudDB } = require('./hafiza');
const { applyOtorol, handleOtorolCmd } = require('./otorol');
const { handleGamesMsg, handleGamesCmd, startGambleLoop } = require('./oyunlar');
const { handleSystemsMsg, handleJoinToCreate, handleSystemsCmd } = require('./sistemler');
const { handleRadyoCmd } = require('./radyo');
const { trackInviteJoin, trackInviteLeave, handleDavetCmd } = require('./davet');
const askMache = require('./ai');
const { checkVipInterval, handleVipCmd, handleVipMsg, handleVipButton, handleVipAntiRaid } = require('./vip');

const db = {
  yedekKanal: null, giris: null, cikis: null, tik: null, davetLog: null, ticketLog: null, seviyeLog: null,
  ticketSayac: 0, otorol: null, oyun: null, sys: null, vip: {}, vipLogo: null, invStats: {}, invitedBy: {},
  msgTotal: 0, msgDay: 0, voiceMins: 0, voiceDay: 0, voiceJoin: new Map(),
  invites: new Map(), userInvites: new Map(), sonHavuz: [], sonOdul: '', gwMap: new Map(), autoReply: {}, antiRaid: {}
};

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildVoiceStates, GatewayIntentBits.GuildInvites
  ]
});

const SITE = ['https://bnmachedc', 'netlify', 'app'].join('.');
const KICK = ['https://kick', 'com/bnmache'].join('.');
const IP = ['oyna', 'chickennw', 'com'].join('.');
const LT = String.fromCharCode(60);
require('./antibnmache')(client);

client.once('ready', async () => {
  console.log(client.user.tag + ' aktif!');
  const d = ['🎉 BnMache Topluluk Botu', '🌐 Web: ' + SITE, '🎮 ChickenSMP: ' + IP];
  let x = 0;
  const s = () => {
    client.user.setActivity({ name: d[x], type: ActivityType.Custom, state: d[x] });
    x = (x + 1) % d.length;
  };
  s();
  setInterval(s, 20000);
  await loadCloudDB(client, db);
  startGambleLoop(client, db);
  setInterval(() => checkGiveaways(client, db), 10000);
  setInterval(() => checkVipInterval(client, db), 60000);
  const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);
  await rest.put(Routes.applicationCommands(client.user.id), { body: commands });
  for (const g of client.guilds.cache.values()) {
    const invs = await g.invites.fetch().catch(() => null);
    if (invs) db.invites.set(g.id, new Map(invs.map(v => [v.code, v.uses])));
  }
});

client.on('inviteCreate', inv => {
  const m = db.invites.get(inv.guild.id) || new Map();
  m.set(inv.code, inv.uses);
  db.invites.set(inv.guild.id, m);
});

client.on('voiceStateUpdate', async (o, n) => {
  await handleJoinToCreate(o, n, db);
  if (!o.channelId && n.channelId) db.voiceJoin.set(n.id, Date.now());
  else if (o.channelId && !n.channelId && db.voiceJoin.has(o.id)) {
    const mins = Math.max(1, Math.floor((Date.now() - db.voiceJoin.get(o.id)) / 60000));
    db.voiceMins += mins;
    db.voiceDay += mins;
    db.voiceJoin.delete(o.id);
  }
});

client.on('messageCreate', async m => {
  if (m.author.bot) return;
  db.msgTotal++;
  db.msgDay++;
  if (await handleVipMsg(m, db)) return;
  await handleSystemsMsg(m, db);
  await handleGamesMsg(m, db);
  if (db.tik && m.channel.id === db.tik) {
    await m.react('✅').catch(() => {});
    await m.react('❌').catch(() => {});
  }
  const t = m.content.toLowerCase().trim();
  const opt = { allowedMentions: { repliedUser: false } };
  if (t.startsWith('!mache')) return askMache(m, client, db);
  if (t === '!ip') m.reply({ content: '🎮 IP: ' + IP, ...opt });
  else if (t === '!site') m.reply({ content: '🌐 Site: ' + SITE, ...opt });
  else if (t === '!kick') m.reply({ content: '🟢 Kick: ' + KICK, ...opt });
});

client.on('guildMemberAdd', async m => {
  await handleVipAntiRaid(m, db);
  await applyOtorol(m, db);
  const ch = db.giris && m.guild.channels.cache.get(db.giris);
  if (ch) {
    ch.send({
      embeds: [
        new EmbedBuilder()
          .setColor('#0ea5e9')
          .setAuthor({ name: 'SUNUCUMUZA HOŞ GELDİN!', iconURL: m.guild.iconURL({ dynamic: true }) })
          .setThumbnail(m.user.displayAvatarURL({ dynamic: true, size: 256 }))
          .setTitle(m.user.username)
          .setDescription('📥 ' + LT + '@' + m.user.id + '> katıldı!\n👥 **Üye #' + m.guild.memberCount + '** • Aramıza hoş geldin!')
          .setTimestamp()
      ]
    }).catch(() => {});
  }
  await trackInviteJoin(m, db);
});

client.on('guildMemberRemove', async m => {
  const ch = db.cikis && m.guild.channels.cache.get(db.cikis);
  if (ch) {
    ch.send({
      embeds: [
        new EmbedBuilder()
          .setColor('#ef4444')
          .setAuthor({ name: 'SUNUCUMUZDAN AYRILDI!', iconURL: m.guild.iconURL({ dynamic: true }) })
          .setThumbnail(m.user.displayAvatarURL({ dynamic: true, size: 256 }))
          .setTitle(m.user.username)
          .setDescription('📤 **' + m.user.tag + '** aramızdan ayrıldı.\n👥 **Kalan Üye: #' + m.guild.memberCount + '** • Görüşmek üzere!')
          .setTimestamp()
      ]
    }).catch(() => {});
  }
  await trackInviteLeave(m, db);
});

client.on('interactionCreate', async i => {
  try {
    if (i.isStringSelectMenu() && i.customId === 'ticket_menu') return await openTicket(i, i.values[0], db);
    if (i.isButton()) {
      if (i.customId.startsWith('vip_rol_')) return await handleVipButton(i, db);
      if (i.customId.startsWith('trv_')) {
        const [, sec, dog] = i.customId.split('_');
        return await i.update({ content: sec === dog ? '🎉 Doğru cevap **' + i.user.username + '**!' : '❌ Yanlış cevap **' + i.user.username + '**!', components: [] });
      }
      if (i.customId.startsWith('gw_')) return await handleGwButton(i, db);
      if (i.customId === 'ticket_ac') return await openTicket(i, 'Genel Destek', db);
      if (i.customId === 'ticket_kapat') {
        const tLog = db.ticketLog && i.guild.channels.cache.get(db.ticketLog);
        if (tLog) {
          tLog.send({
            embeds: [new EmbedBuilder().setColor('#ef4444').setTitle('🔒 Ticket Kapatıldı').setDescription('📍 Kanal: ' + i.channel.name + '\n🛡️ Kapatan: ' + LT + '@' + i.user.id + '>').setTimestamp()]
          });
        }
        await i.reply('🔒 Kapatılıyor...');
        return setTimeout(() => i.channel.delete().catch(() => {}), 3000);
      }
      return;
    }

    if (!i.isChatInputCommand()) return;
    if (await handleVipCmd(i, db)) return;
    if (await handleDavetCmd(i, db)) return;
    if (await handleRadyoCmd(i)) return;
    if (await handleSystemsCmd(i, db)) return;
    if (await handleGamesCmd(i, db)) return;
    if (await handleOtorolCmd(i, db, KICK)) return;

    const c = i.commandName;
    if (c === 'yardım') {
      return await i.reply({
        content: 'Komutlar: `!mache`, `!afk`, `/davet`, `/davetekle`, `/davetsıfırla`, `/log-ayarla`, `/log-kapat`, `/gamble-duyuru-ayarla`, `/gamble-duyuru-kapat`, `/radyo`, `/radyo-dur`, `/gorsel-kanal-ayarla`, `/ozel-oda-ayarla`, `/koruma-ayarla`, `/bom-kanal-ayarla`, `/kelime-kanal-ayarla`, `/sayma-kanal-ayarla`, `/trivia`, `/yazı-tura`, `/8top`, `/otorol-ayarla`, `/çekiliş`, `/reroll`, `/drop`, `/çark`, `/ticket`, `/sunucuistatistik`, `/giriscikisayarla`, `/tikcarpi`, `/temizle`, `/kilit`, `/kilit-aç`, `/yasakla`, `/vip`, `/vip-al`, `/vip-logo-ayarla`, `/vip-durum`, `/düello`, `/xox`, `/tkm`, `/adam-asmaca`, `/slot`, `/rol-panel`, `/duyuru-yap`, `/sayac-kur`, `/oto-cevap-ekle`, `/oto-cevap-sil`, `/oto-cevap-liste`, `/anti-raid`, `/vip-kart`',
        ephemeral: true
      });
    }
    if (c === 'log-ayarla') {
      const kat = i.options.getString('kategori');
      const ch = i.options.getChannel('kanal');
      if (kat === 'ticket') db.ticketLog = ch.id;
      if (kat === 'davet') db.davetLog = ch.id;
      if (kat === 'seviye') db.seviyeLog = ch.id;
      await saveCloudDB(client, db);
      return await i.reply('✅ **' + kat.toUpperCase() + ' Log** kanalı <#' + ch.id + '> olarak ayarlandı!');
    }
    if (c === 'log-kapat') {
      const kat = i.options.getString('kategori');
      if (kat === 'ticket') db.ticketLog = null;
      if (kat === 'davet') db.davetLog = null;
      if (kat === 'seviye') db.seviyeLog = null;
      await saveCloudDB(client, db);
      return await i.reply('🛑 **' + kat.toUpperCase() + ' Log** kapatıldı.');
    }
    if (c === 'giriscikisayarla') {
      db.giris = i.options.getChannel('giris').id;
      db.cikis = i.options.getChannel('cikis').id;
      await saveCloudDB(client, db);
      return await i.reply('✅ Giriş ve çıkış kanalları ayarlandı!');
    }
    if (c === 'tikcarpi') {
      db.tik = i.options.getChannel('kanal').id;
      await saveCloudDB(client, db);
      return await i.reply('✅ Oylama kanalı ayarlandı.');
    }
    if (c === 'çekiliş') return await handleCekilis(i, db);
    if (c === 'reroll') {
      return db.sonHavuz.length
        ? await i.reply('🎊 Yeni kazanan: ' + LT + '@' + db.sonHavuz[Math.floor(Math.random() * db.sonHavuz.length)] + '>! (**' + db.sonOdul + '**)')
        : await i.reply({ content: 'Çekiliş yok.', ephemeral: true });
    }
    if (c === 'ticket') return await sendTicketPanel(i);
  } catch (err) {
    console.error(err);
    if (!i.replied && !i.deferred) i.reply({ content: '❌ Hata: `' + err.message + '`', ephemeral: true }).catch(() => {});
  }
});

client.login(process.env.TOKEN);