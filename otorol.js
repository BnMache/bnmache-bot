
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType } = require('discord.js');
const { saveCloudDB } = require('./hafiza');
const LT = String.fromCharCode(60);

async function applyOtorol(member, db) {
  if (!db.otorol) return;
  await member.roles.add(db.otorol).catch(err => console.error('Otorol hatası:', err));
}

async function handleOtorolCmd(i, db, KICK) {
  const c = i.commandName;
  if (c === 'otorol-ayarla') { db.otorol = i.options.getRole('rol').id; await saveCloudDB(i.client, db); await i.reply('✅ Otorol kalıcı olarak ayarlandı!'); return true; }
  if (c === 'otorol-kapat') { db.otorol = null; await saveCloudDB(i.client, db); await i.reply('🛑 Otorol sistemi kapatıldı.'); return true; }
  if (c === 'drop') { const odul = i.options.getString('odul'), row = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('dr').setLabel('⚡ KAP!').setStyle(ButtonStyle.Danger)), msg = await i.reply({ content: '🎁 **DROP:** ' + odul, components: [row], fetchReply: true }); msg.createMessageComponentCollector({ max: 1, time: 60000 }).on('collect', async b => b.update({ content: '🏆 Kazanan: ' + LT + '@' + b.user.id + '> (**' + odul + '**)', components: [] })); return true; }
  if (c === 'çark') { const l = i.options.getString('secenekler').split(','); await i.reply('🎡 Sonuç: **' + l[Math.floor(Math.random() * l.length)].trim() + '**'); return true; }
  if (c === 'ticket-ekle') { await i.channel.permissionOverwrites.edit(i.options.getUser('kullanici').id, { ViewChannel: true, SendMessages: true }); await i.reply('✅ Eklendi.'); return true; }
  if (c === 'ticket-çıkar') { await i.channel.permissionOverwrites.delete(i.options.getUser('kullanici').id); await i.reply('✅ Çıkarıldı.'); return true; }
  if (c === 'kick-yayin') { await i.reply('🟢 **CANLI YAYIN:** ' + i.options.getString('baslik') + '\n🔗 ' + KICK + '\n@everyone'); return true; }
  if (c === 'temizle') { await i.channel.bulkDelete(i.options.getInteger('sayi'), true); await i.reply({ content: '🧹 Silindi.', ephemeral: true }); return true; }
  if (c === 'kilit') { await i.channel.permissionOverwrites.edit(i.guild.id, { SendMessages: false }); await i.reply('🔒 Kilitlendi.'); return true; }
  if (c === 'kilit-aç') { await i.channel.permissionOverwrites.edit(i.guild.id, { SendMessages: true }); await i.reply('🔓 Açıldı.'); return true; }
  if (c === 'yasakla') { const u = i.options.getUser('kullanici'); await i.guild.members.ban(u.id); await i.reply('🔨 **' + u.tag + '** yasaklandı.'); return true; }
  if (c === 'sunucuistatistik') { const g = i.guild, chs = g.channels.cache, yazi = chs.filter(x => x.type === ChannelType.GuildText).size, ses = chs.filter(x => x.type === ChannelType.GuildVoice).size, kat = chs.filter(x => x.type === ChannelType.GuildCategory).size; await i.reply({ embeds: [new EmbedBuilder().setColor('#2b2d31').setTitle(g.name + ' | Sunucu Bilgileri').setThumbnail(g.iconURL({ dynamic: true })).setDescription('👑 **Sunucu Sahibi**\n' + LT + '@' + g.ownerId + '>\n\n🆔 **Sunucu ID**\n' + g.id + '\n\n📅 **Oluşturulma Tarihi**\n' + LT + 't:' + Math.floor(g.createdTimestamp / 1000) + ':F>\n\n📁 **Kanal Sayısı [' + chs.size + ']**\n' + yazi + ' Yazı | ' + ses + ' Ses | ' + kat + ' Kategori\n\n👥 **Üye Sayısı**\n' + g.memberCount + '\n\n🎉 **Rol Sayısı**\n' + g.roles.cache.size + '\n\n💎 **Boost sayısı**\n' + (g.premiumSubscriptionCount || 0) + '\n\n💬 **Toplam Mesaj Sayısı**\n📅 Son 1 gün: **' + db.msgDay + '**\n📊 Toplam: **' + db.msgTotal + '**\n\n🔊 **Toplam Ses Aktivitesi**\n📅 Son 1 gün: **' + db.voiceDay + 'd**\n📊 Toplam: **' + db.voiceMins + 'd**').setTimestamp()] }); return true; }
  return false;
}

module.exports = { applyOtorol, handleOtorolCmd };
