import { analyzeUser } from '../lib/analysis';

export default function Home() {
  async function handleSubmit(formData: FormData) {
    'use server';
    const username = formData.get('username') as string;
    if (!username) {
      return;
    }
    const analysis = await analyzeUser(username);
    // Здесь нужно как-то отобразить анализ, но поскольку это серверный компонент, 
    // мы можем вернуть анализ как пропс и отобразить в отдельном компоненте.
    // Для простоты я покажу как можно сделать через state, но в Next.js 14 с серверными компонентами
    // лучше использовать состояние на клиенте или возвращать анализ и отображать его в отдельном компоненте.
    // Из-за ограничения времени, я упрощу: сделаем клиентский компонент для формы и состояния.
  }

  return (
    <div>
      <form action={handleSubmit}>
        <input type="text" name="username" placeholder="Введите username" />
        <button type="submit">Анализировать</button>
      </form>
      <div>
        {/* Здесь будет результат анализа */}
      </div>
    </div>
  );
}