/* Changed for the portfolio demo. See license-notes.txt. */
import Plugin from "./plugin.js";
import { dom, StyleManager, tmpl, generateRandom } from "./utils.js";
import { path } from "./fs.js";
import { frame } from "../frame.ts";
import { ask } from "../host.ts";


export class Folder extends Plugin {
  constructor(name, children) {
    super();

    this.name = name;
    this.children = children;
  }

  initialize() {
    for (let child of this.children) {
      child.init(this.builder);
    }
  }
}

export class BasePage extends Plugin {
  constructor(name, config) {
    super();

    this.name = name;
    this.config = config;

    this.$pageID = generateRandom(5);
  }

  setup(container) {}

  onOpen() {}
  onToggle(shown) {}
  onClose() {}
}

export class BuilderPage extends BasePage {
  constructor(...args) {
    super(...args);
    this.selectedEl = null;
    this.highlightEl = null;
  }

  setup(container) {
    super.setup(container);

    this.iframe = $(frame("w-100 h-100"));

    container.append(this.iframe);
    this.iframe.on("load", this.setupAssets.bind(this));
  }

  initialize() {
    this.StyleManager = new StyleManager(this.builder);
    this.builder.emit("builder.page:init", this);
  }

  setupAssets() {
    let assets = this.config.assets;
    if (!assets) return;

    let doc = this.iframe.get(0).contentDocument;

    let head = $(doc).find("head");
    if (assets.css) {
      for (let style of assets.css) {
        head.append(
          $(
            dom.$link({
              rel: "stylesheet",
              href: style,
            })
          )
        );
      }
    }
    if (assets.js) {
      for (let script of assets.js) {
        head.append($(dom.$script({ src: script })));
      }
    }
  }

  async onOpen() {
    await this.builder.Builder._loadIframe(
      this.config.contentUrl,
      null, this
    );
    // this.render();
    // this.StyleManager.init(this.iframe.get(0).contentDocument);
    this.builder.emit("builder.page:load", this);
  }

  get content() {
    let content = this.config.content;
    if (typeof content == "function") {
      return content();
    } else {
      return content;
    }
  }

  async getContent() {
    let content = await this.content;
    if (!content && this.config.contentUrl) {
      let resp = await fetch(this.config.contentUrl);
      content = await resp.text();
    }
    return content;
  }
}

export class Page extends Plugin {
  constructor(name, config) {
    super();

    this.name = name;
    this.config = config;

    this.iframe = $(
      dom.iframe({
        class: "col",
        onmouseenter: () => {
          this.builder.Builder.currentPageName = this.url;
        },
      }).node
    );

    this.iframe.on("load", () => {
      let assets = this.config.assets;
      if (!assets) return;

      let doc = this.iframe.get(0).contentWindow.document;

      let head = $(doc).find("head");
      if (assets.css) {
        for (let style of assets.css) {
          head.append(
            $(
              dom.$link({
                rel: "stylesheet",
                href: style,
              })
            )
          );
        }
      }
      if (assets.js) {
        for (let script of assets.js) {
          head.append($(dom.$script({ src: script })));
        }
      }
    });

    this.selectedEl = null;
    this.highlightEl = null;

    this.showing = false;
  }

  initialize() {
    this.StyleManager = new StyleManager(this.builder);
    this.builder.emit("builder.page:init", this);
  }

  async load(callback) {
    await this.builder.Builder._loadIframe(
      this.config.contentUrl,
      callback,
      this
    );
    this.render();
    // this.StyleManager.init(this.iframe.get(0).contentDocument);
    this.builder.emit("builder.page:load", this);
  }

  toggle() {
    this.builder.emit("builder.page:toggle.before", this);
    if (this.showing === false) {
      $("#editors").append(this.iframe);
      this.render();
      this.showing = true;
    } else {
      this.iframe.remove();
      this.showing = false;
    }
    this.builder.emit("builder.page:toggle", this, this.showing);
  }

  render() {
    // $("#highlight-box").css({ display: "none" });
    // $("#select-box").css({ display: "none" });

    if (this.selectedEl) {
      this.builder.Builder.selectNode(this.selectedEl);
      this.builder.Builder.loadNodeComponent(this.selectedEl);
      this.builder.emit("builder.page:render", this);
    }
  }

