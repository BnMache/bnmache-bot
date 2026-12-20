
<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>BnMache — Oyun ve Sohbet Topluluğu</title>
<style>
:root{--bg:#060913;--card:#0c1324;--border:#1a2744;--accent:#38bdf8;--accent2:#818cf8;--kick:#53fc18;--gold:#fbbf24;--text:#f8fafc;--muted:#94a3b8}
*{margin:0;padding:0;box-sizing:border-box;font-family:system-ui,sans-serif;scroll-behavior:smooth}
body{background:var(--bg);color:var(--text);overflow-x:hidden}
nav{display:flex;justify-content:space-between;align-items:center;padding:18px 6%;background:rgba(6,9,19,.95);position:sticky;top:0;z-index:100;border-bottom:1px solid var(--border)}
.logo{display:flex;align-items:center;gap:10px;font-weight:900;font-size:1.3rem}
.logo-box{background:linear-gradient(135deg,var(--accent),var(--accent2));color:#000;padding:4px 10px;border-radius:8px}
.nav-links{display:flex;gap:18px;align-items:center}
.nav-links a{color:var(--muted);text-decoration:none;font-size:.88rem;font-weight:600}
.btn,.btn-kick,.btn-gold{padding:10px 18px;border-radius:10px;font-weight:800;text-decoration:none;display:inline-flex;align-items:center;gap:6px;cursor:pointer;border:none;color:#000!important}
.btn{background:linear-gradient(135deg,var(--accent),var(--accent2))}
.btn-kick{background:var(--kick)}
.btn-gold{background:var(--gold)}
.hero{padding:70px 6%;display:grid;grid-template-columns:1.2fr .8fr;gap:40px;align-items:center}
.tag{color:var(--accent);font-size:.75rem;font-weight:800;letter-spacing:2px;text-transform:uppercase;margin-bottom:12px;display:block}
.hero h1{font-size:3.5rem;font-weight:900;line-height:1.05;margin-bottom:18px}
.grad{background:linear-gradient(90deg,var(--accent),var(--accent2));-webkit-background-clip:text;-webkit-text-fill-color:transparent;display:block}
.hero p{color:var(--muted);max-width:500px;line-height:1.6;margin-bottom:28px}
.btns{display:flex;gap:12px;flex-wrap:wrap}
.hcard{background:linear-gradient(160deg,#0f1930,#080d1a);border:1px solid var(--border);border-radius:20px;padding:60px 30px;text-align:center;position:relative}
.hcard h2{font-size:2.4rem;font-weight:900;color:var(--accent)}
.badge{position:absolute;background:#091020;border:1px solid var(--border);padding:5px 12px;border-radius:20px;font-size:.7rem;font-weight:700;color:var(--accent)}
.tr{top:18px;right:18px}.bl{bottom:18px;left:18px;color:var(--kick)}
.marquee{background:#090f1f;border-block:1px solid var(--border);padding:14px 0;overflow:hidden;white-space:nowrap;font-size:.8rem;font-weight:700;letter-spacing:1.5px;color:var(--muted)}
.marquee span{margin:0 18px}
section{padding:65px 6%}
.shead{display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:32px}
.stitle{font-size:2.1rem;font-weight:900}
.snum{font-size:2.8rem;font-weight:900;color:rgba(56,189,248,.18)}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:28px}
.card{background:var(--card);border:1px solid var(--border);border-radius:16px;padding:32px}
.card h3{font-size:1.75rem;font-weight:900;margin-bottom:14px}
.dc{background:#18191c;border-radius:16px;overflow:hidden;border:1px solid #2b2d31}
.dch{background:#5865F2;padding:15px 20px;display:flex;justify-content:space-between;font-weight:700}
.dcb{padding:20px;color:#dbdee1;font-size:.9rem}
.chi{padding:10px 0;border-bottom:1px solid #2b2d31;display:flex;justify-content:space-between}
.scard{background:linear-gradient(90deg,#0c1529,#080e1c);border:1px solid var(--accent);border-radius:16px;padding:32px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:20px}
.ipbox{display:flex;align-items:center;gap:14px;background:#050811;padding:12px 18px;border-radius:12px;border:1px solid var(--border)}
.iptxt{font-family:monospace;font-size:1.15rem;color:var(--accent);font-weight:700}
footer{text-align:center;padding:35px 6%;border-top:1px solid var(--border);color:var(--muted);font-size:.85rem}
@media(max-width:850px){.hero,.grid{grid-template-columns:1fr}.hero h1{font-size:2.6rem}.nav-links{display:none}}
</style>
</head>
<body>

<nav>
  <div class="logo"><span class="logo-box">B</span> BnMache</div>
  <div class="nav-links">
    <a href="#discord">Discord</a>
    <a href="#games">Sunucular</a>
    <a href="#etkinlik">Çekiliş &amp; Ticket</a>
    <span id="bot-status" style="font-size:.78rem;font-weight:700;color:#fbbf24">● Bot Kontrol Ediliyor...</span>
    <a href="#" class="btn-kick link-kick">Kick ↗</a>
    <a href="#" class="btn link-dc">Discord ↗</a>
  </div>
</nav>

<div class="hero">
  <div>
    <span class="tag">★ OYUN, YAYIN &amp; SOHBET EKİBİ</span>
    <h1>BİRLİKTE OYNA,<span class="grad">EĞLENCEYİ KATLA.</span></h1>
    <p><strong>BnMache</strong>; canlı yayınlar, Minecraft maceraları, ödüllü çekilişler ve samimi sohbetlerin buluşma noktasıdır.</p>
    <div class="btns">
      <a href="#" class="btn link-dc">DİSCORD'A KATIL ↗</a>
      <a href="#" class="btn-kick link-kick">▶ KİCK YAYINI</a>
      <a href="#" class="btn-gold link-gw">🎉 ÇEKİLİŞE KATIL ↗</a>
    </div>
  </div>
  <div class="hcard">
    <span class="badge tr">● HER İNVİTE 7M</span>
    <h2>BnMache</h2>
    <p style="margin-top:8px;font-size:.85rem;color:var(--muted)">KICK &amp; DISCORD</p>
    <span class="badge bl">https://kick.com</span>
  </div>
</div>

<div class="marquee">
  <span>BNMACHE EKİBİ</span><span style="color:var(--accent)">◆</span>
  <span>HER İNVİTE 7M ÖDÜL</span><span style="color:var(--gold)">◆</span>
  <span>CHICKENSMP</span><span style="color:var(--accent)">◆</span>
  <span>https://chickennw.com</span><span style="color:var(--accent)">◆</span>
  <span>7/24 AKTİF ÖZEL BOT</span>
</div>

<section id="discord">
  <div class="shead">
    <div><span class="tag">01 / DİSCORD</span><h2 class="stitle">Ekibimizle tanış.</h2></div>
    <div class="snum">01</div>
  </div>
  <div class="grid">
    <div class="card">
      <span class="tag">RESMİ DİSCORD ADRESİMİZ</span>
      <h3>Sohbet burada,<br><span style="color:var(--accent)">seni bekliyoruz.</span></h3>
      <p style="color:var(--muted);margin-bottom:22px">Yeni insanlarla tanışmak, klan kurmak ve canlı yayınlara eşlik etmek için tek tıkla sunucumuza gel.</p>
      <a href="#" class="btn link-dc">DİSCORD DAVETİNİ AÇ ↗</a>
    </div>
    <div class="dc">
      <div class="dch"><span>Discord — BnMache</span><span style="font-size:.8rem">7/24 Aktif</span></div>
      <div class="dcb">
        <div class="chi"><span># 「💬」𝑆𝑜ℎ𝑏𝑒𝑡</span><span style="color:var(--accent)">● Aktif</span></div>
        <div class="chi"><span># 「⚔️」𝑇𝑎𝑘ı𝑚-𝐴𝑟𝑎𝑚𝑎</span><span style="color:var(--accent)">● Aktif</span></div>
        <div class="chi"><span># 「🎉」ç𝑒𝑘𝑖𝑙𝑖ş &amp; 𝐷𝑟𝑜𝑝</span><span style="color:var(--gold)">● Ödüllü</span></div>
        <div class="chi"><span># 「🎫」𝑇𝑖𝑐𝑘𝑒𝑡-𝐷𝑒𝑠𝑡𝑒𝑘</span><span>7/24 Yardım</span></div>
        <div class="chi" style="border:none"><span>🔊 「🔊」𝑆𝑒𝑠 𝐾𝑎𝑛𝑎𝑙ı 1 - 5</span><span>Sesli Odalar</span></div>
      </div>
    </div>
  </div>
</section>

<section id="games">
  <div class="shead">
    <div><span class="tag">02 / SUNUCULAR</span><h2 class="stitle">Aktif oynadığımız sunucu.</h2></div>
    <div class="snum">02</div>
  </div>
  <div class="scard">
    <div>
      <span class="tag" style="margin-bottom:4px">● ŞU AN AKTİF</span>
      <h3 style="font-size:1.8rem;font-weight:900;margin-bottom:6px">ChickenSMP</h3>
      <p style="color:var(--muted);font-size:.9rem">Aşağıdaki sunucu adresini kopyalayarak Minecraft'tan doğrudan giriş yapabilirsin.</p>
    </div>
    <div class="ipbox">
      <span class="iptxt" id="iptext"></span>
      <button class="btn" id="cbtn" onclick="copyIP()">IP Kopyala</button>
    </div>
  </div>
</section>

<section id="etkinlik">
  <div class="shead">
    <div><span class="tag">03 / ÇEKİLİŞ &amp; DESTEK</span><h2 class="stitle">Çekilişler ve Ticket Sistemi.</h2></div>
    <div class="snum">03</div>
  </div>
  <div class="grid">
    <div class="card">
      <span class="tag" style="color:var(--gold)">🎉 DİSCORD BOT ÇEKİLİŞLERİ</span>
      <h3>Ödüllü Çekilişlere Katıl!</h3>
      <p style="color:var(--muted);margin-bottom:22px">Özel BnMache Discord botumuzla düzenlenen oyun parası, VIP ve davet etkinliklerine katılmak için çekiliş kanalımıza geçebilirsin.</p>
      <a href="#" class="btn-gold link-gw">🎉 ÇEKİLİŞ KANALINA GİT ↗</a>
    </div>
    <div class="card">
      <span class="tag">🎫 DİSCORD TICKET DESTEK</span>
      <h3>Ticket Açmak İçin Discord Gerekir</h3>
      <p style="color:var(--muted);margin-bottom:22px">Öneri, şikayet, ortaklık veya ödül teslimatı için Discord sunucumuzdaki Ticket panelinden destek talebi oluşturabilirsin.</p>
      <a href="#" class="btn link-tk">🎫 TICKET KANALINA GİT ↗</a>
    </div>
  </div>
</section>

<footer>© 2026 BnMache Topluluğu</footer>

<script>
const h = 'https://';
const dc = h + 'discord.gg/' + 'a6BVwJRbS';
const kk = h + 'https://kick.com' + 'bnmache';
const gw = h + 'discord.gg/' + 'hgUwREreR';
const tk = h + 'discord.gg/' + 'E8VC3mcm9';
const botUrl = h + 'bnmache-bot' + '.onrender.com';
const ip = 'oyna.' + 'chickennw.com';
document.querySelectorAll('.link-dc').forEach(a => { a.href = dc; a.target = '_blank'; });
document.querySelectorAll('.link-kick').forEach(a => { a.href = kk; a.target = '_blank'; });
document.querySelectorAll('.link-gw').forEach(a => { a.href = gw; a.target = '_blank'; });
document.querySelectorAll('.link-tk').forEach(a => { a.href = tk; a.target = '_blank'; });
document.getElementById('iptext').textContent = ip;
function copyIP() {
  navigator.clipboard.writeText(ip);
  const b = document.getElementById('cbtn');
  b.textContent = 'Kopyalandı! ✓';
  setTimeout(() => { b.textContent = 'IP Kopyala'; }, 2000);
}
fetch(botUrl, { mode: 'no-cors' }).then(() => {
  const st = document.getElementById('bot-status');
  st.textContent = '● Bot 7/24 Aktif';
  st.style.color = '#53fc18';
}).catch(() => {});
</script>
</body>
</html>
