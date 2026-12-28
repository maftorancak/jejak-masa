import { soundEngine } from './utils/soundEngine.ts';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { App } from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Bunyi di setiap ketukan tombol.
document.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest('button')) soundEngine.play('tap');
}, true);
