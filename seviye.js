const { EmbedBuilder } = require('discord.js');
const { saveCloudDB } = require('./hafiza');
const LT = String.fromCharCode(60);

const xpCooldown = new Map();
let lastSaveTime = 0;

function buildProgressBar(cur, max, len = 10) {
  const ratio = max > 0 ? Math.min(1, Math.max(0, cur / max)) : 0;
  const filled = Math.round(ratio * len);
  return '▰'.repeat(filled) + '▱'.repeat(len - filled);
}

function getXpSorted(db) {
  return Array.from((db.xp || new Map()).entries()).sort((a, b) => (b[1].lvl * 10000 + b[1].xp) - (a[1].lvl * 10000 + a[1].xp));
}

async function addXP(m, db) {
  if (!m.guild || m.author.bot) return;
  if (!db.xp) db.xp = new Map();
  const cur = db.xp.get(m.author.id) || { xp: 0, lvl: 1, msg: 0 };
  cur.msg = (cur.msg || 0) + 1;

  const now = Date.now();
  const son = xpCooldown.get(m.author.id) || 0;
  if (now - son < 60000 || m.content.startsWith('!')) {
    db.xp.set(m.author.id, cur);
    return;
  }
  xpCooldown.set(m.author.id, now);

  cur.xp += Math.floor(Math.random() * 11) + 15;
  let leveledUp = false;
  while (cur.xp >= cur.lvl * 100) {
    cur.xp -= cur.lvl * 100;
    cur.lvl += 1;
    leveledUp = true;
    if (db.lvlRoles && db.lvlRoles[cur.lvl] && m.member) {
      await m.member.roles.add(db.lvlRoles[cur.lvl]).catch(() => {});
    }
  }
  db.xp.set(m.author.id, cur);

  if (leveledUp) {
    const rolNot = db.lvlRoles && db.lvlRoles[cur.lvl] ? '\n🎁 **Ödül Rolü:** ' + LT + '@&' + db.lvlRoles[cur.lvl] + '>' : '';
    const emb = new EmbedBuilder()
      .setColor('#a855f7')
      .setDescription('🎉 Tebrikler ' + LT + '@' + m.author.id + '>! **Seviye ' + cur.lvl + '** oldun!' + rolNot);
    m.channel.send({ embeds: [emb], allowedMentions: { users: [] } }).catch(() => {});
    
    if (db.seviyeLog) {
      const logCh = m.guild.channels.cache.get(db.seviyeLog) || await m.guild.channels.fetch(db.seviyeLog).catch(() => null);
      if (logCh) {
        const logEmb = new EmbedBuilder()
          .setColor('#a855f7')
          .setTitle('⭐ Seviye Atlandı')
          .setDescription('👤 Üye: ' + LT + '@' + m.author.id + '>\n📈 Yeni Seviye: **' + cur.lvl + '**')
          .setTimestamp();
        logCh.send({ embeds: [logEmb] }).catch(() => {});
      }
    }

    await saveCloudDB(m.client, db);
    lastSaveTime = now;
  } else if (now - lastSaveTime > 45000) {
    lastSaveTime = now;
    saveCloudDB(m.client, db);
  }
}

async function handleInviteReward(member, inviter, cnt, db) {
  if (!db.invReward || !db.invReward.rol || !db.invReward.sayi) return;
  if (cnt < db.invReward.sayi) return;
  const inviterId = typeof inviter === 'string' ? inviter : inviter?.id;
  if (!inviterId) return;
  const invMem = await member.guild.members.fetch(inviterId).catch(() => null);
  if (!invMem || invMem.roles.cache.has(db.invReward.rol)) return;
  await invMem.roles.add(db.invReward.rol).catch(() => {});
  const dCh = db.davetLog && (member.guild.channels.cache.get(db.davetLog) || await member.guild.channels.fetch(db.davetLog).catch(() => null));
  if (dCh) {
    dCh.send('🏆 Tebrikler ' + LT + '@' + inviterId + '>! **' + cnt + ' net davete** ulaştın ve ' + LT + '@&' + db.invReward.rol + '> ödül rolünü kazandın!').catch(() => {});
  }
}

function showLeaderboard(i, db, tip) {
  const medals = ['🥇', '🥈', '🥉'];
  const arr = tip === 'davet'
    ? Array.from(db.userInvites.entries()).sort((a, b) => b[1] - a[1])
    : getXpSorted(db);
  const top = arr.slice(0, 10);
  const liste = top.map(([id, val], idx) => {
    const prefix = medals[idx] || '**' + (idx + 1) + '.**';
    return prefix + ' ' + LT + '@' + id + '> — ' + (tip === 'davet' ? '**' + val + '** Davet' : '**Seviye ' + val.lvl + '** (`' + val.xp + '/' + (val.lvl * 100) + ' XP`)');
  }).join('\n') || 'Henüz kayıt yok.';
  const myIdx = arr.findIndex(([id]) => id === i.user.id);
  const footer = myIdx >= 0 ? 'Senin sıran: #' + (myIdx + 1) + ' / ' + arr.length : 'Toplam ' + arr.length + ' üye sıralamada';
  const emb = new EmbedBuilder()
    .setColor('#fbbf24')
    .setTitle(tip === 'davet' ? '🏆 Davet Liderlik Tablosu' : '⭐ Seviye (XP) Liderlik Tablosu')
    .setDescription(liste)
    .setFooter({ text: footer })
    .setTimestamp();
  return i.reply({ embeds: [emb], allowedMentions: { users: [] } });
}

