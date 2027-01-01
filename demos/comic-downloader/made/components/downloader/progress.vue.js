import { watch, ref } from "vue";
import { useModel as __useModel, bindStyles as __bind } from "vue";
const __base = {};
export default { ...__base, name: "progress", __scopeId: "v-5", components: { ...(__base.components || {}),  },
  mixins: [__bind({})],
  template: " <div class=\"progress\"> <v-progress-linear v-model=\"percentage\" striped height=\"25\"> <strong :style=\"'color: ' + (percentage <= 50 ? 'white' : 'black')\" >{{ Math.ceil(percentage) }}%</strong > </v-progress-linear> </div>\n",
  props: ["count","percentage"], emits: ["update:count","update:percentage"],
  setup(__props, __ctx) {
const color = ref("white");
const count = __useModel(__props, "count");
const percentage = __useModel(__props, "percentage");

    return { watch, ref, color, count, percentage };
  },
};
