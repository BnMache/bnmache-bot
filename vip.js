const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, PermissionFlagsBits, Routes, AttachmentBuilder } = require('discord.js');
const { saveCloudDB } = require('./hafiza');
const fs = require('fs');
const LT = String.fromCharCode(60);

const OWNER_ID = process.env.OWNER_ID || '1544362764192186419';

function isVip(guildId, db) {
  if (!db.vip) db.vip = {};
  const v = db.vip[guildId];
  if (!v) return false;
  if (Date.now() > v.end) {
    delete db.vip[guildId];
    return false;
  }
  return true;
}

async function sendVipWebhook(channel, options, db) {
  try {
    if (!channel || !channel.guild) return await channel.send(options);
    const vipActive = isVip(channel.guild.id, db);
    if (!vipActive) {
      return await channel.send(options);
    }

    const me = channel.guild.members.me;
    if (!me || !channel.permissionsFor(me)?.has(PermissionFlagsBits.ManageWebhooks)) {
      return await channel.send(options);
    }

    let base64Logo = null;
    try {
      if (fs.existsSync('./vip-logo.png')) {
        base64Logo = 'data:image/png;base64,' + fs.readFileSync('./vip-logo.png', 'base64');
      }
    } catch (e) {}

    let webhooks = await channel.fetchWebhooks().catch(() => null);
    let webhook = webhooks?.find(w => w.name === '👑 BnMache VIP' && w.owner?.id === channel.client.user.id);

    if (!webhook) {
      webhook = await channel.createWebhook({
        name: '👑 BnMache VIP',
        avatar: base64Logo || undefined,
        reason: 'BnMache VIP Webhook System'
      }).catch(err => {
        console.error('Webhook create error:', err);
        return null;
      });
    } else if (!webhook.avatar && base64Logo) {
      await webhook.edit({ avatar: base64Logo }).catch(() => {});
    } else if (webhook && base64Logo) {
      await webhook.edit({ avatar: base64Logo }).catch(() => {});
    }

    if (!webhook) {
      return await channel.send(options);
    }

    const webhookOptions = {
      username: '👑 BnMache VIP',
      avatarURL: webhook.avatarURL() || undefined,
      ...options
    };

    return await webhook.send(webhookOptions);
  } catch (err) {
    console.error('VIP Webhook Error:', err);
    try {
      return await channel.send(options);
    } catch (fallbackErr) {
      console.error('Channel send fallback error:', fallbackErr);
      return null;
    }
  }
}

async function updateGuildVipStatus(client, guildId, active, db) {
  const guild = client.guilds.cache.get(guildId) || await client.guilds.fetch(guildId).catch(() => null);
  if (!guild || !guild.members.me) return;
  const me = guild.members.me;

  if (active) {
    await me.setNickname('👑 BnMache VIP').catch(() => {});
    const botRole = guild.roles.cache.find(r => r.managed && r.tags?.botId === client.user.id);
    if (botRole) {
      await botRole.setColor('#a855f7').catch(() => {});
    }
  } else {
    await me.setNickname(null).catch(() => {});
    const botRole = guild.roles.cache.find(r => r.managed && r.tags?.botId === client.user.id);
    if (botRole) {
      await botRole.setColor(0).catch(() => {});
    }
  }
}

async function checkVipInterval(client, db) {
  if (!db.vip) return;
  const now = Date.now();
  let changed = false;
  for (const [gId, v] of Object.entries(db.vip)) {
    if (now > v.end) {
      delete db.vip[gId];
      changed = true;
      try {
        await updateGuildVipStatus(client, gId, false, db);
      } catch (e) {}
    }
  }
  if (changed) await saveCloudDB(client, db);
}

function vipWarningEmbed() {
  return new EmbedBuilder()
    .setColor('#f59e0b')
    .setTitle('⚠️ VIP Sistemi Gerekli')
    .setDescription('Bu sunucuda **VIP özellikleri** aktif değil!\nBot sahibine `/vip` komutu ile bu sunucu için VIP açtırarak tüm özel sistemleri anında aktif edebilirsiniz.')
    .setTimestamp();
}

