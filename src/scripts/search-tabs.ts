export {};

const root = document.querySelector("[data-search-tabs]");
const list = root?.querySelector("[data-tab-list]");
const tabs = [...(list?.querySelectorAll<HTMLAnchorElement>("[data-search-tab]") ?? [])];
const panels = [...(root?.querySelectorAll<HTMLElement>("[data-search-panel]") ?? [])];

function activateTab(index: number) {
  tabs.forEach((tab, i) => {
    const active = i === index;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    panels[i].hidden = !active;
  });
}

if (list && tabs.length) {
  list.setAttribute("role", "tablist");
  list.setAttribute("aria-label", "Search study options");
  tabs.forEach((tab, index) => {
    tab.setAttribute("role", "tab");
    tab.removeAttribute("aria-current");
    panels[index].setAttribute("role", "tabpanel");
    tab.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      activateTab(index);
    });
    tab.addEventListener("keydown", (event) => {
      if (event.key === " ") {
        event.preventDefault();
        activateTab(index);
        return;
      }
      const steps: Record<string, number> = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: tabs.length - 1 };
      if (!(event.key in steps)) return;
      event.preventDefault();
      const next = (steps[event.key] + tabs.length) % tabs.length;
      activateTab(next);
      tabs[next].focus();
    });
  });
  activateTab(0);
}
