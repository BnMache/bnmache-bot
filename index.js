const { Client, GatewayIntentBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, REST, Routes, PermissionFlagsBits, ChannelType } = require('discord.js');
const commands = require('./komutlar');
const { openTicket, handleCekilis, handleGwButton, sendTicketPanel } = require('./ozellikler');
const express = require('express');
const app = express();
app.get('/', (req, res) => res.send('Aktif!'));
app.listen(process.env.PORT || 3000);

const db = { giris: null, cikis: null, tik: null, davetLog: null, ticketLog: null, msgTotal: 0, msgDay: 0, voiceMins: 0, voiceDay: 0, voiceJoin: new Map(), invites: new Map(), userInvites: new Map(), sonHavuz: [], sonOdul: '', aktifCekilis: null, gwMap: new Map() };
const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent, GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildVoiceStates, GatewayIntentBits.GuildInvites] });
const SITE = 'https://netlify.app', KICK = 'https://kick.com', IP = 'https://chickennw.com', LT = String.fromCharCode(60);

async function askMache(m) {
  const soru = m.content.slice(6).trim();
  if (!soru) return m.reply('Efendim? Benimle konuşmak için `!mache` yazıp yanına mesajını ekle!');
  if (!process.env.GEMINI_API_KEY) return m.reply('⚠️ Render paneline `GEMINI_API_KEY` eklenmemiş!');
  await m.channel.sendTyping();
  try {
    const host = 'https://googleapis.com';
    const url = 'https://' + host + '/v1beta/models/gemini-2.5-flash:generateContent?key=' + process.env.GEMINI_API_KEY;
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ text: 'Sen BnMache Discord sunucusunun samimi, esprili ve yardımcı yapay zeka asistanısın. Kısa ve doğal Türkçe cevap ver. Kullanıcı (' + m.author.username + ') diyor ki: ' + soru }] }] }) });
    const d = await r.json();
    const cevap = d.candidates?.[0]?.content?.parts?.[0]?.text || 'Şu an kafam biraz karıştı, tekrar sorar mısın?';
    return m.reply(cevap.slice(0, 1950));
  } catch (e) { return m.reply('⚠️ Yapay zekaya bağlanırken ufak bir sorun oluştu.'); }
}

