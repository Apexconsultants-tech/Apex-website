function initHeader() {
  const header = document.querySelector<HTMLElement>("[data-header]");
  if (!header) return;

  const menuBtn = header.querySelector<HTMLButtonElement>("[data-mobile-menu-button]");
  const mobileNav = header.querySelector<HTMLElement>("#mobile-nav");
  const menuIcon = header.querySelector<HTMLElement>("[data-menu-icon]");
  const closeIcon = header.querySelector<HTMLElement>("[data-close-icon]");
  const servicesMenu = header.querySelector<HTMLElement>("[data-services-menu]");
  const servicesTrigger = servicesMenu?.querySelector<HTMLButtonElement>("[data-services-trigger]");

  if (servicesMenu && servicesTrigger) {
    let preview = false;
    function setServicesOpen(open: boolean) {
      servicesMenu!.toggleAttribute("data-open", open);
      servicesTrigger!.setAttribute("aria-expanded", String(open));
    }

    servicesMenu.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "mouse" || servicesMenu.hasAttribute("data-open")) return;
      preview = true;
      setServicesOpen(true);
    });
    servicesMenu.addEventListener("pointerleave", () => {
      if (!preview || servicesMenu.contains(document.activeElement)) return;
      preview = false;
      setServicesOpen(false);
    });
    servicesTrigger.addEventListener("click", () => {
      const open = preview || !servicesMenu.hasAttribute("data-open");
      preview = false;
      setServicesOpen(open);
    });
    servicesMenu.addEventListener("focusout", (event) => {
      if (event.relatedTarget instanceof Node && servicesMenu.contains(event.relatedTarget)) return;
      preview = false;
      setServicesOpen(false);
    });
    document.addEventListener("click", (event) => {
      if (event.target instanceof Node && servicesMenu.contains(event.target)) return;
      preview = false;
      setServicesOpen(false);
    });
    servicesMenu.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || !servicesMenu.hasAttribute("data-open")) return;
      preview = false;
      setServicesOpen(false);
      servicesTrigger.focus();
    });
  }

  menuBtn?.addEventListener("click", () => {
    const open = mobileNav?.classList.toggle("hidden") === false;
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menuIcon?.classList.toggle("hidden", open);
    closeIcon?.classList.toggle("hidden", !open);
  });

  header.querySelectorAll<HTMLButtonElement>("[data-mobile-section-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const panel = document.getElementById(btn.getAttribute("aria-controls") ?? "");
      const open = panel?.classList.toggle("hidden") === false;
      btn.setAttribute("aria-expanded", String(open));
    });
  });

  header.querySelectorAll<HTMLAnchorElement>("#mobile-nav a, #mobile-nav button[data-close-on-click]").forEach((link) => {
    link.addEventListener("click", () => {
      mobileNav?.classList.add("hidden");
      menuBtn?.setAttribute("aria-expanded", "false");
      menuBtn?.setAttribute("aria-label", "Open menu");
      menuIcon?.classList.remove("hidden");
      closeIcon?.classList.add("hidden");
    });
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initHeader);
} else {
  initHeader();
}