  delete() {
    this.builder.emit("builder.page:delete.before", this);
    this.iframe.get(0).remove();
    this.builder.emit("builder.page:delete", this);
  }

  get title() {
    return this.config["title"] || capitalize(this.name);
  }

  get file() {
    return this.config["file"] || this.url;
  }

  get folder() {
    return this.config["folder"];
  }

  get assets() {
    return this.config["assets"] || [];
  }

  get content() {
    let content = this.config["content"];
    if (typeof content == "function") {
      return content();
    } else {
      return content;
    }
  }

  async getContent() {
    let content = await this.content;
    if (!content && this.config.contentUrl) {
      let resp = await fetch(this.config.contentUrl);
      content = await resp.text();
    }
    return content;
  }
}

const STAT = 0;

export class BaseFS {
  constructor() {}

  _makeRoot(root = new Map()) {
    root.set(STAT, {
      mode: 0o777,
      type: "dir",
      size: 0,
      ino: 0,
      mtimeMs: Date.now(),
    });
    return root;
  }
  activate(superblock = null) {
    if (superblock === null) {
      this._root = new Map([["/", this._makeRoot()]]);
    } else if (typeof superblock === "string") {
      this._root = new Map([["/", this._makeRoot(this.parse(superblock))]]);
    } else {
      this._root = superblock;
    }
  }
  get activated() {
    return !!this._root;
  }
  deactivate() {
    this._root = void 0;
  }
  size() {
    // subtract 1 to ignore the root directory itself from the count.
    return this._countInodes(this._root.get("/")) - 1;
  }
  _countInodes(map) {
    let count = 1;
    for (let [key, val] of map) {
      if (key === STAT) continue;
      count += this._countInodes(val);
    }
    return count;
  }
  autoinc() {
    let val = this._maxInode(this._root.get("/")) + 1;
    return val;
  }
  _maxInode(map) {
    let max = map.get(STAT).ino;
    for (let [key, val] of map) {
      if (key === STAT) continue;
      max = Math.max(max, this._maxInode(val));
    }
    return max;
  }
  print(root = this._root.get("/")) {
    let str = "";
    const printTree = (root, indent) => {
      for (let [file, node] of root) {
        if (file === 0) continue;
        let stat = node.get(STAT);
        let mode = stat.mode.toString(8);
        str += `${"\t".repeat(indent)}${file}\t${mode}`;
        if (stat.type === "file") {
          str += `\t${stat.size}\t${stat.mtimeMs}\n`;
        } else {
          str += `\n`;
          printTree(node, indent + 1);
        }
      }
    };
    printTree(root, 0);
    return str;
  }
  parse(print) {
    let autoinc = 0;

    function mk(stat) {
      const ino = ++autoinc;
      // TODO: Use a better heuristic for determining whether file or dir
      const type = stat.length === 1 ? "dir" : "file";
      let [mode, size, mtimeMs] = stat;
      mode = parseInt(mode, 8);
      size = size ? parseInt(size) : 0;
      mtimeMs = mtimeMs ? parseInt(mtimeMs) : Date.now();
      return new Map([[STAT, { mode, type, size, mtimeMs, ino }]]);
    }

    let lines = print.trim().split("\n");
    let _root = this._makeRoot();
    let stack = [
      { indent: -1, node: _root },
      { indent: 0, node: null },
    ];
    for (let line of lines) {
      let prefix = line.match(/^\t*/)[0];
      let indent = prefix.length;
      line = line.slice(indent);
      let [filename, ...stat] = line.split("\t");
      let node = mk(stat);
      if (indent <= stack[stack.length - 1].indent) {
        while (indent <= stack[stack.length - 1].indent) {
          stack.pop();
        }
      }
      stack.push({ indent, node });
      let cd = stack[stack.length - 2].node;
      cd.set(filename, node);
    }
    return _root;
  }
  _lookup(filepath, follow = true) {
    let dir = this._root;
    let partialPath = "/";
    let parts = path.split(filepath);
    for (let i = 0; i < parts.length; ++i) {
      let part = parts[i];
      dir = dir.get(part);
      if (!dir) throw new ENOENT(filepath);
      // Follow symlinks
      if (follow || i < parts.length - 1) {
        const stat = dir.get(STAT);
        if (stat.type === "symlink") {
          let target = path.resolve(partialPath, stat.target);
          dir = this._lookup(target);
        }
        if (!partialPath) {
          partialPath = part;
        } else {
          partialPath = path.join(partialPath, part);
        }
      }
    }
    return dir;
  }
  mkdir(filepath, { mode }) {
    if (filepath === "/") throw new EEXIST();
    let dir = this._lookup(path.dirname(filepath));
    let basename = path.basename(filepath);
    if (dir.has(basename)) {
      throw new EEXIST();
    }
    let entry = new Map();
    let stat = {
      mode,
      type: "dir",
      size: 0,
      mtimeMs: Date.now(),
      ino: this.autoinc(),
    };
    entry.set(STAT, stat);
    dir.set(basename, entry);
  }
  rmdir(filepath) {
    let dir = this._lookup(filepath);
    if (dir.get(STAT).type !== "dir") throw new ENOTDIR();
    // check it's empty (size should be 1 for just StatSym)
    if (dir.size > 1) throw new ENOTEMPTY();
    // remove from parent
    let parent = this._lookup(path.dirname(filepath));
    let basename = path.basename(filepath);
    parent.delete(basename);
  }
  readdir(filepath) {
    let dir = this._lookup(filepath);
    if (dir.get(STAT).type !== "dir") throw new ENOTDIR();
    return [...dir.keys()].filter((key) => typeof key === "string");
  }
  writeStat(filepath, size, { mode }) {
    let ino;
    try {
      let oldStat = this.stat(filepath);
      if (mode == null) {
        mode = oldStat.mode;
      }
      ino = oldStat.ino;
    } catch (err) {}
    if (mode == null) {
      mode = 0o666;
    }
    if (ino == null) {
      ino = this.autoinc();
    }
    let dir = this._lookup(path.dirname(filepath));
    let basename = path.basename(filepath);
    let stat = {
      mode,
      type: "file",
      size,
      mtimeMs: Date.now(),
      ino,
    };
    let entry = new Map();
    entry.set(STAT, stat);
    dir.set(basename, entry);
    return stat;
  }
  unlink(filepath) {
    // remove from parent
    let parent = this._lookup(path.dirname(filepath));
    let basename = path.basename(filepath);
    parent.delete(basename);
  }
  rename(oldFilepath, newFilepath) {
    let basename = path.basename(newFilepath);
    // Note: do both lookups before making any changes
    // so if lookup throws, we don't lose data (issue #23)
    // grab references
    let entry = this._lookup(oldFilepath);
    let destDir = this._lookup(path.dirname(newFilepath));
    // insert into new parent directory
    destDir.set(basename, entry);
    // remove from old parent directory
    this.unlink(oldFilepath);
  }
  stat(filepath) {
    return this._lookup(filepath).get(STAT);
  }
  lstat(filepath) {
    return this._lookup(filepath, false).get(STAT);
  }
  readlink(filepath) {
    return this._lookup(filepath, false).get(STAT).target;
  }
  symlink(target, filepath) {
    let ino, mode;
    try {
      let oldStat = this.stat(filepath);
      if (mode === null) {
        mode = oldStat.mode;
      }
      ino = oldStat.ino;
    } catch (err) {}
    if (mode == null) {
      mode = 0o120000;
    }
    if (ino == null) {
      ino = this.autoinc();
    }
    let dir = this._lookup(path.dirname(filepath));
    let basename = path.basename(filepath);
    let stat = {
      mode,
      type: "symlink",
      target,
      size: 0,
      mtimeMs: Date.now(),
      ino,
    };
    let entry = new Map();
    entry.set(STAT, stat);
    dir.set(basename, entry);
    return stat;
  }
  _du(dir) {
    let size = 0;
    for (const [name, entry] of dir.entries()) {
      if (name === STAT) {
        size += entry.size;
      } else {
        size += this._du(entry);
      }
    }
    return size;
  }
  du(filepath) {
    let dir = this._lookup(filepath);
    return this._du(dir);
  }
}

