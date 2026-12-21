const { saveCloudDB } = require('./hafiza');

async function applyOtorol(member, db) {
  if (!db.otorol) return;
  await member.roles.add(db.otorol).catch(err => console.error('Otorol verilemedi:', err));
}

async function handleOtorolCmd(i, db) {
  if (i.commandName === 'otorol-ayarla') {
    const rol = i.options.getRole('rol');
    db.otorol = rol.id;
    await saveCloudDB(i.client, db);
    return i.reply('✅ Otorol kalıcı olarak ayarlandı! Yeni gelen herkese **' + rol.name + '** rolü verilecek.');
  }
  if (i.commandName === 'otorol-kapat') {
    db.otorol = null;
    await saveCloudDB(i.client, db);
    return i.reply('🛑 Otorol sistemi kapatıldı.');
  }
}

module.exports = { applyOtorol, handleOtorolCmd };
