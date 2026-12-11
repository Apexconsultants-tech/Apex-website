export {};

const root = document.querySelector<HTMLElement>("[data-catalog-results]");
const form = root?.querySelector<HTMLFormElement>("[data-catalog-form]");
const status = root?.querySelector<HTMLElement>("[data-catalog-status]");
const rows = [...(root?.querySelectorAll<HTMLElement>("[data-catalog-row]") ?? [])];

if (root && form && status) {
  const params = new URLSearchParams(location.search);
  for (const name of ["q", "country", "level"]) {
    const field = form.elements.namedItem(name);
    if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement) {
      field.value = params.get(name) ?? "";
    }
  }
  const selection = new FormData(form);
  const query = String(selection.get("q") ?? "").trim().toLowerCase();
  const country = String(selection.get("country") ?? "");
  const level = String(selection.get("level") ?? "");

  let confirmed = 0;
  let unlisted = 0;
  for (const row of rows) {
    const levels = (row.dataset.levels ?? "").split(" ").filter(Boolean);
    const matchesLevel = !level || levels.includes(level);
    const needsConfirmation = Boolean(level && !levels.length);
    const matches = (!country || row.dataset.country === country)
      && (row.dataset.keywords ?? "").toLowerCase().includes(query)
      && (matchesLevel || needsConfirmation);
    row.hidden = !matches;
    if (matches && needsConfirmation) unlisted++;
    else if (matches) confirmed++;
    const note = row.querySelector<HTMLElement>("[data-level-note]");
    if (note) note.hidden = !needsConfirmation;
  }
  for (const group of root.querySelectorAll<HTMLElement>("[data-catalog-group]")) {
    group.hidden = !group.querySelector("[data-catalog-row]:not([hidden])");
  }

  const label = root.dataset.catalogLabel ?? "result";
  status.textContent = level
    ? `${confirmed} confirmed qualification matches${unlisted ? ` · ${unlisted} with qualification to confirm` : ""}`
    : `${confirmed} ${label}${confirmed === 1 ? "" : "s"} found`;
  const empty = root.querySelector<HTMLElement>("[data-catalog-empty]");
  if (empty) empty.hidden = confirmed + unlisted > 0;
}