export class StorageHandler extends Plugin {
  constructor() {
    super();
    this.files = [];
  }

  async addFile(file) {
    if (await this.getFile(file.name, file.folder)) return file;
    await this.builder.emit("storage.file.add", file);
    this.files.push(file);
    this.builder.emit("storage.file.add", file);
    return file;
  }

  async getFile(fileName, folder = null) {
    return this.files.find((item) => {
      if (item.name == fileName) {
        if (folder !== null) {
          return item.folder == folder;
        }
        return true;
      } else {
        return false;
      }
    });
  }

  async removeFile(fileName, folder = null) {
    await this.builder.emit("storage.file.remove:before", fileName, folder);

    this.files = this.files.filter((item) => {
      if (item.name == fileName) {
        if (folder !== null) {
          return item.folder == folder;
        }
        return false;
      } else {
        return true;
      }
    });
    this.builder.emit("storage.file.remove", fileName, folder);
  }

  async renameFile(fileName, targetName, folder = null) {
    await this.builder.emit(
      "storage.file.rename:before",
      fileName,
      targetName,
      folder
    );

    this.files.forEach((item) => {
      if (item.name == fileName) {
        if (folder !== null && item.folder != folder) {
          return;
        }

        item.name = targetName;
      }
    });
    this.builder.emit("storage.file.rename", fileName, targetName, folder);
  }

