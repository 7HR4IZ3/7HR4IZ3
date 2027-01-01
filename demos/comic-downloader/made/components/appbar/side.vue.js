
import { useModel as __useModel, bindStyles as __bind } from "vue";
const __base = {
    data: () => ({
      items: [
        { text: 'Comics', icon: 'mdi-folder', location: "homepage" },
        { text: 'Favourites', icon: 'mdi-star', location: "favourites" },
        { text: 'Settings', icon: 'mdi-cog', location: "settings" }
      ],
    }),

    methods: {
      isActiveRoute({ location }) {
        const route = this.$router.currentRoute._value;
        return route.name === location;
      },
      setLocation(location) {
        if (location) {
          this.$router.push({ name: location });
        }
      }
    }
  };
export default { ...__base, name: "side", __scopeId: "v-6", components: { ...(__base.components || {}),  },
  mixins: [__bind({})],
  template: " <v-navigation-drawer temporary v-model=\"drawer\"> <v-list density=\"compact\" nav > <v-list-item v-for=\"(item, i) in items\" :key=\"i\" :value=\"item\" color=\"primary\" @click=\"setLocation(item.location)\" :active=\"isActiveRoute(item)\" > <template v-slot:prepend> <v-icon :icon=\"item.icon\"></v-icon> </template> <v-list-item-title>{{ item.text }}</v-list-item-title> </v-list-item> </v-list> </v-navigation-drawer>\n",
  props: ["modelValue"], emits: ["update:modelValue"],
  setup(__props, __ctx) {
const drawer = __useModel(__props, "modelValue");

    return { drawer };
  },
};
