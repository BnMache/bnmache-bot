const { ChannelType, PermissionFlagsBits, AttachmentBuilder } = require('discord.js');

const YEDEK_KANAL_ADI = 'bnmache-bot-hafiza';
const YEDEK_DOSYA_ADI = 'hafiza.json';
let saveQueue = Promise.resolve();

function applyParsedData(v, db) {
  db.giris = v.giris || null;
  db.cikis = v.cikis || null;
  db.tik = v.tik || null;
  db.davetLog = v.davetLog || null;
  db.ticketLog = v.ticketLog || null;
  db.ticketSayac = v.ticketSayac || 0;
  db.otorol = v.otorol || null;
  db.oneriCh = v.oneriCh || null;
  if (v.oyun) db.oyun = v.oyun;
  if (v.sys) db.sys = v.sys;
  if (v.invStats) db.invStats = v.invStats;
  if (v.invitedBy) db.invitedBy = v.invitedBy;
  if (v.invReward) db.invReward = v.invReward;
  if (v.lvlRoles) db.lvlRoles = v.lvlRoles;
  if (v.xp) db.xp = new Map(Object.entries(v.xp));
  if (v.userInvites) db.userInvites = new Map(Object.entries(v.userInvites));
  if (typeof v.msgTotal === 'number') db.msgTotal = v.msgTotal;
  if (typeof v.msgDay === 'number') db.msgDay = v.msgDay;
  if (typeof v.voiceMins === 'number') db.voiceMins = v.voiceMins;
  if (typeof v.voiceDay === 'number') db.voiceDay = v.voiceDay;
  if (v.statDate) db.statDate = v.statDate;
  if (v.cekilisler) {
    for (const [msgId, gw] of Object.entries(v.cekilisler)) {
      gw.set = new Set(gw.set || []);
      gw.isimler = new Map(Object.entries(gw.isimler || {}));
      db.gwMap.set(msgId, gw);
    }
  }
}

async function readBackupMessage(msg) {
  const att = msg.attachments && msg.attachments.find(a => a.name === YEDEK_DOSYA_ADI);
  if (att && att.url) {
    const res = await fetch(att.url, { signal: AbortSignal.timeout(7000) });
    if (res.ok) {
      const text = await res.text();
      return JSON.parse(text);
    }
  }
  if (msg.content && msg.content.trim().startsWith('{')) {
    return JSON.parse(msg.content);
  }
  return null;
}

async function loadCloudDB(client, db) {
  let loaded = false;
  for (const g of client.guilds.cache.values()) {
    let ch = g.channels.cache.find(c => c.name === YEDEK_KANAL_ADI && c.type === ChannelType.GuildText);
    if (!ch) {
      ch = await g.channels.create({
        name: YEDEK_KANAL_ADI,
        type: ChannelType.GuildText,
        permissionOverwrites: [{ id: g.id, deny: [PermissionFlagsBits.ViewChannel] }]
      }).catch(() => null);
    }
    if (!ch) continue;
    if (!db.yedekKanal) db.yedekKanal = ch.id;
    const msgs = await ch.messages.fetch({ limit: 10 }).catch(() => null);
    if (!msgs) continue;
    const son = msgs.find(m => m.author.id === client.user.id && (m.attachments.some(a => a.name === YEDEK_DOSYA_ADI) || m.content.trim().startsWith('{')));
    if (son && !loaded) {
      try {
        const v = await readBackupMessage(son);
        if (v) {
          db.yedekKanal = ch.id;
          applyParsedData(v, db);
          loaded = true;
          console.log('Bulut hafiza yuklendi: ' + g.name);
        }
      } catch (e) {
        console.error('Bulut hafiza okuma hatasi:', e.message);
      }
    }
  }
}

async function writeCloudDB(client, db) {
  if (!db.yedekKanal) return;
  const ch = client.channels.cache.get(db.yedekKanal) || await client.channels.fetch(db.yedekKanal).catch(() => null);
  if (!ch) return;
  const cekilisObj = {};
  for (const [msgId, gw] of db.gwMap.entries()) {
    if (!gw.bitti) {
      cekilisObj[msgId] = { ...gw, set: Array.from(gw.set), isimler: Object.fromEntries(gw.isimler) };
    }
  }
  const payload = JSON.stringify({
    giris: db.giris || null,
    cikis: db.cikis || null,
    tik: db.tik || null,
    davetLog: db.davetLog || null,
    ticketLog: db.ticketLog || null,
    ticketSayac: db.ticketSayac || 0,
    otorol: db.otorol || null,
    oneriCh: db.oneriCh || null,
    oyun: db.oyun || null,
    sys: db.sys || null,
    invStats: db.invStats || {},
    invitedBy: db.invitedBy || {},
    invReward: db.invReward || null,
    lvlRoles: db.lvlRoles || {},
    xp: db.xp ? Object.fromEntries(db.xp) : {},
    userInvites: db.userInvites ? Object.fromEntries(db.userInvites) : {},
    msgTotal: db.msgTotal || 0,
    msgDay: db.msgDay || 0,
    voiceMins: db.voiceMins || 0,
    voiceDay: db.voiceDay || 0,
    statDate: db.statDate || new Date().toISOString().slice(0, 10),
    cekilisler: cekilisObj
  });
  const file = new AttachmentBuilder(Buffer.from(payload, 'utf-8'), { name: YEDEK_DOSYA_ADI });
  const body = { content: '📦 BnMache Bulut Hafıza Yedeği (Otomatik)', files: [file], attachments: [] };
  const msgs = await ch.messages.fetch({ limit: 10 }).catch(() => null);
  const son = msgs && msgs.find(m => m.author.id === client.user.id && (m.attachments.some(a => a.name === YEDEK_DOSYA_ADI) || m.content.trim().startsWith('{')));
  if (son) {
    await son.edit(body).catch(async () => {
      await ch.send({ content: body.content, files: [file] }).catch(err => console.error('Hafiza kaydetme hatasi:', err.message));
    });
  } else {
    await ch.send({ content: body.content, files: [file] }).catch(err => console.error('Hafiza olusturma hatasi:', err.message));
  }
}

function saveCloudDB(client, db) {
  saveQueue = saveQueue.then(() => writeCloudDB(client, db)).catch(err => console.error('Hafiza kuyruk hatasi:', err.message));
  return saveQueue;
}

module.exports = { loadCloudDB, saveCloudDB };