  async getFiles(folder) {
    if (folder) {
      return this.files.filter((item) => {
        return item.folder === folder;
      });
    } else {
      return this.files;
    }
  }

  async removeFolder(folder) {
    await this.builder.emit("storage.folder.remove:before", folder);

    this.files = this.files.filter((item) => {
      return item.folder !== folder;
    });

    this.builder.emit("storage.folder:remove", folder);
  }

  async renameFolder(folder, newFolder) {
    await this.builder.emit("storage.folder.rename:before", folder, newFolder);

    this.files.filter((item) => {
      if (item.folder === folder) {
        item.config.folder = newFolder;
      }
    });

    this.builder.emit("storage.folder.rename", folder, newFolder);
  }
}

export class BrowserStorageHandler extends StorageHandler {
  constructor(useSession = false, storageKey = "vvvebjs_files") {
    super();

    this.key = storageKey;
    this.storage = useSession ? sessionStorage : localStorage;
  }

  init(builder) {
    this.builder = builder;
    this.loadStore();
  }

  loadStore() {
    let value = this.storage.getItem(this.key);
    if (value == undefined) {
      value = '{ "files": {} }';
    }

    this.#parseStore(value);
  }

  #parseStore(value) {
    let data = JSON.parse(value);

    for (let filePath in data.files) {
      let fileConfig = data.files[filePath];
      let index = filePath.lastIndexOf("/");
      let folder = filePath.substring(0, index);
      let fileName = filePath.substring(index + 1);

      fileConfig["folder"] = folder;

      let page = new Page(fileName, fileConfig);
      // console.log(page, this.builder);
      page.init(this.builder);
      this.files.push(page);
    }

    this.builder.on("storage.*", this.saveStore.bind(this));
  }

  saveStore() {
    let data = {
      files: {},
    };

    this.files.forEach((item) => {
      data.files[item.name] = item.config;
    });

    try {
      // console.log("Saving store:", data);
      this.storage.setItem(this.key, JSON.stringify(data));
    } catch (err) {
      alert(
        "[StorageHandler] Storing data failed.\nPerhaps you turned off storage access."
      );
    }
  }
}

export class FileManager {
  constructor(instance) {
    this.builder = instance;
    this.tree = false;
    this.currentPage = false;
    this.allowedComponents = {};
    this.$pages = [];
  }

  get pages() {
    return this.builder.storage.getFiles();
  }

