const fs = require('node:fs');

function envValue(key) {
  if (process.env[key]) return process.env[key];
  try {
    for (const line of fs.readFileSync('/run/telegram.env', 'utf8').split('\n')) {
      const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/.exec(line);
      if (match && match[1] === key) return match[2].trim().replace(/^"|"$/g, '').replace(/^'|'$/g, '');
    }
  } catch {}
  return '';
}

async function notifyTelegram(text) {
  if (process.env.TELEGRAM_DRY_RUN === '1' || process.env.NODE_ENV === 'test') return false;
  const token = envValue('TELEGRAM_BOT_TOKEN');
  const chat = envValue('TELEGRAM_CHAT_ID') || envValue('FIMI_OWNER_CHAT');
  if (!token || !chat) return false;
  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chat, text: String(text || '').slice(0, 4000), disable_web_page_preview: true }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) console.error('telegram', response.status);
    return response.ok;
  } catch (error) {
    console.error('telegram', error.message);
    return false;
  }
}

module.exports = { notifyTelegram };
