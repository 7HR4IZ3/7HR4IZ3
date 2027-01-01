import { ref } from "vue";
import { useRouter } from "vue-router";
import { cache } from "../../../project/stores/cache";
import { useState } from "../../../project/stores/state";
import { fs } from "../../../project/workers/filesystem";
import { useModel as __useModel, bindStyles as __bind } from "vue";
const __base = {};
export default { ...__base, name: "list-item", __scopeId: "v-3", components: { ...(__base.components || {}),  },
  mixins: [__bind({})],
  template: " <div class=\"card-wrapper\"> <v-img :src=\"thumbnail\" height=\"200\" cover></v-img> <v-card-text @click=\"viewer()\"> <v-list-item> <template v-if=\"chapter.folder\"> <v-list-item-title> {{ chapter.folder.name }} </v-list-item-title> <v-list-item-subtitle> {{ chapter.name }} </v-list-item-subtitle> </template> <template v-else> <v-list-item-title> {{ chapter.name }} </v-list-item-title> </template> </v-list-item> <v-card-actions> <v-btn color=\"medium-emphasis\" size=\"small\" :icon=\"bookmarked ? 'mdi-star-minus' : 'mdi-star-plus' \" @click.stop=\"toggleBookmark()\" ></v-btn> <v-btn v-if=\"!!!hideDelete\" color=\"medium-emphasis\" icon=\"mdi-delete\" size=\"small\" @click.stop=\"emit('delete')\" ></v-btn> </v-card-actions> </v-card-text> </div>\n",
  props: ["chapter","hideDelete"], emits: ["delete","share","bookmark"],
  setup(__props, __ctx) {
const state = useState();
const router = useRouter();
const thumbnail = ref("");
const bookmarked = ref(false);
const emit = __ctx.emit;
const { chapter, hideDelete } = __props;
function viewer() {
    cache.set("active-comic", chapter);
    return router.push({ name: "viewer" });
  }
const bookmark = {
    thumbnail: { uri: chapter.uri },
    uri: chapter.uri, name: chapter.name,
    type: "chapter", folder: chapter.folder
  };
if (state.bookmarkExists(bookmark)) {
    bookmarked.value = true;
  }
const toggleBookmark = function() {
    if (bookmarked.value) {
      state.removeBookmark(bookmark);
      bookmarked.value = false;
    } else {
      state.addBookmark(bookmark);
      bookmarked.value = true;
    }
  }
fs.readFileAsURL({
    path: chapter.thumbnail.uri
  }).then(url => (thumbnail.value = url));

    return { ref, useRouter, cache, useState, fs, state, router, thumbnail, bookmarked, emit, viewer, bookmark, toggleBookmark };
  },
};
