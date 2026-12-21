const { Client, GatewayIntentBits, EmbedBuilder, REST, Routes, ActivityType } = require('discord.js');
const commands = require('./komutlar');
const { openTicket, handleCekilis, handleGwButton, checkGiveaways, sendTicketPanel } = require('./ozellikler');
const { loadCloudDB, saveCloudDB } = require('./hafiza');
const { applyOtorol, handleOtorolCmd } = require('./otorol');
const { handleGamesMsg, handleGamesCmd } = require('./oyunlar');
const { handleSystemsMsg, handleJoinToCreate, handleSystemsCmd } = require('./sistemler');
const { handleRadyoCmd } = require('./radyo');
const askMache = require('./ai');

const db = { yedekKanal: null, giris: null, cikis: null, tik: null, davetLog: null, ticketLog: null, ticketSayac: 0, otorol: null, oyun: null, sys: null, msgTotal: 0, msgDay: 0, voiceMins: 0, voiceDay: 0, voiceJoin: new Map(), invites: new Map(), userInvites: new Map(), sonHavuz: [], sonOdul: '', gwMap: new Map() };
const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent, GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildVoiceStates, GatewayIntentBits.GuildInvites] });
const SITE = ['https://bnmachedc', 'netlify', 'app'].join('.'), KICK = ['https://kick', 'com/bnmache'].join('.'), IP = ['oyna', 'chickennw', 'com'].join('.'), LT = String.fromCharCode(60);
require('./antibnmache')(client);

client.once('ready', async () => {
  console.log(client.user.tag + ' aktif!');
  const durumlar = ['🎉 Her İnvite 7M! • ' + ['discord', 'gg/a6BVwJRbS'].join('.'), '🌐 Web: ' + ['bnmachedc', 'netlify', 'app'].join('.'), '🎮 ChickenSMP: ' + IP];
  let idx = 0;
  const setDurum = () => { client.user.setActivity({ name: durumlar[idx], type: ActivityType.Custom, state: durumlar[idx] }); idx = (idx + 1) % durumlar.length; };
  setDurum(); setInterval(setDurum, 20000);
  await loadCloudDB(client, db); setInterval(() => checkGiveaways(client, db), 10000);
  const rest = new REST({ version: '10' }).setToken(process.env.TOKEN); await rest.put(Routes.applicationCommands(client.user.id), { body: commands });
  for (const g of client.guilds.cache.values()) { const invs = await g.invites.fetch().catch(() => null); if (invs) db.invites.set(g.id, new Map(invs.map(x => [x.code, x.uses]))); }
});
client.on('inviteCreate', inv => { const m = db.invites.get(inv.guild.id) || new Map(); m.set(inv.code, inv.uses); db.invites.set(inv.guild.id, m); });
client.on('voiceStateUpdate', async (o, n) => { await handleJoinToCreate(o, n, db); if (!o.channelId && n.channelId) db.voiceJoin.set(n.id, Date.now()); else if (o.channelId && !n.channelId && db.voiceJoin.has(o.id)) { const mins = Math.max(1, Math.floor((Date.now() - db.voiceJoin.get(o.id)) / 60000)); db.voiceMins += mins; db.voiceDay += mins; db.voiceJoin.delete(o.id); } });
client.on('messageCreate', async m => { if (m.author.bot) return; db.msgTotal++; db.msgDay++; await handleSystemsMsg(m, db); await handleGamesMsg(m, db); if (db.tik && m.channel.id === db.tik) { await m.react('✅').catch(() => {}); await m.react('❌').catch(() => {}); } const t = m.content.toLowerCase().trim(), opt = { allowedMentions: { repliedUser: false } }; if (t.startsWith('!mache')) return askMache(m); if (t === 'sa' || t === 'selam' || t === 'slm' || t === 'sea') m.reply({ content: 'Aleyküm selam! 👋 Hoş geldin, nasıl gidiyor?', ...opt }); else if (t === '!ip') m.reply({ content: '🎮 IP: ' + IP, ...opt }); else if (t === '!site') m.reply({ content: '🌐 Site: ' + SITE, ...opt }); else if (t === '!kick') m.reply({ content: '🟢 Kick: ' + KICK, ...opt }); });
client.on('guildMemberAdd', async m => { await applyOtorol(m, db); const ch = db.giris && m.guild.channels.cache.get(db.giris); if (ch) ch.send({ embeds: [new EmbedBuilder().setColor('#0ea5e9').setAuthor({ name: 'SUNUCUMUZA HOŞ GELDİN!', iconURL: m.guild.iconURL({ dynamic: true }) }).setThumbnail(m.user.displayAvatarURL({ dynamic: true, size: 256 })).setTitle(m.user.username).setDescription('📥 ' + LT + '@' + m.user.id + '> aramıza katıldı!\n👥 **Üye #' + m.guild.memberCount + '** • Aramıza hoş geldin!').setTimestamp()] }).catch(() => {}); const oldInvs = db.invites.get(m.guild.id) || new Map(), newInvs = await m.guild.invites.fetch().catch(() => null); if (newInvs) { const used = newInvs.find(x => (oldInvs.get(x.code) || 0) < x.uses); db.invites.set(m.guild.id, new Map(newInvs.map(x => [x.code, x.uses]))); if (used && used.inviter) { const cnt = (db.userInvites.get(used.inviter.id) || 0) + 1; db.userInvites.set(used.inviter.id, cnt); saveCloudDB(client, db); const dCh = db.davetLog && m.guild.channels.cache.get(db.davetLog); if (dCh) dCh.send({ embeds: [new EmbedBuilder().setColor('#22c55e').setTitle('📨 Davet Log').setDescription('📥 ' + LT + '@' + m.user.id + '> katıldı!\n👤 **Davet Eden:** ' + LT + '@' + used.inviter.id + '>\n🏆 **Toplam Davet:** **' + cnt + '**').setTimestamp()] }).catch(() => {}); } } });
client.on('guildMemberRemove', m => { const ch = db.cikis && m.guild.channels.cache.get(db.cikis); if (ch) ch.send({ embeds: [new EmbedBuilder().setColor('#ef4444').setAuthor({ name: 'SUNUCUMUZDAN AYRILDI!', iconURL: m.guild.iconURL({ dynamic: true }) }).setThumbnail(m.user.displayAvatarURL({ dynamic: true, size: 256 })).setTitle(m.user.username).setDescription('📤 **' + m.user.tag + '** aramızdan ayrıldı.\n👥 **Kalan Üye: #' + m.guild.memberCount + '** • Görüşmek üzere!').setTimestamp()] }).catch(() => {}); });