  init(allowedComponents = {}) {
    let self = this;
    this.allowedComponents = allowedComponents;
    this.tree = $("#filemanager .tree > ol").html("");

    $(this.tree).on("click", "a", function (e) {
      e.preventDefault();
      return false;
    });

    $(this.tree).on("click", ".delete", function (e) {
      let element = $(e.target).closest("li");
      self.deletePage(element);
      e.preventDefault();
      return false;
    });

    $(this.tree).on("click", ".rename", function (e) {
      let element = $(e.target).closest("li");
      self.renamePage(element, e, false);
      e.preventDefault();
      return false;
    });

    $(this.tree).on("click", ".duplicate", function (e) {
      let element = $(e.target).closest("li");
      self.renamePage(element, e, true);
      e.preventDefault();
      return false;
    });

    $(this.tree).on("click", ".split", function () {
      let page = $(this).closest("li").data("file");
      if (page)
        self.loadPage(page, allowedComponents, undefined, undefined, true);
      return false;
    });

    $(this.tree).on("click", "li[data-page] label", function () {
      let page = $(this.parentNode).data("file");
      if (page) self.loadPage(page, allowedComponents);
      return false;
    });

    $(this.tree)
      .on("click", "li[data-component] label ", function (e) {
        let node = $(e.currentTarget.parentNode).data("node");

        delay(
          () =>
            self.builder.Builder.frameHtml.animate(
              {
                scrollTop: $(node).offset().top - $(node).height() / 2,
              },
              500
            ),
          500
        );

        node.click();
      })
      .on("mouseenter", "li[data-component] label", function (e) {
        let node = $(e.currentTarget.parentNode).data("node");

        delay(
          () =>
            self.builder.Builder.frameHtml.animate(
              {
                scrollTop: $(node).offset().top - $(node).height() / 2,
              },
              500
            ),
          1000
        );

        $(node).trigger("mousemove");
      });

    this.buildFolderList();
  }

  async deletePage(element) {
    let page = element[0].dataset;
    if (await ask(`Are you sure you want to delete "${element.find("label span").first().text()}"?`)) {
      let signal = new AbortController();
      await this.builder.emit("files:delete", page, signal);
      if (!signal.signal.aborted) {
        this.buildFolderList();
      }

      // await this.builder.emit("files:delete.before", page, signal);

      // fetch(this.builder.config.deleteUrl, {
      //   method: "POST",
      //   body: { file: data.file },
      //   signal: signal,
      // })
      //   .then((data) => {
      //     let bg = "bg-success";
      //     if (data.success) $("#top-panel .save-btn").attr("disabled", "true");
      //     else bg = "bg-danger";
      //     displayToast(bg, data.message ?? data);
      //     this.builder.emit("files:delete", page);
      //     element.remove();
      //   })
      //   .catch((data) => {
      //     displayToast("bg-danger", data.responseText);
      //   });
    }
  }

  friendlyName(name) {
    name = name.replaceAll("--bs-", "").replaceAll("-", " ").trim();
    return (name = name[0].toUpperCase() + name.slice(1));
  }

  async renamePage(element, e, duplicate = false) {
    let page = element[0].dataset;
    let current = element.find("label span").first().text();
    let newfile = await ask(`Enter new file name for "${current}":`, current);
    if (newfile) {
      let data = { page, newName: newfile, duplicate };
      let signal = new AbortController();

      // await this.builder.emit("files:rename.before", data);

      // if (duplicate) {
      //   let file = await this.builder.storage.getFile(page.file);
      //   let newFile = new BuilderPage(newfile, file.config);
      //   await this.builder.storage.addFile(newFile);
      // } else {
      //   await this.builder.storage.renameFile(page.file, newfile);
      // }

      await this.builder.emit("files:rename", data, signal);

      if (!signal.signal.aborted) {
      }
    }
  }

  async addPage(file, parentFolder) {
    if (!(file instanceof BuilderPage)) {
      file = new BuilderPage(file["name"], file);
    }

    file.init(this.builder);

    let name = file.name;
    let folder = this.tree;

    parentFolder = parentFolder || file.folder;

    // await this.builder.storage.addFile(file);
    if (parentFolder) {
      if (
        !(folder = this.tree.find('li[data-folder="' + parentFolder + '"]'))
          .length
      ) {
        file.folderTitle =
          parentFolder[0].toUpperCase() + parentFolder.slice(1);
        folder = $(tmpl("vvveb-filemanager-folder", file));
        this.tree.append(folder);
      }

      folder = folder.find("> ol");
    }

    folder.append(tmpl("vvveb-filemanager-page", file));
    this.builder.emit("files:page.add", name, await this.getPage(name), folder);
  }

