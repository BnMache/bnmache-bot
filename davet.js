const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { saveCloudDB } = require('./hafiza');
const { handleInviteReward } = require('./seviye');
const LT = String.fromCharCode(60);

function getStats(db, uid) {
  if (!db.invStats) db.invStats = {};
  if (!db.invStats[uid]) {
    const eski = db.userInvites.get(uid) || 0;
    db.invStats[uid] = { normal: eski, ayrilan: 0, sahte: 0, bonus: 0 };
  }
  return db.invStats[uid];
}

function calcNet(st) {
  return Math.max(0, st.normal - st.ayrilan + st.bonus);
}

async function getChannelSafe(guild, id) {
  if (!id || !guild) return null;
  const ch = guild.channels.cache.get(id) || await guild.channels.fetch(id).catch(() => null);
  if (!ch || typeof ch.isTextBased !== 'function' || !ch.isTextBased() || typeof ch.send !== 'function') {
    return null;
  }
  return ch;
}

async function trackInviteJoin(member, db) {
  const hadCache = db.invites.has(member.guild.id);
  const oldInvs = db.invites.get(member.guild.id) || new Map();
  const newInvs = await member.guild.invites.fetch().catch(err => {
    console.error('Davet listesi alinamadi (Sunucuyu Yonet izni gerekebilir):', err.message);
    return null;
  });
  if (!newInvs) return;

  db.invites.set(member.guild.id, new Map(newInvs.map(x => [x.code, x.uses])));
  if (!hadCache) return;

  const used = newInvs.find(x => (oldInvs.get(x.code) || 0) < x.uses);
  if (!used || !used.inviter) return;

  const inviterId = used.inviter.id;
  const st = getStats(db, inviterId);
  const hesapYasiGun = (Date.now() - member.user.createdTimestamp) / 86400000;
  const sahteMi = hesapYasiGun <= 7;

  if (!db.invitedBy) db.invitedBy = {};
  db.invitedBy[member.id] = { inviter: inviterId, sahte: sahteMi, code: used.code };

  if (sahteMi) st.sahte++;
  else st.normal++;

  const net = calcNet(st);
  db.userInvites.set(inviterId, net);
  await saveCloudDB(member.client, db);

  if (!sahteMi) {
    await handleInviteReward(member, inviterId, net, db);
  }

  const dCh = await getChannelSafe(member.guild, db.davetLog);
  if (dCh) {
    const durum = sahteMi ? '⚠️ **Sahte Hesap** (' + Math.floor(hesapYasiGun) + ' günlük)' : '✅ **Geçerli Davet**';
    const emb = new EmbedBuilder()
      .setColor(sahteMi ? '#f59e0b' : '#22c55e')
      .setTitle('📨 BnMache Davet Kaydı')
      .setThumbnail(member.user.displayAvatarURL({ dynamic: true, size: 128 }))
      .setDescription('📥 ' + LT + '@' + member.id + '> katıldı!\n👤 **Davet Eden:** ' + LT + '@' + inviterId + '>\n🔗 **Davet Kodu:** `' + used.code + '`\n🔍 **Durum:** ' + durum + '\n🏆 **Net Davet:** **' + net + '**')
      .setTimestamp();
    await dCh.send({ embeds: [emb] }).catch(err => console.error('Davet log gonderilemedi:', err.message));
  }
}

async function trackInviteLeave(member, db) {
  if (!db.invitedBy || !db.invitedBy[member.id]) return;
  const kayit = db.invitedBy[member.id];
  delete db.invitedBy[member.id];

  const st = getStats(db, kayit.inviter);
  if (!kayit.sahte) st.ayrilan++;
  const net = calcNet(st);
  db.userInvites.set(kayit.inviter, net);
  await saveCloudDB(member.client, db);

  const dCh = await getChannelSafe(member.guild, db.davetLog);
  if (dCh) {
    const emb = new EmbedBuilder()
      .setColor('#ef4444')
      .setTitle('📤 BnMache Davet Ayrılma Kaydı')
      .setDescription('👋 **' + member.user.tag + '** sunucudan ayrıldı.\n👤 **Davet Eden:** ' + LT + '@' + kayit.inviter + '>\n📉 **Durum:** ' + (kayit.sahte ? 'Sahte hesap olduğu için sayı düşülmedi.' : '1 davet düşüldü.') + '\n🏆 **Güncel Net Davet:** **' + net + '**')
      .setTimestamp();
    await dCh.send({ embeds: [emb] }).catch(() => {});
  }
}

