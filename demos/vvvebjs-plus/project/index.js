import EventEmitter from "./events.js";
import {
  Components,
  Component,
  PagePropertiesConfigComponent,
} from "./component.js";
import { HTMLComponents } from "./components/html.js";
import {
  Undo,
  CodeEditor,
  Breadcrumb,
  SectionList,
  FontsManager,
  WYSIWYGEditor,
  BlocksManager,
  ContentManager,
  ColorPaletteManager,
} from "./utils.js";
import { BrowserStorageHandler, FileManager, FSFileManager } from "./files.js";
import { Gui, BuilderUI, BuilderUiModals } from "./gui.js";
import { Builder } from "./builder.js";

export class VvvebJS extends EventEmitter {
  constructor(config = {}) {
    super();
    this.config = {
      ...config,

      storage: config.storage || new BrowserStorageHandler(),
      themeBaseUrl: config.themeBaseUrl || "demo/landing/",
      components: [new HTMLComponents(), ...(config.components || [])],
      plugins: config.plugins || [],
      sections: config.sections || [],
      blocks: config.blocks || [],
      target: config.target || "#app",
    };
    this.defaultComponent = "_base";
    this.preservePropertySections = true;
    //icon = use component icon when dragging | html = use component html to create draggable element
    this.dragIcon = "html";
    //if empty the html of the component is used to view dropping in real time but for large elements it can jump around for this you can set a html placeholder with this option
    this.dragHtml = `<div style="background:limegreen;width:100%;height:3px;border:1px solid limegreen;box-shadow:0px 0px 2px 1px rgba(0,0,0,0.14);"></div>`;

    this.baseUrl = document.currentScript
      ? document.currentScript.src.replace(/[^\/]*?\.js$/, "")
      : "";
    this.imgBaseUrl = this.baseUrl + "lib/builder/";
    this.themeBaseUrl = this.config.themeBaseUrl || "demo/landing/";

    this.storage = this.config.storage;
    this.storage.init(this);
    this.emit("storage:init", this.storage);

    this.ComponentsGroup = {};
    this.SectionsGroup = {};
    this.BlocksGroup = {};

    this.Blocks = new BlocksManager();
    this.Sections = new BlocksManager();
    this.Components = new Components(this);

    this.Gui = new Gui(this);
    this.Undo = new Undo(this);
    this.Builder = new Builder(this);
    this.CodeEditor = new CodeEditor(this);
    this.WysiwygEditor = new WYSIWYGEditor(this);

    this.Breadcrumb = new Breadcrumb(this);
    this.SectionList = new SectionList(this);
    this.FileManager = new FileManager(this);
    // this.FileManager = new FSFileManager(this);

    this.FontsManager = new FontsManager(this);
    // this.StyleManager = new StyleManager(this);
    this.ContentManager = new ContentManager(this);
    this.ColorPaletteManager = new ColorPaletteManager(this);
  }

  async initialize() {
    this.Components._baseComponent = new Component();
    this.Components._baseComponent.init(this);

    this.loadPlugins();
    this.loadBlocks();
    this.loadComponents();
    this.loadSections();

    // if (!page) page = this.storage.files[0];

    await this.Builder.init();

    this.on("builder:page.focus", () => this.Gui.pageProperties.render());

    await this.Gui.init();
    this.Gui.pageProperties = new PagePropertiesConfigComponent();
    await this.Gui.pageProperties.init(this);
    this.emit("gui:init");

    await this.FileManager.init();
    this.emit("files:init");

    await this.SectionList.init();
    this.emit("sectionlist:init");

    await this.Breadcrumb.init();
    this.emit("breadcrumb:init");

    // this.FileManager.addPages(await this.storage.getFiles());

    // let page = localStorage.getItem("vvveb.page");
    // if (page) this.Builder.loadPage(page);

    await this.Breadcrumb.init();
  }

  mount(target) {
    $(target).append((this.$gui = $(BuilderUI())));
    $("body").append((this.$modals = $(BuilderUiModals())));

    this.initialize();
  }

  load(key) {
    for (let item of this.config[key]) {
      item.init(this);
    }
  }

  loadPlugins() {
    this.load("plugins");
  }

  loadComponents() {
    this.load("components");
  }

  loadSections() {
    this.load("sections");
  }

  loadBlocks() {
    this.load("blocks");
  }

  getNodeTree(node, parent, allowedComponents) {
    let self = this;

    function getNodeTreeTraverse(node, parent) {
      if (node.hasChildNodes()) {
        for (var j = 0; j < node.childNodes.length; j++) {
          let child = node.childNodes[j];
          let element, matchChild;

          //skip text and comments nodes
          if (child.nodeType == 3 || child.nodeType == 8) {
            continue;
          }

          if (
            child &&
            child["attributes"] != undefined &&
            (matchChild = self.Components.matchNode(child))
          ) {
            if (
              Array.isArray(allowedComponents) &&
              allowedComponents.indexOf(matchChild.type) == -1
            ) {
              element = getNodeTreeTraverse(child, parent);
              continue;
            }

            element = {
              name: matchChild.name,
              image: matchChild.image,
              type: matchChild.type,
              node: child,
              children: [],
            };

            element.children = [];
            parent.push(element);

            element = getNodeTreeTraverse(child, element.children);
          } else {
            element = getNodeTreeTraverse(child, parent);
          }
        }
      }

      return false;
    }

    getNodeTreeTraverse(node, parent);
  }

  drawComponentsTree(tree) {
    var j = 1;
    let self = this;
    var prefix = Math.floor(Math.random() * 100);

    function drawComponentsTreeTraverse(tree) {
      var html = $("<ol></ol>");
      j++;

      for (let i in tree) {
        var node = tree[i];
        var id = prefix + "-" + j + "-" + i;

        if (tree[i].children.length > 0) {
          var li = $(
            '<li data-component="' +
              node.name +
              '">\
								<label for="id' +
              id +
              '" style="background-image:url(' +
              self.imgBaseUrl +
              node.image +
              ')"><span>' +
              node.name +
              '</span></label>\
								<input type="checkbox" id="id' +
              id +
              '">\
							</li>'
          );
          li.append(drawComponentsTreeTraverse(node.children));
        } else {
          var li = $(
            '<li data-component="' +
              node.name +
              '" class="file">\
							<label for="id' +
              id +
              '" style="background-image:url(' +
              self.imgBaseUrl +
              node.image +
              ')"><span>' +
              node.name +
              '</span></label>\
							<input type="checkbox" id="id' +
              id +
              '">\
							</li>'
          );
        }

        li.data("node", node.node);
        html.append(li);
      }

      return html;
    }

    return drawComponentsTreeTraverse(tree);
  }
}

export default VvvebJS;

export * from "./gui.js";
export * from "./files.js";
export * from "./utils.js";
export * from "./component.js";
export { default as Plugin } from "./plugin.js";
