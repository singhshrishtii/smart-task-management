import https from 'https';
import { URL } from 'url';

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const AI_MODEL = process.env.AI_MODEL || 'gpt-3.5-turbo';

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export const callAI = async (messages: ChatMessage[]): Promise<string> => {
  if (!OPENAI_API_KEY) {
    throw new Error('AI provider not configured. Set OPENAI_API_KEY.');
  }

  const url = new URL('https://api.openai.com/v1/chat/completions');
  const body = JSON.stringify({
    model: AI_MODEL,
    messages,
    temperature: 0.4,
    max_tokens: 300,
  });

  const options = {
    method: 'POST',
    hostname: url.hostname,
    path: url.pathname,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${OPENAI_API_KEY}`,
      'Content-Length': Buffer.byteLength(body),
    },
  };

  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          const answer = parsed?.choices?.[0]?.message?.content;

          if (!answer) {
            return reject(new Error('AI returned an empty response.'));
          }

          resolve(answer.trim());
        } catch (error) {
          reject(error);
        }
      });
    });

    req.on('error', (error) => reject(error));
    req.write(body);
    req.end();
  });
};
