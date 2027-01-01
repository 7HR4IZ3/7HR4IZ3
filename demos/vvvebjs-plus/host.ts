/** Small answers for what the builder asks of Bootstrap's script (tabs, menus, drawers, dialogs, pressed buttons) and of the browser (prompt, confirm). */
const all = (selector: string, within: ParentNode = document) => [...within.querySelectorAll<HTMLElement>(selector)];

function tab(link: HTMLElement) {
  const pane = document.querySelector<HTMLElement>(link.getAttribute("href") ?? "");
  for (const other of all("[data-bs-toggle=tab]", link.closest(".nav") ?? document)) { other.classList.toggle("active", other === link); other.setAttribute("aria-selected", String(other === link)); }
  if (pane) for (const other of pane.parentElement!.children) if (other.classList.contains("tab-pane")) { other.classList.toggle("active", other === pane); other.classList.toggle("show", other === pane); }
}

function closeMenus(except?: Element | null) {
  for (const menu of all(".dropdown > .dropdown-menu.show")) if (menu !== except) { menu.classList.remove("show"); menu.previousElementSibling?.setAttribute("aria-expanded", "false"); }
}

function menu(button: HTMLElement) {
  const list = button.nextElementSibling as HTMLElement;
  closeMenus(list);
  const open = list.classList.toggle("show");
  button.setAttribute("aria-expanded", String(open));
  if (!open) return;
  const at = button.getBoundingClientRect();
  Object.assign(list.style, { position: "fixed", top: `${at.bottom + 2}px`, left: `${Math.max(4, Math.min(at.left, innerWidth - list.offsetWidth - 4))}px` });
}

let veil: HTMLElement | undefined;
export function drawer(panel: HTMLElement | null, open = !panel?.classList.contains("show")) {
  panel?.classList.toggle("show", open);
  veil?.remove(); veil = undefined;
  if (open && panel && innerWidth < 768) { veil = document.createElement("div"); veil.className = "offcanvas-backdrop fade show"; veil.onclick = () => drawer(panel, false); document.body.append(veil); }
}

let back: HTMLElement | null = null;
function dialog(box: HTMLElement, open: boolean) {
  if (open === box.classList.contains("show")) return;
  document.querySelector(".modal-backdrop")?.remove();
  box.style.display = open ? "block" : "none";
  box.classList.toggle("show", open);
  box.setAttribute("aria-hidden", String(!open));
  if (open) {
    box.setAttribute("aria-modal", "true");
    document.body.insertAdjacentHTML("beforeend", '<div class="modal-backdrop fade show"></div>');
    back = document.activeElement as HTMLElement;
    (box.querySelector<HTMLElement>("input,textarea,select,button") ?? box).focus();
  } else { back?.focus?.(); box.dispatchEvent(new Event("closed")); }
}

const plugin = (act: (one: HTMLElement, what?: string) => void) => function (this: Any, what?: string) { this.each((_: number, one: HTMLElement) => act(one, what)); return this; };
($.fn as Any).tab = plugin((one) => tab(one));
($.fn as Any).modal = plugin((one, what) => dialog(one, what !== "hide"));

document.addEventListener("click", (event) => {
  const target = event.target as Element;
  const button = target.closest<HTMLElement>("[data-bs-toggle]"), away = target.closest("[data-bs-dismiss]");
  if (away) { event.preventDefault(); const kind = away.getAttribute("data-bs-dismiss"); if (kind === "modal") dialog(away.closest<HTMLElement>(".modal")!, false); else if (kind === "offcanvas") drawer(away.closest<HTMLElement>(".offcanvas")); else away.closest(".toast")?.classList.remove("show"); return; }
  if ((target as HTMLElement).classList?.contains("modal")) return dialog(target as HTMLElement, false);
  const kind = button?.getAttribute("data-bs-toggle");
  if (kind === "dropdown") { event.preventDefault(); return menu(button!); }
  closeMenus();
  if (kind === "tab") { event.preventDefault(); tab(button!); }
  if (kind === "button") button!.setAttribute("aria-pressed", String(button!.classList.toggle("active")));
  if (kind === "offcanvas") drawer(document.querySelector(button!.getAttribute("data-bs-target")!));
});
addEventListener("keydown", (event) => {
  const box = document.querySelector<HTMLElement>(".modal.show"), side = document.querySelector<HTMLElement>(".offcanvas.show,.offcanvas-md.show"), list = document.querySelector(".dropdown-menu.show");
  if (event.key !== "Escape" || !(box || side || list)) return;
  event.preventDefault();
  if (list) closeMenus(); else if (box) dialog(box, false); else drawer(side, false);
}, true);

/** prompt() and confirm(), in the builder's own dialog. Gives the text, true, or nothing. */
export function ask(question: string, text?: string) {
  return new Promise<string | boolean | undefined>((answer) => {
    const box = document.createElement("div");
    box.className = "modal fade"; box.tabIndex = -1; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", question);
    box.innerHTML = `<div class="modal-dialog"><form class="modal-content"><div class="modal-header"><p class="modal-title text-primary"></p><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div>${text === undefined ? "" : '<div class="modal-body"><input class="form-control"></div>'}<div class="modal-footer"><button type="button" class="btn btn-secondary btn-lg" data-bs-dismiss="modal"><i class="la la-times"></i>Cancel</button><button class="btn btn-primary btn-lg"><i class="la la-check"></i>OK</button></div></form></div>`;
    box.querySelector("p")!.textContent = question;
    const input = box.querySelector("input");
    if (input) { input.value = text ?? ""; input.setAttribute("aria-label", question); }
    let said: string | boolean | undefined;
    box.querySelector("form")!.onsubmit = (event) => { event.preventDefault(); said = input ? input.value.trim() : true; dialog(box, false); };
    box.addEventListener("closed", () => { box.remove(); answer(said); });
    document.body.append(box);
    dialog(box, true);
    input?.select();
  });
}
