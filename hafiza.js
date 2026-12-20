const { ChannelType, PermissionFlagsBits } = require('discord.js');

async function loadCloudDB(client, db) {
  for (const g of client.guilds.cache.values()) {
    let ch = g.channels.cache.find(c => c.name === 'bnmache-bot-hafiza' && c.type === ChannelType.GuildText);
    if (!ch) {
      ch = await g.channels.create({
        name: 'bnmache-bot-hafiza',
        type: ChannelType.GuildText,
        permissionOverwrites: [{ id: g.id, deny: [PermissionFlagsBits.ViewChannel] }]
      }).catch(() => null);
    }
    if (!ch) continue;
    db.yedekKanal = ch.id;
    const msgs = await ch.messages.fetch({ limit: 5 }).catch(() => null);
    const son = msgs && msgs.find(m => m.author.id === client.user.id && m.content.startsWith('{'));
    if (son) {
      try {
        const veri = JSON.parse(son.content);
        db.giris = veri.giris || null;
        db.cikis = veri.cikis || null;
        db.tik = veri.tik || null;
        db.davetLog = veri.davetLog || null;
        db.ticketLog = veri.ticketLog || null;
        db.ticketSayac = veri.ticketSayac || 0;
        if (veri.userInvites) db.userInvites = new Map(Object.entries(veri.userInvites));
        if (veri.cekilisler) {
          for (const [msgId, gw] of Object.entries(veri.cekilisler)) {
            gw.set = new Set(gw.set || []);
            gw.isimler = new Map(Object.entries(gw.isimler || {}));
            db.gwMap.set(msgId, gw);
          }
        }
      } catch (e) {}
    }
  }
}

async function saveCloudDB(client, db) {
  if (!db.yedekKanal) return;
  const ch = client.channels.cache.get(db.yedekKanal);
  if (!ch) return;
  const cekilisObj = {};
  for (const [msgId, gw] of db.gwMap.entries()) {
    if (!gw.bitti) {
      cekilisObj[msgId] = { ...gw, set: Array.from(gw.set), isimler: Object.fromEntries(gw.isimler) };
    }
  }
  const payload = JSON.stringify({
    giris: db.giris, cikis: db.cikis, tik: db.tik,
    davetLog: db.davetLog, ticketLog: db.ticketLog,
    ticketSayac: db.ticketSayac || 0,
    userInvites: Object.fromEntries(db.userInvites),
    cekilisler: cekilisObj
  });
  const msgs = await ch.messages.fetch({ limit: 5 }).catch(() => null);
  const son = msgs && msgs.find(m => m.author.id === client.user.id && m.content.startsWith('{'));
  if (son) await son.edit(payload).catch(() => {});
  else await ch.send(payload).catch(() => {});
}

module.exports = { loadCloudDB, saveCloudDB };
