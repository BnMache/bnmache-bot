const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType } = require('discord.js');
const { saveCloudDB } = require('./hafiza');
const LT = String.fromCharCode(60);

async function applyOtorol(member, db) {
  if (!db.otorol) return;
  await member.roles.add(db.otorol).catch(err => console.error('Otorol hatası:', err));
}

async function handleOtorolCmd(i, db, KICK) {
  const c = i.commandName;
  if (c === 'otorol-ayarla') {
    await i.deferReply({ ephemeral: true });
    db.otorol = i.options.getRole('rol').id;
    await saveCloudDB(i.client, db);
    await i.editReply('✅ Otorol kalıcı olarak ayarlandı!');
    return true;
  }
  if (c === 'otorol-kapat') {
    await i.deferReply({ ephemeral: true });
    db.otorol = null;
    await saveCloudDB(i.client, db);
    await i.editReply('🛑 Otorol sistemi kapatıldı.');
    return true;
  }
  if (c === 'drop') {
    const odul = i.options.getString('odul');
    const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('dr').setLabel('⚡ KAP!').setStyle(ButtonStyle.Danger));
    const msg = await i.reply({ content: '🎁 **DROP:** ' + odul, components: [row], fetchReply: true });
    const col = msg.createMessageComponentCollector({ max: 1, time: 60000 });
    col.on('collect', async b => b.update({ content: '🏆 Kazanan: ' + LT + '@' + b.user.id + '> (**' + odul + '**)', components: [] }));
    col.on('end', collected => {
      if (collected.size === 0) {
        const offRow = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('dr').setLabel('Süre Doldu').setStyle(ButtonStyle.Secondary).setDisabled(true));
        msg.edit({ content: '⌛ **DROP** süresi doldu, kimse kapamadı: **' + odul + '**', components: [offRow] }).catch(() => {});
      }
    });
    return true;
  }
  if (c === 'çark') {
    const l = i.options.getString('secenekler').split(',').map(x => x.trim()).filter(Boolean);
    if (!l.length) {
      await i.reply({ content: '❌ En az 1 seçenek yazmalısın!', ephemeral: true });
      return true;
    }
    await i.reply('🎡 Sonuç: **' + l[Math.floor(Math.random() * l.length)] + '**');
    return true;
  }
  if (c === 'ticket-ekle') {
    if (!i.channel.topic || !i.channel.topic.startsWith('ticket-')) {
      await i.reply({ content: '❌ Bu komut yalnızca **ticket kanallarında** kullanılabilir!', ephemeral: true });
      return true;
    }
    await i.channel.permissionOverwrites.edit(i.options.getUser('kullanici').id, { ViewChannel: true, SendMessages: true });
    await i.reply('✅ Eklendi.');
    return true;
  }
  if (c === 'ticket-çıkar') {
    if (!i.channel.topic || !i.channel.topic.startsWith('ticket-')) {
      await i.reply({ content: '❌ Bu komut yalnızca **ticket kanallarında** kullanılabilir!', ephemeral: true });
      return true;
    }
    await i.channel.permissionOverwrites.delete(i.options.getUser('kullanici').id);
    await i.reply('✅ Çıkarıldı.');
    return true;
  }
  if (c === 'kick-yayin') {
    await i.reply('🟢 **CANLI YAYIN:** ' + i.options.getString('baslik') + '\n🔗 ' + KICK + '\n@everyone');
    return true;
  }
  if (c === 'temizle') {
    const sayi = Math.min(100, Math.max(1, i.options.getInteger('sayi')));
    const deleted = await i.channel.bulkDelete(sayi, true).catch(() => null);
    await i.reply({ content: deleted ? '🧹 **' + deleted.size + '** mesaj silindi. (14 günden eski mesajlar silinemez)' : '❌ Mesajlar silinemedi. Yetkilerimi kontrol et.', ephemeral: true });
    return true;
  }
  if (c === 'kilit') {
    await i.channel.permissionOverwrites.edit(i.guild.id, { SendMessages: false });
    await i.reply('🔒 Kilitlendi.');
    return true;
  }
  if (c === 'kilit-aç') {
    await i.channel.permissionOverwrites.edit(i.guild.id, { SendMessages: true });
    await i.reply('🔓 Açıldı.');
    return true;
  }
  if (c === 'yasakla') {
    const u = i.options.getUser('kullanici');
    const ok = await i.guild.members.ban(u.id).then(() => true).catch(() => false);
    await i.reply(ok ? '🔨 **' + u.tag + '** yasaklandı.' : '❌ Bu kullanıcı yasaklanamadı (rol hiyerarşisini kontrol et).');
    return true;
  }
  if (c === 'sunucuistatistik') {
    const g = i.guild, chs = g.channels.cache, yazi = chs.filter(x => x.type === ChannelType.GuildText).size, ses = chs.filter(x => x.type === ChannelType.GuildVoice).size, kat = chs.filter(x => x.type === ChannelType.GuildCategory).size;
    await i.reply({ embeds: [new EmbedBuilder().setColor('#2b2d31').setTitle(g.name + ' | Sunucu Bilgileri').setThumbnail(g.iconURL({ dynamic: true })).setDescription('👑 **Sunucu Sahibi**\n' + LT + '@' + g.ownerId + '>\n\n🆔 **Sunucu ID**\n' + g.id + '\n\n📅 **Oluşturulma Tarihi**\n' + LT + 't:' + Math.floor(g.createdTimestamp / 1000) + ':F>\n\n📁 **Kanal Sayısı [' + chs.size + ']**\n' + yazi + ' Yazı | ' + ses + ' Ses | ' + kat + ' Kategori\n\n👥 **Üye Sayısı**\n' + g.memberCount + '\n\n🎉 **Rol Sayısı**\n' + g.roles.cache.size + '\n\n💎 **Boost sayısı**\n' + (g.premiumSubscriptionCount || 0) + '\n\n💬 **Toplam Mesaj Sayısı**\n📅 Son 1 gün: **' + db.msgDay + '**\n📊 Toplam: **' + db.msgTotal + '**\n\n🔊 **Toplam Ses Aktivitesi**\n📅 Son 1 gün: **' + db.voiceDay + 'd**\n📊 Toplam: **' + db.voiceMins + 'd**').setTimestamp()] });
    return true;
  }
  return false;
}

module.exports = { applyOtorol, handleOtorolCmd };
