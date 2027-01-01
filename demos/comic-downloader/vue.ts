/** Vue, with the two things the app uses that came after the copy on this computer. */
// @ts-nocheck
import Vue from "./vendor/vue.js";
/* templates are turned into functions in the page, and those look for Vue on the window */
globalThis.Vue = Vue;
export const { createApp, ref, reactive, computed, watch, watchEffect, watchSyncEffect, h, toRaw, nextTick, customRef, getCurrentInstance, onMounted, onUnmounted, onUpdated, provide, inject, Transition, TransitionGroup, Teleport, markRaw, shallowRef } = Vue;
/** Ported from Vue 3.4's defineModel. */
export function useModel(props, name) {
  const i = getCurrentInstance();
  return customRef((track, trigger) => {
    let local; watchSyncEffect(() => { const next = props[name]; if (!Object.is(local, next)) { local = next; trigger(); } });
    return { get() { track(); return local; }, set(value) { const raw = i.vnode.props; if (!(raw && name in raw && `onUpdate:${name}` in raw) && !Object.is(value, local)) { local = value; trigger(); } i.emit(`update:${name}`, value); } };
  });
}
/** v-bind() inside a style block. */
export const bindStyles = (map) => Object.keys(map).length ? { created() { for (const [name, path] of Object.entries(map)) this.$watch(() => path.split(".").reduce((v, k) => v?.[k], this), (v) => document.documentElement.style.setProperty(name, v), { immediate: true }); } } : {};