  buildFolderList() {
    if (!this.tree) return;

    let main = (url, children, parentTree) => {
      parentTree.html("");
      for (let item of children) {
        let newUrl = url + "/" + item.name;

        if (item instanceof Folder) {
          let folder = $(
            tmpl("vvveb-filemanager-folder", {
              folder: item.name,
              folderTitle: capitalize(item.name),
            })
          );
          let tree = folder.find("ol");
          let showingContent = false;
          let toggleContent = (event) => {
            // if (!event.target.matches("label, input")) return;

            if (showingContent) {
              showingContent = false;
              tree.html("");
            } else {
              showingContent = true;
              main(newUrl, item.children, tree);
            }
          };

          folder.find("input").on("click", toggleContent);

          parentTree.append(folder);
        } else {
          parentTree.append(
            tmpl("vvveb-filemanager-page", {
              url: newUrl,
              file: item.$pageID,
              name: item.name,
              title: item.name,
            })
          );
          item.url = url;
        }
      }
    };
    main("", this.$pages, this.tree);
  }

  async addPages(...pages) {
    for (let page of pages) {
      if (page instanceof BasePage || page instanceof Folder) {
        if (!this.$pages.includes(page)) {
          this.$pages.push(page);
          page.init(this.builder);
        }
      }
    }
    this.buildFolderList();
  }

  addComponent(name, url, title, page) {
    $("[data-page='" + page + "'] > ol", this.tree).append(
      tmpl("vvveb-filemanager-component", {
        name: name,
        url: url,
        title: title,
      })
    );
  }

  loadComponents(allowedComponents = {}) {
    let frameBody = this.builder.Builder.frameBody;

    var tree = [];
    this.builder.getNodeTree(frameBody, tree, allowedComponents);

    var html = this.builder.drawComponentsTree(tree);
    $("[data-page='" + this.currentPage + "'] > ol", this.tree).replaceWith(
      html
    );
  }

  getCurrentUrl() {
    return this.getPageData("url");
  }

  async getPageData(key) {
    if (this.currentPage) {
      return (await this.builder.storage.getFile(this.currentPage))[key];
    }
  }

  async getCurrentFileName() {
    if (this.currentPage) {
      var folder = await this.builder.storage.getFile(this.currentPage)[
        "folder"
      ];
      folder = folder ? folder + "/" : "";
      return (
        folder + (await this.builder.storage.getFile(this.currentPage)["file"])
      );
    }
  }

  async loadPage(
    pageID,
    allowedComponents = false,
    disableCache = true,
    loadComponents = false,
    split = false
  ) {
    if (pageID == this.builder.Builder.page?.$pageID) return null;
    let page = this.getPage(pageID);
    if (!page) return;

    let pageEl = $("[data-file='" + pageID + "']", this.tree);
    //remove active from current active page
    $("[data-file]", this.tree).removeClass("active");
    //set loaded page as active
    pageEl.addClass("active");
    //open parent folder if closed
    $("> input[type=checkbox]", $(pageEl).parents("[data-folder]"))
      .prop("checked", true);

    this.currentPage = pageID;
    // var url = page["url"] || "";
    // $(".btn-preview-url").attr("href", url);

    // url =
    //   url +
    //   (disableCache
    //     ? (url.indexOf("?") > -1 ? "&r=" : "?r=") + Math.random()
    //     : "");

    if (!this.builder.Builder.pages.has(page.$pageID)) this.builder.Builder.addPage(page);
    this.builder.Builder.setPage(page.$pageID, split);
    // page.load(() => {
    //   if (loadComponents) {
    //     this.loadComponents(allowedComponents);
    //   }
    //   this.builder.SectionList.loadSections(allowedComponents);
    //   // page.StyleManager.init();
    // });

    this.builder.emit("files:page.load", page, pageEl);
  }

  reloadCurrentPage() {
    if (this.currentPage) return this.loadPage(this.currentPage);
  }

