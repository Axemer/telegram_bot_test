import { NextRequest, NextResponse } from 'next/server';
import { Pool } from 'pg';
import Redis from 'redis';
import { GeminiService } from '../../../services/gemini';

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

export async function POST(request: NextRequest) {
  const { username } = await request.json();

  // Получаем пользователя по username
  const userResult = await pool.query('SELECT * FROM users WHERE username = $1', [username]);
  if (userResult.rows.length === 0) {
    return NextResponse.json({ error: 'Пользователь не найден' }, { status: 404 });
  }

  const user = userResult.rows[0];

  // Получаем последние 100 сообщений пользователя (без привязки к чату, но можно добавить)
  const messagesResult = await pool.query(
    'SELECT text FROM messages WHERE user_id = $1 ORDER BY timestamp DESC LIMIT 100',
    [user.telegram_id]
  );

  const messages = messagesResult.rows.map(row => row.text);

  if (messages.length === 0) {
    return NextResponse.json({ error: 'Не найдено сообщений для анализа' }, { status: 400 });
  }

  const geminiService = new GeminiService(process.env.GEMINI_API_KEY!);
  const analysis = await geminiService.analyzeMessages(messages);

  return NextResponse.json({ analysis });
}