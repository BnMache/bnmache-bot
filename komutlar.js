const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const T = [ChannelType.GuildText, ChannelType.GuildAnnouncement];
const cmd = (n, d) => new SlashCommandBuilder().setName(n).setDescription(d);
const adm = (n, d) => cmd(n, d).setDefaultMemberPermissions(PermissionFlagsBits.Administrator);
const mod = (n, d, p = PermissionFlagsBits.ManageMessages) => cmd(n, d).setDefaultMemberPermissions(p);

module.exports = [
  cmd('yardım', 'Komutları gösterir'),
  cmd('sunucuistatistik', 'Detaylı sunucu bilgileri'),
  cmd('davet', 'Detaylı davet istatistiklerini gösterir').addUserOption(o => o.setName('kullanici').setDescription('Üye')),
  adm('davetekle', 'Kullanıcıya davet ekler veya çıkarır').addUserOption(o => o.setName('kullanici').setDescription('Üye').setRequired(true)).addIntegerOption(o => o.setName('miktar').setDescription('Miktar (Örn: 5 veya -2)').setRequired(true)),
  adm('davetsıfırla', 'Kullanıcının davet sayısını sıfırlar').addUserOption(o => o.setName('kullanici').setDescription('Üye').setRequired(true)),
  adm('log-ayarla', 'Ticket, Davet veya Seviye log kanalını ayarlar').addStringOption(o => o.setName('kategori').setDescription('Log kategorisi').setRequired(true).addChoices({ name: 'Ticket Log', value: 'ticket' }, { name: 'Davet Log', value: 'davet' }, { name: 'Seviye Log', value: 'seviye' })).addChannelOption(o => o.setName('kanal').setDescription('Log kanalı').addChannelTypes(...T).setRequired(true)),
  adm('log-kapat', 'Seçilen log kategorisini kapatır').addStringOption(o => o.setName('kategori').setDescription('Log kategorisi').setRequired(true).addChoices({ name: 'Ticket Log', value: 'ticket' }, { name: 'Davet Log', value: 'davet' }, { name: 'Seviye Log', value: 'seviye' })),
  adm('gamble-duyuru-ayarla', '15 dk Gamble duyurusu açar').addChannelOption(o => o.setName('kanal').setDescription('Kanal').addChannelTypes(...T).setRequired(true)),
  adm('gamble-duyuru-kapat', 'Gamble duyurusunu kapatır'),
  cmd('radyo', 'Ses kanalında 7/24 radyo açar').addStringOption(o => o.setName('istasyon').setDescription('Tür').setRequired(true).addChoices({ name: 'Lo-Fi Chill', value: 'lofi' }, { name: 'Gaming', value: 'oyun' }, { name: 'Hit Pop', value: 'pop' }, { name: 'Türkçe Slow', value: 'turkce' })),
  cmd('radyo-dur', 'Radyoyu durdurur'),
  adm('gorsel-kanal-ayarla', 'Görsel kanalını ayarlar').addChannelOption(o => o.setName('kanal').setDescription('Kanal').addChannelTypes(...T).setRequired(true)),
  adm('ozel-oda-ayarla', 'Özel ses odası kanalını ayarlar').addChannelOption(o => o.setName('kanal').setDescription('Ses kanalı').addChannelTypes(ChannelType.GuildVoice).setRequired(true)),
  adm('koruma-ayarla', 'Sohbet korumasını açar/kapatır').addStringOption(o => o.setName('durum').setDescription('Durum').setRequired(true).addChoices({ name: 'Aç', value: 'ac' }, { name: 'Kapat', value: 'kapat' })),
  adm('bom-kanal-ayarla', 'BOM kanalını ayarlar').addChannelOption(o => o.setName('kanal').setDescription('Kanal').addChannelTypes(...T).setRequired(true)),
  adm('kelime-kanal-ayarla', 'Kelime kanalını ayarlar').addChannelOption(o => o.setName('kanal').setDescription('Kanal').addChannelTypes(...T).setRequired(true)),
  adm('sayma-kanal-ayarla', 'Sayı sayma kanalını ayarlar').addChannelOption(o => o.setName('kanal').setDescription('Kanal').addChannelTypes(...T).setRequired(true)),
  cmd('trivia', 'Bilgi yarışması sorusu sorar'),
  cmd('yazı-tura', 'Yazı tura atar'),
  cmd('8top', 'Sihirli 8-Top sorusu sorar').addStringOption(o => o.setName('soru').setDescription('Soru').setRequired(true)),
  adm('otorol-ayarla', 'Otomatik rol ayarlar').addRoleOption(o => o.setName('rol').setDescription('Rol').setRequired(true)),
  adm('otorol-kapat', 'Otomatik rolü kapatır'),
  adm('giriscikisayarla', 'Giriş çıkış kanallarını ayarlar').addChannelOption(o => o.setName('giris').setDescription('Giriş').addChannelTypes(...T).setRequired(true)).addChannelOption(o => o.setName('cikis').setDescription('Çıkış').addChannelTypes(...T).setRequired(true)),
  adm('tikcarpi', 'Oylama kanalını ayarlar').addChannelOption(o => o.setName('kanal').setDescription('Kanal').addChannelTypes(...T).setRequired(true)),
  mod('çekiliş', 'Çekiliş başlatır', PermissionFlagsBits.ManageEvents).addStringOption(o => o.setName('odul').setDescription('Ödül').setRequired(true)).addIntegerOption(o => o.setName('kazanan').setDescription('Kazanan').setRequired(true)).addStringOption(o => o.setName('sure').setDescription('Süre').setRequired(true)).addRoleOption(o => o.setName('sans-rol-1').setDescription('2x Rol')).addRoleOption(o => o.setName('sans-rol-2').setDescription('3x Rol')).addRoleOption(o => o.setName('gerekli-rol').setDescription('Zorunlu Rol')).addIntegerOption(o => o.setName('gerekli-davet').setDescription('Min Davet')),
  mod('reroll', 'Yeniden kazanan seçer', PermissionFlagsBits.ManageEvents),
  mod('drop', 'Hızlı ödül başlatır', PermissionFlagsBits.ManageEvents).addStringOption(o => o.setName('odul').setDescription('Ödül').setRequired(true)),
  cmd('çark', 'Çark çevirir').addStringOption(o => o.setName('secenekler').setDescription('Virgülle ayır').setRequired(true)),
  adm('ticket', 'Ticket paneli kurar'),
  cmd('ticket-ekle', 'Ticketa üye ekler').addUserOption(o => o.setName('kullanici').setDescription('Üye').setRequired(true)),
  cmd('ticket-çıkar', 'Tickettan üye çıkarır').addUserOption(o => o.setName('kullanici').setDescription('Üye').setRequired(true)),
  mod('temizle', 'Mesaj siler').addIntegerOption(o => o.setName('sayi').setDescription('Sayı').setRequired(true)),
  mod('kilit', 'Kanalı kilitler', PermissionFlagsBits.ManageChannels),
  mod('kilit-aç', 'Kilidi açar', PermissionFlagsBits.ManageChannels),
  mod('yasakla', 'Üyeyi banlar', PermissionFlagsBits.BanMembers).addUserOption(o => o.setName('kullanici').setDescription('Üye').setRequired(true))
];
