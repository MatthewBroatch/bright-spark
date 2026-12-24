import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import './ui/theme.css';

createRoot(document.getElementById('root')!).render(<App />);

if (import.meta.env.DEV) void import('./ui/dev/spark').then(m => m.installSpark());
