import { GoogleGenerativeAI } from '@google/generative-ai';

export class GeminiService {
  private genAI: GoogleGenerativeAI;
  private model: any;

  constructor(apiKey: string) {
    this.genAI = new GoogleGenerativeAI(apiKey);
    this.model = this.genAI.getGenerativeModel({ model: 'gemini-pro' });
  }

  async analyzeMessages(messages: string[]): Promise<string> {
    const prompt = `
      Проанализируйте стиль общения пользователя на основе его сообщений в чате.
      Сообщения пользователя:
      ${messages.join('\n')}

      Проанализируйте и представьте в структурированном виде:
      1. Стиль общения (формальный/неформальный, дружелюбный/сдержанный и т.д.)
      2. Основные темы, которые поднимает пользователь
      3. Средняя длина сообщений
      4. Активность по времени суток (если есть временные метки)
      5. Тональность (позитивная/нейтральная/негативная)
      6. Частые слова или выражения
      7. Особенности (использование эмодзи, вопросы, и т.д.)

      Ответ дайте на русском языке.
    `;

    try {
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      return response.text();
    } catch (error) {
      console.error('Ошибка при анализе сообщений:', error);
      return 'Не удалось проанализировать сообщения.';
    }
  }
}