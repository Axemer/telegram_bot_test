import { Pool } from 'pg';

export class UserModel {
  constructor(private pool: Pool) {}

  async ensureUser(telegramId: number, username: string | null, firstName: string, lastName: string | null): Promise<void> {
    const query = `
      INSERT INTO users (telegram_id, username, first_name, last_name)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (telegram_id) DO UPDATE
      SET username = EXCLUDED.username,
          first_name = EXCLUDED.first_name,
          last_name = EXCLUDED.last_name;
    `;
    await this.pool.query(query, [telegramId, username, firstName, lastName]);
  }

  async getAllUsers(): Promise<any[]> {
    const result = await this.pool.query('SELECT * FROM users ORDER BY username');
    return result.rows;
  }

  async getUserByTelegramId(telegramId: number): Promise<any> {
    const result = await this.pool.query('SELECT * FROM users WHERE telegram_id = $1', [telegramId]);
    return result.rows[0];
  }

  async getUserByUsername(username: string): Promise<any> {
    const result = await this.pool.query('SELECT * FROM users WHERE username = $1', [username]);
    return result.rows[0];
  }
}