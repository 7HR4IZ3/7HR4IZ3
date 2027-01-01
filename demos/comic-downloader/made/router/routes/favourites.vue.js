import { ref } from "vue";
import { useState } from "../../../project/stores/state";
import { useAppStore } from "../../../project/stores/app";
import { useSettings } from "../../../project/stores/settings";
import ComicList from "../../components/comics/list.vue.js";
import { useModel as __useModel, bindStyles as __bind } from "vue";
const __base = {};
export default { ...__base, name: "favourites", __scopeId: "v-13", components: { ...(__base.components || {}), ComicList },
  mixins: [__bind({})],
  template: " <v-container> <v-row dense id=\"comics\"> <comic-list v-if=\"comics.length\" :comics=\"comics\" @reload=\"reloadComics\" :hideDelete=\"true\" ></comic-list> <template v-else> <v-col cols=\"12\" style=\"margin-top: 6rem;\"> <v-icon>mdi-archive-alert</v-icon> </v-col> <v-col> No bookmark available </v-col> </template> </v-row> </v-container>\n",
  props: [], emits: [],
  setup(__props, __ctx) {
const state = useState();
const settings = useSettings();
const comics = ref(state.bookmarks.filter(item => {
    return item.type === "chapter";
  }));
const app = useAppStore();
app.setHeader("Favourites");
app.setMenu({ icon: "", shown: false, items: [], images: [], onclick() {} });
const revert = app.setFab({
    icon: "mdi-content-save",
    shown: false, action() {}
  });
function reloadComics() {}

    return { ref, useState, useAppStore, useSettings, state, settings, comics, app, revert, reloadComics };
  },
};
