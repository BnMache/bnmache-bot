const { Client, GatewayIntentBits, EmbedBuilder, REST, Routes, ActivityType } = require('discord.js');
const commands = require('./komutlar');
const { openTicket, handleCekilis, handleGwButton, checkGiveaways, sendTicketPanel, handleToplulukCmd } = require('./ozellikler');
const { loadCloudDB, saveCloudDB } = require('./hafiza');
const { applyOtorol, handleOtorolCmd } = require('./otorol');
const { handleGamesMsg, handleGamesCmd, startGambleLoop } = require('./oyunlar');
const { handleSystemsMsg, handleJoinToCreate, handleSystemsCmd } = require('./sistemler');
const { handleRadyoCmd } = require('./radyo');
const { trackInviteJoin, trackInviteLeave, handleDavetCmd } = require('./davet');
const { addXP, handleSeviyeCmd } = require('./seviye');
const askMache = require('./ai');

const db = {
  yedekKanal: null,
  giris: null,
  cikis: null,
  tik: null,
  davetLog: null,
  ticketLog: null,
  ticketSayac: 0,
  otorol: null,
  oneriCh: null,
  oyun: null,
  sys: null,
  invStats: {},
  invitedBy: {},
  invReward: null,
  lvlRoles: {},
  xp: new Map(),
  statDate: new Date().toISOString().slice(0, 10),
  msgTotal: 0,
  msgDay: 0,
  voiceMins: 0,
  voiceDay: 0,
  voiceJoin: new Map(),
  invites: new Map(),
  userInvites: new Map(),
  sonHavuz: [],
  sonOdul: '',
  gwMap: new Map(),
  tempRooms: new Set()
};

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildInvites
  ]
});

const SITE = ['https://bnmachedc', 'netlify', 'app'].join('.');
const KICK = ['https://kick', 'com/bnmache'].join('.');
const IP = ['oyna', 'chickennw', 'com'].join('.');
const LT = String.fromCharCode(60);
const serializedCommands = commands.map(c => (typeof c.toJSON === 'function' ? c.toJSON() : c));

function checkDailyReset() {
  const today = new Date().toISOString().slice(0, 10);
  if (db.statDate !== today) {
    db.statDate = today;
    db.msgDay = 0;
    db.voiceDay = 0;
  }
}

async function syncGuildCommands(guild, rest, appId) {
  try {
    await rest.put(Routes.applicationGuildCommands(appId, guild.id), { body: serializedCommands });
    console.log('Slash komutlar senkronize edildi: ' + guild.name + ' (' + serializedCommands.length + ' komut)');
    return true;
  } catch (err) {
    console.error('Sunucu komut kaydi basarisiz (' + guild.name + '):', err.message);
    return false;
  }
}

async function syncAllCommands() {
  const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);
  let allOk = true;
  for (const g of client.guilds.cache.values()) {
    const ok = await syncGuildCommands(g, rest, client.user.id);
    if (!ok) allOk = false;
  }
  try {
    if (allOk && client.guilds.cache.size > 0) {
      await rest.put(Routes.applicationCommands(client.user.id), { body: [] });
    } else {
      await rest.put(Routes.applicationCommands(client.user.id), { body: serializedCommands });
    }
  } catch (err) {
    console.error('Global komut temizleme/kayit hatasi:', err.message);
  }
}

require('./antibnmache')(client);

client.once('ready', async () => {
  console.log(client.user.tag + ' aktif!');
  const d = [
    '🎉 Her İnvite 7M! • ' + ['discord', 'gg/a6BVwJRbS'].join('.'),
    '🌐 Web: ' + ['bnmachedc', 'netlify', 'app'].join('.'),
    '🎮 ChickenSMP: ' + IP
  ];
  let x = 0;
  const s = () => {
    client.user.setActivity({ name: d[x], type: ActivityType.Custom, state: d[x] });
    x = (x + 1) % d.length;
  };
  s();
  setInterval(s, 20000);

  await syncAllCommands();
  try {
    await loadCloudDB(client, db);
  } catch (e) {
    console.error('Bulut hafiza yuklenirken hata:', e.message);
  }
  startGambleLoop(client, db);
  setInterval(() => checkGiveaways(client, db), 10000);

  for (const g of client.guilds.cache.values()) {
    const invs = await g.invites.fetch().catch(() => {
      console.warn('Uyari: ' + g.name + ' sunucusunda davetler okunamadi (Sunucuyu Yonet izni gerekli).');
      return null;
    });
    if (invs) db.invites.set(g.id, new Map(invs.map(v => [v.code, v.uses])));
  }
});

