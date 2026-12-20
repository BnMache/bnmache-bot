const { Client, GatewayIntentBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, REST, Routes, ChannelType } = require('discord.js');
const commands = require('./komutlar');
const { openTicket, handleCekilis, handleGwButton, checkGiveaways, sendTicketPanel } = require('./ozellikler');
const { loadCloudDB, saveCloudDB } = require('./hafiza');
const askMache = require('./ai');
const express = require('express');
const app = express(); app.get('/', (req, res) => res.send('Aktif!')); app.listen(process.env.PORT || 3000);

const db = { yedekKanal: null, giris: null, cikis: null, tik: null, davetLog: null, ticketLog: null, ticketSayac: 0, msgTotal: 0, msgDay: 0, voiceMins: 0, voiceDay: 0, voiceJoin: new Map(), invites: new Map(), userInvites: new Map(), sonHavuz: [], sonOdul: '', gwMap: new Map() };
const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent, GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildVoiceStates, GatewayIntentBits.GuildInvites] });
const SITE = 'https://bnmachedc' + '.netlify.app', KICK = 'https://kick.com' + '/bnmache', IP = 'oyna.' + 'chickennw.com', LT = String.fromCharCode(60);

client.once('ready', async () => {
  console.log(client.user.tag + ' aktif!');
  client.user.setActivity(IP);
  await loadCloudDB(client, db);
  setInterval(() => checkGiveaways(client, db), 10000);
  const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);
  await rest.put(Routes.applicationCommands(client.user.id), { body: commands });
  for (const g of client.guilds.cache.values()) { const invs = await g.invites.fetch().catch(() => null); if (invs) db.invites.set(g.id, new Map(invs.map(x => [x.code, x.uses]))); }
});

client.on('inviteCreate', inv => { const m = db.invites.get(inv.guild.id) || new Map(); m.set(inv.code, inv.uses); db.invites.set(inv.guild.id, m); });
client.on('voiceStateUpdate', (o, n) => { if (!o.channelId && n.channelId) db.voiceJoin.set(n.id, Date.now()); else if (o.channelId && !n.channelId && db.voiceJoin.has(o.id)) { const mins = Math.max(1, Math.floor((Date.now() - db.voiceJoin.get(o.id)) / 60000)); db.voiceMins += mins; db.voiceDay += mins; db.voiceJoin.delete(o.id); } });
client.on('messageCreate', async m => { if (m.author.bot) return; db.msgTotal++; db.msgDay++; if (db.tik && m.channel.id === db.tik) { await m.react('✅').catch(() => {}); await m.react('❌').catch(() => {}); } const t = m.content.toLowerCase().trim(), opt = { allowedMentions: { repliedUser: false } }; if (t.startsWith('!mache')) return askMache(m); if (t === 'sa' || t === 'selam' || t === 'slm' || t === 'sea') m.reply({ content: 'Aleyküm selam! 👋 Hoş geldin, nasıl gidiyor?', ...opt }); else if (t === '!ip') m.reply({ content: '🎮 IP: ' + IP, ...opt }); else if (t === '!site') m.reply({ content: '🌐 Site: ' + SITE, ...opt }); else if (t === '!kick') m.reply({ content: '🟢 Kick: ' + KICK, ...opt }); });
client.on('guildMemberAdd', async m => { const ch = db.giris && m.guild.channels.cache.get(db.giris); if (ch) ch.send({ embeds: [new EmbedBuilder().setColor('#0ea5e9').setAuthor({ name: 'SUNUCUMUZA HOŞ GELDİN!', iconURL: m.guild.iconURL({ dynamic: true }) }).setThumbnail(m.user.displayAvatarURL({ dynamic: true, size: 256 })).setTitle(m.user.username).setDescription('📥 ' + LT + '@' + m.user.id + '> aramıza katıldı!\n👥 **Üye #' + m.guild.memberCount + '** • Aramıza hoş geldin!').setTimestamp()] }).catch(() => {}); const oldInvs = db.invites.get(m.guild.id) || new Map(), newInvs = await m.guild.invites.fetch().catch(() => null); if (newInvs) { const used = newInvs.find(x => (oldInvs.get(x.code) || 0) < x.uses); db.invites.set(m.guild.id, new Map(newInvs.map(x => [x.code, x.uses]))); if (used && used.inviter) { const cnt = (db.userInvites.get(used.inviter.id) || 0) + 1; db.userInvites.set(used.inviter.id, cnt); saveCloudDB(client, db); const dCh = db.davetLog && m.guild.channels.cache.get(db.davetLog); if (dCh) dCh.send({ embeds: [new EmbedBuilder().setColor('#22c55e').setTitle('📨 Davet Log').setDescription('📥 ' + LT + '@' + m.user.id + '> katıldı!\n👤 **Davet Eden:** ' + LT + '@' + used.inviter.id + '>\n🏆 **Toplam Davet:** **' + cnt + '**').setTimestamp()] }).catch(() => {}); } } });
client.on('guildMemberRemove', m => { const ch = db.cikis && m.guild.channels.cache.get(db.cikis); if (ch) ch.send({ embeds: [new EmbedBuilder().setColor('#ef4444').setAuthor({ name: 'SUNUCUMUZDAN AYRILDI!', iconURL: m.guild.iconURL({ dynamic: true }) }).setThumbnail(m.user.displayAvatarURL({ dynamic: true, size: 256 })).setTitle(m.user.username).setDescription('📤 **' + m.user.tag + '** aramızdan ayrıldı.\n👥 **Kalan Üye: #' + m.guild.memberCount + '** • Görüşmek üzere!').setTimestamp()] }).catch(() => {}); });