  getPage(pageID) {
    let targetPage;
    let main = (page) => {
      if (page instanceof Folder) {
        return page.children.find(main) != undefined;
      } else if (page instanceof BasePage) {
        if (page.$pageID == pageID) {
          targetPage = page;
          return true;
        }
      }
    };
    this.$pages.find(main);
    return targetPage;
  }

  scrollBottom() {
    var scroll = this.tree.parent();
    scroll.scrollTop(scroll.prop("scrollHeight"));
  }
}

function capitalize(name) {
  let handler = (split) => {
    split = new String(split);
    return split[0].toUpperCase() + split.slice(1).toLowerCase();
  };
  return name
    .split(" ")
    .map(handler)
    .join(" ")
    .split("-")
    .map(handler)
    .join(" ");
}

export class FSFileManager {
  constructor(instance) {
    this.builder = instance;
    this.tree = false;
    this.currentPage = false;
    this.allowedComponents = {};
  }

  get pages() {
    return this.buildFileList(this.fs);
  }

  get fs() {
    return this.builder.config.fs;
  }

  init(allowedComponents = {}) {
    let self = this;
    this.allowedComponents = allowedComponents;
    this.tree = $("#filemanager .tree > ol").html("");

    this.buildFolderList();

    $(this.tree).on("click", "a", function (e) {
      e.preventDefault();
      return false;
    });

    $(this.tree).on("click", ".delete", function (e) {
      let element = $(e.target).closest("li");
      self.deletePage(element);
      e.preventDefault();
      return false;
    });

    $(this.tree).on("click", ".rename", function (e) {
      let element = $(e.target).closest("li");
      self.renamePage(element, e, false);
      e.preventDefault();
      return false;
    });

    $(this.tree).on("click", ".duplicate", function (e) {
      let element = $(e.target).closest("li");
      self.renamePage(element, e, true);
      e.preventDefault();
      return false;
    });

    $(this.tree).on("click", ".split", function () {
      let page = $(this).closest("li").data("url");
      if (page)
        self.loadPage(page, allowedComponents, undefined, undefined, true);
      return false;
    });

    $(this.tree).on("click", "li[data-page] label", function () {
      let page = $(this.parentNode).data("url");
      if (page) self.loadPage(page, allowedComponents);
      return false;
    });

    $(this.tree)
      .on("click", "li[data-component] label ", function (e) {
        let node = $(e.currentTarget.parentNode).data("node");

        delay(
          () =>
            self.builder.Builder.frameHtml.animate(
              {
                scrollTop: $(node).offset().top - $(node).height() / 2,
              },
              500
            ),
          500
        );

        node.click();
      })
      .on("mouseenter", "li[data-component] label", function (e) {
        let node = $(e.currentTarget.parentNode).data("node");

        delay(
          () =>
            self.builder.Builder.frameHtml.animate(
              {
                scrollTop: $(node).offset().top - $(node).height() / 2,
              },
              500
            ),
          1000
        );

        $(node).trigger("mousemove");
      });
  }

  async deletePage(element) {
    let page = element[0].dataset;
    if (await ask(`Are you sure you want to delete "${element.find("label span").first().text()}"?`)) {
      let signal = new AbortController();

      await this.builder.emit("files:delete.before", page, signal);

      this.fs
        .unlink(page.dir)
        .then(() => {
          $("#top-panel .save-btn").attr("disabled", "true");

          displayToast("bg-success", "File Deleted.");
          this.builder.emit("files:delete", page);
          element.remove();
        })
        .catch((data) => {
          displayToast("bg-danger", data.responseText);
        });
    }
  }

  friendlyName(name) {
    name = name.replaceAll("--bs-", "").replaceAll("-", " ").trim();
    return (name = name[0].toUpperCase() + name.slice(1));
  }

  async renamePage(element, e, duplicate = false) {
    let page = element[0].dataset;
    let current = element.find("label span").first().text();
    let newfile = await ask(`Enter new file name for "${current}":`, current);
    if (newfile) {
      let data = { page, newfile: newfile, duplicate };

      await this.builder.emit("files:page.rename.before", { data });

      if (duplicate) {
        let file = await this.builder.storage.getFile(page.file);
        let newFile = new BuilderPage(newfile, file.config);
        await this.builder.storage.addFile(newFile);
      } else {
        await this.builder.storage.renameFile(page.file, newfile);
      }

      this.builder.emit("files:page.rename", req_data);
    }
  }