client.on('guildCreate', async g => {
  const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);
  await syncGuildCommands(g, rest, client.user.id);
  const invs = await g.invites.fetch().catch(() => null);
  if (invs) db.invites.set(g.id, new Map(invs.map(v => [v.code, v.uses])));
});

client.on('inviteCreate', inv => {
  const m = db.invites.get(inv.guild.id) || new Map();
  m.set(inv.code, inv.uses);
  db.invites.set(inv.guild.id, m);
});

client.on('inviteDelete', inv => {
  const m = db.invites.get(inv.guild.id);
  if (m) m.delete(inv.code);
});

client.on('voiceStateUpdate', async (o, n) => {
  checkDailyReset();
  await handleJoinToCreate(o, n, db);
  if (!o.channelId && n.channelId) {
    db.voiceJoin.set(n.id, Date.now());
  } else if (o.channelId && !n.channelId && db.voiceJoin.has(o.id)) {
    const mins = Math.max(1, Math.floor((Date.now() - db.voiceJoin.get(o.id)) / 60000));
    db.voiceMins += mins;
    db.voiceDay += mins;
    db.voiceJoin.delete(o.id);
  }
});

client.on('messageCreate', async m => {
  if (m.author.bot || !m.guild) return;
  checkDailyReset();
  db.msgTotal++;
  db.msgDay++;
  await addXP(m, db);
  await handleSystemsMsg(m, db);
  await handleGamesMsg(m, db);
  if (db.tik && m.channel.id === db.tik) {
    await m.react('✅').catch(() => {});
    await m.react('❌').catch(() => {});
  }
  const t = m.content.toLowerCase().trim();
  const opt = { allowedMentions: { repliedUser: false } };
  if (t.startsWith('!mache')) return askMache(m);
  if (t === 'sa' || t === 'selam' || t === 'slm' || t === 'sea') m.reply({ content: 'Aleyküm selam! 👋 Hoş geldin, nasıl gidiyor?', ...opt });
  else if (t === '!ip') m.reply({ content: '🎮 IP: ' + IP, ...opt });
  else if (t === '!site') m.reply({ content: '🌐 Site: ' + SITE, ...opt });
  else if (t === '!kick') m.reply({ content: '🟢 Kick: ' + KICK, ...opt });
});

client.on('guildMemberAdd', async m => {
  await applyOtorol(m, db);
  const ch = db.giris && (m.guild.channels.cache.get(db.giris) || await m.guild.channels.fetch(db.giris).catch(() => null));
  if (ch) {
    ch.send({
      embeds: [
        new EmbedBuilder()
          .setColor('#0ea5e9')
          .setAuthor({ name: 'SUNUCUMUZA HOŞ GELDİN!', iconURL: m.guild.iconURL({ dynamic: true }) })
          .setThumbnail(m.user.displayAvatarURL({ dynamic: true, size: 256 }))
          .setTitle(m.user.username)
          .setDescription('📥 ' + LT + '@' + m.user.id + '> aramıza katıldı!\n👥 **Üye #' + m.guild.memberCount + '** • Aramıza hoş geldin!')
          .setTimestamp()
      ]
    }).catch(() => {});
  }
  await trackInviteJoin(m, db);
});

