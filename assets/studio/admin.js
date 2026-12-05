(() => {
  const get = (id) => document.getElementById(id);
  document.documentElement.dataset.theme =
    localStorage.getItem("rahulprints-theme") ||
    (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  function session(active) {
    get("login").hidden = active;
    get("dashboard").hidden = !active;
    if (!active) get("orders").replaceChildren();
  }
  async function request(route, method = "GET", body) {
    const response = await fetch("/api/admin/" + route, {
      method,
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const payload = await response.json();
    if (response.status === 401) session(false);
    if (!response.ok) throw new Error(payload.error || "The request failed.");
    return payload;
  }
  function report(error) {
    get("message").textContent = error.message;
  }
  async function refresh() {
    const { orders, statuses, settings } = await request(
      "dashboard?" + new URLSearchParams(new FormData(get("filter"))),
    );
    const prices = get("prices").elements;
    for (const field of ["bw", "color"])
      prices[field].value = settings.pricing[field];
    for (const field of ["fixed", "minimumOrder"])
      prices[field].value = settings.serviceCharge[field];
    prices.enabled.checked = settings.serviceCharge.enabled;
    const list = get("orders");
    list.replaceChildren();
    for (const order of orders) {
      const card = document.createElement("article");
      card.className = "info-card";
      const heading = document.createElement("h3");
      heading.textContent = order.orderId;
      const summary = document.createElement("p");
      summary.textContent = [
        order.document.fileName,
        order.document.copies + " copies",
        order.payment.status,
      ].join(" · ");
      const control = document.createElement("select");
      control.setAttribute("aria-label", "Status for " + order.orderId);
      for (const status of statuses)
        control.add(new Option(status, status, false, status === order.status));
      const base = "orders/" + encodeURIComponent(order.orderId);
      control.onchange = async () => {
        control.disabled = true;
        try {
          await request(base + "/status", "PATCH", { status: control.value });
          order.status = control.value;
          get("message").textContent = "Order status updated.";
        } catch (error) {
          control.value = order.status;
          report(error);
        } finally {
          control.disabled = false;
        }
      };
      card.append(heading, summary, control);
      for (const type of ["upload", "invoice"]) {
        if (!order.artifacts[type + "Available"]) continue;
        const link = document.createElement("a");
        link.href = "/api/admin/" + base + "/download?type=" + type;
        link.textContent = " Download " + type;
        card.append(link);
      }
      list.append(card);
    }
    get("message").textContent = orders.length
      ? orders.length + " matching orders"
      : "No matching orders.";
  }
  get("prices").onsubmit = async (event) => {
    event.preventDefault();
    const fields = event.target.elements;
    try {
      await request("settings", "PUT", {
        pricing: {
          bw: Number(fields.bw.value),
          color: Number(fields.color.value),
        },
        serviceCharge: {
          enabled: fields.enabled.checked,
          fixed: Number(fields.fixed.value),
          minimumOrder: Number(fields.minimumOrder.value),
        },
      });
      get("message").textContent = "Print rates saved.";
    } catch (error) {
      report(error);
    }
  };
  get("filter").onsubmit = (e) => {
    e.preventDefault();
    refresh().catch(report);
  };
  get("login").onsubmit = async (e) => {
    e.preventDefault();
    try {
      await request(
        "login",
        "POST",
        Object.fromEntries(new FormData(e.target)),
      );
      get("login").reset();
      session(true);
      await refresh();
    } catch (error) {
      report(error);
    }
  };
  get("logout").onclick = async () => {
    try {
      await request("logout", "POST");
      session(false);
      get("message").textContent = "Signed out.";
    } catch (error) {
      report(error);
    }
  };
  request("session")
    .then(async (result) => {
      session(result.authenticated);
      if (result.authenticated) await refresh();
      else if (!result.configured)
        get("message").textContent =
          "Staff access is disabled until an administrator configures credentials.";
    })
    .catch(report);
})();