async function handleSeviyeCmd(i, db) {
  const c = i.commandName;
  if (c === 'log-ayarla') {
    await i.deferReply({ ephemeral: true });
    const kat = i.options.getString('kategori');
    const ch = i.options.getChannel('kanal');
    if (kat === 'seviye') db.seviyeLog = ch.id;
    else if (kat === 'ticket') db.ticketLog = ch.id;
    else if (kat === 'davet') db.davetLog = ch.id;
    await saveCloudDB(i.client, db);
    await i.editReply('✅ ' + kat.toUpperCase() + ' log kanalı ' + LT + '#' + ch.id + '> olarak ayarlandı!');
    return true;
  }
  if (c === 'seviye') {
    const u = i.options.getUser('kullanici') || i.user;
    const cur = (db.xp && db.xp.get(u.id)) || { xp: 0, lvl: 1, msg: 0 };
    const gerek = cur.lvl * 100;
    const sorted = getXpSorted(db);
    const sira = sorted.findIndex(([id]) => id === u.id);
    const bar = buildProgressBar(cur.xp, gerek, 12);
    const emb = new EmbedBuilder()
      .setColor('#a855f7')
      .setAuthor({ name: u.username + ' • Seviye Kartı', iconURL: u.displayAvatarURL({ dynamic: true }) })
      .setThumbnail(u.displayAvatarURL({ dynamic: true, size: 256 }))
      .setDescription('🏅 **Sıralama:** `' + (sira >= 0 ? '#' + (sira + 1) : '-') + '`\n⭐ **Seviye:** `' + cur.lvl + '`\n💬 **Mesaj:** `' + (cur.msg || 0) + '`\n✨ **XP:** `' + cur.xp + ' / ' + gerek + '`\n' + bar)
      .setFooter({ text: 'Her dakika başı mesaj atarak XP kazanabilirsin!' })
      .setTimestamp();
    await i.reply({ embeds: [emb] });
    return true;
  }
  if (c === 'liderlik') {
    const tur = i.options.getString('tur') || 'davet';
    await showLeaderboard(i, db, tur);
    return true;
  }
  if (c === 'seviye-rol-ayarla') {
    await i.deferReply({ ephemeral: true });
    if (!db.lvlRoles) db.lvlRoles = {};
    const lvl = i.options.getInteger('seviye');
    const rol = i.options.getRole('rol');
    db.lvlRoles[lvl] = rol.id;
    await saveCloudDB(i.client, db);
    await i.editReply('✅ **Seviye ' + lvl + '** ödül rolü ' + LT + '@&' + rol.id + '> olarak ayarlandı!');
    return true;
  }
  if (c === 'seviye-rol-kaldir') {
    await i.deferReply({ ephemeral: true });
    const lvl = i.options.getInteger('seviye');
    if (db.lvlRoles && db.lvlRoles[lvl]) {
      delete db.lvlRoles[lvl];
      await saveCloudDB(i.client, db);
      await i.editReply('🗑️ **Seviye ' + lvl + '** ödül rolü kaldırıldı.');
    } else {
      await i.editReply('⚠️ Bu seviye için ayarlı bir rol bulunamadı.');
    }
    return true;
  }
  if (c === 'profil') {
    const u = i.options.getUser('kullanici') || i.user;
    const mem = await i.guild.members.fetch(u.id).catch(() => null);
    const cur = (db.xp && db.xp.get(u.id)) || { xp: 0, lvl: 1, msg: 0 };
    const gerek = cur.lvl * 100;
    const inv = db.userInvites.get(u.id) || 0;
    const afkText = db.sys && db.sys.afk && db.sys.afk[u.id] ? '⏳ AFK (' + db.sys.afk[u.id] + ')' : '🟢 Aktif';
    const roles = mem ? mem.roles.cache.filter(r => r.id !== i.guild.id).sort((a, b) => b.position - a.position).first(5).map(r => LT + '@&' + r.id + '>').join(' ') : '-';
    const katilim = mem && mem.joinedTimestamp ? LT + 't:' + Math.floor(mem.joinedTimestamp / 1000) + ':R>' : '-';
    const emb = new EmbedBuilder()
      .setColor(mem?.displayHexColor && mem.displayHexColor !== '#000000' ? mem.displayHexColor : '#0ea5e9')
      .setAuthor({ name: (mem?.displayName || u.username) + ' • Profil Kartı', iconURL: u.displayAvatarURL({ dynamic: true }) })
      .setThumbnail(u.displayAvatarURL({ dynamic: true, size: 256 }))
      .addFields(
        { name: '📊 Durum', value: afkText, inline: true },
        { name: '📨 Net Davet', value: '**' + inv + '**', inline: true },
        { name: '💬 Mesaj', value: '**' + (cur.msg || 0) + '**', inline: true },
        { name: '⭐ Seviye & XP', value: 'Seviye **' + cur.lvl + '** (`' + cur.xp + '/' + gerek + '`)\n' + buildProgressBar(cur.xp, gerek, 10), inline: false },
        { name: '📅 Sunucuya Katılım', value: katilim, inline: true },
        { name: '🗓️ Hesap Oluşturma', value: LT + 't:' + Math.floor(u.createdTimestamp / 1000) + ':R>', inline: true },
        { name: '🎭 Başlıca Roller', value: roles || 'Rol yok', inline: false }
      )
      .setFooter({ text: 'ID: ' + u.id })
      .setTimestamp();
    await i.reply({ embeds: [emb] });
    return true;
  }
  return false;
}

module.exports = { addXP, handleInviteReward, showLeaderboard, handleSeviyeCmd };