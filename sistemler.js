const { ChannelType, PermissionFlagsBits } = require('discord.js');
const { saveCloudDB } = require('./hafiza');

const kufurler = ['amk', 'aq', 'oç', 'oc', 'orospu', 'piç', 'pic', 'sik', 'siktir', 'yarrak', 'yarak', 'göt', 'got', 'pezevenk', 'kahpe', 'ibne', 'puşt', 'pust', 'mk', 'sg'];
const spamMap = new Map();

async function handleSystemsMsg(m, db) {
  if (!db.sys) db.sys = { gorselCh: null, ozelSesCh: null, koruma: false, afk: {} };
  const s = db.sys;
  const low = m.content.toLocaleLowerCase('tr-TR');

  if ((low.includes('@everyone') || low.includes('@here')) && !m.member?.permissions.has(PermissionFlagsBits.MentionEveryone)) {
    await m.delete().catch(() => {});
    return m.channel.send('🚫 <@' + m.author.id + '> `@everyone` ve `@here` etiketlerini kullanamazsın!').then(x => setTimeout(() => x.delete().catch(() => {}), 3500));
  }

  if (s.afk && s.afk[m.author.id]) {
    delete s.afk[m.author.id];
    m.member?.setNickname(m.member.displayName.replace(/^\[AFK\]\s*/, '')).catch(() => {});
    m.reply({ content: '👋 Hoş geldin **' + m.author.username + '**, AFK modundan çıkarıldın!', allowedMentions: { repliedUser: false } }).then(x => setTimeout(() => x.delete().catch(() => {}), 4000));
    saveCloudDB(m.client, db);
  }
  for (const [uid] of m.mentions.users) {
    if (s.afk && s.afk[uid] && uid !== m.author.id) {
      m.reply({ content: '⏳ <@' + uid + '> şu an AFK! **Sebep:** ' + s.afk[uid], allowedMentions: { users: [], repliedUser: false } });
    }
  }
  if (low.startsWith('!afk')) {
    const sebep = m.content.slice(4).trim().replace(/@(everyone|here)/gi, '') || 'Belirtilmedi';
    s.afk[m.author.id] = sebep;
    m.member?.setNickname('[AFK] ' + m.member.displayName).catch(() => {});
    await saveCloudDB(m.client, db);
    return m.reply({ content: '⏳ AFK moduna geçtin! **Sebep:** ' + sebep, allowedMentions: { repliedUser: false } });
  }

  if (s.gorselCh && m.channel.id === s.gorselCh) {
    const hasMedia = m.attachments.size > 0 || /https?:\/\/\S+\.(png|jpg|jpeg|gif|webp|mp4)/i.test(m.content);
    if (!hasMedia) {
      await m.delete().catch(() => {});
      return m.channel.send('🖼️ <@' + m.author.id + '> bu kanala sadece **fotoğraf veya video** atılabilir!').then(x => setTimeout(() => x.delete().catch(() => {}), 3500));
    }
    await m.react('❤️').catch(() => {});
    await m.react('🔥').catch(() => {});
  }

  if (s.koruma) {
    const isAd = /(discord\.gg\/|discord\.com\/invite\/|http:\/\/|https:\/\/)/i.test(low);
    const kelimeler = low.replace(/[^a-zçğıöşü0-9\s]/g, '').split(/\s+/);
    const isBad = kelimeler.some(w => kufurler.some(k => w === k || (k.length >= 3 && w.startsWith(k))));
    const now = Date.now(), sp = spamMap.get(m.author.id) || [];
    const recent = sp.filter(t => now - t < 4000); recent.push(now); spamMap.set(m.author.id, recent);
    if (isAd || isBad || recent.length >= 5) {
      await m.delete().catch(() => {});
      return m.channel.send('🛡️ <@' + m.author.id + '> ' + (isAd ? 'reklam linki yasak!' : isBad ? 'küfür/argo yasak!' : 'lütfen spam yapma!')).then(x => setTimeout(() => x.delete().catch(() => {}), 3500));
    }
  }
}

async function handleJoinToCreate(o, n, db) {
  if (!db.sys) db.sys = { gorselCh: null, ozelSesCh: null, koruma: false, afk: {} };
  if (!db.tempRooms) db.tempRooms = new Set();
  if (n.channelId && n.channelId === db.sys.ozelSesCh && n.member) {
    const ch = await n.guild.channels.create({
      name: '🔊 ' + (n.member.displayName || n.member.user.username) + ' Odası',
      type: ChannelType.GuildVoice,
      parent: n.channel?.parentId || null,
      permissionOverwrites: [{ id: n.id, allow: [PermissionFlagsBits.ManageChannels, PermissionFlagsBits.MoveMembers, PermissionFlagsBits.Connect] }]
    }).catch(() => null);
    if (ch) { db.tempRooms.add(ch.id); await n.setChannel(ch).catch(() => {}); }
  }
  if (o.channelId && db.tempRooms.has(o.channelId) && o.channel && o.channel.members.size === 0) {
    db.tempRooms.delete(o.channelId);
    await o.channel.delete().catch(() => {});
  }
}

async function handleSystemsCmd(i, db) {
  if (!db.sys) db.sys = { gorselCh: null, ozelSesCh: null, koruma: false, afk: {} };
  const c = i.commandName;
  if (c === 'gorsel-kanal-ayarla') { db.sys.gorselCh = i.options.getChannel('kanal').id; await saveCloudDB(i.client, db); await i.reply('🖼️ **Görsel Kanal Koruyucu** aktif edildi! Artık sadece medya atılabilir.'); return true; }
  if (c === 'ozel-oda-ayarla') { db.sys.ozelSesCh = i.options.getChannel('kanal').id; await saveCloudDB(i.client, db); await i.reply('🔊 **Özel Ses Odası (Join to Create)** ayarlandı! Bu kanala girenlere otomatik özel oda açılacak.'); return true; }
  if (c === 'koruma-ayarla') { db.sys.koruma = i.options.getString('durum') === 'ac'; await saveCloudDB(i.client, db); await i.reply(db.sys.koruma ? '🛡️ **Küfür, Reklam & Spam Koruması** AÇILDI!' : '🔓 Koruma sistemi kapatıldı.'); return true; }
  return false;
}

module.exports = { handleSystemsMsg, handleJoinToCreate, handleSystemsCmd };
