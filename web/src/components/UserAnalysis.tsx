'use client';

import { useState } from 'react';

export default function UserAnalysis() {
  const [username, setUsername] = useState('');
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await fetch('/api/analyze', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ username }),
    });
    const data = await res.json();
    setAnalysis(data.analysis);
    setLoading(false);
  };

  return (
    <div>
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Введите username"
        />
        <button type="submit" disabled={loading}>
          {loading ? 'Анализ...' : 'Анализировать'}
        </button>
      </form>
      {analysis && (
        <div>
          <h2>Результат анализа:</h2>
          <pre>{analysis}</pre>
        </div>
      )}
    </div>
  );
}