import { clientsClaim, setCacheNameDetails } from "workbox-core";
import {
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  precacheAndRoute,
} from "workbox-precaching";
import { NavigationRoute, registerRoute } from "workbox-routing";
import { NetworkFirst } from "workbox-strategies";

setCacheNameDetails({ prefix: "fio-bruto-admin" });
cleanupOutdatedCaches();
precacheAndRoute(
  self.__WB_MANIFEST.map((entry) => ({
    ...entry,
    url: `/${entry.url.replace(/^\/+/, "")}`,
  })),
);
clientsClaim();

const appShell = createHandlerBoundToURL("/index.html");
const navigationHandler = new NetworkFirst({
  cacheName: "fio-bruto-admin-navigation",
  networkTimeoutSeconds: 3,
  plugins: [
    {
      handlerDidError: ({ event, request }) => appShell({ event, request }),
    },
  ],
});

registerRoute(
  new NavigationRoute(navigationHandler, {
    allowlist: [/^\/admin(?:\/|$)/],
  }),
);