client.on('guildMemberRemove', async m => {
  const ch = db.cikis && (m.guild.channels.cache.get(db.cikis) || await m.guild.channels.fetch(db.cikis).catch(() => null));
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
      if (i.customId.startsWith('trv_')) {
        const [, sec, dog] = i.customId.split('_');
        return await i.update({ content: sec === dog ? '🎉 Doğru cevap **' + i.user.username + '**!' : '❌ Yanlış cevap **' + i.user.username + '**!', components: [] });
      }
      if (i.customId.startsWith('gw_')) return await handleGwButton(i, db);
      if (i.customId === 'ticket_ac') return await openTicket(i, 'Genel Destek', db);
      if (i.customId === 'ticket_kapat') {
        const tLog = db.ticketLog && (i.guild.channels.cache.get(db.ticketLog) || await i.guild.channels.fetch(db.ticketLog).catch(() => null));
        if (tLog) {
          tLog.send({
            embeds: [new EmbedBuilder().setColor('#ef4444').setTitle('🔒 Ticket Kapatıldı').setDescription('📍 Kanal: ' + i.channel.name + '\n🛡️ Kapatan: ' + LT + '@' + i.user.id + '>').setTimestamp()]
          }).catch(() => {});
        }
        await i.reply('🔒 Kapatılıyor...');
        return setTimeout(() => i.channel.delete().catch(() => {}), 3000);
      }
      return;
    }
    if (!i.isChatInputCommand()) return;
    if (await handleDavetCmd(i, db)) return;
    if (await handleSeviyeCmd(i, db)) return;
    if (await handleToplulukCmd(i, db)) return;
    if (await handleRadyoCmd(i)) return;
    if (await handleSystemsCmd(i, db)) return;
    if (await handleGamesCmd(i, db)) return;
    if (await handleOtorolCmd(i, db, KICK)) return;
    const c = i.commandName;
    if (c === 'yardım') {
      const emb = new EmbedBuilder()
        .setColor('#0ea5e9')
        .setTitle('📖 BnMache Bot • Komut Menüsü')
        .addFields(
          { name: '📨 Davet Sistemi', value: '`/davet`, `/davet-bonus`, `/davet-log-ayarla`, `/davet-log-kapat`, `/davet-odul-ayarla`, `/davet-odul-kapat`' },
          { name: '⭐ Seviye & Profil', value: '`/profil`, `/seviye`, `/liderlik`, `/seviye-rol-ayarla`, `/seviye-rol-kaldir`' },
          { name: '🤝 Topluluk & Radyo', value: '`/anket`, `/oneri`, `/oneri-kanal-ayarla`, `/radyo`, `/radyo-dur`, `!mache`, `!afk`' },
          { name: '🎮 Oyun & Etkinlik', value: '`/çekiliş`, `/reroll`, `/drop`, `/çark`, `/trivia`, `/yazı-tura`, `/8top`, `/bom-kanal-ayarla`, `/kelime-kanal-ayarla`, `/sayma-kanal-ayarla`, `/gamble-duyuru-ayarla`' },
          { name: '🛡️ Yönetim & Sistem', value: '`/ticket`, `/ticket-log-ayarla`, `/otorol-ayarla`, `/otorol-kapat`, `/giriscikisayarla`, `/tikcarpi`, `/gorsel-kanal-ayarla`, `/ozel-oda-ayarla`, `/koruma-ayarla`, `/sunucuistatistik`, `/temizle`, `/kilit`, `/kilit-aç`, `/yasakla`' }
        )
        .setFooter({ text: 'Hızlı komutlar: !ip • !site • !kick • !mache' })
        .setTimestamp();
      return await i.reply({ embeds: [emb], ephemeral: true });
    }
    if (c === 'ticket-log-ayarla') {
      await i.deferReply({ ephemeral: true });
      db.ticketLog = i.options.getChannel('kanal').id;
      await saveCloudDB(client, db);
      return await i.editReply('✅ Ticket log kanalı ayarlandı.');
    }
    if (c === 'giriscikisayarla') {
      await i.deferReply({ ephemeral: true });
      db.giris = i.options.getChannel('giris').id;
      db.cikis = i.options.getChannel('cikis').id;
      await saveCloudDB(client, db);
      return await i.editReply('✅ Giriş ve çıkış kanalları ayarlandı!');
    }
    if (c === 'tikcarpi') {
      await i.deferReply({ ephemeral: true });
      db.tik = i.options.getChannel('kanal').id;
      await saveCloudDB(client, db);
      return await i.editReply('✅ Oylama kanalı ayarlandı.');
    }
    if (c === 'çekiliş') return await handleCekilis(i, db);
    if (c === 'reroll') {
      return await (db.sonHavuz.length
        ? i.reply('🎊 Yeni kazanan: ' + LT + '@' + db.sonHavuz[Math.floor(Math.random() * db.sonHavuz.length)] + '>! (**' + db.sonOdul + '**)')
        : i.reply({ content: 'Çekiliş yok.', ephemeral: true }));
    }
    if (c === 'ticket') return await sendTicketPanel(i);
  } catch (err) {
    console.error('Interaction hatasi (' + (i.commandName || i.customId || 'unknown') + '):', err);
    const msg = { content: '⚠️ Komut çalıştırılırken bir hata oluştu. Lütfen tekrar dene.', ephemeral: true };
    if (i.replied || i.deferred) await i.followUp(msg).catch(() => {});
    else await i.reply(msg).catch(() => {});
  }
});

client.login(process.env.TOKEN);
