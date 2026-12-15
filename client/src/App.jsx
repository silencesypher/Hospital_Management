import HealthStatus from './components/HealthStatus.jsx';

// A component is a function that returns what should appear on screen (JSX)
export default function App() {
  return (
    <main>
      <h1>Hospital Management System</h1>
      {/* Use a component like an HTML tag */}
      <HealthStatus />
    </main>
  );
}
