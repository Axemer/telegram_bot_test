import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UserModel } from './User';

// Мокаем пул
const mockPool = {
  query: vi.fn(),
};

describe('UserModel', () => {
  let userModel: UserModel;

  beforeEach(() => {
    userModel = new UserModel(mockPool as any);
    vi.clearAllMocks();
  });

  it('should ensure user exists', async () => {
    mockPool.query.mockResolvedValueOnce({ rows: [] });
    await userModel.ensureUser(123, 'test', 'John', 'Doe');
    expect(mockPool.query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO users'),
      [123, 'test', 'John', 'Doe']
    );
  });

  it('should get all users', async () => {
    const mockUsers = [
      { telegram_id: 123, username: 'test' },
    ];
    mockPool.query.mockResolvedValueOnce({ rows: mockUsers });
    const users = await userModel.getAllUsers();
    expect(users).toEqual(mockUsers);
    expect(mockPool.query).toHaveBeenCalledWith('SELECT * FROM users ORDER BY username');
  });
});