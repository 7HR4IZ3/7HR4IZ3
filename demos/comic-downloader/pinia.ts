/** The part of Pinia the app uses. */
// @ts-nocheck
import { computed, reactive } from "vue";
export const defineStore = (_, { state, actions = {}, getters = {} }) => {
  let store; return () => { if (!store) { store = reactive(state()); for (const [k, fn] of Object.entries(actions)) store[k] = fn.bind(store); for (const [k, fn] of Object.entries(getters)) store[k] = computed(() => fn.call(store, store)); } return store; };
};
