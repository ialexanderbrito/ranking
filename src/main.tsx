import { StrictMode } from 'react';

import { createRoot } from 'react-dom/client';

import App from './App';
import './index.css';

// Garante que um PWA já aberto (ex.: celular com bundle antigo em cache) recarregue
// quando o novo service worker assumir o controle após um deploy.
if ('serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloaded) return;
    reloaded = true;
    window.location.reload();
  });
  // Ao voltar para o app (ex.: PWA retomado do background), procura um SW novo.
  window.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    void navigator.serviceWorker
      .getRegistration()
      .then((registration) => registration?.update())
      .catch(() => {});
  });
}

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