async function handleVipCmd(i, db) {
  const c = i.commandName;
  if (!db.vip) db.vip = {};

  if (c === 'vip') {
    if (i.user.id !== '1544362764192186419') {
      await i.reply({ content: '⛔ Bu komutu yalnızca Bot Sahibi kullanabilir!', ephemeral: true });
      return true;
    }
    const sId = i.options.getString('sunucu-id');
    const gun = i.options.getInteger('gun');
    const bitis = Date.now() + gun * 86400000;
    db.vip[sId] = { end: bitis };
    await saveCloudDB(i.client, db);
    
    try {
      await updateGuildVipStatus(i.client, sId, true, db);
      await i.reply({ content: '👑 **' + sId + '** ID\'li sunucu için **' + gun + ' günlük** VIP başarıyla aktif edildi ve botun takma adı/rol rengi güncellendi!', ephemeral: true });
    } catch (apiErr) {
      console.error('VIP API Error:', apiErr);
      await i.reply({ content: '⚠️ VIP süresi kaydedildi ancak Discord API hatası oluştu: `' + apiErr.message + '`', ephemeral: true });
    }
    return true;
  }

  if (c === 'vip-al') {
    if (i.user.id !== '1544362764192186419') {
      await i.reply({ content: '⛔ Bu komutu yalnızca Bot Sahibi kullanabilir!', ephemeral: true });
      return true;
    }
    const sId = i.options.getString('sunucu-id');
    if (db.vip[sId]) {
      delete db.vip[sId];
      await saveCloudDB(i.client, db);
      try {
        await updateGuildVipStatus(i.client, sId, false, db);
        await i.reply({ content: '🛑 **' + sId + '** ID\'li sunucunun VIP özellikleri iptal edildi, bot takma adı ve rol rengi sıfırlandı.', ephemeral: true });
      } catch (apiErr) {
        await i.reply({ content: '⚠️ VIP iptal edildi ancak Discord API hatası oluştu: `' + apiErr.message + '`', ephemeral: true });
      }
    } else {
      await i.reply({ content: '⚠️ Bu sunucunun aktif bir VIP kaydı bulunmuyor.', ephemeral: true });
    }
    return true;
  }

  if (c === 'vip-logo-ayarla') {
    if (i.user.id !== '1544362764192186419') {
      await i.reply({ content: '⛔ Bu komutu yalnızca Bot Sahibi kullanabilir!', ephemeral: true });
      return true;
    }
    const url = i.options.getString('url');
    db.vipLogo = url;
    await saveCloudDB(i.client, db);
    if (i.guild && isVip(i.guild.id, db)) {
      try {
        await updateGuildVipStatus(i.client, i.guild.id, true, db);
      } catch (e) {}
    }
    await i.reply({ content: '✅ VIP altın-mor logo URL\'si güncellendi!', ephemeral: true });
    return true;
  }

  if (c === 'vip-durum') {
    if (i.user.id !== i.guild.ownerId && i.user.id !== '1544362764192186419') {
      await i.reply({ content: '⛔ Bu komutu yalnızca **Sunucu Kurucusu** kullanabilir!', ephemeral: true });
      return true;
    }
    const v = db.vip[i.guild.id];
    if (!v || Date.now() > v.end) {
      await i.reply({ embeds: [vipWarningEmbed()], ephemeral: true });
      return true;
    }
    const kalanGun = Math.ceil((v.end - Date.now()) / 86400000);
    const emb = new EmbedBuilder()
      .setColor('#22c55e')
      .setTitle('👑 Sunucu VIP Durumu')
      .setDescription('✅ Bu sunucu **VIP** statüsündedir!\n⏳ **Kalan Süre:** `' + kalanGun + ' gün`\n📅 **Bitiş Tarihi:** ' + LT + 't:' + Math.floor(v.end / 1000) + ':F>')
      .setTimestamp();
    await i.reply({ embeds: [emb], ephemeral: true });
    return true;
  }

  const vipCmds = ['düello', 'xox', 'tkm', 'adam-asmaca', 'slot', 'rol-panel', 'duyuru-yap', 'sayac-kur'];
  if (vipCmds.includes(c)) {
    if (!isVip(i.guild.id, db)) {
      await i.reply({ embeds: [vipWarningEmbed()], ephemeral: true });
      return true;
    }

    if (c === 'düello') {
      const rakip = i.options.getUser('rakip');
      if (rakip.bot || rakip.id === i.user.id) return i.reply({ content: '❌ Geçersiz rakip!', ephemeral: true });
      let hp1 = 100, hp2 = 100, sira = i.user.id;
      const emb = () => new EmbedBuilder().setColor('#ef4444').setTitle('⚔️ CANLI VIP DÜELLO').setDescription(LT + '@' + i.user.id + '> (❤️ ' + hp1 + ' HP) vs ' + LT + '@' + rakip.id + '> (❤️ ' + hp2 + ' HP)\n\nSıradaki Hamle: ' + LT + '@' + sira + '>');
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('duel_saldir').setLabel('🗡️ Saldır').setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId('duel_iyiles').setLabel('🧪 İyileş').setStyle(ButtonStyle.Success)
      );
      const msg = await i.reply({ embeds: [emb()], components: [row], fetchReply: true });
      const collector = msg.createMessageComponentCollector({ time: 60000 });
      collector.on('collect', async b => {
        if (b.user.id !== sira) return b.reply({ content: '⚠️ Sıra sende değil!', ephemeral: true });
        const hasar = Math.floor(Math.random() * 25) + 15;
        const can = Math.floor(Math.random() * 20) + 10;
        if (b.customId === 'duel_saldir') {
          if (sira === i.user.id) hp2 = Math.max(0, hp2 - hasar);
          else hp1 = Math.max(0, hp1 - hasar);
        } else {
          if (sira === i.user.id) hp1 = Math.min(100, hp1 + can);
          else hp2 = Math.min(100, hp2 + can);
        }
        if (hp1 === 0 || hp2 === 0) {
          const kazanan = hp1 === 0 ? rakip : i.user;
          await b.update({ content: '🏆 **KAZANAN:** ' + LT + '@' + kazanan.id + '>!', embeds: [emb()], components: [] });
          collector.stop();
          return;
        }
        sira = sira === i.user.id ? rakip.id : i.user.id;
        await b.update({ embeds: [emb()], components: [row] });
      });
      return true;
    }

    if (c === 'xox') {
      const rakip = i.options.getUser('rakip');
      if (rakip.bot || rakip.id === i.user.id) return i.reply({ content: '❌ Geçersiz rakip!', ephemeral: true });
      let board = Array(9).fill(null);
      let turn = i.user.id;
      const getRows = () => {
        const rows = [];
        for (let r = 0; r < 3; r++) {
          const row = new ActionRowBuilder();
          for (let col = 0; col < 3; col++) {
            const idx = r * 3 + col;
            const val = board[idx];
            row.addComponents(
              new ButtonBuilder()
                .setCustomId('xox_' + idx)
                .setLabel(val === 'X' ? '❌' : val === 'O' ? '⭕' : '➖')
                .setStyle(val ? ButtonStyle.Secondary : ButtonStyle.Primary)
                .setDisabled(Boolean(val))
            );
          }
          rows.push(row);
        }
        return rows;
      };
      const checkWin = () => {
        const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
        for (const [a,b,c] of lines) {
          if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
        }
        if (board.every(x => x !== null)) return 'draw';
        return null;
      };
      const msg = await i.reply({ content: '❌ ' + LT + '@' + i.user.id + '> vs ⭕ ' + LT + '@' + rakip.id + '>\nSıra: ' + LT + '@' + turn + '>', components: getRows(), fetchReply: true });
      const collector = msg.createMessageComponentCollector({ time: 120000 });
      collector.on('collect', async b => {
        if (b.user.id !== turn && b.user.id !== i.user.id && b.user.id !== rakip.id) return;
        if (b.user.id !== turn) return b.reply({ content: '⚠️ Sıra sende değil!', ephemeral: true });
        const idx = parseInt(b.customId.split('_')[1], 10);
        board[idx] = turn === i.user.id ? 'X' : 'O';
        const res = checkWin();
        if (res) {
          collector.stop();
          const txt = res === 'draw' ? '🤝 Berabere bitti!' : '🏆 Kazanan: ' + LT + '@' + (res === 'X' ? i.user.id : rakip.id) + '>';
          return b.update({ content: txt, components: getRows() });
        }
        turn = turn === i.user.id ? rakip.id : i.user.id;
        await b.update({ content: '❌ ' + LT + '@' + i.user.id + '> vs ⭕ ' + LT + '@' + rakip.id + '>\nSıra: ' + LT + '@' + turn + '>', components: getRows() });
      });
      return true;
    }

    if (c === 'tkm') {
      const rakip = i.options.getUser('rakip');
      const secenekler = ['taş', 'kağıt', 'makas'];
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('tkm_tas').setLabel('🪨 Taş').setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId('tkm_kagit').setLabel('📄 Kağıt').setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId('tkm_makas').setLabel('✂️ Makas').setStyle(ButtonStyle.Primary)
      );
      if (!rakip) {
        const botSec = secenekler[Math.floor(Math.random() * secenekler.length)];
        const msg = await i.reply({ content: '✂️ Taş - Kağıt - Makas! Seçimini yap:', components: [row], fetchReply: true });
        const col = msg.createMessageComponentCollector({ max: 1, time: 30000 });
        col.on('collect', async b => {
          const userSec = b.customId.split('_')[1];
          let sonuc = 'Berabere!';
          if ((userSec === 'tas' && botSec === 'makas') || (userSec === 'kagit' && botSec === 'tas') || (userSec === 'makas' && botSec === 'kagit')) sonuc = 'Kazandın! 🎉';
          else if (userSec !== botSec) sonuc = 'Kaybettin! 😢';
          await b.update({ content: 'Sen: **' + userSec + '** | Bot: **' + botSec + '**\nSonuç: **' + sonuc + '**', components: [] });
        });
        return true;
      }
      await i.reply({ content: '⚔️ ' + LT + '@' + i.user.id + '> ve ' + LT + '@' + rakip.id + '> düellosu yakında eklenecek!', ephemeral: true });
      return true;
    }

    if (c === 'adam-asmaca') {
      const kelimeler = ['discord', 'yazilim', 'bilgisayar', 'oyun', 'sunucu', 'kanal', 'mache', 'kahraman'];
      const kelime = kelimeler[Math.floor(Math.random() * kelimeler.length)];
      let tahminler = new Set();
      let kalanHak = 6;
      const getMask = () => kelime.split('').map(l => tahminler.has(l) ? l : '◾').join(' ');
      const msg = await i.reply({ content: '🕹️ **ADAM ASMACA**\nKelime: `' + getMask() + '`\nKalan Hak: `' + kalanHak + '`\nHarf yazarak tahmin et!', fetchReply: true });
      const filter = m => m.author.id === i.user.id && m.content.length === 1;
      const collector = i.channel.createMessageCollector({ filter, time: 60000 });
      collector.on('collect', async m => {
        const harf = m.content.toLowerCase();
        m.delete().catch(() => {});
        if (tahminler.has(harf)) return;
        tahminler.add(harf);
        if (!kelime.includes(harf)) kalanHak--;
        const mask = getMask();
        if (!mask.includes('◾')) {
          collector.stop();
          return i.channel.send('🎉 Tebrikler ' + LT + '@' + i.user.id + '>! Kelimeyi bildin: **' + kelime + '**');
        }
        if (kalanHak <= 0) {
          collector.stop();
          return i.channel.send('💀 Kaybettin ' + LT + '@' + i.user.id + '>! Kelime: **' + kelime + '**');
        }
        msg.edit({ content: '🕹️ **ADAM ASMACA**\nKelime: `' + mask + '`\nKalan Hak: `' + kalanHak + '`' }).catch(() => {});
      });
      return true;
    }

    if (c === 'slot') {
      const semboller = ['🍒', '🍋', '🔔', '💎', '7️⃣'];
      const s1 = semboller[Math.floor(Math.random() * semboller.length)];
      const s2 = semboller[Math.floor(Math.random() * semboller.length)];
      const s3 = semboller[Math.floor(Math.random() * semboller.length)];
      const kazan = s1 === s2 && s2 === s3;
      const emb = new EmbedBuilder()
        .setColor(kazan ? '#22c55e' : '#ef4444')
        .setTitle('🎰 VIP SLOT MAKİNESİ')
        .setDescription('[ ' + s1 + ' | ' + s2 + ' | ' + s3 + ' ]\n\n' + (kazan ? '🎉 **BÜYÜK İKRAMİYE! Kazandın!**' : '😢 Kaybettin, tekrar dene!'));
      await i.reply({ embeds: [emb] });
      return true;
    }

    if (c === 'rol-panel') {
      const rol = i.options.getRole('rol');
      const baslik = i.options.getString('baslik');
      const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('vip_rol_' + rol.id).setLabel(rol.name).setStyle(ButtonStyle.Primary).setEmoji('🏷️'));
      const emb = new EmbedBuilder().setColor('#0ea5e9').setTitle('🏷️ ' + baslik).setDescription('Aşağıdaki butona tıklayarak **' + rol.name + '** rolünü alabilir veya bırakabilirsin!');
      await i.channel.send({ embeds: [emb], components: [row] });
      await i.reply({ content: '✅ VIP Rol paneli kuruldu!', ephemeral: true });
      return true;
    }

    if (c === 'duyuru-yap') {
      const metin = i.options.getString('mesaj');
      const gorsel = i.options.getAttachment('gorsel');
      const emb = new EmbedBuilder().setColor('#a855f7').setTitle('📢 VIP SUNUCU DUYURUSU').setDescription(metin).setTimestamp();
      if (gorsel) emb.setImage(gorsel.url);
      
      const payload = { content: '@everyone', embeds: [emb] };
      await sendVipWebhook(i.channel, payload, db);
      await i.reply({ content: '✅ Duyuru yapıldı!', ephemeral: true });
      return true;
    }

    if (c === 'sayac-kur') {
      const kanal = i.options.getChannel('kanal');
      await kanal.setName('👥 Üye: ' + i.guild.memberCount).catch(() => {});
      await i.reply({ content: '✅ Canlı üye sayacı ayarlandı: <#' + kanal.id + '>', ephemeral: true });
      return true;
    }
  }

  return false;
}

