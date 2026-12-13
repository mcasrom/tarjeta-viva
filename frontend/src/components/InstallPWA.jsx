import { useEffect, useState } from 'react';

function isStandalone() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

export default function InstallPWA({ lang = 'es' }) {
  const [prompt, setPrompt] = useState(null);
  const [installed, setInstalled] = useState(isStandalone);
  const [iosHelp, setIosHelp] = useState(false);

  useEffect(() => {
    function onPrompt(event) {
      event.preventDefault();
      setPrompt(event);
    }
    function onInstalled() {
      setInstalled(true);
      setPrompt(null);
    }
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (installed) return null;
  const ios = typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent);
  const en = lang === 'en';

  async function install() {
    if (!prompt) {
      setIosHelp(true);
      return;
    }
    await prompt.prompt();
    const choice = await prompt.userChoice;
    if (choice.outcome === 'accepted') setInstalled(true);
    setPrompt(null);
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
      <button type="button" onClick={install} className="underline decoration-clay/30 underline-offset-4 hover:text-clay">
        {en ? 'Install app (optional)' : 'Instalar app (opcional)'}
      </button>
      {iosHelp && <span className="text-[11px] opacity-75">{ios ? (en ? 'Share → Add to Home Screen' : 'Compartir → Añadir a pantalla de inicio') : (en ? 'Use the browser menu → Install app' : 'Usa el menú del navegador → Instalar aplicación')}</span>}
    </span>
  );
}
