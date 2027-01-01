/** Stand-ins for the Vuetify 3 parts the app uses, drawn from its Material 3 settings. */
// @ts-nocheck
import { computed, getCurrentInstance, h, inject, nextTick, provide, reactive, ref, watch, Transition } from "vue";
import { address, page } from "./phone";
import { icons, spoken } from "./icons";
import dark from "./project/themes/dark";
import light from "./project/themes/light";
declare const Demo: { place: string; still: boolean; after(ms: number, fn: () => void): void };
const box = (tag, name, more = {}) => ({ inheritAttrs: true, props: more.props ?? [], render() { return h(tag, { class: [name, more.look?.(this.$props)] }, this.$slots.default?.()); } });
const on = (v) => v !== undefined && v !== false && v !== null;
const VIcon = { props: ["icon", "size"], render() { const name = (this.icon ?? this.$slots.default?.()[0]?.children ?? "").trim().replace("mdi-", ""); return h("i", { class: "v-icon", "aria-hidden": "true" }, [h("svg", { viewBox: "0 0 24 24" }, [h("path", { d: icons[name] ?? "" })])]); } };
const label = (icon) => spoken[String(icon ?? "").replace("mdi-", "")];
const VBtn = { props: ["icon", "variant", "size", "color", "text"], emits: ["click"], render() { return h("button", { type: "button", class: ["v-btn", on(this.icon) && "v-btn--icon", `v-btn--${this.variant ?? "elevated"}`, `v-btn--size-${this.size ?? "default"}`, this.color && `text-${this.color}`], "aria-label": on(this.icon) ? label(this.icon) : undefined, onClick: (e) => this.$emit("click", e) }, this.$slots.default?.() ?? (typeof this.icon === "string" ? h(VIcon, { icon: this.icon }) : this.text)); } };
const fade = (name) => ({ render() { return h(Transition, { name, ...(name === "expand" ? grow : {}) }, this.$slots); } });
const grow = { onEnter(el) { if (el.offsetParent === null) return; el.style.overflow = "hidden"; const tall = el.offsetHeight; el.style.height = "0"; void el.offsetHeight; el.style.height = `${tall}px`; }, onAfterEnter(el) { el.style.height = el.style.overflow = ""; }, onLeave(el) { el.style.overflow = "hidden"; el.style.height = `${el.offsetHeight}px`; void el.offsetHeight; el.style.height = "0"; }, onAfterLeave(el) { el.style.height = el.style.overflow = ""; } };
const still = { render() { return this.$slots.default?.(); } };
let ids = 0;
const VTextField = {
  inheritAttrs: false, props: ["modelValue", "label", "variant", "clearable", "prependIcon", "error", "disabled", "hint", "hideDetails", "required"], emits: ["update:modelValue"],
  data: () => ({ id: `f${++ids}`, focused: false }),
  template: `<div :class="['v-input v-text-field', $attrs.class, { 'v-input--error': error, 'v-input--disabled': disabled, 'v-input--focused': focused }]" :style="$attrs.style" :id="$attrs.id"><v-icon v-if="prependIcon" class="v-input__prepend" :icon="prependIcon"/><div :class="['v-field', { 'v-field--active': focused || modelValue }]"><label :for="id">{{ label }}</label><input :id="id" :value="modelValue" :disabled="!!disabled" autocomplete="off" autocapitalize="off" spellcheck="false" :aria-invalid="error ? 'true' : undefined" @input="$emit('update:modelValue', $event.target.value)" @focus="focused = true" @blur="focused = false"><button v-if="clearable !== undefined && modelValue && !disabled" type="button" class="v-field__clear" :aria-label="'Clear ' + label" @click="$emit('update:modelValue', '')"><v-icon icon="mdi-close-circle"/></button><fieldset aria-hidden="true"><legend>{{ label }}</legend></fieldset></div></div>`,
};
const VSelect = {
  props: ["modelValue", "label", "items", "hint", "prependIcon", "variant", "itemValue"], emits: ["update:modelValue"], data: () => ({ id: `f${++ids}` }), computed: { list() { return this.items.map((i) => i.title ?? i); } },
  template: `<div class="v-input v-select"><v-icon v-if="prependIcon" class="v-input__prepend" :icon="prependIcon"/><div class="v-field v-field--active"><label :for="id">{{ label }}</label><select :id="id" :value="modelValue" @change="$emit('update:modelValue', $event.target.value)"><option v-for="i in list" :key="i" :value="i">{{ i }}</option></select><v-icon class="v-field__open" icon="mdi-menu-down"/><fieldset aria-hidden="true"><legend>{{ label }}</legend></fieldset></div></div>`,
};
const VImg = {
  inheritAttrs: false, props: ["src", "cover", "height", "position"], data: () => ({ ready: false }), computed: { real() { const s = address(this.src); return typeof s === "string" && /^(blob|data):/.test(s) ? s : ""; } },
  template: `<div v-bind="$attrs" :class="['v-img v-responsive', { 'v-img--ready': ready }]" :style="height ? { height: height + 'px' } : null"><img v-if="real" :src="real" :class="cover !== undefined ? 'v-img__img--cover' : 'v-img__img--contain'" :style="position ? { objectPosition: position } : null" alt="" draggable="false" @load="ready = true"><div v-if="$slots.default" class="v-responsive__content"><slot/></div></div>`,
};
const VListItem = {
  inheritAttrs: false, props: ["prependIcon", "appendIcon", "active", "value", "color"],
  render() { const press = this.$attrs.onClick, more = press ? { role: "button", tabindex: 0, onKeydown: (e) => { if ((e.key === "Enter" || e.key === " ") && e.target === e.currentTarget) { e.preventDefault(); (Array.isArray(press) ? press : [press]).forEach((fn) => fn(e)); } } } : {}; return h("div", { ...this.$attrs, ...more, class: ["v-list-item", this.$attrs.class, this.active && "v-list-item--active", press && "v-list-item--link"] }, [this.$slots.prepend || this.prependIcon ? h("div", { class: "v-list-item__prepend" }, this.$slots.prepend?.() ?? h(VIcon, { icon: this.prependIcon })) : null, h("div", { class: "v-list-item__content" }, this.$slots.default?.()), this.appendIcon ? h("div", { class: "v-list-item__append" }, h(VIcon, { icon: this.appendIcon })) : null]); },
};
/** Closes on Escape and on a press outside, and hands the keyboard back. */
const sheet = (name, side) => ({
  inheritAttrs: false, props: ["modelValue", "temporary", "location", "width"], emits: ["update:modelValue"],
  watch: { modelValue(v) { if (v) { this.was = document.activeElement; nextTick(() => this.$refs.box?.focus({ preventScroll: true })); } else this.was?.focus?.({ preventScroll: true }); } },
  methods: { shut() { this.$emit("update:modelValue", false); }, keys(e) { if (e.key === "Escape") { e.preventDefault(); this.shut(); } } },
  template: `<div class="v-overlay"><transition name="fade"><div v-if="modelValue${name === "v-navigation-drawer" ? " && temporary !== undefined" : ""}" class="v-overlay__scrim" @click="shut"></div></transition><transition :name="'slide-' + (location || '${side}')"><div v-if="modelValue" ref="box" tabindex="-1" v-bind="$attrs" :class="['${name}', '${name}--' + (location || '${side}')]" @keydown="keys"><slot/></div></transition></div>`,
});
const VSpeedDial = {
  props: ["location", "transition"], data: () => ({ open: false }),
  template: `<div class="v-speed-dial" @keydown.esc.prevent="open = false"><slot name="activator" :props="{ onClick: () => open = !open, 'aria-expanded': String(open), 'aria-label': 'Chapter actions' }"/><transition name="fade"><div v-if="open" class="v-speed-dial__content" @click="open = false"><slot/></div></transition></div>`,
};
const VFab = { props: ["icon", "location", "active", "size", "app"], emits: ["click"], render() { const shown = this.active !== false && this.active !== undefined; return h("div", { class: ["v-fab", shown && "v-fab--active"] }, [h("button", { type: "button", tabindex: shown ? 0 : -1, class: "v-btn v-btn--elevated v-btn--icon", "aria-label": label(this.icon) ?? "Menu", onClick: (e) => this.$emit("click", e) }, this.$slots.default?.() ?? h(VIcon, { icon: this.icon }))]); } };
const VExpansionPanels = { setup(_, { slots }) { const open = ref(null); provide("panels", { open, toggle: (id) => { open.value = open.value === id ? null : id; } }); return () => h("div", { class: "v-expansion-panels" }, slots.default()); } };
const VExpansionPanel = { setup(_, { slots }) { const group = inject("panels"), id = Symbol(), on = computed(() => group.open.value === id); provide("panel", { on, toggle: () => group.toggle(id) }); return () => h("div", { class: ["v-expansion-panel", on.value && "v-expansion-panel--active"] }, slots.default()); } };
const VExpansionPanelTitle = { setup(_, { slots }) { const p = inject("panel"); return () => h("button", { type: "button", class: "v-expansion-panel-title", "aria-expanded": String(p.on.value), onClick: p.toggle }, [slots.default({ expanded: p.on.value }), h("span", { class: "v-expansion-panel-title__icon" }, slots.actions({ expanded: p.on.value }))]); } };
const VExpansionPanelText = { setup(_, { slots }) { const p = inject("panel"); return () => h(Transition, { name: "expand", ...grow }, { default: () => p.on.value ? h("div", { class: "v-expansion-panel-text" }, h("div", { class: "v-expansion-panel-text__wrapper" }, slots.default())) : null }); } };
const VItemGroup = { props: ["modelValue", "multiple"], emits: ["update:modelValue"], setup(p, { slots, emit }) { provide("items", { has: (i) => (p.modelValue ?? []).includes(i) }); void emit; return () => h("div", { class: "v-item-group" }, slots.default()); } };
const VItem = { setup(_, { slots }) { const g = inject("items"), index = getCurrentInstance().vnode.key; return () => slots.default({ isSelected: g.has(index), toggle: () => undefined }); } };
const VPullToRefresh = {
  props: ["pullDownThreshold"], emits: ["load"], data: () => ({ from: null, pull: 0, busy: false }),
  mounted() { this.room = this.$el.closest(".v-main"); },
  methods: {
    start(e) { if (!this.busy && this.room.scrollTop <= 0 && !e.target.closest("button")) this.from = (e.touches?.[0] ?? e).clientY; },
    move(e) { if (this.from === null) return; const d = (e.touches?.[0] ?? e).clientY - this.from; this.pull = Math.max(0, Math.min(140, d * 0.8)); if (this.pull > 4 && e.cancelable) e.preventDefault(); },
    end() { if (this.from === null) return; this.from = null; if (this.pull >= this.pullDownThreshold * 0.8) { this.busy = true; this.pull = 64; Demo.after(500, () => this.$emit("load", { done: () => { this.busy = false; this.pull = 0; } })); } else this.pull = 0; },
  },
  template: `<div class="v-pull-to-refresh" @touchstart.passive="start" @touchmove="move" @touchend="end" @touchcancel="end" @mousedown="start" @mousemove="move" @mouseup="end" @mouseleave="end"><div class="v-pull-to-refresh__pull-down" :style="{ height: pull + 'px', transition: from === null ? 'height .25s' : 'none' }"><v-progress-circular v-if="busy"/><span v-else-if="pull > 20">{{ pull >= pullDownThreshold * .8 ? 'Release to refresh' : 'Pull down to refresh' }}</span></div><div class="v-pull-to-refresh__scroll-container"><slot/></div></div>`,
};
const VMain = box("main", "v-main"), parts = {
  VIcon, VBtn, VTextField, VSelect, VImg, VListItem, VSpeedDial, VFab, VExpansionPanels, VExpansionPanel, VExpansionPanelTitle, VExpansionPanelText, VItemGroup, VItem, VPullToRefresh, VMain,
  VAppBarNavIcon: { props: ["icon", "variant"], render() { return h(VBtn, { icon: this.icon ?? "mdi-menu", variant: "text", class: "v-app-bar-nav-icon" }); } },
  VAppBar: box("header", "v-toolbar v-app-bar", { props: ["prominent", "height"] }), VLayout: box("div", "v-layout"), VToolbarTitle: box("h1", "v-toolbar-title"), VSpacer: box("div", "v-spacer"), VFooter: box("footer", "v-footer", { props: ["border"] }),
  VContainer: box("div", "v-container"), VRow: box("div", "v-row", { props: ["dense", "noGutters", "alignContent", "justify"], look: (p) => [on(p.noGutters) && "v-row--no-gutters", on(p.dense) && "v-row--dense", p.justify && "justify-center"] }), VCol: box("div", "v-col", { props: ["cols", "md"], look: (p) => [p.cols && `v-col-${p.cols}`, p.md && `v-col-md-${p.md}`] }),
  VSheet: box("div", "v-sheet"), VForm: box("form", "v-form", { props: ["validateOn", "modelValue"] }), VCard: box("div", "v-card", { props: ["rounded", "border", "flat"], look: (p) => on(p.border) && "v-card--border" }), VCardText: box("div", "v-card-text"), VCardActions: box("div", "v-card-actions"),
  VList: box("div", "v-list", { props: ["density", "nav", "lines"], look: (p) => on(p.nav) && "v-list--nav" }), VListItemTitle: box("div", "v-list-item-title"), VListItemSubtitle: box("div", "v-list-item-subtitle"), VListSubheader: box("div", "v-list-subheader"), VDivider: box("hr", "v-divider"),
  VBottomSheet: sheet("v-bottom-sheet", "bottom"), VNavigationDrawer: sheet("v-navigation-drawer", "left"), VExpandTransition: fade("expand"), VFadeTransition: still,
  VProgressLinear: { props: ["modelValue", "striped", "height", "indeterminate", "rounded"], render() { return h("div", { class: ["v-progress-linear", on(this.indeterminate) && "v-progress-linear--indeterminate", on(this.striped) && "v-progress-linear--striped"], style: { height: `${this.height ?? 4}px` }, role: "progressbar", "aria-valuenow": this.modelValue ? Math.ceil(this.modelValue) : undefined, "aria-label": "Progress" }, [h("div", { class: "v-progress-linear__bar", style: on(this.indeterminate) ? null : { width: `${this.modelValue}%` } }), h("div", { class: "v-progress-linear__content" }, this.$slots.default?.())]); } },
  VProgressCircular: { render() { return h("span", { class: "v-progress-circular", role: "progressbar", "aria-label": "Loading" }); } },
  SitePreview: { props: ["src"], render() { const doc = page(this.src); return doc ? h("iframe", { title: "Preview", sandbox: "", srcdoc: doc }) : null; } },
  VSkeletonLoader: { render() { return h("div", { class: "v-skeleton-loader", "aria-hidden": "true" }, [h("b"), h("i")]); } },
  VVirtualScroll: { props: ["height", "items"], render() { return h("div", { class: "v-virtual-scroll", style: this.height ? { maxHeight: `${this.height}px` } : null }, this.items.map((item, index) => this.$slots.default({ item, index }))); } },
};
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)).join(",");
export function install(app) {
  for (const [name, part] of Object.entries(parts)) app.component(name, part);
  const theme = reactive({ global: { name: "light" } }); app.config.globalProperties.$vuetify = { theme };
  watch(() => theme.global.name, (name) => { const t = { dark, light }[name], root = document.documentElement; root.dataset.theme = name; for (const [k, v] of Object.entries(t.colors)) root.style.setProperty(`--v-theme-${k}`, rgb(v)); root.style.setProperty("--ink", name === "dark" ? "255,255,255" : "0,0,0"); root.style.setProperty("--high", String(t.variables["high-emphasis-opacity"])); root.style.setProperty("--medium", String(t.variables["medium-emphasis-opacity"])); }, { immediate: true });
}
