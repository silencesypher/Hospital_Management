import HealthStatus from './components/HealthStatus.jsx';

// A component is a function that returns what should appear on screen (JSX)
export default function App() {
  return (
    // In JSX, the HTML "class" attribute is written "className"
    <main className="min-h-screen bg-slate-100 px-4 py-16">
      <div className="mx-auto max-w-md">
        <h1 className="mb-8 text-center text-2xl font-bold text-slate-800">
          Hospital Management System
        </h1>
        {/* Use a component like an HTML tag */}
        <HealthStatus />
      </div>
    </main>
  );
}
