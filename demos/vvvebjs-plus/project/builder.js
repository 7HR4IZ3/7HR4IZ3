/* Changed for the portfolio demo. See license-notes.txt. */
import { dom, tmpl, isElement, SCREEN_SIZES } from "./utils.js";
import Plugin from "./plugin.js";

export class Builder {
  #currentPageID;

  constructor(instance) {
    this.builder = instance;
    this.component = {};
    this.dragMoveMutation = false;
    this.isPreview = false;
    this.allowResizeableElements = false;
    this.runJsOnSetHtml = false;
    this.designerMode = false;
    this.highlightEnabled = false;
    this.selectPadding = 0;
    this.leftPanelWidth = 275;
    this.ignoreClasses = ["clearfix"];
    this.pages = new Map();
    this.holdingCtrl = false;

    $(window).on("keydown", (ev) => {
      if (ev.originalEvent.key == "Control") {
        this.holdingCtrl = true;
      }
    });
    $(window).on("keyup", (ev) => {
      if (ev.originalEvent.key == "Control") {
        this.holdingCtrl = false;
      }
    });
  }

  async init(callback) {
    var self = this;

    self.pageName = "";
    self.initCallback = callback;

    self.loadControlGroups();
    self.loadBlockGroups();
    self.loadSectionGroups();

    self._initEditorManager();
    self._initDragdrop();
    self._initBox();
    await self._initCacheStorage();

    self.dragElement = null;
    self.highlightEnabled = true;
    self.leftPanelWidth = $("#left-panel").width();

    self.adjustListsHeight();
  }

  get selectedEl() {
    return this.page?.selectedEl;
  }

  set selectedEl(value) {
    this.page.selectedEl = value;
  }

  get highlightEl() {
    return this.page?.highlightEl;
  }

  set highlightEl(value) {
    this.page.highlightEl = value;
  }

  get currentPageID() {
    return this.#currentPageID;
  }

  set currentPageID(value) {
    if (value === this.#currentPageID) return;
    this.#currentPageID = value;
    this.builder.emit("builder:page.focus", value);
  }

  get iframe() {
    return this.page.iframe.get(0);
  }

  get page() {
    return this.pages.get(this.currentPageID)?.page;
  }

  addPage(page) {
    let container = $(
      dom.$div({
        class: "col",
        onmouseenter: () => {
          this.#currentPageID = page.$pageID;
        },
      })
    );
    this.builder.Gui.editors.node.append(container);
    page.setup(container);

    this.pages.set(page.$pageID, { page, container });
    this.builder.emit("builder:page.add", page);
    return page;
  }

  setPage($pageID, split) {
    if ($pageID == this.page?.$pageID) {
      return null;
    }

    let target = this.pages.get($pageID);
    if (!target) {
      throw new Error("Unable to load not added page.");
    }

    this.#currentPageID = $pageID;

    if (!split && this.holdingCtrl == false) {
      for (let other of this.pages.values()) {
        if (other !== target) this.#togglePage(other, true);
      }
    }

    if (!target.opened) {
      target.opened = true;
      target.page.onOpen();
    }

    this._addEditorItem(target.page);
    this.#togglePage(target, false);
    this.selectNode();
    this.builder.Breadcrumb.tree && this.builder.Breadcrumb.tree.html("");
    $("#highlight-box").hide();

    localStorage.setItem("vvveb.page", $pageID);
    this.builder.emit("builder:page.change", target.page);
  }

  #togglePage({ page, container }, isShown) {
    container = container.get(0);

    if (typeof isShown !== "boolean") {
      isShown = container.style.display == "block";
    }

    if (isShown) {
      container.style.display = "none";
    } else {
      container.style.display = "block";
    }
    page.onToggle(!isShown);
  }

  async _initCacheStorage() {
    this.cacheStorage = await caches.open("__vvveb_cache__");

    for (let key of await this.cacheStorage.keys()) {
      await this.cacheStorage.delete(key);
    }
  }

  _initEditorManager() {
    let self = this;
    this.editorTree = $("#editormanager .tree > ol").html("");

    $(this.editorTree).on("click", "a", function (e) {
      e.preventDefault();
      return false;
    });

    $(this.editorTree).on("click", ".close", function (e) {
      e.preventDefault();
      let element = $(e.target).closest("li");
      let pageID = element.attr("data-page");

      if (pageID) {
        let target = self.pages.get(pageID);
        target.page.onClose();
        target.container.remove();
        self.pages.delete(pageID);
      }

      element.remove();

      let lastPageID = Array.from(self.pages.keys()).at(-1);
      if (lastPageID) {
        self.setPage(lastPageID);
      }
      return false;
    });

    $(this.editorTree).on("click", "li[data-page] label", function () {
      let pageID = $(this.parentNode).data("page");
      if (pageID) {
        self.setPage(pageID, false);
      }
      return false;
    });
  }

  _addEditorItem(page) {
    let folder = this.editorTree;
    if (!folder.find(`li[data-page="${page.$pageID}"]`).get(0)) {
      folder.append(
        tmpl("vvveb-editormanager-page", {
          pageID: page.$pageID,
          title: page.name,
        })
      );
    }
    this.builder.emit("manager.editor:item.add", page.$pageID, folder);
  }

