import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './index.css';

// Find <div id="root"> in index.html and render our App component inside it
createRoot(document.getElementById('root')).render(
  // StrictMode adds extra checks during development to catch common mistakes
  <StrictMode>
    <App />
  </StrictMode>,
);
