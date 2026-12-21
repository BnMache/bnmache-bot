const { joinVoiceChannel, createAudioPlayer, createAudioResource, AudioPlayerStatus, NoSubscriberBehavior, getVoiceConnection, StreamType } = require('@discordjs/voice');
const ffmpegPath = require('ffmpeg-static');
if (ffmpegPath) process.env.FFMPEG_PATH = ffmpegPath;

const istasyonlar = {
  lofi: { ad: '🎧 Lo-Fi Chill Beats 7/24', url: ['https://streams', 'ilovemusic', 'de/iloveradio17', 'mp3'].join('.') },
  oyun: { ad: '🎮 Gaming & Bass 7/24', url: ['https://streams', 'ilovemusic', 'de/iloveradio2', 'mp3'].join('.') },
  pop: { ad: '🔥 Hit Pop & Enerji 7/24', url: ['https://streams', 'ilovemusic', 'de/iloveradio1', 'mp3'].join('.') },
  turkce: { ad: '🇹🇷 Türkçe Hit & Slow', url: ['https://playerservices', 'streamtheworld', 'com/api/livestream-redirect/JOY_TURK_AKUSTIK', 'mp3'].join('.') }
};

let aktifKanal = null;

function calistir(guild, channel, tur) {
  const secim = istasyonlar[tur] || istasyonlar.lofi;
  aktifKanal = channel.id;

  const conn = joinVoiceChannel({
    channelId: channel.id,
    guildId: guild.id,
    adapterCreator: guild.voiceAdapterCreator,
    selfDeaf: true
  });

  const player = createAudioPlayer({ behaviors: { noSubscriber: NoSubscriberBehavior.Play } });
  const baslatAkis = () => {
    const res = createAudioResource(secim.url, { inputType: StreamType.Arbitrary, inlineVolume: false });
    player.play(res);
  };

  baslatAkis();
  conn.subscribe(player);

  player.on(AudioPlayerStatus.Idle, () => {
    if (aktifKanal) baslatAkis();
  });
  player.on('error', err => {
    console.error('Radyo Hatası:', err.message);
    if (aktifKanal) setTimeout(baslatAkis, 3000);
  });

  return secim.ad;
}

async function handleRadyoCmd(i) {
  const c = i.commandName;
  if (c === 'radyo') {
    const sesCh = i.member?.voice?.channel;
    if (!sesCh) {
      await i.reply({ content: '❌ Önce bir **ses kanalına** katılmalısın!', ephemeral: true });
      return true;
    }
    const tur = i.options.getString('istasyon') || 'lofi';
    await i.deferReply();
    const ad = calistir(i.guild, sesCh, tur);
    await i.editReply('📻 **' + ad + '** yayını <#' + sesCh.id + '> kanalında **7/24** olarak başlatıldı!');
    return true;
  }
  if (c === 'radyo-dur') {
    aktifKanal = null;
    const conn = getVoiceConnection(i.guild.id);
    if (conn) conn.destroy();
    await i.reply('⏹️ Radyo yayını durduruldu ve bot ses kanalından ayrıldı.');
    return true;
  }
  return false;
}

module.exports = { handleRadyoCmd };
