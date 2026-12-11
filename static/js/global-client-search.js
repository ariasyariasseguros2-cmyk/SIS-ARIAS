(() => {
  const header = document.getElementById("globalClientSearch");
  if (!header) return;
  function initSearch(root, input, panel, options = {}) {
    let timer,
      controller,
      generation = 0;
    const node = (tag, cls, content) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (content !== undefined) e.textContent = content;
      return e;
    };
    const show = () => {
      panel.hidden = false;
      input.setAttribute("aria-expanded", "true");
    };
    const cancel = () => {
      clearTimeout(timer);
      controller?.abort();
      generation++;
    };
    const hide = () => {
      cancel();
      panel.hidden = true;
      input.setAttribute("aria-expanded", "false");
    };
    const status = (message) => {
      panel.replaceChildren(node("div", "gcs-status", message));
      show();
    };
    function link(label, icon, base, id, primary = false) {
      const a = node(
        "a",
        "btn btn-sm " + (primary ? "btn-primary" : "btn-outline-secondary"),
      );
      const u = new URL(base, location.origin);
      u.searchParams.set("cliente_id", id);
      a.href = u.href;
      a.append(node("i", "bi " + icon), document.createTextNode(" " + label));
      return a;
    }
    function render(rows) {
      panel.replaceChildren(
        node(
          "div",
          "gcs-status",
          rows.length
            ? "Resultados de clientes (máx. 10)"
            : "No se encontraron clientes.",
        ),
      );
      for (const r of rows.slice(0, 10)) {
        if (!r.idCliente) continue;
        const card = node("div", "gcs-card"),
          person = node("div", "gcs-person"),
          avatar = node("div", "gcs-avatar"),
          info = node("div");
        avatar.append(
          node("i", "bi " + (r.doc === "RUC" ? "bi-building" : "bi-person")),
        );
        info.append(
          node("div", "gcs-name", r.razon_social || "Cliente"),
          node("div", "gcs-meta", [r.doc, r.n_doc].filter(Boolean).join(" · ")),
        );
        person.append(avatar, info);
        const buttons = node("div", "gcs-buttons");
        buttons.append(
          link(
            "Pólizas",
            "bi-shield-check",
            header.dataset.polizasUrl,
            r.idCliente,
            true,
          ),
          link(
            "Ver cliente",
            "bi-person",
            header.dataset.clientesUrl,
            r.idCliente,
          ),
          link(
            "Cobranzas",
            "bi-wallet2",
            header.dataset.cobranzasUrl,
            r.idCliente,
          ),
        );
        card.append(person, buttons);
        panel.append(card);
      }
      show();
    }
    async function search(q, token) {
      controller = new AbortController();
      try {
        const u = new URL(header.dataset.searchUrl, location.origin);
        u.searchParams.set("q", q);
        const response = await fetch(u, {
          signal: controller.signal,
          headers: { Accept: "application/json" },
          cache: "no-store",
        });
        if (!response.ok) throw Error("HTTP " + response.status);
        const data = await response.json();
        if (token !== generation) return;
        if (!data.ok || !Array.isArray(data.rows))
          throw Error("Respuesta inválida");
        render(data.rows);
      } catch (e) {
        if (e.name !== "AbortError" && token === generation)
          status("No se pudo realizar la búsqueda. Intenta nuevamente.");
      }
    }
    function schedule(immediate = false) {
      cancel();
      const q = input.value.trim();
      if (q.length < 3) {
        status("Escribe al menos 3 caracteres.");
        return;
      }
      status("Buscando clientes…");
      const token = generation;
      timer = setTimeout(() => search(q, token), immediate ? 0 : 300);
    }
    input.addEventListener("input", () => schedule());
    input.addEventListener("focus", () => schedule());
    input.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !options.onEscape) {
        hide();
        input.blur();
      }
      if (e.key === "Enter") {
        e.preventDefault();
        schedule(true);
      }
    });
    document.addEventListener("pointerdown", (e) => {
      if (!root.contains(e.target)) hide();
    });
    return { hide, schedule };
  }
  initSearch(
    header,
    document.getElementById("globalClientInput"),
    document.getElementById("globalClientResults"),
  );
  const floating = document.getElementById("floatingClientSearch");
  if (!floating) return;
  const toggle = document.getElementById("floatingClientToggle"),
    popup = document.getElementById("floatingClientPanel"),
    close = document.getElementById("floatingClientClose"),
    input = document.getElementById("floatingClientInput");
  const search = initSearch(
    floating,
    input,
    document.getElementById("floatingClientResults"),
    { onEscape: true },
  );
  let headerVisible = true;
  function syncVisibility() {
    floating.hidden = headerVisible && popup.hidden;
  }
  function setOpen(open, restoreFocus = false) {
    popup.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    if (open) {
      floating.hidden = false;
      input.focus({ preventScroll: true });
    } else {
      search.hide();
      syncVisibility();
      if (restoreFocus) {
        if (!floating.hidden) toggle.focus({ preventScroll: true });
        else
          document
            .getElementById("globalClientInput")
            .focus({ preventScroll: true });
      }
    }
  }
  toggle.addEventListener("click", () => setOpen(popup.hidden));
  close.addEventListener("click", () => setOpen(false, true));
  floating.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !popup.hidden) {
      e.preventDefault();
      setOpen(false, true);
    }
  });
  document.addEventListener("pointerdown", (e) => {
    if (!popup.hidden && !floating.contains(e.target)) setOpen(false);
  });
  document.addEventListener("show.bs.modal", () => {
    if (!popup.hidden) setOpen(false);
  });
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      ([entry]) => {
        headerVisible = entry.isIntersecting && entry.intersectionRatio >= 0.95;
        syncVisibility();
      },
      { threshold: [0, 0.95, 1] },
    );
    observer.observe(header);
  } else {
    const check = () => {
      const r = header.getBoundingClientRect();
      headerVisible =
        r.width > 0 &&
        r.height > 0 &&
        r.top >= 0 &&
        r.left >= 0 &&
        r.bottom <= window.innerHeight &&
        r.right <= window.innerWidth;
      syncVisibility();
    };
    window.addEventListener("scroll", check, { passive: true, capture: true });
    window.addEventListener("resize", check);
    check();
  }
})();
