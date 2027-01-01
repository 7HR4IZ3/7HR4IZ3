
import { useModel as __useModel, bindStyles as __bind } from "vue";
const __base = {};
export default { ...__base, name: "imageselect", __scopeId: "v-4", components: { ...(__base.components || {}),  },
  mixins: [__bind({})],
  template: " <v-card class=\"mx-auto\"> <v-container class=\"pa-1\"> <v-item-group v-model=\"selection\" multiple> <v-virtual-scroll :height=\"images.length ? '400' : ''\" :items=\"images\"> <template v-slot:default=\"{ item, index }\"> <v-item :key=\"index\" v-slot=\"{ isSelected, toggle }\"> <v-img :src=\"item.src\" cover class=\"text-right pa-2\" :style=\"isSelected ? '' : 'filter: blur(3px)'\" @click.stop=\"toggleItem(index, isSelected, toggle)\" > <v-btn :icon=\"isSelected ? 'mdi-image-minus' : 'mdi-image-plus'\" ></v-btn> </v-img> </v-item> </template> </v-virtual-scroll> </v-item-group> </v-container> </v-card>\n",
  props: ["images","selection"], emits: ["update:images","update:selection"],
  setup(__props, __ctx) {
const images = __useModel(__props, "images");
const selection = __useModel(__props, "selection");
const toggleItem = (index, isSelected, toggle) => {
    toggle();

    if (isSelected) {
      selection.value = selection.value
        .filter(i => (i !== index))
    } else {
      selection.value = [...selection.value, index];
    }
  }

    return { images, selection, toggleItem };
  },
};
