import { createRoot } from 'react-dom/client';
import '@fontsource-variable/manrope';
import App from './App.jsx';
import './styles.css';

// StrictMode намеренно не используется: в dev-режиме он монтирует
// компоненты дважды, а signaling-сервер пускает только двух клиентов.
createRoot(document.getElementById('root')).render(<App />);
