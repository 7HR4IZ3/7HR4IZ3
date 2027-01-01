import { ref, watch } from "vue";
import { useAppStore } from "../../../project/stores/app";
import { useSettings } from "../../../project/stores/settings";
import ImagesBar from "../comics/images.vue.js";
import { cache } from "../../../project/stores/cache";
import { useModel as __useModel, bindStyles as __bind } from "vue";
const __base = {};
export default { ...__base, name: "bottom", __scopeId: "v-7", components: { ...(__base.components || {}), ImagesBar },
  mixins: [__bind({})],
  template: " <images-bar v-if=\"showImagesBar\" v-model:drawer=\"showImagesBar\" v-model:images=\"app.menu.images\" ></images-bar> <v-bottom-sheet v-model=\"drawer\"> <v-list id=\"bottom-bar\"> <v-list-item v-for=\"item in app.menu.items\" :prepend-icon=\"item.icon\" :append-icon=\"item.aicon\" @click.stop=\"handleClick(item)\" > <v-divider v-if=\"item.divider\"></v-divider> <v-list-item-title v-if=\"item.title\"> {{ item.title }} </v-list-item-title> <v-row v-if=\"item.items\"> <v-col v-for=\"subitem in item.items\"> <v-list-item :prepend-icon=\"subitem.icon\" :append-icon=\"subitem.aicon\" @click.stop=\"handleClick(subitem)\" > <v-list-item-title v-if=\"subitem.title\"> {{ subitem.title }} </v-list-item-title> </v-list-item> </v-col> </v-row> </v-list-item> </v-list> </v-bottom-sheet>\n",
  props: ["modelValue"], emits: ["update:modelValue"],
  setup(__props, __ctx) {
const app = useAppStore();
const drawer = __useModel(__props, "modelValue");
const settings = useSettings();
const showImagesBar = ref(false);
cache.set("navigator", showImagesBar)
function handleClick({ id, onclick }) {
    if (onclick) { return onclick() }

    drawer.value = false;
    if (id === "navigator") {
      showImagesBar.value = !showImagesBar.value;
    }
    
  }
watch(drawer, () => {
    if (drawer.value) {
      showImagesBar.value = false;
    }
  })

    return { ref, watch, useAppStore, useSettings, cache, app, drawer, settings, showImagesBar, handleClick };
  },
};