  async buildFolderList() {
    let fs = this.builder.config.fs;
    let main = async (dir, parentTree) => {
      parentTree.html("");
      for (let item of await fs.readdir(dir)) {
        let itemPath = path.join(dir, item);
        let stat = await fs.stat(itemPath);
        if (stat.type == "dir") {
          let folder = $(
            tmpl("vvveb-filemanager-folder", {
              folder: item,
              url: itemPath,
              folderTitle: capitalize(item),
            })
          );
          let tree = folder.find("ol");
          tree.get(0).classList.add("d-none");
          folder.find("label").on("click", async () => {
            if (tree.get(0).classList.toggle("d-none")) {
              tree.html("");
            } else {
              await main(itemPath, tree);
            }
          });
          parentTree.append(folder);
        } else {
          parentTree.append(
            tmpl("vvveb-filemanager-page", {
              url: itemPath,
              file: item,
              name: item,
              title: item,
            })
          );
        }
      }
    };
    await main("/", this.tree);
  }

  async addPages(pages) {
    for (let page of pages) {
      await this.addPage(page);
    }
  }

  addComponent(name, url, title, page) {
    $("[data-page='" + page + "'] > ol", this.tree).append(
      tmpl("vvveb-filemanager-component", {
        name: name,
        url: url,
        title: title,
      })
    );
  }

  loadComponents(allowedComponents = {}) {
    let frameBody = this.builder.Builder.frameBody;

    var tree = [];
    this.builder.getNodeTree(frameBody, tree, allowedComponents);

    var html = this.builder.drawComponentsTree(tree);
    $("[data-page='" + this.currentPage + "'] > ol", this.tree).replaceWith(
      html
    );
  }

  getCurrentUrl() {
    return this.getPageData("url");
  }

  async getPageData(key) {
    if (this.currentPage) {
      return (await this.builder.storage.getFile(this.currentPage))[key];
    }
  }

  async getCurrentFileName() {
    if (this.currentPage) {
      return path.basename(this.currentPage);
    }
  }

  reloadCurrentPage() {
    if (this.currentPage) return this.loadPage(this.currentPage);
  }

  getPage(url) {
    return new Page(path.basename(url), {
      url,
      folder: path.dirname(url),
      content: () => this.fs.readFile(url),
    });
  }

  async loadPage(
    pageUrl,
    allowedComponents = null,
    disableCache = true,
    loadComponents = false,
    split = false
  ) {
    if (pageUrl == this.builder.Builder.page?.pageUrl) return null;
    let fs = this.builder.config.fs;
    let page = this.getPage(pageUrl);
    page.init(this.builder);

    let pageEl = $("[data-url='" + pageUrl + "']", this.tree);
    //remove active from current active page
    $("[data-url]", this.tree).removeClass("active");
    //set loaded page as active
    pageEl.addClass("active");
    //open parent folder if closed
    $("> input[type=checkbox]", $(pageEl).parents("[data-folder]")).prop(
      "checked",
      true
    );

    this.currentPage = pageUrl;
    var url = page["url"] || "";
    $(".btn-preview-url").attr("href", url);

    url =
      url +
      (disableCache
        ? (url.indexOf("?") > -1 ? "&r=" : "?r=") + Math.random()
        : "");

    let pageItem = this.builder.Builder.addPage(pageUrl, page);
    this.builder.Builder.setPage(pageItem, split);

    pageItem.load(() => {
      if (loadComponents) {
        this.builder.FileManager.loadComponents(allowedComponents);
      }
      this.builder.SectionList.loadSections(allowedComponents);
      // pageItem.StyleManager.init();
    });

    this.builder.emit("files:page.load", pageUrl, page, pageEl);
  }

  scrollBottom() {
    var scroll = this.tree.parent();
    scroll.scrollTop(scroll.prop("scrollHeight"));
  }
}
