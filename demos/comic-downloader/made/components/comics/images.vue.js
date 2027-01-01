
import { useModel as __useModel, bindStyles as __bind } from "vue";
const __base = {};
export default { ...__base, name: "images", __scopeId: "v-2", components: { ...(__base.components || {}),  },
  mixins: [__bind({})],
  template: " <v-navigation-drawer v-model=\"drawer\" location=\"right\" width=\"300\"> <v-list id=\"images-bar\"> <v-list-item v-for=\"item in images\" @click=\"item.onclick\" > <v-list-item-title v-if=\"item.img.title\"> {{ item.img.title }} </v-list-item-title> <v-img v-if=\"item.img.src\" :src=\"item.img.src\" cover position=\"top\" ></v-img> </v-list-item> </v-list> </v-navigation-drawer>\n",
  props: ["drawer","images"], emits: ["update:drawer","update:images"],
  setup(__props, __ctx) {
const drawer = __useModel(__props, "drawer");
const images = __useModel(__props, "images");

    return { drawer, images };
  },
};
