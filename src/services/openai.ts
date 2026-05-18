import axios from 'axios';

export const interpretText = async (text: string): Promise<string> => {
  if (!process.env.OPENAI_API_KEY) return text;

  const response = await axios.post(
    'https://api.openai.com/v1/chat/completions',
    {
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: 'Retorne apenas o texto limpo do usuário, sem explicações.',
        },
        {
          role: 'user',
          content: text,
        },
      ],
      max_tokens: 50,
    },
    {
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
    }
  );

  return response.data?.choices?.[0]?.message?.content?.trim() || text;
};
