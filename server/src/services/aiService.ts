import https from 'https';

const AI_MODEL = process.env.AI_MODEL || 'gemini-3.6-flash';
console.log('AI MODEL:', AI_MODEL);

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export const callAI = async (
  messages: ChatMessage[]
): Promise<string> => {
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

  if (!GEMINI_API_KEY) {
    throw new Error('AI provider not configured. Set GEMINI_API_KEY.');
  }

  const systemInstruction = messages
    .filter((message) => message.role === 'system')
    .map((message) => message.content)
    .join('\n');

  const contents = messages
    .filter((message) => message.role !== 'system')
    .map((message) => ({
      role: message.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: message.content }],
    }));

  const body = JSON.stringify({
    ...(systemInstruction && {
      systemInstruction: {
        parts: [{ text: systemInstruction }],
      },
    }),
    contents,
    generationConfig: {
      temperature: 0.4,
      // Thinking models spend part of this budget on internal reasoning
      // tokens before the final answer, so give enough headroom to avoid
      // truncating the actual response.
      maxOutputTokens: 1024,
    },
  });

  return new Promise((resolve, reject) => {
    const request = https.request(
      {
        method: 'POST',
        hostname: 'generativelanguage.googleapis.com',
        path: `/v1beta/models/${AI_MODEL}:generateContent?key=${GEMINI_API_KEY}`,
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body),
        },
      },
      (response) => {
        let data = '';

        response.on('data', (chunk) => {
          data += chunk;
        });

        response.on('end', () => {
          try {
            const parsed = JSON.parse(data);

            if (parsed?.error) {
              return reject(
                new Error(
                  parsed.error.message ||
                    'Gemini API request failed'
                )
              );
            }

            const candidate = parsed?.candidates?.[0];
            const parts = candidate?.content?.parts ?? [];

            // Only keep the model's actual answer text. Thinking models can
            // return separate "thought" parts (internal reasoning/scratchpad)
            // in the same parts array — those must never be shown to the
            // user, so filter them out before joining.
            const answer = parts
              .filter((part: any) => !part.thought && typeof part.text === 'string')
              .map((part: any) => part.text)
              .join(' ')
              .trim();

            if (!answer) {
              return reject(
                new Error('Gemini returned an empty response.')
              );
            }

            if (candidate?.finishReason === 'MAX_TOKENS') {
              console.warn(
                'Gemini response was truncated due to maxOutputTokens limit.'
              );
            }

            resolve(answer);
          } catch (error) {
            reject(error);
          }
        });
      }
    );

    request.on('error', (error) => reject(error));

    request.write(body);
    request.end();
  });
};