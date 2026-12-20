const { EmbedBuilder } = require('discord.js');
const { saveCloudDB } = require('./hafiza');
const LT = String.fromCharCode(60);

async function addXP(m, db) {
  if (!db.xp) db.xp = new Map();
  const cur = db.xp.get(m.author.id) || { xp: 0, lvl: 1 };
  cur.xp += Math.floor(Math.random() * 11) + 10;
  const gerek = cur.lvl * 100;
  if (cur.xp >= gerek) {
    cur.xp -= gerek;
    cur.lvl += 1;
    m.channel.send({ content: '🎉 Tebrikler ' + LT + '@' + m.author.id + '>! **Seviye ' + cur.lvl + '** oldun!', allowedMentions: { users: [] } }).catch(() => {});
    if (db.lvlRoles && db.lvlRoles[cur.lvl] && m.member) {
      m.member.roles.add(db.lvlRoles[cur.lvl]).catch(() => {});
    }
  }
  db.xp.set(m.author.id, cur);
  if (cur.xp % 40 < 15) saveCloudDB(m.client, db);
}

async function handleInviteReward(member, inviter, cnt, db) {
  if (db.invReward && cnt >= db.invReward.sayi) {
    const invMem = await member.guild.members.fetch(inviter.id).catch(() => null);
    if (invMem && db.invReward.rol) invMem.roles.add(db.invReward.rol).catch(() => {});
    const dCh = db.davetLog && member.guild.channels.cache.get(db.davetLog);
    if (dCh && cnt === db.invReward.sayi) {
      dCh.send('🏆 Tebrikler ' + LT + '@' + inviter.id + '>! **' + cnt + ' davete** ulaştın ve ödül rolünü kazandın!').catch(() => {});
    }
  }
}

function showLeaderboard(i, db, tip) {
  const arr = tip === 'davet'
    ? Array.from(db.userInvites.entries()).sort((a, b) => b[1] - a[1]).slice(0, 10)
    : Array.from((db.xp || new Map()).entries()).sort((a, b) => (b[1].lvl * 1000 + b[1].xp) - (a[1].lvl * 1000 + a[1].xp)).slice(0, 10);
  const liste = arr.map(([id, val], idx) => '**' + (idx + 1) + '.** ' + LT + '@' + id + '> — ' + (tip === 'davet' ? '**' + val + '** Davet' : '**Seviye ' + val.lvl + '** (' + val.xp + ' XP)')).join('\n') || 'Henüz kayıt yok.';
  const emb = new EmbedBuilder().setColor('#fbbf24').setTitle(tip === 'davet' ? '🏆 Davet Liderlik Tablosu' : '⭐ Seviye (XP) Liderlik Tablosu').setDescription(liste).setTimestamp();
  return i.reply({ embeds: [emb], allowedMentions: { users: [] } });
}

module.exports = { addXP, handleInviteReward, showLeaderboard };
