document.addEventListener('DOMContentLoaded', () => {
  UI.init();
  registerServiceWorker();
  setupPWAInstall();
});

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./service-worker.js')
      .then((registration) => {
        console.log('Service Worker registered');
      })
      .catch((error) => {
        console.log('Service Worker registration failed:', error);
      });
  }
}

function setupPWAInstall() {
  let deferredPrompt;
  const installBanner = document.getElementById('install-banner');
  const installBtn = document.getElementById('install-btn');
  const dismissBtn = document.getElementById('dismiss-install-btn');

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    
    const dismissed = localStorage.getItem('hudoo_install_dismissed');
    if (!dismissed) {
      installBanner.classList.remove('hidden');
    }
  });

  installBtn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    
    if (outcome === 'accepted') {
      console.log('User accepted the install prompt');
    }
    
    deferredPrompt = null;
    installBanner.classList.add('hidden');
  });

  dismissBtn.addEventListener('click', () => {
    localStorage.setItem('hudoo_install_dismissed', 'true');
    installBanner.classList.add('hidden');
  });

  window.addEventListener('appinstalled', () => {
    installBanner.classList.add('hidden');
    console.log('PWA installed');
  });
}
