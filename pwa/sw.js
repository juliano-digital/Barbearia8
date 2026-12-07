import { clientsClaim, setCacheNameDetails } from "workbox-core";
import {
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  precacheAndRoute,
} from "workbox-precaching";
import { NavigationRoute, registerRoute } from "workbox-routing";
import { NetworkFirst } from "workbox-strategies";

setCacheNameDetails({ prefix: "fio-bruto-client" });
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);
clientsClaim();

const appShell = createHandlerBoundToURL("/index.html");
const navigationHandler = new NetworkFirst({
  cacheName: "fio-bruto-client-navigation",
  networkTimeoutSeconds: 3,
  plugins: [
    {
      handlerDidError: ({ event, request }) => appShell({ event, request }),
    },
  ],
});

registerRoute(
  new NavigationRoute(navigationHandler, {
    denylist: [/^\/admin(?:\/|$|\?)/],
  }),
);
