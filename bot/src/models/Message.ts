import { Pool } from 'pg';

export class MessageModel {
  constructor(private pool: Pool) {}

  async saveMessage(chatId: number, userId: number, text: string, timestamp: Date): Promise<void> {
    const query = `
      INSERT INTO messages (chat_id, user_id, text, timestamp)
      VALUES ($1, $2, $3, $4);
    `;
    await this.pool.query(query, [chatId, userId, text, timestamp]);
  }

  async getTopUsersByMessages(chatId: number, limit: number, startDate?: Date, endDate?: Date): Promise<any[]> {
    let query = `
      SELECT u.username, u.first_name, u.last_name, COUNT(m.id) as message_count
      FROM messages m
      JOIN users u ON m.user_id = u.telegram_id
      WHERE m.chat_id = $1
    `;
    const params: any[] = [chatId];

    if (startDate) {
      params.push(startDate);
      query += ` AND m.timestamp >= $${params.length}`;
    }
    if (endDate) {
      params.push(endDate);
      query += ` AND m.timestamp <= $${params.length}`;
    }

    query += `
      GROUP BY u.telegram_id, u.username, u.first_name, u.last_name
      ORDER BY message_count DESC
      LIMIT $${params.length + 1};
    `;
    params.push(limit);

    const result = await this.pool.query(query, params);
    return result.rows;
  }

  async getTotalMessages(chatId: number, startDate?: Date, endDate?: Date): Promise<number> {
    let query = 'SELECT COUNT(*) as total FROM messages WHERE chat_id = $1';
    const params: any[] = [chatId];

    if (startDate) {
      params.push(startDate);
      query += ` AND timestamp >= $${params.length}`;
    }
    if (endDate) {
      params.push(endDate);
      query += ` AND timestamp <= $${params.length}`;
    }

    const result = await this.pool.query(query, params);
    return parseInt(result.rows[0].total, 10);
  }

  async getUniqueUsersCount(chatId: number, startDate?: Date, endDate?: Date): Promise<number> {
    let query = 'SELECT COUNT(DISTINCT user_id) as unique_users FROM messages WHERE chat_id = $1';
    const params: any[] = [chatId];

    if (startDate) {
      params.push(startDate);
      query += ` AND timestamp >= $${params.length}`;
    }
    if (endDate) {
      params.push(endDate);
      query += ` AND timestamp <= $${params.length}`;
    }

    const result = await this.pool.query(query, params);
    return parseInt(result.rows[0].unique_users, 10);
  }

  async getUserMessages(userId: number, chatId: number, limit: number): Promise<any[]> {
    const query = `
      SELECT text, timestamp
      FROM messages
      WHERE user_id = $1 AND chat_id = $2
      ORDER BY timestamp DESC
      LIMIT $3;
    `;
    const result = await this.pool.query(query, [userId, chatId, limit]);
    return result.rows;
  }
}