async function handleDavetCmd(i, db) {
  const c = i.commandName;
  if (c === 'davet') {
    const u = i.options.getUser('kullanici') || i.user;
    const st = getStats(db, u.id);
    const net = calcNet(st);
    const odulBilgi = db.invReward ? '\n\n🎯 **Ödül Hedefi:** `' + net + ' / ' + db.invReward.sayi + '` davet (' + LT + '@&' + db.invReward.rol + '>)' : '';
    const emb = new EmbedBuilder()
      .setColor('#0ea5e9')
      .setAuthor({ name: u.username + ' • BnMache Davet Karnesi', iconURL: u.displayAvatarURL({ dynamic: true }) })
      .setThumbnail(u.displayAvatarURL({ dynamic: true, size: 256 }))
      .setDescription('👤 ' + LT + '@' + u.id + '> şu anda **' + net + '** geçerli davete sahip.\n\n✅ **Normal:** `' + st.normal + '`\n📤 **Ayrılan:** `' + st.ayrilan + '`\n⚠️ **Sahte (≤7 Gün):** `' + st.sahte + '`\n🎁 **Bonus:** `' + st.bonus + '`' + odulBilgi)
      .setFooter({ text: 'BnMache Davet Sistemi • 7 günden yeni hesaplar sahte sayılır' })
      .setTimestamp();
    await i.reply({ embeds: [emb] });
    return true;
  }
  if (c === 'davet-bonus') {
    await i.deferReply();
    const u = i.options.getUser('kullanici');
    const adet = i.options.getInteger('adet');
    const st = getStats(db, u.id);
    st.bonus += adet;
    const net = calcNet(st);
    db.userInvites.set(u.id, net);
    await saveCloudDB(i.client, db);
    await i.editReply('🎁 ' + LT + '@' + u.id + '> kullanıcısına **' + (adet >= 0 ? '+' + adet : adet) + '** bonus davet işlendi! (Güncel Net: **' + net + '**)');
    return true;
  }
  if (c === 'davet-log-ayarla') {
    await i.deferReply({ ephemeral: true });
    if (!i.guild) {
      await i.editReply('❌ Bu komut yalnızca bir sunucuda kullanılabilir.');
      return true;
    }
    const memberPerms = i.memberPermissions || i.member?.permissions;
    if (!memberPerms?.has(PermissionFlagsBits.ManageGuild) && !memberPerms?.has(PermissionFlagsBits.Administrator)) {
      await i.editReply('❌ Bu komutu kullanmak için **Sunucuyu Yönet** veya **Yönetici** iznine sahip olmalısın.');
      return true;
    }
    const secilen = i.options.getChannel('kanal');
    if (!secilen) {
      await i.editReply('❌ Lütfen geçerli bir **metin kanalı** seç.');
      return true;
    }
    const ch = await getChannelSafe(i.guild, secilen.id);
    if (!ch) {
      await i.editReply('❌ Seçilen kanala erişilemiyor veya geçerli bir **metin kanalı** değil.');
      return true;
    }
    const botMember = i.guild.members.me || await i.guild.members.fetchMe().catch(() => null);
    if (!botMember) {
      await i.editReply('❌ Botun sunucu üyelik bilgileri alınamadı. Lütfen birkaç saniye sonra tekrar dene.');
      return true;
    }
    const botPerms = typeof ch.permissionsFor === 'function' ? ch.permissionsFor(botMember) : null;
    const eksik = [];
    if (!botPerms?.has(PermissionFlagsBits.ViewChannel)) eksik.push('Kanalı Gör');
    if (typeof ch.isThread === 'function' && ch.isThread()) {
      if (!botPerms?.has(PermissionFlagsBits.SendMessagesInThreads)) eksik.push('Alt Başlıklarda Mesaj Gönder');
    } else {
      if (!botPerms?.has(PermissionFlagsBits.SendMessages)) eksik.push('Mesaj Gönder');
    }
    if (!botPerms?.has(PermissionFlagsBits.EmbedLinks)) eksik.push('Bağlantı Yerleştir');
    if (eksik.length) {
      await i.editReply('❌ ' + LT + '#' + ch.id + '> kanalında şu bot izinleri eksik: **' + eksik.join(', ') + '**');
      return true;
    }
    db.davetLog = ch.id;
    const saved = await saveCloudDB(i.client, db);
    const guildPerm = botMember.permissions?.has(PermissionFlagsBits.ManageGuild);
    if (guildPerm && !db.invites.has(i.guild.id)) {
      const invs = await i.guild.invites.fetch().catch(err => {
        console.error('Davet onbellegi doldurulamadi:', err.message);
        return null;
      });
      if (invs) db.invites.set(i.guild.id, new Map(invs.map(v => [v.code, v.uses])));
    }
    const testEmb = new EmbedBuilder()
      .setColor('#22c55e')
      .setTitle('✅ Davet Log Kanalı Aktif!')
      .setDescription('Bu kanal **BnMache Davet Log** kanalı olarak ayarlandı.\nYeni katılımlar, sahte hesap uyarıları ve davet ayrılmaları burada gösterilecek.')
      .setFooter({ text: 'Ayarlayan: ' + i.user.username })
      .setTimestamp();
    let sendErr = null;
    const sent = await ch.send({ embeds: [testEmb] }).then(() => true).catch(err => {
      sendErr = err;
      console.error('Davet log test mesaji gonderilemedi:', err.message);
      return false;
    });
    const uyarilar = [];
    if (!guildPerm) uyarilar.push('⚠️ Not: Davetleri takip edebilmem için bana **Sunucuyu Yönet** izni vermeyi unutma!');
    if (!saved) uyarilar.push('⚠️ Uyarı: Ayar bulut hafıza kanalına kaydedilemedi; bot yeniden başlatılırsa sıfırlanabilir.');
    const sonuc = sent
      ? '✅ Davet log kanalı ' + LT + '#' + ch.id + '> olarak ayarlandı ve test mesajı gönderildi!'
      : '⚠️ Davet log kanalı ' + LT + '#' + ch.id + '> olarak ayarlandı ancak test mesajı gönderilemedi.' + (sendErr?.message ? ' (' + String(sendErr.message).slice(0, 120) + ')' : '');
    await i.editReply(sonuc + (uyarilar.length ? '\n' + uyarilar.join('\n') : ''));
    return true;
  }
  if (c === 'davet-log-kapat') {
    await i.deferReply({ ephemeral: true });
    db.davetLog = null;
    await saveCloudDB(i.client, db);
    await i.editReply('🛑 Davet log sistemi kapatıldı.');
    return true;
  }
  if (c === 'davet-odul-ayarla') {
    await i.deferReply({ ephemeral: true });
    const sayi = i.options.getInteger('sayi');
    const rol = i.options.getRole('rol');
    db.invReward = { sayi, rol: rol.id };
    await saveCloudDB(i.client, db);
    await i.editReply('🏆 Davet ödül rolü ayarlandı! **' + sayi + ' net davete** ulaşanlara otomatik olarak ' + LT + '@&' + rol.id + '> rolü verilecek.');
    return true;
  }
  if (c === 'davet-odul-kapat') {
    await i.deferReply({ ephemeral: true });
    db.invReward = null;
    await saveCloudDB(i.client, db);
    await i.editReply('🛑 Davet ödül rolü sistemi kapatıldı.');
    return true;
  }
  return false;
}

module.exports = { trackInviteJoin, trackInviteLeave, handleDavetCmd, getStats, calcNet };