  /* controls */
  loadControlGroups() {
    let self = this;
    let componentsList = $(".components-list");
    componentsList.empty();
    let item = {};
    let count = 0;

    componentsList.each(function () {
      let list = $(this);
      let type = this.dataset.type;
      count++;

      for (let group in self.builder.ComponentsGroup) {
        list.append(
          `<li class="header" data-section="${group}"  data-search="">
                      <label class="header" for="${type}_comphead_${group}${count}">
                          ${group}<div class="header-arrow"></div>
                      </label>
                      <input class="header_check" type="checkbox" checked="true" id="${type}_comphead_${group}${count}">
                      <ol></ol>
                  </li>`
        );

        let componentsSubList = list.find(
          'li[data-section="' + group + '"]  ol'
        );

        let components = self.builder.ComponentsGroup[group];

        for (let i in components) {
          let componentType = components[i];
          let component = self.builder.Components.get(componentType);

          if (component) {
            item =
              $(`<li data-section="${group}" data-drag-type="component" data-type="${componentType}" data-search="${component.name.toLowerCase()}" title="${
                component.description || ""
              }">
                              <a href="#">${component.name}</a>
                          </li>`);

            if (component.image) {
              item.css({
                backgroundImage:
                  "url(" + (window.__shelf?.(component.image) || self.builder.imgBaseUrl + component.image) + ")",
                backgroundRepeat: "no-repeat",
              });
            }
            componentsSubList.append(item);
          }
        }
      }
    });
  }

  loadSectionGroups() {
    let self = this;
    var sectionsList = $(".sections-list");
    sectionsList.empty();
    var item = {};

    sectionsList.each(function () {
      var list = $(this);
      var type = this.dataset.type;

      for (let group in self.builder.SectionsGroup) {
        list.append(
          `<li class="header" data-section="${group}"  data-search="">
                      <label class="header" for="${type}_sectionhead_${group}">
                          ${group}<div class="header-arrow"></div>
                      </label>
                      <input class="header_check" type="checkbox" checked="true" id="${type}_sectionhead_${group}">
                      <ol></ol>
                  </li>`
        );

        var sectionsSubList = list.find('li[data-section="' + group + '"]  ol');
        let sections = self.builder.SectionsGroup[group];

        for (let i in sections) {
          let sectionType = sections[i];
          let section = self.builder.Sections.get(sectionType);

          if (section) {
            item =
              $(`<li data-section="${group}" data-type="${sectionType}" data-search="${section.name.toLowerCase()}">
                                      <a class="name" href="#">${
                                        section.name
                                      }</a>
                                      <a class="add-section-btn" href="" title="Add section"><i class="la la-plus"></i></a>
                                      <img class="preview" src="" loading="lazy">
                                  </li>`);

            if (section.image) {
              var image =
                (section.image.indexOf("/") == -1
                  ? self.builder.imgBaseUrl
                  : "") + section.image;

              item
                .css({
                  //backgroundImage: "url(" + (window.__shelf?.(image) || image) + ")",
                  backgroundRepeat: "no-repeat",
                })
                .find("img")
                .attr("src", image);
            }

            sectionsSubList.append(item);
          }
        }
      }
    });
  }

  loadBlockGroups() {
    let self = this;
    var blocksList = $(".blocks-list");
    blocksList.empty();
    var item = {};

    blocksList.each(function () {
      var list = $(this);
      var type = this.dataset.type;

      for (let group in self.builder.BlocksGroup) {
        list.append(
          `<li class="header" data-section="${group}"  data-search="">
                      <label class="header" for="${type}_blockhead_${group}">
                          ${group}<div class="header-arrow"></div>
                      </label>
                      <input class="header_check" type="checkbox" checked="true" id="${type}_blockhead_${group}">
                      <ol></ol>
                  </li>`
        );

        var blocksSubList = list.find('li[data-section="' + group + '"]  ol');
        let blocks = self.builder.BlocksGroup[group];

        for (let i in blocks) {
          let blockType = blocks[i];
          let block = self.builder.Blocks.get(blockType);

          if (block) {
            item =
              $(`<li data-section="${group}" data-drag-type="block" data-type="${blockType}" data-search="${block.name.toLowerCase()}">
                                      <a class="name" href="#">${block.name}</a>
                                      <img class="preview" src="" loading="lazy">
                                  </li>`);

            if (block.image) {
              var image =
                (block.image.indexOf("/") == -1
                  ? self.builder.imgBaseUrl
                  : "") + block.image;

              item
                .css({
                  backgroundImage: "url(" + (window.__shelf?.(image) || image) + ")",
                  backgroundRepeat: "no-repeat",
                })
                .find("img")
                .attr("src", image);
            }

            blocksSubList.append(item);
          }
        }
      }
    });
  }

  adjustListsHeight() {
    let lists = $(".drag-elements-sidepane > div:not(.block-preview)");
    let properties = $(".component-properties >.tab-content");
    let wHeight = $(window).height();

    function adjust(elements) {
      let maxOffset = 0;

      elements.each(function (i, e) {
        maxOffset = Math.max(maxOffset, e.getBoundingClientRect()["top"]);
      });

      elements.each(function (i, e) {
        e.style.height = wHeight - maxOffset + "px";
      });
    }

    adjust(lists);
    adjust(properties);
  }

  loadUrl(url, callback) {
    var self = this;
    $("#select-box").hide();

    self.initCallback = callback;
    if (this.builder.Builder.iframe.src != url)
      this.builder.Builder.iframe.src = url;
  }

