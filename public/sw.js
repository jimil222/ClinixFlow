self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});

self.addEventListener("push", (event) => {
  console.log("Push event received in Service Worker:", event);
  
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
    console.log("Push data parsed:", data);
  } catch (err) {
    console.error("Failed to parse push data:", err);
  }

  const title = data.title || "ClinixFlow";
  const body = data.body || "You have an update from your clinic queue.";
  const url = data.url || "/";

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      data: {
        url
      }
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const targetUrl = event.notification.data?.url || "/";
  const absoluteTargetUrl = new URL(targetUrl, self.location.origin).toString();

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.includes(targetUrl) && "focus" in client) {
          return client.focus();
        }
      }

      if (clients.openWindow) {
        return clients.openWindow(absoluteTargetUrl);
      }

      return undefined;
    })
  );
});