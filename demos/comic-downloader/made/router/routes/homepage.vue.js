import { ref } from "vue";
import { Dialog } from '@capacitor/dialog';
import { Directory } from "@capacitor/filesystem/dist/esm";
import { debounce } from "../../../project/utils";
import { cache } from "../../../project/stores/cache";
import { fs } from "../../../project/workers/filesystem";
import { useState } from "../../../project/stores/state";
import { useAppStore } from "../../../project/stores/app";
import { useSettings } from "../../../project/stores/settings";
import ComicList from "../../components/comics/list.vue.js";
const subscriptions = [];
const state = useState();
const app = useAppStore();
const settings = useSettings();
import { useModel as __useModel, bindStyles as __bind } from "vue";
const __base = {
    components: { ComicList },
    data: (vm) => {
      app.setHeader("Comics");
      const filterComics = debounce(() => {
        vm.applyFilters();
      });

      const revertFab = app.setFab({
        icon: "mdi-plus", shown: true,
        action: () => {
          vm.$router.push({ name: "create" });
        },
      });
      subscriptions.push(revertFab);

      const revertMenu = app.setMenu({
        icon: "mdi-magnify", shown: true,
        onclick: () => { vm.showSearch = !vm.showSearch }
      });
      subscriptions.push(revertMenu);

      return {
        showSearch: false, filterComics,
        comicCount: 0, loading: true, filter: "",
        comics: cache.get("comics") || state.comics
      }
    },
    async created() {
      if (!this.comics.length) {
        let comics = cache.get("comics");

        if (!comics?.length) {
          comics = await this.loadComics()
        }

        cache.set("comics", comics);
        state.comics = this.comics = comics;
        state.save();
      }

      this.loading = false;
    },
    methods: {
      applyFilters() {
        const comics = cache.get("comics");
        const filter = this.filter?.trim();
        if (filter && filter !== "") {
          this.comics = comics.filter(comic => {
            return (
              comic.name.toLowerCase().includes(filter.toLowerCase()) ||
              comic.folder?.name.toLowerCase().includes(filter.toLowerCase())
            )
          });
        } else {
          this.comics = [ ...comics ];
        }
      },
      async loadComics() {
        const comics = new Array();
        const files = await fs.readdir({
          path: settings.directory,
          directory: Directory.ExternalStorage,
        });

        for (const item of files) {
          const stat = await fs.stats({ path: item.uri });
  
          if (stat.type === "directory") {
            for (const comic of await this.loadFolder(item)) {
              comics.push(comic);
            }
          }
        };
  
        return comics;
      },
      async loadFolder(folder) {
        const entries = new Array();
        const children = await fs.readdir(
          { path: folder.uri }
        );
  
        for (const [index, child] of children.entries()) {
          const stat = await fs.stats({ path: child.uri });

          if (stat.type === "directory") {
            const images = await fs.readdir(
              { path: child.uri }
            );
            if (!images.length) continue;

            const entry = {
              index: this.comicCount++,
              thumbnail: { uri: images[0].uri },
              folder: {
                uri: folder.uri, name: folder.name
              }, uri: child.uri, name: child.name
            };
            entries.push(entry);
          } else {
            const entry = {
              uri: folder.uri, name: folder.name,
              index: this.comicCount++, shown: true,
              thumbnail: { uri: child.uri }, folder: null,
            };
            entries.push(entry);
            break;
          }
        }

        return entries;
      },
      async reloadComics({ done }) {
        // this.loading = true;

        const comics = await this.loadComics();

        cache.set("comics", comics);
        state.comics = this.comics = comics;
        state.save();

        this.applyFilters();

        // this.loading = false;
        done(true);
      },
      async deleteComic(comic) {
        const folder = comic.folder ? `${comic.folder.name} ` : "";
        const { value: confirmed } = await Dialog.confirm({
          title: 'Confirm', message:
            `Delete "${folder}${comic.name}"?`
        });
    
        if (confirmed) {
          await fs.rmdir({
            path: comic.uri,
            recursive: true
          });

          const comics = state.comics.filter(
            item => (item !== comic)
          );

          state.comics = this.comics = comics;
          cache.set("comics", comics); state.save();

          this.applyFilters();
        }
      }
    },
    unmounted() {
      // subscriptions.map(fn => fn());
    }
  };
export default { ...__base, name: "homepage", __scopeId: "v-12", components: { ...(__base.components || {}), ComicList },
  mixins: [__bind({})],
  template: " <v-container> <v-text-field clearable id=\"search\" v-show=\"showSearch\" label=\"Search comics\" variant=\"outlined\" v-model=\"filter\" :error=\"false\" :disabled=\"false\" prepend-icon=\"mdi-magnify\" @update:modelValue=\"filterComics\" ></v-text-field> <v-row dense id=\"comics\"> <template v-if=\"loading\"> <v-skeleton-loader class=\"mx-auto border\" type=\"card-avatar\" ></v-skeleton-loader> <v-skeleton-loader class=\"mx-auto border\" type=\"card-avatar\" ></v-skeleton-loader> <v-skeleton-loader class=\"mx-auto border\" type=\"card-avatar\" ></v-skeleton-loader> </template> <template v-else> <comic-list v-if=\"comics.length\" :comics=\"comics\" @reload=\"reloadComics\" @delete=\"deleteComic\" ></comic-list> <template v-else> <v-col cols=\"12\" style=\"margin-top: 6rem;\"> <v-icon>mdi-archive-alert</v-icon> </v-col> <v-col> No comic available </v-col> </template> </template> </v-row> </v-container>\n",
};