async function handleVipMsg(m, db) {
  if (!m.guild || m.author.bot) return false;
  const vipActive = isVip(m.guild.id, db);
  const low = m.content.toLowerCase().trim();

  if (low === 'sa' || low === 'selam' || low === 'slm' || low === 'sea') {
    const cevap = vipActive 
      ? '👑 Aleyküm selam! Hoş geldin, nasıl gidiyor?' 
      : 'Aleyküm selam! 👋 Hoş geldin, nasıl gidiyor?';
    await m.reply({ content: cevap, allowedMentions: { repliedUser: false } });
    return true;
  }

  if (low.startsWith('!çiz')) {
    if (!vipActive) {
      await m.reply({ embeds: [vipWarningEmbed()], allowedMentions: { repliedUser: false } }).catch(() => {});
      return true;
    }
    const sahne = m.content.slice(4).trim();
    if (!sahne) {
      await m.reply({ content: 'Efendim? Çizdirmek istediğin sahneyi yaz! Örn: `!çiz kedi astronot`', allowedMentions: { repliedUser: false } }).catch(() => {});
      return true;
    }
    
    const statusMsg = await m.reply({ content: '🎨 Üstün Zeka sahneyi tasarlıyor, lütfen birkaç saniye bekle...', allowedMentions: { repliedUser: false } }).catch(() => null);
    if (!statusMsg) return true;
    
    await m.channel.sendTyping().catch(() => {});

    let ingilizceTarif = `a photorealistic, highly detailed scene of ${sahne}, 8k resolution, cinematic lighting, masterpiece`;
    if (process.env.GEMINI_API_KEY) {
      const models = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];
      for (const model of models) {
        try {
          const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`;
          const r = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: `Translate and convert the following user scene into a detailed, cinematic, and professional English image generation prompt (include quality keywords like photorealistic, 8k, cinematic lighting). Return ONLY the English prompt text without markdown or extra words. Scene: ${sahne}` }] }]
            }),
            signal: AbortSignal.timeout(6000)
          });
          if (r.ok) {
            const d = await r.json();
            const text = d.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
            if (text) {
              ingilizceTarif = text;
              break;
            }
          }
        } catch (e) {
          console.error('Çiz Gemini Error:', e);
        }
      }
    }

    const seed = Math.floor(Math.random() * 999999);
    let buffer = null;

    try {
      const fluxUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(ingilizceTarif)}?model=flux&width=1024&height=1024&nologo=true&seed=${seed}`;
      const res = await fetch(fluxUrl, { signal: AbortSignal.timeout(12000) });
      if (res.ok) {
        const ab = await res.arrayBuffer();
        if (ab && ab.byteLength > 1000) {
          buffer = Buffer.from(ab);
        }
      }
    } catch (e) {
      console.error('Çiz Flux Error:', e);
    }

    if (!buffer) {
      try {
        const turboUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(ingilizceTarif)}?model=turbo&width=1024&height=1024&nologo=true&seed=${seed}`;
        const res2 = await fetch(turboUrl, { signal: AbortSignal.timeout(12000) });
        if (res2.ok) {
          const ab2 = await res2.arrayBuffer();
          if (ab2 && ab2.byteLength > 1000) {
            buffer = Buffer.from(ab2);
          }
        }
      } catch (e) {
        console.error('Çiz Turbo Error:', e);
      }
    }

    if (!buffer) {
      await statusMsg.edit({ content: '❌ Görsel üretilirken sunuculardan yanıt alınamadı veya boş döndü, lütfen daha sonra tekrar dene.' }).catch(() => {});
      return true;
    }

    try {
      const attachment = new AttachmentBuilder(buffer, { name: 'bnmache-ai.png' });
      const emb = new EmbedBuilder()
        .setColor('#a855f7')
        .setAuthor({ name: m.author.username + ' • AI Çizim (Flux/Turbo)', iconURL: m.author.displayAvatarURL({ dynamic: true }) })
        .setTitle('🎨 ' + sahne)
        .setImage('attachment://bnmache-ai.png')
        .setFooter({ text: 'Pollinations AI • Seed: ' + seed })
        .setTimestamp();

      await statusMsg.delete().catch(() => {});
      await sendVipWebhook(m.channel, { embeds: [emb], files: [attachment] }, db);
    } catch (err) {
      console.error('Çiz Send Error:', err);
      await statusMsg.edit({ content: '❌ Görsel gönderilirken bir hata oluştu!' }).catch(() => {});
    }
    return true;
  }

  if (!vipActive) return false;

  const kufurler = ['amk', 'aq', 'oç', 'oc', 'orospu', 'piç', 'pic', 'sik', 'siktir', 'yarrak', 'yarak', 'göt', 'got', 'pezevenk', 'kahpe', 'ibne', 'puşt', 'pust', 'mk', 'sg'];
  const isAd = /(discord\.gg\/|discord\.com\/invite\/|http:\/\/|https:\/\/)/i.test(low);
  const kelimeler = low.replace(/[^a-zçğıöşü0-9\s]/g, '').split(/\s+/);
  const isBad = kelimeler.some(w => kufurler.some(k => w === k || (k.length >= 3 && w.startsWith(k))));

  if (isAd || isBad) {
    await m.delete().catch(() => {});
    await m.member?.timeout(60000, 'BnMache VIP Koruma: Küfür/Reklam').catch(() => {});
    await m.channel.send('🛡️ <@' + m.author.id + '> ' + (isAd ? 'reklam yasak!' : 'küfür yasak!') + ' **1 dakika Timeout (mute)** uygulandı.').then(x => setTimeout(() => x.delete().catch(() => {}), 4000));
    return true;
  }
  return false;
}

async function handleVipButton(i, db) {
  if (i.customId.startsWith('vip_rol_')) {
    const rolId = i.customId.split('_')[2];
    const rol = i.guild.roles.cache.get(rolId);
    if (!rol) return i.reply({ content: '❌ Rol bulunamadı.', ephemeral: true });
    if (i.member.roles.cache.has(rolId)) {
      await i.member.roles.remove(rolId).catch(() => {});
      return i.reply({ content: '🗑️ **' + rol.name + '** rolü üzerinizden alındı.', ephemeral: true });
    } else {
      await i.member.roles.add(rolId).catch(() => {});
      return i.reply({ content: '✅ **' + rol.name + '** rolü üzerinize eklendi!', ephemeral: true });
    }
  }
}

module.exports = { isVip, sendVipWebhook, updateGuildVipStatus, checkVipInterval, handleVipCmd, handleVipMsg, handleVipButton };