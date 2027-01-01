/** The part of Vue Router the app uses, kept in memory so the page's address never changes. */
// @ts-nocheck
import { h, markRaw, reactive, ref, shallowRef } from "vue";
let router;
export const createWebHistory = () => null;
export const useRouter = () => router;
export function createRouter({ routes }) {
  const stack = [], view = shallowRef(null), route = reactive({ name: "", meta: {}, query: {} }), ears = [];
  const open = async (to) => { const found = routes.find((r) => r.name === to.name); const part = found.component.template ? found.component : (await found.component()).default; Object.assign(route, { name: found.name, meta: found.meta ?? {}, query: to.query ?? {} }); view.value = { part: markRaw(part), key: `${found.name}${stack.length}` }; ears.forEach((fn) => fn(found.name)); };
  router = {
    currentRoute: { _value: route }, route,
    async push(to) { stack.push(to); await open(to); }, async back() { if (stack.length > 1) stack.pop(); await open(stack.at(-1)); }, listen: (fn) => ears.push(fn),
    install(app) { app.config.globalProperties.$router = router; app.config.globalProperties.$route = route; app.component("router-view", { render() { const v = view.value; return v ? this.$slots.default({ Component: h(v.part, { key: v.key }), route }) : null; } }); },
  };
  return router;
}
void ref;
