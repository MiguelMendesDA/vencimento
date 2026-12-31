// Keep the current screen intact until the user explicitly reloads.
if ('serviceWorker' in navigator) {
  const serviceWorker = navigator.serviceWorker;
  let hadController = Boolean(serviceWorker.controller);
  let updateAvailable = false;
  let systemNotificationShown = false;
  let lastCheck = 0;
  let checking = false;
  const banner = document.createElement('aside');
  banner.className = 'app-update';
  banner.hidden = true;
  banner.setAttribute('aria-label', 'Atualização da app');
  banner.innerHTML = '<div role="status"><strong>Há uma atualização disponível</strong><p>Podes continuar a usar a app. Guarda as alterações e atualiza quando quiseres.</p></div><div class="app-update-actions"><button type="button" class="primary" data-update>Atualizar agora</button><button type="button" data-later>Mais tarde</button></div>';
  document.querySelector('#main').before(banner);
  const notifySystem = async () => {
    if (systemNotificationShown || !('Notification' in window) || Notification.permission !== 'granted') return;
    try {
      const registration = await serviceWorker.ready;
      await registration.showNotification('Atualização disponível', {
        body: 'Abre a app para atualizar o Vencimento.',
        icon: './icon-192.png',
        badge: './icon-192.png',
        tag: 'vencimento-update'
      });
      systemNotificationShown = true;
    } catch { /* O aviso dentro da app continua disponível. */ }
  };
  const showUpdate = () => {
    updateAvailable = true;
    banner.hidden = false;
    void notifySystem();
  };
  banner.querySelector('[data-later]').onclick = () => { banner.hidden = true; };
  banner.querySelector('[data-update]').onclick = async () => {
    banner.querySelector('[data-update]').disabled = true;
    try {
      const registration = await serviceWorker.ready;
      registration.waiting?.postMessage({ type: 'SKIP_WAITING' });
    } catch { /* O reload abaixo continua a ser suficiente. */ }
    window.location.reload();
  };
  // skipWaiting/clients.claim activate the new worker, but do not replace
  // JavaScript already running in an open page.
  serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) showUpdate();
    hadController = true;
  });
  serviceWorker.ready.then(registration => {
    // `ready` can resolve after the first activation, before the page receives
    // a controller. Treat an already active registration as the current app so
    // later activations are always recognised as updates.
    hadController = Boolean(serviceWorker.controller || registration.active);
    const watch = worker => {
      if (!worker) return;
      const isUpdate = hadController;
      const onState = () => {
        if (worker.state === 'activated' && isUpdate) showUpdate();
      };
      worker.addEventListener('statechange', onState);
      onState();
    };
    registration.addEventListener('updatefound', () => watch(registration.installing));
    const inspect = () => {
      if (registration.waiting && hadController) showUpdate();
      if (registration.installing && hadController) watch(registration.installing);
    };
    const check = async () => {
      if (document.visibilityState !== 'visible') return;
      if (updateAvailable) banner.hidden = false;
      if (!navigator.onLine || checking || Date.now() - lastCheck < 60000) return;
      checking = true;
      lastCheck = Date.now();
      try { await registration.update(); inspect(); } catch { /* Retry when back online. */ }
      finally { checking = false; }
    };
    document.addEventListener('visibilitychange', check);
    window.addEventListener('online', check);
    window.addEventListener('pageshow', check);
    window.addEventListener('focus', check);
    setInterval(check, 60 * 1000);
    inspect();
    check();
  }).catch(() => {});
}
