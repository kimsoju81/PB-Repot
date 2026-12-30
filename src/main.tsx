import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {initPWAServiceWorker} from './services/pwaService';
import {initPWAInstallListener} from './hooks/usePWAInstall';

initPWAInstallListener();
initPWAServiceWorker();

createRoot(document.getElementById('root')!).render(<App />);
