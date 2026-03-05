export default function Home() {
  return (
    <main style={{ padding: '2rem', fontFamily: 'system-ui' }}>
      <h1>SignLingo API</h1>
      <p>API server is running on port 3001</p>
      <h2>Available Endpoints:</h2>
      <ul>
        <li><strong>Auth:</strong> /api/auth/register, /api/auth/login, /api/auth/logout, /api/auth/refresh, /api/auth/me</li>
        <li><strong>Users:</strong> /api/users/[uid]/profile, /api/users/[uid]/stats, /api/users/[uid]/settings</li>
        <li><strong>Lessons:</strong> /api/lessons, /api/lessons/[id]</li>
        <li><strong>Progress:</strong> /api/progress, /api/progress/attempt, /api/progress/complete, /api/progress/weekly, /api/progress/achievements</li>
      </ul>
    </main>
  );
}
