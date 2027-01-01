/** The libraries the pages expect to find on the window, in the order index.html loaded them. */
import jquery from "./vendor/jquery.js";
import Vue from "../mond/vendor/vue.js";
import VueRouter from "./vendor/vue-router.js";
Object.assign(window, { jQuery: jquery, $: jquery, Vue, VueRouter });
Vue.config.productionTip = false; Vue.config.devtools = false; Vue.use(VueRouter);
