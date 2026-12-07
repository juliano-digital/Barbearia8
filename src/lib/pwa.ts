export async function registerPwaServiceWorkers(isAdmin: boolean) {
  if (!("serviceWorker" in navigator)) return;

  try {
    await navigator.serviceWorker.register("/sw.js", {
      scope: "/",
      updateViaCache: "none",
    });

    if (isAdmin) {
      await navigator.serviceWorker.register("/admin/sw.js", {
        scope: "/admin/",
        updateViaCache: "none",
      });
    }
  } catch (reason) {
    const message = reason instanceof Error ? reason.message : String(reason);
    console.error("Falha ao registrar os aplicativos PWA:", message);
  }
}
