const { joinVoiceChannel, createAudioPlayer, createAudioResource, AudioPlayerStatus, NoSubscriberBehavior, getVoiceConnection } = require('@discordjs/voice');

const istasyonlar = {
  lofi: { ad: '🎧 Lo-Fi Chill Beats 7/24', url: 'https://streamafrica.net' },
  oyun: { ad: '🎮 Gaming & Synthwave 7/24', url: 'https://nightride.fm' },
  pop: { ad: '🔥 Hit Pop & Enerji 7/24', url: 'https://reyfm.de' },
  turkce: { ad: '🇹🇷 Türkçe Slow & Akustik', url: 'https://turkfm.com.tr' }
};

let aktifKanal = null;
let aktifTur = null;

function calistir(guild, channel, tur) {
  const secim = istasyonlar[tur] || istasyonlar.lofi;
  aktifKanal = channel.id;
  aktifTur = tur;

  const conn = joinVoiceChannel({
    channelId: channel.id,
    guildId: guild.id,
    adapterCreator: guild.voiceAdapterCreator,
    selfDeaf: true
  });

  const player = createAudioPlayer({ behaviors: { noSubscriber: NoSubscriberBehavior.Play } });
  const baslatAkis = () => {
    const res = createAudioResource(secim.url, { inlineVolume: false });
    player.play(res);
  };

  baslatAkis();
  conn.subscribe(player);

  player.on(AudioPlayerStatus.Idle, () => {
    if (aktifKanal) baslatAkis();
  });
  player.on('error', () => {
    if (aktifKanal) setTimeout(baslatAkis, 3000);
  });

  return secim.ad;
}

async function handleRadyoCmd(i) {
  const c = i.commandName;
  if (c === 'radyo') {
    const sesCh = i.member?.voice?.channel;
    if (!sesCh) return i.reply({ content: '❌ Önce bir **ses kanalına** katılmalısın!', ephemeral: true }), true;
    const tur = i.options.getString('istasyon') || 'lofi';
    await i.deferReply();
    const ad = calistir(i.guild, sesCh, tur);
    await i.editReply('📻 **' + ad + '** yayını <#' + sesCh.id + '> kanalında **7/24** olarak başlatıldı!');
    return true;
  }
  if (c === 'radyo-dur') {
    aktifKanal = null;
    aktifTur = null;
    const conn = getVoiceConnection(i.guild.id);
    if (conn) conn.destroy();
    await i.reply('⏹️ Radyo yayını durduruldu ve bot ses kanalından ayrıldı.');
    return true;
  }
  return false;
}

module.exports = { handleRadyoCmd };
