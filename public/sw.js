// Só notificações; sem cache. A mensagem vem no formato declarativo do WebKit.
self.addEventListener("push", (event) => {
  let notification = {};
  try {
    notification = event.data.json().notification;
  } catch {
    // Um push sem notificação visível faz o iPhone cancelar a inscrição: mostra a genérica.
  }
  const { title = "Hora de beber água", body, navigate = "/" } = notification;
  event.waitUntil(
    self.registration.showNotification(title, { body, icon: "/icon-192.png", data: { url: navigate } }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then(([open]) => (open ? open.focus() : self.clients.openWindow(event.notification.data.url))),
  );
});
