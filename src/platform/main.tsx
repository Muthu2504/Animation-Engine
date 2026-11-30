import { createRoot } from 'react-dom/client';
import '../theme/fonts';
import { sceneMode } from '../previews/sceneMode';
import { App } from './App';

sceneMode.on = true;

const el = document.getElementById('root');
if (el) createRoot(el).render(<App />);