client.once('ready', async () => { console.log(client.user.tag + ' aktif!'); client.user.setActivity(IP); const rest = new REST({ version: '10' }).setToken(process.env.TOKEN); await rest.put(Routes.applicationCommands(client.user.id), { body: commands }); for (const g of client.guilds.cache.values()) { const invs = await g.invites.fetch().catch(() => null); if (invs) db.invites.set(g.id, new Map(invs.map(x => [x.code, x.uses]))); } });
client.on('inviteCreate', inv => { const m = db.invites.get(inv.guild.id) || new Map(); m.set(inv.code, inv.uses); db.invites.set(inv.guild.id, m); });
client.on('voiceStateUpdate', (o, n) => { if (!o.channelId && n.channelId) db.voiceJoin.set(n.id, Date.now()); else if (o.channelId && !n.channelId && db.voiceJoin.has(o.id)) { const mins = Math.max(1, Math.floor((Date.now() - db.voiceJoin.get(o.id)) / 60000)); db.voiceMins += mins; db.voiceDay += mins; db.voiceJoin.delete(o.id); } });
client.on('messageCreate', async m => { if (m.author.bot) return; db.msgTotal++; db.msgDay++; if (db.tik && m.channel.id === db.tik) { await m.react('✅').catch(() => {}); await m.react('❌').catch(() => {}); } const t = m.content.toLowerCase().trim(); if (t.startsWith('!mache')) return askMache(m); if (t === 'sa' || t === 'selam' || t === 'slm' || t === 'sea') m.reply('Aleyküm selam Hoşgeldin! 👋'); else if (t === '!ip') m.reply('🎮 IP: ' + IP); else if (t === '!site') m.reply('🌐 Site: ' + SITE); else if (t === '!kick') m.reply('🟢 Kick: ' + KICK); });
client.on('guildMemberAdd', async m => { const ch = db.giris && m.guild.channels.cache.get(db.giris); if (ch) ch.send({ embeds: [new EmbedBuilder().setColor('#0ea5e9').setAuthor({ name: 'SUNUCUMUZA HOŞ GELDİN!', iconURL: m.guild.iconURL({ dynamic: true }) }).setThumbnail(m.user.displayAvatarURL({ dynamic: true, size: 256 })).setTitle(m.user.username).setDescription('📥 ' + LT + '@' + m.user.id + '> aramıza katıldı!\n👥 **Üye #' + m.guild.memberCount + '** • Aramıza hoş geldin!').setTimestamp()] }).catch(() => {}); const oldInvs = db.invites.get(m.guild.id) || new Map(), newInvs = await m.guild.invites.fetch().catch(() => null); if (newInvs) { const used = newInvs.find(x => (oldInvs.get(x.code) || 0) < x.uses); db.invites.set(m.guild.id, new Map(newInvs.map(x => [x.code, x.uses]))); if (used && used.inviter) { const cnt = (db.userInvites.get(used.inviter.id) || 0) + 1; db.userInvites.set(used.inviter.id, cnt); const dCh = db.davetLog && m.guild.channels.cache.get(db.davetLog); if (dCh) dCh.send({ embeds: [new EmbedBuilder().setColor('#22c55e').setTitle('📨 Davet Log').setDescription('📥 ' + LT + '@' + m.user.id + '> katıldı!\n👤 **Davet Eden:** ' + LT + '@' + used.inviter.id + '>\n🏆 **Toplam Davet:** **' + cnt + '**').setTimestamp()] }).catch(() => {}); } } });
client.on('guildMemberRemove', m => { const ch = db.cikis && m.guild.channels.cache.get(db.cikis); if (ch) ch.send({ embeds: [new EmbedBuilder().setColor('#ef4444').setAuthor({ name: 'SUNUCUMUZDAN AYRILDI!', iconURL: m.guild.iconURL({ dynamic: true }) }).setThumbnail(m.user.displayAvatarURL({ dynamic: true, size: 256 })).setTitle(m.user.username).setDescription('📤 **' + m.user.tag + '** aramızdan ayrıldı.\n👥 **Kalan Üye: #' + m.guild.memberCount + '** • Görüşmek üzere!').setTimestamp()] }).catch(() => {}); });