  /* iframe */
  async _loadIframe(url, callback, page) {
    let self = this;
    // let fs = this.builder.config.fs;
    let iframe = (page || this.page).iframe.get(0);
    let FrameWindow = iframe.contentWindow;
    let FrameDocument = iframe.contentDocument;
    // self.iframe = this.documentFrame.get(0);

    if (url) {
      iframe.src = url;
    } else {
      $(FrameDocument)
        .find("html")
        .html(await page.getContent());
    }

    return $(iframe).on("load", function () {
      FrameWindow = iframe.contentWindow;
      FrameDocument = iframe.contentWindow.document;

      self.currentPageID = page.$pageID;
      let highlightBox = $("#highlight-box").hide();

        // FrameWindow.addEventListener("beforeunload", function (event) {
        //   if (self.builder.Undo.undoIndex >= 0) {
        //     let dialogText = "You have unsaved changes";
        //     event.returnValue = dialogText;
        //     return dialogText;
        //   }
        // });

        // self.builder.Gui.contextMenu.attach(FrameWindow, "contextmenu");

        // FrameWindow.addEventListener("unload", function () {
        //   // $(".loading-message").addClass("active");
        //   self.builder.Undo.reset();
        // });

        //prevent accidental clicks on links when editing text
        $(FrameDocument).on("click", "a", function (event) {
          if (self.builder.WysiwygEditor.isActive) {
            event.preventDefault();
            return false;
          }
        });

        $(iframe).on("scroll resize", function () {
          if (self.selectedEl) {
            let offset = self.selectedEl.offset();

            let iframe = self.page.iframe;
            let frameDoc = $(iframe.get(0).contentDocument);
            let ioffset = iframe.offset();

            let style = {
              top: ioffset.top + offset.top - frameDoc.scrollTop(),
              left: ioffset.left + offset.left - frameDoc.scrollLeft(),
              width: offset.width,
              height: offset.height,
            };

            $("#select-box").css(style);
          }

          if (self.highlightEl) {
            let offset = self.highlightEl.offset();
            let iframe = self.page?.iframe;
            if (!iframe) return;

            let frameDoc = $(iframe.get(0).contentDocument);
            let ioffset = iframe.offset();

            let style = {
              top: ioffset.top + offset.top - frameDoc.scrollTop(),
              left: ioffset.left + offset.left - frameDoc.scrollLeft(),
              width: offset.width,
              height: offset.height,
              position: "fixed",
            };

            highlightBox.css(style);
          }

          if ($(window).outerWidth() <= SCREEN_SIZES.md) {
            $("#toggle-left-column-btn").attr("data-bs-toggle", "offcanvas");
          } else {
            $("#toggle-left-column-btn").removeAttr("data-bs-toggle");
          }

          self.adjustListsHeight();
        });

        self.builder.WysiwygEditor.init(FrameDocument);
        self.builder.emit("wysisyg:init");

        self.page.StyleManager.init(FrameDocument);
        self.builder.emit("manager.style:init");

        self.builder.ColorPaletteManager.init(FrameDocument);
        self.builder.emit("manager.palette:init");

        self.builder.emit("builder:iframe.load");

        if (self.initCallback) self.initCallback();
        if (callback) callback();
      

      return self._frameLoaded();
    });
  }

  get frameDoc() {
    let pageID = this.#currentPageID;
    let target = this.pages.get(pageID);
    let FrameDocument = target?.page.iframe?.get(0).contentDocument;
    return $(FrameDocument);
  }
  get frameHtml() {
    return this.frameDoc.find("html");
  }
  get frameBody() {
    return this.frameDoc.find("body");
  }
  get frameHead() {
    return this.frameDoc.find("head");
  }

  _frameLoaded() {
    var _self = this.builder;
    var self = this.builder.Builder;

    // let mutationObserver = new MutationObserver(mutations => {
    //   mutations.forEach(item => {
    //     console.log(item, item.target instanceof Node)
    //     if (item.target) {
    //       _self.Undo.mutations.splice(++_self.Undo.undoIndex, _self.Undo.mutations.length - _self.Undo.undoIndex, item);
    //       self.frameBody.trigger("vvveb.undo.add", item);
    //     }
    //   })
    // })
    // mutationObserver.observe(
    //   self.frameDoc.get(0).querySelector("html"),
    //   { childList: true, attributes: true, subtree: true }
    // );
    // mutationObserver
    // let FrameDocument = self.iframe.contentWindow.document;

    // self.frameDoc = $(FrameDocument);
    // self.frameHtml = $(FrameDocument).find("html");
    // self.frameBody = $(FrameDocument).find("body");
    // self.frameHead = $(FrameDocument).find("head");

    // self.builder.Gui.contextMenu.attach(self.frameBody);

    //insert editor helpers like non editable areas
    self.frameHead.append(
      '<link data-vvveb-helpers href="' +
        'editor-helpers.css" rel="stylesheet">'
    );

    self._initHighlight();

    self.builder.emit("builder:iframe.loaded", self.frameDoc);
    $(".loading-message").removeClass("active");

    //enable save button only if changes are made
    self.frameBody.on("builder.undo.add builder.undo.restore", () => {
      if (this.builder.Undo.hasChanges()) {
        $("#top-panel .save-btn").removeAttr("disabled");
      } else {
        $("#top-panel .save-btn").attr("disabled", "true");
      }
    });
  }

  _getElementType(el) {
    //search for component attribute
    let componentName = "";
    let componentAttribute = "";

    try {
      !(el instanceof Element) && (el = el.get(0));
    } catch (err) {}

    if (el.attributes) {
      for (let attr of el.attributes) {
        let nodeName = attr.name;

        if (nodeName.indexOf("data-component") > -1) {
          componentName = nodeName.replace("data-component-", "");
        }

        if (nodeName.indexOf("data-v-") > -1) {
          componentAttribute =
            (componentAttribute ? componentAttribute + " - " : "") +
            nodeName.replace("data-v-", "") +
            " ";
        }

        if (nodeName == "id" && attr.value) {
          componentAttribute = `#${attr.value}`;
        }
      }
    }
    if (componentName != "") return componentName;
    let name = el.tagName;
    name = name.slice(0, 1).toUpperCase() + name.slice(1).toLowerCase();
    return (
      name +
      (componentName ? " - " + componentName : "") +
      (componentAttribute ? " - " + componentAttribute : "")
    );
  }

