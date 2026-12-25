const { EmbedBuilder } = require('discord.js');
const { sendVipWebhook, isVip } = require('./vip');

const SYSTEM_PROMPT = "Sen BnMache botunun akıllı, esprili, hazırcevap ve zeki yapay zeka asistanısın (!mache). Kuralların: 1) Gerçekçi Bilgi & Uydurma Yasağı: BnMache topluluğunun şu an resmi bir Minecraft sunucusu YOKTUR. Asla 'bizim Minecraft sunucumuz var' gibi uydurma bilgiler verme. Topluluğun sadece Discord sunucusu ve BnMache web sitesi (bnmachedc.netlify.app) vardır. 2) Komik ve Hazırcevap Üslup: Sıradan bir robot gibi değil; zeki, hafif iğneleyici ama çok samimi, esprili, güncel internet/oyun kültürüne hakim, ince mizah yapan bir kanka gibi konuş. 3) Kısa ve Akıcı Cevaplar: Uzun destanlar yazma, vurucu, komik ve 2-3 cümlelik akıcı mesajlarla yanıt ver.";

async function sendResponse(message, opt, db) {
  let vipSent = false;
  if (message.guild && isVip(message.guild.id, db)) {
    try {
      const res = await sendVipWebhook(message.channel, opt, db);
      if (res) vipSent = true;
    } catch (err) {
      console.error('AI Webhook Error:', err);
    }
  }
  if (!vipSent) {
    try {
      await message.reply(opt);
    } catch (err) {
      console.error('AI Reply Error:', err);
      await message.channel.send(opt).catch(() => {});
    }
  }
}

async function handleAiMessage(message, client, db) {
  if (message.author.bot) return false;
  const content = message.content.trim();
  const lowContent = content.toLowerCase();
  
  if (lowContent === '!mache' || lowContent.startsWith('!mache ')) {
    const prompt = content.slice(6).trim();
    
    if (!prompt) {
      const opt = { content: "👋 Efendim? Bana bir şey sormak için `!mache <sorun>` şeklinde yazabilirsin!", allowedMentions: { repliedUser: false } };
      await sendResponse(message, opt, db);
      return true;
    }

    if (!process.env.GEMINI_API_KEY) {
      const errOpt = { content: "Yapay zeka beynim (Gemini API Key) şu an aktif değil, sonra tekrar dene kanka!", allowedMentions: { repliedUser: false } };
      await sendResponse(message, errOpt, db);
      return true;
    }

    await message.channel.sendTyping().catch(() => {});

    try {
      const models = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];
      let data = null;
      let responseOk = false;
      let lastStatus = 500;
      let lastErrText = '';

      for (const model of models) {
        try {
          const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`;
          const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                { role: 'user', parts: [{ text: SYSTEM_PROMPT + '\n\nKullanıcı Sorusu: ' + prompt }] }
              ] 
            })
          });
          lastStatus = response.status;
          if (response.ok) {
            data = await response.json();
            responseOk = true;
            break;
          } else {
            lastErrText = await response.text();
          }
        } catch (err) {
          lastErrText = err.message;
        }
      }
      
      if (!responseOk) {
        console.error('Gemini API HTTP Error:', lastStatus, lastErrText);
        const failOpt = { content: `Gemini API Hata Kodu [${lastStatus}]: ${lastErrText.slice(0, 100)}`, allowedMentions: { repliedUser: false } };
        await sendResponse(message, failOpt, db);
        return true;
      }

      const replyText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "Hmm, şu an kafam biraz karıştı, sonra tekrar sor kanka!";

      const replyOpt = { content: replyText, allowedMentions: { repliedUser: false } };
      await sendResponse(message, replyOpt, db);
      return true;
    } catch (error) {
      console.error('AI Error Exception:', error);
      const catchOpt = { content: `Sunucu iletişim hatası: ${error.message}`, allowedMentions: { repliedUser: false } };
      await sendResponse(message, catchOpt, db);
      return true;
    }
  }
  return false;
}

module.exports = handleAiMessage;