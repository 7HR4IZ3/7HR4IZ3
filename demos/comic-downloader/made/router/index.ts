import {
  // createMemoryHistory,
  // createWebHashHistory,
  createWebHistory,
  createRouter
} from "vue-router";
import CreateView from "./subroutes/create.vue.js";

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: "/",
      name: "homepage",
      component: () => import("./routes/homepage.vue.js")
    },
    {
      path: "/favourites",
      name: "favourites",
      component: () => import("./routes/favourites.vue.js")
    },
    {
      path: "/settings",
      name: "settings",
      component: () => import("./routes/settings.vue.js")
    },

    {
      meta: { subroute: true },
      path: "/viewer", name: "viewer",
      component: () => import("./subroutes/viewer.vue.js")
    },
    {
      path: "/create",
      name: "create",
      meta: { subroute: true },
      component: CreateView
    }
  ]
});