  loadNodeComponent(node) {
    let data = this.builder.Components.matchNode(node);
    let component;

    if (data) component = data.type;
    else component = this.builder.defaultComponent;
    this.builder.component = this.builder.Components.get(component);
    this.builder.Components.render(component);
  }

  moveNodeUp(node) {
    if (!node) {
      node = this.builder.Builder.selectedEl.get(0);
    }

    let oldParent = node.parentNode;
    let oldNextSibling = node.nextSibling;

    let next = $(node).prev();

    if (next.length > 0) {
      next.before(node);
    } else {
      $(node).parent().before(node);
    }

    let newParent = node.parentNode;
    let newNextSibling = node.nextSibling;

    this.builder.emit("builder:node.move", node, "up", {
      oldParent,
      oldNextSibling,
      newParent,
      newNextSibling,
    });

    this.builder.Undo.addMutation({
      type: "move",
      target: node,
      oldParent: oldParent,
      newParent: newParent,
      oldNextSibling: oldNextSibling,
      newNextSibling: newNextSibling,
    });
  }

  moveNodeDown(node) {
    if (!node) {
      node = this.builder.Builder.selectedEl.get(0);
    }

    let oldParent = node.parentNode;
    let oldNextSibling = node.nextSibling;

    let next = $(node).next();

    if (next.length > 0) {
      next.after(node);
    } else {
      $(node).parent().after(node);
    }

    let newParent = node.parentNode;
    let newNextSibling = node.nextSibling;

    this.builder.emit("builder:node.move", node, "down", {
      oldParent,
      oldNextSibling,
      newParent,
      newNextSibling,
    });

    this.builder.Undo.addMutation({
      type: "move",
      target: node,
      oldParent: oldParent,
      newParent: newParent,
      oldNextSibling: oldNextSibling,
      newNextSibling: newNextSibling,
    });
  }

  cloneNode(node) {
    if (!node) {
      node = this.builder.Builder.selectedEl;
    }

    let clone = node.clone();

    node.after(clone);

    node = clone.click();

    let element = clone.get(0);
    this.builder.emit("builder:node.clone", node.get(0), element);

    this.builder.Undo.addMutation({
      type: "childList",
      target: node.parentNode,
      addedNodes: [element],
      nextSibling: node.nextSibling,
    });
  }

  selectNode(node) {
    let self = this;

    if (!node) {
      $("#select-box").hide();
      return;
    }

    if (self.texteditEl && self.selectedEl.get(0) != node) {
      this.builder.WysiwygEditor.destroy(self.texteditEl);
      self.selectPadding = 0;
      $("#select-box").removeClass("text-edit").find("#select-actions").show();
      self.texteditEl = null;
    }

    let target = $(node);

    if (target) {
      self.selectedEl = target;

      try {
        let offset = target.offset();
        let iframe = self.page?.iframe;
        if (!iframe) return;

        let frameDoc = $(iframe.get(0).contentDocument);
        let ioffset = iframe.offset();

        let style = {
          top: ioffset.top + offset.top - frameDoc.scrollTop(),
          left: ioffset.left + offset.left - frameDoc.scrollLeft(),
          display: "block",
          width: target.outerWidth() + self.selectPadding * 2,
          height: target.outerHeight() + self.selectPadding * 2,
          position: "fixed",
        };
        $("#select-box").css(style);

        this.builder.Breadcrumb.loadBreadcrumb(target.get(0));
        $("#highlight-name").html(this._getElementType(node));
      } catch (err) {
        console.log(err);
        return false;
      }
    }
  }

  getPercent(width, against) {
    return `${(width / against) * 100}%`;
  }