client.on('interactionCreate', async i => {
  if (i.isStringSelectMenu() && i.customId === 'ticket_menu') return openTicket(i, i.values[0], db);
  if (i.isButton()) { if (i.customId === 'gw_join' || i.customId === 'gw_list') return handleGwButton(i, db); if (i.customId === 'ticket_ac') return openTicket(i, 'Genel Destek', db); if (i.customId === 'ticket_kapat') { const tLog = db.ticketLog && i.guild.channels.cache.get(db.ticketLog); if (tLog) tLog.send({ embeds: [new EmbedBuilder().setColor('#ef4444').setTitle('🔒 Ticket Kapatıldı').setDescription('📍 Kanal: ' + i.channel.name + '\n🛡️ Kapatan: ' + LT + '@' + i.user.id + '>').setTimestamp()] }); await i.reply('🔒 Kapatılıyor...'); return setTimeout(() => i.channel.delete().catch(() => {}), 3000); } return; }
  if (!i.isChatInputCommand()) return;
  const c = i.commandName;
  if (c === 'yardım') return i.reply({ content: 'Komutlar: `!mache`, `/çekiliş`, `/reroll`, `/drop`, `/çark`, `/ticket`, `/ticket-ekle`, `/ticket-çıkar`, `/ticket-log-ayarla`, `/davet`, `/davet-log-ayarla`, `/sunucuistatistik`, `/giris-ayarla`, `/cikis-ayarla`, `/tikcarpi`, `/kick-yayin`, `/temizle`, `/kilit`, `/kilit-aç`, `/yasakla`', ephemeral: true });
  if (c === 'davet') { const u = i.options.getUser('kullanici') || i.user; return i.reply('📨 **' + u.username + '** Davet Sayısı: **' + (db.userInvites.get(u.id) || 0) + '**\n🌐 Site: ' + SITE + '\n🎮 IP: ' + IP); }
  if (c === 'davet-log-ayarla') { db.davetLog = i.options.getChannel('kanal').id; return i.reply('✅ Davet log ayarlandı.'); }
  if (c === 'ticket-log-ayarla') { db.ticketLog = i.options.getChannel('kanal').id; return i.reply('✅ Ticket log ayarlandı.'); }
  if (c === 'sunucuistatistik') { const g = i.guild, chs = g.channels.cache, yazi = chs.filter(x => x.type === ChannelType.GuildText).size, ses = chs.filter(x => x.type === ChannelType.GuildVoice).size, kat = chs.filter(x => x.type === ChannelType.GuildCategory).size; return i.reply({ embeds: [new EmbedBuilder().setColor('#2b2d31').setTitle(g.name + ' | Sunucu Bilgileri').setThumbnail(g.iconURL({ dynamic: true })).setDescription('👑 **Sunucu Sahibi**\n' + LT + '@' + g.ownerId + '>\n\n🆔 **Sunucu ID**\n' + g.id + '\n\n📅 **Oluşturulma Tarihi**\n' + LT + 't:' + Math.floor(g.createdTimestamp / 1000) + ':F>\n\n📁 **Kanal Sayısı [' + chs.size + ']**\n' + yazi + ' Yazı | ' + ses + ' Ses | ' + kat + ' Kategori\n\n👥 **Üye Sayısı**\n' + g.memberCount + '\n\n🎉 **Rol Sayısı**\n' + g.roles.cache.size + '\n\n💎 **Boost sayısı**\n' + (g.premiumSubscriptionCount || 0) + '\n\n💬 **Toplam Mesaj Sayısı**\n📅 Son 1 gün: **' + db.msgDay + '**\n📊 Toplam: **' + db.msgTotal + '**\n\n🔊 **Toplam Ses Aktivitesi**\n📅 Son 1 gün: **' + db.voiceDay + 'd**\n📊 Toplam: **' + db.voiceMins + 'd**').setTimestamp()] }); }
  if (c === 'giris-ayarla') { db.giris = i.options.getChannel('kanal').id; return i.reply('✅ Giriş kanalı ayarlandı.'); }
  if (c === 'cikis-ayarla') { db.cikis = i.options.getChannel('kanal').id; return i.reply('✅ Çıkış kanalı ayarlandı.'); }
  if (c === 'tikcarpi') { db.tik = i.options.getChannel('kanal').id; return i.reply('✅ Oylama kanalı ayarlandı.'); }
  if (c === 'çekiliş') return handleCekilis(i, db);
  if (c === 'reroll') return db.sonHavuz.length ? i.reply('🎊 Yeni kazanan: ' + LT + '@' + db.sonHavuz[Math.floor(Math.random() * db.sonHavuz.length)] + '>! (**' + db.sonOdul + '**)') : i.reply({ content: 'Çekiliş yok.', ephemeral: true });
  if (c === 'drop') { const odul = i.options.getString('odul'), row = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('dr').setLabel('⚡ KAP!').setStyle(ButtonStyle.Danger)), msg = await i.reply({ content: '🎁 **DROP:** ' + odul, components: [row], fetchReply: true }); msg.createMessageComponentCollector({ max: 1, time: 60000 }).on('collect', async b => b.update({ content: '🏆 Kazanan: ' + LT + '@' + b.user.id + '> (**' + odul + '**)', components: [] })); }
  if (c === 'çark') { const l = i.options.getString('secenekler').split(','); return i.reply('🎡 Sonuç: **' + l[Math.floor(Math.random() * l.length)].trim() + '**'); }
  if (c === 'ticket') return sendTicketPanel(i);
  if (c === 'ticket-ekle') { await i.channel.permissionOverwrites.edit(i.options.getUser('kullanici').id, { ViewChannel: true, SendMessages: true }); return i.reply('✅ Eklendi.'); }
  if (c === 'ticket-çıkar') { await i.channel.permissionOverwrites.delete(i.options.getUser('kullanici').id); return i.reply('✅ Çıkarıldı.'); }
