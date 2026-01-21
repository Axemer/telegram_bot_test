import { Telegraf, Context } from 'telegraf';
import { Pool } from 'pg';
import Redis from 'redis';
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  host: process.env.POSTGRES_HOST,
  port: parseInt(process.env.POSTGRES_PORT || '5432'),
  user: process.env.POSTGRES_USER,
  password: process.env.POSTGRES_PASSWORD,
  database: process.env.POSTGRES_DB,
});

const redisClient = Redis.createClient({
  url: `redis://${process.env.REDIS_HOST}:${process.env.REDIS_PORT}`
});

redisClient.connect().catch(console.error);

const bot = new Telegraf(process.env.BOT_TOKEN!);

// Инициализация моделей
import { UserModel } from './models/User';
import { MessageModel } from './models/Message';

const userModel = new UserModel(pool);
const messageModel = new MessageModel(pool);

// Обработка текстовых сообщений
bot.on('text', async (ctx: Context) => {
  const message = ctx.message;
  if (!message) return;

  const chatId = message.chat.id;
  const userId = message.from.id;
  const username = message.from.username || null;
  const firstName = message.from.first_name;
  const lastName = message.from.last_name || null;
  const text = message.text;
  const timestamp = new Date(message.date * 1000);

  try {
    await userModel.ensureUser(userId, username, firstName, lastName);
    await messageModel.saveMessage(chatId, userId, text, timestamp);
  } catch (error) {
    console.error('Ошибка при сохранении сообщения:', error);
  }
});

// Команда /stats
bot.command('stats', async (ctx) => {
  import { CacheService } from './services/cache';

const cacheService = new CacheService();

// Внутри обработчика команды /stats
bot.command('stats', async (ctx) => {
  const chatId = ctx.chat.id;
  const keyboard = [
    [{ text: 'За все время', callback_data: `stats:all:${chatId}` }],
    [{ text: 'За месяц', callback_data: `stats:month:${chatId}` }],
    [{ text: 'За неделю', callback_data: `stats:week:${chatId}` }],
    [{ text: 'За сегодня', callback_data: `stats:today:${chatId}` }],
  ];
  await ctx.reply('Выберите период:', {
    reply_markup: {
      inline_keyboard: keyboard,
    },
  });
});

// Обработка нажатий на inline-кнопки
bot.on('callback_query', async (ctx) => {
  const data = (ctx.callbackQuery as any).data;
  if (!data.startsWith('stats:')) return;

  const [_, period, chatId] = data.split(':');
  let startDate: Date | undefined;
  const endDate = new Date();

  if (period === 'today') {
    startDate = new Date();
    startDate.setHours(0, 0, 0, 0);
  } else if (period === 'week') {
    startDate = new Date();
    startDate.setDate(startDate.getDate() - 7);
  } else if (period === 'month') {
    startDate = new Date();
    startDate.setMonth(startDate.getMonth() - 1);
  } else if (period === 'all') {
    startDate = undefined;
  }

  const cacheKey = `stats:${chatId}:${period}`;
  let stats = await cacheService.get(cacheKey);

  if (!stats) {
    const topUsers = await messageModel.getTopUsersByMessages(Number(chatId), 10, startDate, endDate);
    const totalMessages = await messageModel.getTotalMessages(Number(chatId), startDate, endDate);
    const uniqueUsers = await messageModel.getUniqueUsersCount(Number(chatId), startDate, endDate);

    stats = {
      topUsers,
      totalMessages,
      uniqueUsers,
    };

    await cacheService.set(cacheKey, stats);
  }

  let message = `Статистика чата за ${period === 'all' ? 'все время' : period}:\n\n`;
  stats.topUsers.forEach((user: any, index: number) => {
    const username = user.username || `${user.first_name} ${user.last_name || ''}`;
    message += `${index + 1}. ${username} - ${user.message_count} сообщений\n`;
  });

  message += `\nВсего: ${stats.totalMessages} сообщений от ${stats.uniqueUsers} пользователей`;

  await ctx.editMessageText(message, {
    reply_markup: {
      inline_keyboard: [
        [{ text: 'За сегодня', callback_data: `stats:today:${chatId}` }],
        [{ text: 'За неделю', callback_data: `stats:week:${chatId}` }],
        [{ text: 'За месяц', callback_data: `stats:month:${chatId}` }],
        [{ text: 'За всё время', callback_data: `stats:all:${chatId}` }],
      ],
    },
  });
});
});

// Команда /analyze
bot.command('analyze', async (ctx) => {
  bot.command('analyze', async (ctx) => {
  const message = ctx.message;
  if (!message) return;

  const chatId = message.chat.id;
  let userId: number | undefined;

  // Если команда используется в ответ на сообщение, то анализируем автора того сообщения
  if (message.reply_to_message) {
    userId = message.reply_to_message.from.id;
  } else {
    // Иначе пытаемся извлечь username из аргументов команды
    const args = message.text.split(' ');
    if (args.length > 1) {
      const username = args[1].replace('@', '');
      const user = await userModel.getUserByUsername(username);
      if (user) {
        userId = user.telegram_id;
      } else {
        return ctx.reply('Пользователь не найден.');
      }
    } else {
      return ctx.reply('Укажите username или используйте команду в ответ на сообщение.');
    }
  }
  // Комманда mood та самая фича от себя
  bot.command('mood', async (ctx) => {
  const chatId = ctx.chat.id;
  // Анализируем сообщения за последнюю неделю
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 7);
  const endDate = new Date();

  // Получаем сообщения за этот период
  const messagesResult = await pool.query(
    'SELECT text FROM messages WHERE chat_id = $1 AND timestamp BETWEEN $2 AND $3',
    [chatId, startDate, endDate]
  );

  const messages = messagesResult.rows.map(row => row.text);

  if (messages.length === 0) {
    return ctx.reply('Не найдено сообщений за указанный период.');
  }

  const geminiService = new GeminiService(process.env.GEMINI_API_KEY!);
  const prompt = `
    Проанализируйте тональность сообщений в чате за последнюю неделю.
    Сообщения:
    ${messages.join('\n')}

    Определите общее настроение чата (позитивное, нейтральное, негативное) и основные эмоции.
    Ответ дайте на русском языке.
  `;

  const moodAnalysis = await geminiService.analyzeMessages(messages); // Здесь лучше создать отдельный метод для анализа тональности, но для простоты используем тот же

  await ctx.reply(`Анализ настроения чата за последнюю неделю:\n\n${moodAnalysis}`);
});

  // Получаем последние 100 сообщений пользователя в этом чате
  const messages = await messageModel.getUserMessages(userId, chatId, 100);
  if (messages.length === 0) {
    return ctx.reply('Не найдено сообщений для анализа.');
  }

  // Отправляем сообщения на анализ
  const geminiService = new GeminiService(process.env.GEMINI_API_KEY!);
  const analysis = await geminiService.analyzeMessages(messages.map(m => m.text));

  // Форматируем ответ
  const user = await userModel.getUserByTelegramId(userId);
  const username = user.username || `${user.first_name} ${user.last_name || ''}`;

  const response = `Анализ пользователя ${username}\n\n${analysis}\n\nНа основе ${messages.length} сообщений.`;

  await ctx.reply(response);
});
});

bot.launch();

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));