  /* iframe highlight */
  _initHighlight() {
    let self = this;

    self.frameBody.on("mousemove dragover touchmove", function (event) {
      let target;
      if (
        self.highlightEnabled == true &&
        event.target &&
        isElement(event.target) &&
        event.originalEvent
      ) {
        self.highlightEl = target = $(event.target);
        let offset = target.offset();
        let height = target.outerHeight();
        let halfHeight = Math.max(height / 2, 50);
        let width = target.outerWidth();
        let halfWidth = Math.max(width / 2, 50);
        let prepend = true;

        let { x, y } = self.iframe.point(event.originalEvent);

        if (self.isResize) {
          if (!self.initialPosition) {
            self.initialPosition = { x, y };
          }

          let deltaX = x - self.initialPosition.x;
          let deltaY = y - self.initialPosition.y;

          offset = self.selectedEl.offset();

          width = self.initialSize.width;
          height = self.initialSize.height;

          switch (self.resizeHandler) {
            // top
            case "top-left":
              height -= deltaY;
              width -= deltaX;
              break;

            case "top-center":
              height -= deltaY;
              break;

            case "top-right":
              height -= deltaY;
              width += deltaX;
              break;

            // center
            case "center-left":
              width -= deltaX;
              break;

            case "center-right":
              width += deltaX;
              break;

            // bottom
            case "bottom-left":
              width -= deltaX;
              height += deltaY;
              break;

            case "bottom-center":
              height += deltaY;
              break;

            case "bottom-right":
              width += deltaX;
              height += deltaY;
              break;
          }

          if (self.resizeMode == "css") {
            self.selectedEl.css({
              width: self.getPercent(width, self.frameBody.outerWidth()),
              height: self.getPercent(height, self.frameBody.outerHeight()),
            });

          } else {
            self.selectedEl.attr({ width, height });
          }

          let ioffset = self.page.iframe.offset();
          $("#select-box").css({
            top: ioffset.top + offset.top - self.frameDoc.scrollTop(),
            left: ioffset.left + offset.left - self.frameDoc.scrollLeft(),
            width: width,
            height: self.selectedEl.outerHeight(),
          });
          let rect = self.selectedEl.get(0).getBoundingClientRect();

          let style = {
            top: rect.top - offset.top, // - self.frameDoc.scrollTop(),
            left: rect.left - offset.left, // - self.frameDoc.scrollLeft(),
            width: rect.width, //width,
            height: rect.height, //height,
            display:
              event.target.getAttribute("contenteditable") == false
                ? "none"
                : "block",
            "border-left": self.isDragging ? "3px dashed limegreen" : "",
          };

          $("#highlight-box").css(style);
          let n = self.selectedEl.get(0);

          if (event.ctrlKey) {
            n = self.highlightEl.get(0);
          }
          self.selectNode(n);
          self.loadNodeComponent(n);
        } //else
        if (self.isDragging) {
          var parent = self.highlightEl;

          try {
            if (offset.top < y - halfHeight || offset.left < x - halfWidth) {
              parent.append(self.dragElement);
              prepend = true;
              // self.dragElement.appendTo(parent);
            } else {
              prepend = false;
              // self.dragElement.prependTo(parent);
              parent.prepend(self.dragElement);
            }

            if (self.designerMode) {
              var parentOffset = self.dragElement.offsetParent().offset();

              self.dragElement.css({
                position: "absolute",
                left: x - (parentOffset.left - self.frameDoc.scrollLeft()),
                top: y - (parentOffset.top - self.frameDoc.scrollTop()),
              });
            }

            let ioffset = self.page.iframe.offset();
            $("#drop-highlight-box").css({
              position: "fixed",
              top: ioffset.top + offset.top - self.frameDoc.scrollTop(),
              left: ioffset.left + offset.left - self.frameDoc.scrollLeft(),
              width: width,
              height: "5px",
              display: "block",
              borderLeft: "2px dashed limegreen",
            });
          } catch (err) {
            // console.log(err);
            return false;
          }

          if (!self.designerMode && self.iconDrag) {
            self.iconDrag.css({
              left: x + self.leftPanelWidth + 10,
              top: y + 60,
            });
          }
        } //else //uncomment else to disable parent highlighting when dragging
        {
          //if text editor is open check if the highlighted element is not inside the editor
          if (self.builder.WysiwygEditor.isActive) {
            if (self.texteditEl?.get(0).contains(event.target)) {
              return true;
            }
          }

          if (!self.selectedEl) return;

          // let style = {
          //   top: offset.top - self.frameDoc.scrollTop(),
          //   left: offset.left - self.frameDoc.scrollLeft(),
          //   width: width,
          //   height: height,
          //   display: event.target.hasAttribute("contenteditable")
          //     ? "none"
          //     : "block",
          //   "border-left": self.isDragging ? "3px dashed limegreen" : "",
          // };
          let iframe = self.page.iframe;
          let frameDoc = $(iframe.get(0).contentDocument);
          let ioffset = iframe.offset();

          let style = {
            top: ioffset.top + offset.top - frameDoc.scrollTop(),
            left: ioffset.left + offset.left - frameDoc.scrollLeft(),
            width: width, //width,
            height: height, //height,
            display:
              event.target.getAttribute("contenteditable") == false
                ? "none"
                : "block",
            "border-left": self.isDragging ? "3px dashed limegreen" : "",
            position: "fixed",
          };

          $("#highlight-box").css(style);

          if (event.ctrlKey) {
            let n = self.highlightEl.get(0);
            self.selectNode(n);
            self.loadNodeComponent(n);
          }

          if (height < 50) {
            $("#section-actions").addClass("outside");
          } else {
            $("#section-actions").removeClass("outside");
          }

          event.target &&
            $("#highlight-name").html(self._getElementType(event.target));
        }
      }
    });

    self.frameHtml.on("mouseup dragend touchend", function () {
      self._endResize();
      $("#section-actions, #highlight-name").show();
      //on touch the click comes after this, and would land on the box if it came back here
      if (self.isDragging) $("#select-box").show();

      if (self.isDragging) {
        self.isDragging = false;
        self.highlightEnabled = true;
        $("#drop-highlight-box").hide();
        $("#highlight-box").css("border-left", "").hide();
        if (self.iconDrag) self.iconDrag.remove();
        $("#component-clone").remove();

        if (self.dragMoveMutation === false) {
          if (self.component.dragHtml || self.builder.dragHtml) {
            //if dragHtml is set for dragging then set real component html
            let newElement = $(self.component.html.node || self.component.html).clone();
            self.dragElement.replaceWith(newElement);
            self.dragElement = newElement;
          }

          if (self.component.afterDrop)
            self.dragElement = self.component.afterDrop(self.dragElement);
        }

        self.dragElement.css("border", "");

        let node = self.dragElement.get(0);
        self.selectNode(node);
        self.loadNodeComponent(node);

        if (self.dragMoveMutation === false) {
          self.builder.Undo.addMutation({
            type: "childList",
            target: node.parentNode,
            addedNodes: [node],
            nextSibling: node.nextSibling,
          });
        } else {
          self.dragMoveMutation.newParent = node.parentNode;
          self.dragMoveMutation.newNextSibling = node.nextSibling;

          self.builder.Undo.addMutation(self.dragMoveMutation);
          self.dragMoveMutation = false;
        }
      }
    });

    self.frameHtml.on("dblclick", function (event) {
      let target;
      if (self.isPreview == false) {
        if (!self.builder.WysiwygEditor.isActive) {
          self.selectPadding = 10;
          self.texteditEl = target = $(event.target);

          self.builder.WysiwygEditor.edit(self.texteditEl);

          //update select box when the text size is changed
          self.texteditEl.on("blur keyup paste input", () => self._updateSelectBox());
          self._updateSelectBox();

          $("#select-box").addClass("text-edit").find("#select-actions").hide();
          $("#highlight-box").hide();
        }
      }
    });

    self.frameHtml.on("click", function (event) {
      if (self.isPreview == false) {
        if (event.target) {
          if (self.builder.WysiwygEditor.isActive) {
            if (self.texteditEl?.get(0).contains(event.target)) {
              return true;
            }
          }
          //if component properties is loaded in left panel tab instead of right panel show tab
          if ($(".component-properties-tab").is(":visible"))
            //if properites tab is enabled/visible
            $(".component-properties-tab a").show().tab("show");
          self.selectNode(event.target);
          self.loadNodeComponent(event.target);

          if (
            self.allowResizeableElements ||
            self.builder.component.resizable
          ) {
            $("#select-box").addClass("resizable");
            self.resizeMode = self.builder.component.resizeMode || "css";
          } else {
            $("#select-box").removeClass("resizable");
          }
          $("#add-section-box").hide();
          event.preventDefault();
          self.builder.emit("gui:node.select", event.target);
          return false;
        }
      }
    });
  }

