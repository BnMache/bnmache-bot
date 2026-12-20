const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = [
  new SlashCommandBuilder().setName('yardım').setDescription('Komutları gösterir'),
  new SlashCommandBuilder().setName('sunucuistatistik').setDescription('Detaylı sunucu bilgileri'),
  new SlashCommandBuilder().setName('seviye').setDescription('Seviye ve XP bilgini gösterir').addUserOption(o => o.setName('kullanici').setDescription('Üye')),
  new SlashCommandBuilder().setName('liderlik').setDescription('En yüksek seviyeli ilk 10 üyeyi gösterir'),
  new SlashCommandBuilder().setName('davet').setDescription('Davet sayın ve linkler').addUserOption(o => o.setName('kullanici').setDescription('Üye')),
  new SlashCommandBuilder().setName('davet-liderlik').setDescription('En çok davet yapan ilk 10 üyeyi gösterir'),
  new SlashCommandBuilder().setName('otorol-ayarla').setDescription('Yeni gelenlere otomatik rol verir').addRoleOption(o => o.setName('rol').setDescription('Verilecek rol').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('davet-odul-ayarla').setDescription('Belirli davete ulaşana otomatik rol verir').addIntegerOption(o => o.setName('davet-sayisi').setDescription('Kaç davette verilsin?').setRequired(true)).addRoleOption(o => o.setName('rol').setDescription('Ödül rolü').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('seviye-rol-ayarla').setDescription('Belirli seviyeye ulaşana otomatik rol verir').addIntegerOption(o => o.setName('seviye').setDescription('Kaçıncı seviyede verilsin?').setRequired(true)).addRoleOption(o => o.setName('rol').setDescription('Ödül rolü').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('davet-log-ayarla').setDescription('Davet log kanalı').addChannelOption(o => o.setName('kanal').setDescription('Kanal').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('ticket-log-ayarla').setDescription('Ticket log kanalı').addChannelOption(o => o.setName('kanal').setDescription('Kanal').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('giriscikisayarla').setDescription('Giriş ve çıkış kanallarını ayarlar').addChannelOption(o => o.setName('giris').setDescription('Giriş kanalı').setRequired(true)).addChannelOption(o => o.setName('cikis').setDescription('Çıkış kanalı').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('tikcarpi').setDescription('Oylama kanalı').addChannelOption(o => o.setName('kanal').setDescription('Kanal').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('çekiliş').setDescription('Şans rollü ve çoklu kazananlı çekiliş başlatır').addStringOption(o => o.setName('odul').setDescription('Ödül').setRequired(true)).addIntegerOption(o => o.setName('kazanan').setDescription('Kazanan kişi sayısı').setRequired(true)).addIntegerOption(o => o.setName('dakika').setDescription('Süre (dakika)').setRequired(true)).addRoleOption(o => o.setName('sans-rol-1').setDescription('2x Şans Rolü')).addRoleOption(o => o.setName('sans-rol-2').setDescription('3x Şans Rolü')).addRoleOption(o => o.setName('gerekli-rol').setDescription('Zorunlu Rol')).addIntegerOption(o => o.setName('gerekli-davet').setDescription('Min Davet')).setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents),
  new SlashCommandBuilder().setName('reroll').setDescription('Yeniden kazanan seçer').setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents),
  new SlashCommandBuilder().setName('drop').setDescription('Hızlı ödül başlatır').addStringOption(o => o.setName('odul').setDescription('Ödül').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents),
  new SlashCommandBuilder().setName('çark').setDescription('Çark çevirir').addStringOption(o => o.setName('secenekler').setDescription('Virgülle ayır').setRequired(true)),
  new SlashCommandBuilder().setName('ticket').setDescription('Ticket paneli kurar').setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('ticket-ekle').setDescription('Ticketa üye ekler').addUserOption(o => o.setName('kullanici').setDescription('Üye').setRequired(true)),
  new SlashCommandBuilder().setName('ticket-çıkar').setDescription('Tickettan üye çıkarır').addUserOption(o => o.setName('kullanici').setDescription('Üye').setRequired(true)),
  new SlashCommandBuilder().setName('kick-yayin').setDescription('Kick yayın duyurusu').addStringOption(o => o.setName('baslik').setDescription('Başlık').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
  new SlashCommandBuilder().setName('temizle').setDescription('Mesaj siler').addIntegerOption(o => o.setName('sayi').setDescription('Sayı').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
  new SlashCommandBuilder().setName('kilit').setDescription('Kanalı kilitler').setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  new SlashCommandBuilder().setName('kilit-aç').setDescription('Kilidi açar').setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  new SlashCommandBuilder().setName('yasakla').setDescription('Üyeyi banlar').addUserOption(o => o.setName('kullanici').setDescription('Üye').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
];
