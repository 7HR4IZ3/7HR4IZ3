import { useState } from "../../../project/stores/state";
import { fs } from "../../../project/workers/filesystem";
import ComicListItem from "./list-item.vue.js";
import { useModel as __useModel, bindStyles as __bind } from "vue";
const __base = {};
export default { ...__base, name: "list", __scopeId: "v-1", components: { ...(__base.components || {}), ComicListItem },
  mixins: [__bind({})],
  template: " <v-pull-to-refresh :pull-down-threshold=\"100\" @load=\"ev => emit('reload', ev)\" > <v-card v-for=\"item in comics\" :key=\"item.uri\" class=\"mb-2\" rounded=\"lg\" border> <comic-list-item :chapter=\"item\" :hideDelete=\"hideDelete\" @delete=\"emit('delete', item)\" ></comic-list-item> </v-card> </v-pull-to-refresh>\n",
  props: ["comics","hideDelete"], emits: ["reload","bookmark","delete"],
  setup(__props, __ctx) {
const state = useState();
const { comics, hideDelete } = __props;
const emit = __ctx.emit;

    return { useState, fs, state, emit };
  },
};