  //one step to undo for a whole resize, wherever the button is let go
  _endResize() {
    if (!this.isResize) return;
    this.isResize = false;
    let target = this.selectedEl.get(0);
    let newValue = target.getAttribute("style");
    if (newValue != this.initialStyle)
      this.builder.Undo.addMutation({
        type: "attributes",
        target,
        attributeName: "style",
        oldValue: this.initialStyle,
        newValue,
      });
    $("#section-actions, #highlight-name").show();
    this.selectNode(target);
  }

  _updateSelectBox() {
    let self = this;
    if (!self.texteditEl) return;
    var offset = self.selectedEl.offset();

    let ioffset = self.page.iframe.offset();

    $("#select-box").css({
      top: ioffset.top + offset.top - self.frameDoc.scrollTop() - self.selectPadding,
      left: ioffset.left + offset.left - self.frameDoc.scrollLeft() - self.selectPadding,
      width: self.texteditEl.outerWidth() + self.selectPadding * 2,
      height: self.texteditEl.outerHeight() + self.selectPadding * 2,
    });
  }

  _initBox() {
    let self = this;

    $("#toggle-resize-btn").on("mousedown", function (event) {
      self.allowResizeableElements = !self.allowResizeableElements;
      if (self.allowResizeableElements) {
        $("#select-box").addClass("resizable");
      } else {
        $("#select-box").removeClass("resizable");
      }
      event.preventDefault();
      return false;
    });

    $("#drag-btn").on("mousedown", function (event) {
      self.dragElement = self.selectedEl.css("position", "");
      self.isDragging = true;
      $("#section-actions, #highlight-name, #select-box").hide();

      let node = self.dragElement.get(0);

      self.dragMoveMutation = {
        type: "move",
        target: node,
        oldParent: node.parentNode,
        oldNextSibling: node.nextSibling,
      };

      //self.selectNode(false);
      event.preventDefault();
      return false;
    });

    $(".resize > div").on("mousedown", function (event) {
      $("#section-actions, #highlight-name, #highlight-box").hide();

      self.isResize = true;
      self.initialSize = {
        width: self.selectedEl.outerWidth(),
        height: self.selectedEl.outerHeight(),
      };
      self.initialPosition = false;
      self.initialStyle = self.selectedEl.attr("style");
      self.resizeHandler = this.className;
      self.resizeMode = self.builder.component?.resizeMode || "css";

      event.preventDefault();
      return false;
    });

    $("#down-btn").on("click", function (event) {
      $("#select-box").hide();

      self.moveNodeDown();

      event.preventDefault();
      return false;
    });

    $("#up-btn").on("click", function (event) {
      $("#select-box").hide();

      self.moveNodeUp();

      event.preventDefault();
      return false;
    });

    $("#clone-btn").on("click", function (event) {
      event.preventDefault();
      self.cloneNode();

      return false;
    });

    $("#parent-btn").on("click", function (event) {
      event.preventDefault();
      let node = self.selectedEl.parent().get(0);

      self.selectNode(node);
      self.loadNodeComponent(node);

      return false;
    });

    $("#delete-btn").on("click", function (event) {
      event.preventDefault();
      $("#select-box").hide();

      let node = self.selectedEl.get(0);

      self.builder.Undo.addMutation({
        type: "childList",
        target: node.parentNode,
        removedNodes: [node],
        nextSibling: node.nextSibling,
      });

      self.selectedEl.remove();
      self.selectNode(self.frameBody);
      self.loadNodeComponent(self.frameBody);
      return false;
    });

    var addSectionBox = $("#add-section-box");
    var addSectionElement = {};

    $("#add-section-btn").on("click", function (event) {
      addSectionElement = self.highlightEl;
      // let FrameWindow = self.iframe.contentWindow;

      var offset = $(addSectionElement).offset();
      // var top =
      //   offset.top -
      //   self.frameDoc.scrollTop() +
      //   addSectionElement.outerHeight();
      // var left =
      //   offset.left -
      //   self.frameDoc.scrollLeft() +
      //   addSectionElement.outerWidth() / 2 -
      //   addSectionBox.outerWidth() / 2;
      // var outerHeight = $(FrameWindow).height() + self.frameDoc.scrollTop();

      // //check if box is out of viewport and move inside
      // if (left < 0) left = 0;
      // if (top < 0) top = 0;
      // if (left + addSectionBox.outerWidth() > self.frameDoc.outerWidth())
      //   left = self.frameDoc.outerWidth() - addSectionBox.outerWidth();
      // if (
      //   top + addSectionBox.outerHeight() + self.frameDoc.scrollTop() >
      //   outerHeight
      // )
      //   top = top - addSectionBox.outerHeight();

      addSectionBox.css({
        top: "25%",
        left: "25%",
        display: "block",
      });

      event.preventDefault();
      return false;
    });

    $("#close-section-btn").on("click", function () {
      addSectionBox.hide();
    });

    function addSectionComponent(html, mode = "inside") {
      var node = $(html.node || html).clone();

      if (mode == "after") {
        addSectionElement.after(node);
      } else if (mode == "replace") {
        addSectionElement.replaceWith(node);
      } else {
        addSectionElement.append(node);
      }

      node = node.get(0);

      self.builder.Undo.addMutation({
        type: "childList",
        target: node.parentNode,
        addedNodes: [node],
        removedNodes:
          mode == "replace" ? [addSectionElement.get(0)] : undefined,
        nextSibling: node.nextSibling,
      });
    }

    $(".components-list li ol li", addSectionBox).on("click", function () {
      var html = self.builder.Components.get(this.dataset.type).html;

      addSectionComponent(
        html,
        $("[name='add-section-insert-mode']:checked").val()
      );

      addSectionBox.hide();
    });

    $(".blocks-list li ol li", addSectionBox).on("click", function () {
      var html = self.builder.Blocks.get(this.dataset.type).html;

      addSectionComponent(
        html,
        $("[name='add-section-insert-mode']:checked").val()
      );

      addSectionBox.hide();
    });

    $(".sections-list li ol li", addSectionBox).on("click", function () {
      var html = self.builder.Sections.get(this.dataset.type).html;

      addSectionComponent(
        html,
        $("[name='add-section-insert-mode']:checked").val()
      );

      addSectionBox.hide();
    });
  }

