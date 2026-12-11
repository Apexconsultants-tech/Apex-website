export {};

if (matchMedia("(any-hover: hover) and (any-pointer: fine)").matches) {
  for (const details of document.querySelectorAll<HTMLDetailsElement>("[data-faq]")) {
    const summary = details.querySelector("summary");
    let timer = 0;
    let preview = false;

    summary?.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "mouse" || details.open) return;
      timer = window.setTimeout(() => {
        if (details.open) return;
        preview = true;
        details.open = true;
      }, 140);
    });

    details.addEventListener("pointerleave", () => {
      clearTimeout(timer);
      if (!preview) return;
      preview = false;
      details.open = false;
    });

    summary?.addEventListener("click", (event) => {
      clearTimeout(timer);
      if (!preview) return;
      preview = false;
      if (event.detail > 0) event.preventDefault();
    });
  }
}
