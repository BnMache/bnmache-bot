const { ChannelType, PermissionFlagsBits } = require('discord.js');

async function loadCloudDB(client, db) {
  for (const g of client.guilds.cache.values()) {
    let ch = g.channels.cache.find(c => c.name === 'bnmache-bot-hafiza' && c.type === ChannelType.GuildText);
    if (!ch) {
      ch = await g.channels.create({ name: 'bnmache-bot-hafiza', type: ChannelType.GuildText, permissionOverwrites: [{ id: g.id, deny: [PermissionFlagsBits.ViewChannel] }] }).catch(() => null);
    }
    if (!ch) continue;
    db.yedekKanal = ch.id;
    const msgs = await ch.messages.fetch({ limit: 5 }).catch(() => null);
    const son = msgs && msgs.find(m => m.author.id === client.user.id && m.content.startsWith('{'));
    if (son) {
      try {
        const v = JSON.parse(son.content);
        db.giris = v.giris || null; db.cikis = v.cikis || null; db.tik = v.tik || null;
        db.davetLog = v.davetLog || null; db.ticketLog = v.ticketLog || null; db.ticketSayac = v.ticketSayac || 0;
        db.otorol = v.otorol || null; if (v.oyun) db.oyun = v.oyun; if (v.sys) db.sys = v.sys;
        if (v.invStats) db.invStats = v.invStats; if (v.invitedBy) db.invitedBy = v.invitedBy;
        if (v.userInvites) db.userInvites = new Map(Object.entries(v.userInvites));
        if (v.cekilisler) {
          for (const [msgId, gw] of Object.entries(v.cekilisler)) {
            gw.set = new Set(gw.set || []); gw.isimler = new Map(Object.entries(gw.isimler || {})); db.gwMap.set(msgId, gw);
          }
        }
      } catch (e) {}
    }
  }
}

async function saveCloudDB(client, db) {
  if (!db.yedekKanal) return;
  const ch = client.channels.cache.get(db.yedekKanal); if (!ch) return;
  const cekilisObj = {};
  for (const [msgId, gw] of db.gwMap.entries()) {
    if (!gw.bitti) cekilisObj[msgId] = { ...gw, set: Array.from(gw.set), isimler: Object.fromEntries(gw.isimler) };
  }
  const payload = JSON.stringify({
    giris: db.giris, cikis: db.cikis, tik: db.tik, davetLog: db.davetLog, ticketLog: db.ticketLog,
    ticketSayac: db.ticketSayac || 0, otorol: db.otorol || null, oyun: db.oyun || null, sys: db.sys || null,
    invStats: db.invStats || {}, invitedBy: db.invitedBy || {},
    userInvites: Object.fromEntries(db.userInvites), cekilisler: cekilisObj
  });
  const msgs = await ch.messages.fetch({ limit: 5 }).catch(() => null);
  const son = msgs && msgs.find(m => m.author.id === client.user.id && m.content.startsWith('{'));
  if (son) await son.edit(payload).catch(() => {}); else await ch.send(payload).catch(() => {});
}

module.exports = { loadCloudDB, saveCloudDB };