client.on('interactionCreate', async i => {
  if (i.isStringSelectMenu() && i.customId === 'ticket_menu') return openTicket(i, i.values[0], db);
  if (i.isButton()) { if (i.customId.startsWith('trv_')) { const [, sec, dog] = i.customId.split('_'); return i.update({ content: sec === dog ? '🎉 Doğru cevap **' + i.user.username + '**!' : '❌ Yanlış cevap **' + i.user.username + '**!', components: [] }); } if (i.customId.startsWith('gw_')) return handleGwButton(i, db); if (i.customId === 'ticket_ac') return openTicket(i, 'Genel Destek', db); if (i.customId === 'ticket_kapat') { const tLog = db.ticketLog && i.guild.channels.cache.get(db.ticketLog); if (tLog) tLog.send({ embeds: [new EmbedBuilder().setColor('#ef4444').setTitle('🔒 Ticket Kapatıldı').setDescription('📍 Kanal: ' + i.channel.name + '\n🛡️ Kapatan: ' + LT + '@' + i.user.id + '>').setTimestamp()] }); await i.reply('🔒 Kapatılıyor...'); return setTimeout(() => i.channel.delete().catch(() => {}), 3000); } return; }
  if (!i.isChatInputCommand()) return;
  if (await handleRadyoCmd(i)) return;
  if (await handleSystemsCmd(i, db)) return;
  if (await handleGamesCmd(i, db)) return;
  if (await handleOtorolCmd(i, db, KICK)) return;
  const c = i.commandName;
  if (c === 'yardım') return i.reply({ content: 'Komutlar: `!mache`, `!afk`, `/radyo`, `/radyo-dur`, `/gorsel-kanal-ayarla`, `/ozel-oda-ayarla`, `/koruma-ayarla`, `/bom-kanal-ayarla`, `/kelime-kanal-ayarla`, `/sayma-kanal-ayarla`, `/trivia`, `/yazı-tura`, `/8top`, `/otorol-ayarla`, `/çekiliş`, `/reroll`, `/drop`, `/çark`, `/ticket`, `/davet`, `/sunucuistatistik`, `/giriscikisayarla`, `/tikcarpi`, `/temizle`, `/kilit`, `/kilit-aç`, `/yasakla`', ephemeral: true });
  if (c === 'davet') { const u = i.options.getUser('kullanici') || i.user; return i.reply('📨 **' + u.username + '** Davet Sayısı: **' + (db.userInvites.get(u.id) || 0) + '**\n🌐 Site: ' + SITE + '\n🎮 IP: ' + IP); }
  if (c === 'davet-log-ayarla') { db.davetLog = i.options.getChannel('kanal').id; await saveCloudDB(client, db); return i.reply('✅ Davet log ayarlandı.'); }
  if (c === 'ticket-log-ayarla') { db.ticketLog = i.options.getChannel('kanal').id; await saveCloudDB(client, db); return i.reply('✅ Ticket log ayarlandı.'); }
  if (c === 'giriscikisayarla') { db.giris = i.options.getChannel('giris').id; db.cikis = i.options.getChannel('cikis').id; await saveCloudDB(client, db); return i.reply('✅ Giriş ve çıkış kanalları ayarlandı!'); }
  if (c === 'tikcarpi') { db.tik = i.options.getChannel('kanal').id; await saveCloudDB(client, db); return i.reply('✅ Oylama kanalı ayarlandı.'); }
  if (c === 'çekiliş') return handleCekilis(i, db);
  if (c === 'reroll') return db.sonHavuz.length ? i.reply('🎊 Yeni kazanan: ' + LT + '@' + db.sonHavuz[Math.floor(Math.random() * db.sonHavuz.length)] + '>! (**' + db.sonOdul + '**)') : i.reply({ content: 'Çekiliş yok.', ephemeral: true });
  if (c === 'ticket') return sendTicketPanel(i);
});
client.login(process.env.TOKEN);