  /* drag and drop */
  _initDragdrop() {
    var self = this;
    self.isDragging = false;

    $(".drag-elements-sidepane ul > li > ol > li[data-drag-type]").on(
      "mousedown touchstart",
      function (event) {
        let $this = $(this),
          html;

        $("#component-clone").remove();
        $("#section-actions, #highlight-name, #select-box").hide();

        if ($this.data("drag-type") == "component") {
          self.component = self.builder.Components.get($this.data("type"));
        } else if ($this.data("drag-type") == "section") {
          self.component = self.builder.Sections.get($this.data("type"));
        } else if ($this.data("drag-type") == "block") {
          self.component = self.builder.Blocks.get($this.data("type"));
        }

        if (self.component.dragHtml) {
          html = self.component.dragHtml;
        } else if (self.builder.dragHtml) {
          html = self.builder.dragHtml;
        } else {
          html = self.component.html.node || self.component.html;
        }

        self.dragElement = $(html);
        //self.dragElement.css("border", "1px dashed #4285f4");

        if (self.component.dragStart)
          self.dragElement = self.component.dragStart(self.dragElement);

        self.isDragging = true;
        if (self.builder.dragIcon == "html") {
          self.iconDrag = $(html)
            .attr("id", "dragElement-clone")
            .css("position", "absolute");
        } else if (self.designerMode == false) {
          self.iconDrag = $('<img src=""/>')
            .attr({
              id: "dragElement-clone",
              src: $this
                .css("background-image")
                .replace(/^url\(['"](.+)['"]\)/, "$1"),
            })
            .css({
              "z-index": 100,
              position: "absolute",
              width: "64px",
              height: "64px",
              top: event.originalEvent.y,
              left: event.originalEvent.x,
            });
        }

        $("body").append(self.iconDrag);

        event.preventDefault();
        return false;
      }
    );

    $("body").on("mouseup dragend touchend", function () {
      self._endResize();
      if (self.iconDrag && self.isDragging == true) {
        self.isDragging = false;
        $("#component-clone").remove();
        $("#section-actions, #highlight-name, #select-box").show();
        self.iconDrag.remove();
        $("#drop-highlight-box, #highlight-box").hide();
        if (self.dragElement) {
          self.dragElement.remove();
        }
      }
    });

    $("body").on("mousemove dragover touchmove", function (event) {
      if (self.iconDrag && self.isDragging == true) {
        var x = event.clientX || event.originalEvent.clientX || 0;
        var y = event.clientY || event.originalEvent.clientY || 0;

        self.iconDrag.css({ left: x - 60, top: y - 30 });

        let elementMouseIsOver = document.elementFromPoint(x - 60, y - 40);

        //if drag elements hovers over iframe switch to iframe mouseover handler
        // return;
        if (elementMouseIsOver && elementMouseIsOver.tagName == "IFRAME") {
          self.frameBody.trigger("mousemove", event);
          event.stopPropagation();
          self.selectNode(false);
        }
      }
    });

    $(".drag-elements-sidepane ul > ol > li > li").on(
      "mouseup dragend touchend",
      function () {
        self.isDragging = false;
        $("#component-clone").remove();
        $("#section-actions, #highlight-name, #select-box").show();
      }
    );
  }

  removeHelpers(html, keepHelperAttributes = false) {
    //tags like stylesheets or scripts
    html = html.replace(/<[^>]+?data-vvveb-helpers.+?>/gi, "");
    //attributes
    if (!keepHelperAttributes) {
      html = html.replace(/\s*data-vvveb-\w+(=["'].*?["'])?\s*/gi, "");
    }

    return html;
  }

  getHtml(keepHelperAttributes = true) {
    var doc = this.builder.Builder.iframe.contentWindow.document;
    var hasDoctpe = doc.doctype !== null;
    var html = "";

    $("[contenteditable]", doc).removeAttr("contenteditable");
    $("[spellcheckker]", doc).removeAttr("spellcheckker");

    $(window).triggerHandler("vvveb.getHtml.before", doc);

    if (hasDoctpe)
      html =
        "<!DOCTYPE " +
        doc.doctype.name +
        (doc.doctype.publicId ? ' PUBLIC "' + doc.doctype.publicId + '"' : "") +
        (!doc.doctype.publicId && doc.doctype.systemId ? " SYSTEM" : "") +
        (doc.doctype.systemId ? ' "' + doc.doctype.systemId + '"' : "") +
        ">\n";

    this.builder.FontsManager.cleanUnusedFonts();

    html += doc.documentElement.outerHTML;
    html = this.removeHelpers(html, keepHelperAttributes);

    $(window).triggerHandler("vvveb.getHtml.after", doc);

    var filter = $(window).triggerHandler("vvveb.getHtml.filter", html);
    if (filter) return filter;

    return html;
  }

  setHtml(html) {
    //documentElement.innerHTML resets <head> each time and the page flickers
    //return window.FrameDocument.documentElement.innerHTML = html;
    let FrameDocument = this.builder.Builder.iframe.contentDocument;

    function getTag(html, tag, outerHtml = false) {
      let start = html.indexOf("<" + tag);
      let end = html.indexOf("</" + tag);

      if (start >= 0 && end >= 0) {
        if (outerHtml) return html.slice(start, end + 3 + tag.length);
        else return html.slice(html.indexOf(">", start) + 1, end);
      } else {
        return html;
      }
    }

    if (this.runJsOnSetHtml) this.frameBody.html(getTag(html, "body"));
    else FrameDocument.body.innerHTML = getTag(html, "body");

    //use outerHTML if you want to set body tag attributes
    //window.FrameDocument.body.outerHTML = getTag(html, "body", true);

    //set head html only if changed to avoid page flicker
    let headHtml = getTag(html, "head");
    if (FrameDocument.head.innerHTML != headHtml) {
      FrameDocument.head.innerHTML = getTag(html, "head");
      this.page.StyleManager.cssContainer = $("#vvvebjs-styles", FrameDocument);
    }
  }

  async saveAjax(fileName, startTemplateUrl, callback, saveUrl) {
    var data = {};
    let self = this;
    data["file"] =
      fileName && fileName != ""
        ? fileName
        : await self.builder.FileManager.getCurrentFileName();
    data["startTemplateUrl"] = startTemplateUrl;
    if (!startTemplateUrl || startTemplateUrl == null) {
      data["html"] = this.getHtml();
    }

    return $.ajax({
      type: "POST",
      url: saveUrl, //set your server side save script url
      data: data,
      cache: false,
    })
      .done(function (data) {
        if (callback) callback(data);
        self.builder.Undo.reset();
        $("#top-panel .save-btn").attr("disabled", "true");
      })
      .fail(function (data) {
        alert(data.responseText);
      });
  }

  setDesignerMode(designerMode = false) {
    this.designerMode = designerMode;
  }

  generateXPath(node) {
    let get_element_index = (node) => {
      let temp = [];

      for (let child of node.parentElement?.children || []) {
        if (typeof child !== "undefined") {
          if (child.tagName.toLowerCase() == node.localName) {
            temp.push(child);
          }
        }
      }
      return temp;
    };
    let temp_one = get_element_index(node);
    let last_node_index = Array.prototype.indexOf.call(temp_one, node);
    let current = "";
    let path;

    if (temp_one.length == 1) {
      path = "/" + node.localName;
    } else if (temp_one.length > 1) {
      last_node_index = last_node_index + 1;
      path = "/" + node.localName + "[" + last_node_index + "]";
    }

    while (node != document.html && node.parentNode !== null) {
      node = node.parentNode;
      /* When loop reaches the last element of the dom (body)*/
      if (node.localName == "body") {
        current = "/body";
        path = current + path;
        break;
      }
      /* if the node has id attribute and is not the last element */
      if (node.id != "" && node.localName != "body") {
        current = "/" + node.localName + "[@id='" + node.id + "']";
        path = current + path;
        break;
      }
      /* if the node has class attribute and has no id attribute or is not the last element */
      if (node.id == "" && node.localName != "body") {
        if (node.parentNode !== null) {
          let temp = get_element_index(node);
          let node_index = Array.prototype.indexOf.call(temp, node);

          if (temp.length == 1) {
            current = "/" + node.localName;
          } else if (temp.length > 1) {
            node_index = node_index + 1;
            current = "/" + node.localName + "[" + node_index + "]";
          }
        }
      }
      path = current + path;
    }
    return "/" + path;
  }
}