client.on('interactionCreate', async i => {
  if (i.isStringSelectMenu() && i.customId === 'ticket_menu') return openTicket(i, i.values[0], db);
  if (i.isButton()) { if (i.customId === 'gw_join' || i.customId === 'gw_list') return handleGwButton(i, db); if (i.customId === 'ticket_ac') return openTicket(i, 'Genel Destek', db); if (i.customId === 'ticket_kapat') { const tLog = db.ticketLog && i.guild.channels.cache.get(db.ticketLog); if (tLog) tLog.send({ embeds: [new EmbedBuilder().setColor('#ef4444').setTitle('🔒 Ticket Kapatıldı').setDescription('📍 Kanal: ' + i.channel.name + '\n🛡️ Kapatan: ' + LT + '@' + i.user.id + '>').setTimestamp()] }); await i.reply('🔒 Kapatılıyor...'); return setTimeout(() => i.channel.delete().catch(() => {}), 3000); } return; }
  if (!i.isChatInputCommand()) return;
  const c = i.commandName;
  if (c === 'yardım') return i.reply({ content: 'Komutlar: `!mache`, `/çekiliş`, `/reroll`, `/drop`, `/çark`, `/ticket`, `/ticket-ekle`, `/ticket-çıkar`, `/ticket-log-ayarla`, `/davet`, `/davet-log-ayarla`, `/sunucuistatistik`, `/giriscikisayarla`, `/tikcarpi`, `/kick-yayin`, `/temizle`, `/kilit`, `/kilit-aç`, `/yasakla`', ephemeral: true });
  if (c === 'davet') { const u = i.options.getUser('kullanici') || i.user; return i.reply('📨 **' + u.username + '** Davet Sayısı: **' + (db.userInvites.get(u.id) || 0) + '**\n🌐 Site: ' + SITE + '\n🎮 IP: ' + IP); }
  if (c === 'davet-log-ayarla') { db.davetLog = i.options.getChannel('kanal').id; await saveCloudDB(client, db); return i.reply('✅ Davet log kalıcı olarak ayarlandı.'); }
  if (c === 'ticket-log-ayarla') { db.ticketLog = i.options.getChannel('kanal').id; await saveCloudDB(client, db); return i.reply('✅ Ticket log kalıcı olarak ayarlandı.'); }
  if (c === 'sunucuistatistik') { const g = i.guild, chs = g.channels.cache, yazi = chs.filter(x => x.type === ChannelType.GuildText).size, ses = chs.filter(x => x.type === ChannelType.GuildVoice).size, kat = chs.filter(x => x.type === ChannelType.GuildCategory).size; return i.reply({ embeds: [new EmbedBuilder().setColor('#2b2d31').setTitle(g.name + ' | Sunucu Bilgileri').setThumbnail(g.iconURL({ dynamic: true })).setDescription('👑 **Sunucu Sahibi**\n' + LT + '@' + g.ownerId + '>\n\n🆔 **Sunucu ID**\n' + g.id + '\n\n📅 **Oluşturulma Tarihi**\n' + LT + 't:' + Math.floor(g.createdTimestamp / 1000) + ':F>\n\n📁 **Kanal Sayısı [' + chs.size + ']**\n' + yazi + ' Yazı | ' + ses + ' Ses | ' + kat + ' Kategori\n\n👥 **Üye Sayısı**\n' + g.memberCount + '\n\n🎉 **Rol Sayısı**\n' + g.roles.cache.size + '\n\n💎 **Boost sayısı**\n' + (g.premiumSubscriptionCount || 0) + '\n\n💬 **Toplam Mesaj Sayısı**\n📅 Son 1 gün: **' + db.msgDay + '**\n📊 Toplam: **' + db.msgTotal + '**\n\n🔊 **Toplam Ses Aktivitesi**\n📅 Son 1 gün: **' + db.voiceDay + 'd**\n📊 Toplam: **' + db.voiceMins + 'd**').setTimestamp()] }); }
  if (c === 'giriscikisayarla') { db.giris = i.options.getChannel('giris').id; db.cikis = i.options.getChannel('cikis').id; await saveCloudDB(client, db); return i.reply('✅ Giriş ve çıkış kanalları kalıcı olarak ayarlandı!'); }
  if (c === 'tikcarpi') { db.tik = i.options.getChannel('kanal').id; await saveCloudDB(client, db); return i.reply('✅ Oylama kanalı kalıcı olarak ayarlandı.'); }
  if (c === 'çekiliş') return handleCekilis(i, db);
  if (c === 'reroll') return db.sonHavuz.length ? i.reply('🎊 Yeni kazanan: ' + LT + '@' + db.sonHavuz[Math.floor(Math.random() * db.sonHavuz.length)] + '>! (**' + db.sonOdul + '**)') : i.reply({ content: 'Çekiliş yok.', ephemeral: true });
  if (c === 'drop') { const odul = i.options.getString('odul'), row = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('dr').setLabel('⚡ KAP!').setStyle(ButtonStyle.Danger)), msg = await i.reply({ content: '🎁 **DROP:** ' + odul, components: [row], fetchReply: true }); msg.createMessageComponentCollector({ max: 1, time: 60000 }).on('collect', async b => b.update({ content: '🏆 Kazanan: ' + LT + '@' + b.user.id + '> (**' + odul + '**)', components: [] })); }
  if (c === 'çark') { const l = i.options.getString('secenekler').split(','); return i.reply('🎡 Sonuç: **' + l[Math.floor(Math.random() * l.length)].trim() + '**'); }
  if (c === 'ticket') return sendTicketPanel(i);
  if (c === 'ticket-ekle') { await i.channel.permissionOverwrites.edit(i.options.getUser('kullanici').id, { ViewChannel: true, SendMessages: true }); return i.reply('✅ Eklendi.'); }
  if (c === 'ticket-çıkar') { await i.channel.permissionOverwrites.delete(i.options.getUser('kullanici').id); return i.reply('✅ Çıkarıldı.'); }
  if (c === 'kick-yayin') return i.reply('🟢 **CANLI YAYIN:** ' + i.options.getString('baslik') + '\n🔗 ' + KICK + '\n@everyone');
  if (c === 'temizle') { await i.channel.bulkDelete(i.options.getInteger('sayi'), true); return i.reply({ content: '🧹 Silindi.', ephemeral: true }); }
  if (c === 'kilit') { await i.channel.permissionOverwrites.edit(i.guild.id, { SendMessages: false }); return i.reply('🔒 Kilitlendi.'); }
  if (c === 'kilit-aç') { await i.channel.permissionOverwrites.edit(i.guild.id, { SendMessages: true }); return i.reply('🔓 Açıldı.'); }
