const { EmbedBuilder } = require('discord.js');
const { saveCloudDB } = require('./hafiza');
const LT = String.fromCharCode(60);

function getStats(db, uid) {
  if (!db.invStats) db.invStats = {};
  if (!db.invStats[uid]) {
    const eski = db.userInvites.get(uid) || 0;
    db.invStats[uid] = { normal: eski, ayrilan: 0, sahte: 0, bonus: 0 };
  }
  return db.invStats[uid];
}

async function trackInviteJoin(member, db) {
  const oldInvs = db.invites.get(member.guild.id) || new Map();
  const newInvs = await member.guild.invites.fetch().catch(() => null);
  if (!newInvs) return;

  const used = newInvs.find(x => (oldInvs.get(x.code) || 0) < x.uses);
  db.invites.set(member.guild.id, new Map(newInvs.map(x => [x.code, x.uses])));
  if (!used || !used.inviter) return;

  const inviterId = used.inviter.id;
  const st = getStats(db, inviterId);
  const hesapYasiGun = (Date.now() - member.user.createdTimestamp) / 86400000;
  const sahteMi = hesapYasiGun <= 7;

  if (!db.invitedBy) db.invitedBy = {};
  db.invitedBy[member.id] = { inviter: inviterId, sahte: sahteMi };

  if (sahteMi) st.sahte++;
  else st.normal++;

  const net = Math.max(0, st.normal - st.ayrilan + st.bonus);
  db.userInvites.set(inviterId, net);
  await saveCloudDB(member.client, db);

  const dCh = db.davetLog && member.guild.channels.cache.get(db.davetLog);
  if (dCh) {
    const durum = sahteMi ? '⚠️ **Sahte Hesap** (' + Math.floor(hesapYasiGun) + ' günlük)' : '✅ **Geçerli Davet**';
    dCh.send({ embeds: [new EmbedBuilder().setColor(sahteMi ? '#f59e0b' : '#22c55e').setTitle('📨 BnMache Davet Kaydı').setDescription('📥 ' + LT + '@' + member.id + '> katıldı!\n👤 **Davet Eden:** ' + LT + '@' + inviterId + '>\n🔍 **Durum:** ' + durum + '\n🏆 **Net Davet:** **' + net + '**').setTimestamp()] }).catch(() => {});
  }
}

async function trackInviteLeave(member, db) {
  if (!db.invitedBy || !db.invitedBy[member.id]) return;
  const kayit = db.invitedBy[member.id];
  delete db.invitedBy[member.id];
  if (kayit.sahte) return saveCloudDB(member.client, db);

  const st = getStats(db, kayit.inviter);
  st.ayrilan++;
  const net = Math.max(0, st.normal - st.ayrilan + st.bonus);
  db.userInvites.set(kayit.inviter, net);
  await saveCloudDB(member.client, db);
}

async function handleDavetCmd(i, db) {
  const c = i.commandName;
  if (c === 'davet') {
    const u = i.options.getUser('kullanici') || i.user;
    const st = getStats(db, u.id);
    const net = Math.max(0, st.normal - st.ayrilan + st.bonus);
    const emb = new EmbedBuilder()
      .setColor('#0ea5e9')
      .setAuthor({ name: u.username + ' • BnMache Davet Karnesi', iconURL: u.displayAvatarURL({ dynamic: true }) })
      .setThumbnail(u.displayAvatarURL({ dynamic: true, size: 256 }))
      .setDescription('👤 ' + LT + '@' + u.id + '> şu anda **' + net + '** geçerli davete sahip.\n\n✅ **Normal:** `' + st.normal + '`\n📤 **Ayrılan:** `' + st.ayrilan + '`\n⚠️ **Sahte (≤7 Gün):** `' + st.sahte + '`\n🎁 **Bonus:** `' + st.bonus + '`')
      .setFooter({ text: 'BnMache Davet Sistemi • 7 günden yeni hesaplar sahte sayılır' })
      .setTimestamp();
    await i.reply({ embeds: [emb] });
    return true;
  }
  if (c === 'davetekle') {
    if (i.user.id !== i.guild.ownerId) {
      await i.reply({ content: '⛔ Bu komutu yalnızca **Sunucu Kurucusu** (<@' + i.guild.ownerId + '>) kullanabilir!', ephemeral: true });
      return true;
    }
    const u = i.options.getUser('kullanici');
    const miktar = i.options.getInteger('miktar');
    const st = getStats(db, u.id);
    st.bonus += miktar;
    const net = Math.max(0, st.normal - st.ayrilan + st.bonus);
    db.userInvites.set(u.id, net);
    await saveCloudDB(i.client, db);
    await i.reply('✅ ' + LT + '@' + u.id + '> kullanıcısına **' + (miktar >= 0 ? '+' + miktar : miktar) + '** davet işlendi! (Güncel Net Davet: **' + net + '**)');
    return true;
  }
  if (c === 'davetsıfırla') {
    if (i.user.id !== i.guild.ownerId) {
      await i.reply({ content: '⛔ Bu komutu yalnızca **Sunucu Kurucusu** (<@' + i.guild.ownerId + '>) kullanabilir!', ephemeral: true });
      return true;
    }
    const u = i.options.getUser('kullanici');
    if (db.invStats) delete db.invStats[u.id];
    db.userInvites.set(u.id, 0);
    await saveCloudDB(i.client, db);
    await i.reply('🗑️ ' + LT + '@' + u.id + '> kullanıcısının tüm davet verileri sıfırlandı!');
    return true;
  }
  return false;
}

module.exports = { trackInviteJoin, trackInviteLeave, handleDavetCmd };
