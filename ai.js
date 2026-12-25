const { EmbedBuilder } = require('discord.js');
const { sendVipWebhook, isVip } = require('./vip');

const SYSTEM_PROMPT = "Sen BnMache botunun akıllı, esprili, hazırcevap ve zeki yapay zeka asistanısın (!mache). Kuralların: 1) Gerçekçi Bilgi & Uydurma Yasağı: BnMache topluluğunun şu an resmi bir Minecraft sunucusu YOKTUR. Asla 'bizim Minecraft sunucumuz var' gibi uydurma bilgiler verme. Topluluğun sadece Discord sunucusu ve BnMache web sitesi (bnmachedc.netlify.app) vardır. 2) Komik ve Hazırcevap Üslup: Sıradan bir robot gibi değil; zeki, hafif iğneleyici ama çok samimi, esprili, güncel internet/oyun kültürüne hakim, ince mizah yapan bir kanka gibi konuş. 3) Kısa ve Akıcı Cevaplar: Uzun destanlar yazma, vurucu, komik ve 2-3 cümlelik akıcı mesajlarla yanıt ver.";

async function handleAiMessage(message, client, db) {
  if (message.author.bot) return false;
  const content = message.content.trim();
  
  if (content.startsWith('!mache')) {
    const prompt = content.slice(6).trim();
    const opt = { content: "👑 Buyur, nasıl yardımcı olabilirim? Sorunu `!mache <soru>` şeklinde yazabilirsin!", allowedMentions: { repliedUser: false } };
    
    if (!prompt) {
      try {
        if (message.guild && isVip(message.guild.id, db)) {
          await sendVipWebhook(message.channel, opt, db);
        } else {
          await message.reply(opt);
        }
      } catch (err) {
        console.error('AI Empty Prompt Error:', err);
        await message.reply(opt).catch(() => {});
      }
      return true;
    }

    if (!process.env.GEMINI_API_KEY) {
      const errOpt = { content: "Yapay zeka beynim (Gemini API Key) şu an takılı değil, sonra tekrar dene!", allowedMentions: { repliedUser: false } };
      try {
        if (message.guild && isVip(message.guild.id, db)) {
          await sendVipWebhook(message.channel, errOpt, db);
        } else {
          await message.reply(errOpt);
        }
      } catch (err) {
        console.error('AI No Key Error:', err);
        await message.reply(errOpt).catch(() => {});
      }
      return true;
    }

    await message.channel.sendTyping().catch(() => {});

    try {
      const endpoint = ['https://generativelanguage', 'googleapis', 'com/v1beta/models/gemini-2.5-flash:generateContent?key='].join('.') + process.env.GEMINI_API_KEY;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            { role: 'user', parts: [{ text: SYSTEM_PROMPT + '\n\nKullanıcı Sorusu: ' + prompt }] }
          ]
        })
      });
      const data = await response.json();
      const replyText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "Hmm, şu an kafam biraz karıştı, sonra tekrar sor kanka!";

      const replyOpt = { content: replyText, allowedMentions: { repliedUser: false } };
      try {
        if (message.guild && isVip(message.guild.id, db)) {
          await sendVipWebhook(message.channel, replyOpt, db);
        } else {
          await message.reply(replyOpt);
        }
      } catch (webhookErr) {
        console.error('AI Webhook/Reply Error:', webhookErr);
        await message.reply(replyOpt).catch(() => {});
      }
      return true;
    } catch (error) {
      console.error('AI Error:', error);
      const catchOpt = { content: "Sunucularla iletişim kurarken bi tık patladık, sonra dene!", allowedMentions: { repliedUser: false } };
      try {
        if (message.guild && isVip(message.guild.id, db)) {
          await sendVipWebhook(message.channel, catchOpt, db);
        } else {
          await message.reply(catchOpt);
        }
      } catch (webhookErr) {
        console.error('AI Catch Webhook/Reply Error:', webhookErr);
        await message.reply(catchOpt).catch(() => {});
      }
      return true;
    }
  }
  return false;
}

module.exports = { handleAiMessage };