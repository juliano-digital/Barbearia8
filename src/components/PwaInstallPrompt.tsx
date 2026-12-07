import { useEffect, useState } from "react";

type AppKind = "client" | "admin";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

function isStandalone() {
  const standaloneMode = window.matchMedia("(display-mode: standalone)").matches;
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone;
  return standaloneMode || iosStandalone === true;
}

function isIosDevice() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent)
    || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

export function PwaInstallPrompt({ app }: { app: AppKind }) {
  const [installed, setInstalled] = useState(isStandalone);
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [installError, setInstallError] = useState("");
  const appName = app === "admin" ? "Barbearia Admin" : "Barbearia";

  useEffect(() => {
    const updateStandalone = () => setInstalled(isStandalone());
    const onBeforeInstallPrompt = (event: Event) => {
      const isAdminPath = /^\/admin(?:\/|$)/.test(window.location.pathname);
      if ((app === "admin") !== isAdminPath) return;

      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const onAppInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
    };

    const displayMode = window.matchMedia("(display-mode: standalone)");
    displayMode.addEventListener("change", updateStandalone);
    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);

    return () => {
      displayMode.removeEventListener("change", updateStandalone);
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, [app]);

  async function install() {
    if (!installPrompt) return;

    setInstallError("");
    try {
      await installPrompt.prompt();
      await installPrompt.userChoice;
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : String(reason);
      console.error("Falha ao iniciar a instalação do PWA:", message);
      setInstallError("Não foi possível iniciar a instalação. Use as instruções do navegador.");
    } finally {
      setInstallPrompt(null);
    }
  }

  if (installed) {
    return (
      <p className="pwa-installed" role="status">
        {appName} aberto como aplicativo instalado.
      </p>
    );
  }

  return (
    <details className={`pwa-install pwa-install-${app}`}>
      <summary>Instalar {appName}</summary>
      <div className="pwa-install-content">
        {installPrompt && (
          <button className="button button-small" type="button" onClick={() => void install()}>
            Instalar agora
          </button>
        )}
        {installError && <p className="pwa-install-error" role="alert">{installError}</p>}
        {isIosDevice() ? (
          <p>No iPhone ou iPad, abra este site no Safari, toque em Compartilhar e escolha “Adicionar à Tela de Início”.</p>
        ) : (
          <p>No Android, use “Instalar app” ou “Adicionar à tela inicial” no menu do navegador. Em outros dispositivos, procure a opção de instalação no menu do navegador.</p>
        )}
      </div>
    </details>
  );
}
