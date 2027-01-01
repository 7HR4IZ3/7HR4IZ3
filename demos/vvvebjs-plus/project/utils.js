/* Changed for the portfolio demo. See license-notes.txt. */
import { TEMPLATES } from "./templates.js";
import Plugin from "./plugin.js";

var cache = {};
var startTag = "{%";
var endTag = "%}";
var re1 = new RegExp(`((^|${endTag})[^\t]*)'`, "g");
var re2 = new RegExp(`\t=(.*?)${endTag}`, "g");

export function generateRandom(length=10) {
  let randints = [];
  for (let i = 0; i < length; i++) {
    randints.push(Math.round(Math.random() * 9));
  }
  return randints.join("");
}

export function tmpl(str, data) {
  // Figure out if we're getting a template, or if we need to
  // load the template - and be sure to cache the result.
  var fn = /^[-a-zA-Z0-9]+$/.test(str)
    ? (cache[str] = cache[str] || tmpl(TEMPLATES[str])) // Generate a reusable function that will serve as a template
    : // generator (and which will be cached).
      new Function(
        "obj",
        `var p=[],print=function(){p.push.apply(p,arguments);};
         
        // Introduce the data as local variables using with(){}
        // Convert the template into pure JavaScript
        with(obj){p.push('${str
          .replace(/[\r\t\n]/g, " ")
          .split(startTag)
          .join("\t")
          .replace(re1, "$1\r")
          .replace(re2, "',$1,'")
          .split("\t")
          .join("');")
          .split(endTag)
          .join("p.push('")
          .split("\r")
          .join("\\'")}');}return p.join('');
	`
      );
  // Provide some basic currying to the user
  return data ? fn(data) : fn;
}

export class DOMElement {
  constructor(name, ...children) {
    this.name = name;
    this.setChildren(children);
  }

  setChildren(children) {
    this.node = document.createElement(this.name);
    for (let child of children) {
      if (child instanceof Element) {
        this.node.appendChild(child);
      } else if (
        child instanceof Object &&
        child.constructor == new Object().constructor
      ) {
        for (let attr in child) {
          let val = child[attr];
          if (typeof val == "function") {
            this.node[attr] = val.bind(this.node);
          } else {
            this.node.setAttribute(attr, val);
          }
        }
      } else if (child instanceof DOMElement) {
        this.node.appendChild(child.node);
      } else {
        this.node.appendChild(document.createTextNode(String(child)));
      }
    }
    this.children = this.node.childNodes;
  }

  toString() {
    return this.node.outerHTML;
  }
}

export class HTML {
  constructor() {
    let target = () => {};
    target.elem = new DOMElement("html");
    target.toString = target.elem.toString;

    return new Proxy(target, {
      get(object, name, target) {
        return (...children) => {
          let rawElement = false,
            element;
          if (name.startsWith("$")) {
            rawElement = true;
            name = name.slice(1);
          }
          element = new DOMElement(name, ...children);
          return rawElement ? element.node : element;
        };
      },
      apply(object, thisArgs, args) {
        object.elem.setChildren(args);
        return object.elem;
      },
    });
  }
}

export let dom = new HTML();

export var SCREEN_SIZES = {
  sm: 576,
  md: 768,
  lg: 992,
  xl: 1200,
  xxl: 1400,
};

export var delay = (function () {
  var timer = 0;
  return function (callback, ms) {
    clearTimeout(timer);
    timer = setTimeout(callback, ms);
  };
})();

export function isElement(obj) {
  return (
    typeof obj === "object" &&
    obj.nodeType === 1 &&
    typeof obj.style === "object" &&
    typeof obj.ownerDocument === "object" /* && obj.tagName != "BODY"*/
  );
}

export function displayToast(bg, message) {
  $("#top-toast .toast-body").html(message);
  $("#top-toast .toast-header")
    .removeClass(["bg-danger", "bg-success"])
    .addClass(bg);
  $("#top-toast .toast").addClass("show");
  delay(() => $("#top-toast .toast").removeClass("show"), 5000);
}

export function randomId(length) {
  let ret = [];
  for (let i = 0; i < length; i++) {
    ret.push(Math.floor(Math.random() * 10));
  }
  return ret.join("");
}

export function changeNodeName(node, newNodeName) {
  node = node.get(0);
  let newNode = document.createElement(newNodeName);

  Array.from(node.attributes).forEach((attr) =>
    newNode.setAttribute(attr.nodeName, attr.nodeValue)
  );
  Array.from(node.childNodes).forEach((child) => newNode.appendChild(child.cloneNode(true)));

  node.replaceWith(newNode);
  return newNode;
}

export let fontList = [
  {
    value: "",
    text: "Default",
  },
  {
    value: "Arial, Helvetica, sans-serif",
    text: "Arial",
  },
  {
    value: "'Lucida Sans Unicode', 'Lucida Grande', sans-serif",
    text: "Lucida Grande",
  },
  {
    value: "'Palatino Linotype', 'Book Antiqua', Palatino, serif",
    text: "Palatino Linotype",
  },
  {
    value: "'Times New Roman', Times, serif",
    text: "Times New Roman",
  },
  {
    value: "Georgia, serif",
    text: "Georgia, serif",
  },
  {
    value: "Tahoma, Geneva, sans-serif",
    text: "Tahoma",
  },
  {
    value: "'Comic Sans MS', cursive, sans-serif",
    text: "Comic Sans",
  },
  {
    value: "Verdana, Geneva, sans-serif",
    text: "Verdana",
  },
  {
    value: "Impact, Charcoal, sans-serif",
    text: "Impact",
  },
  {
    value: "'Arial Black', Gadget, sans-serif",
    text: "Arial Black",
  },
  {
    value: "'Trebuchet MS', Helvetica, sans-serif",
    text: "Trebuchet",
  },
  {
    value: "'Courier New', Courier, monospace",
    text: "Courier New",
  },
  {
    value: "'Brush Script MT', sans-serif",
    text: "Brush Script",
  },
];

export class BlocksManager {
  constructor() {
    this._blocks = {};
  }

  get(type) {
    return this._blocks[type];
  }

  add(type, data) {
    data.type = type;
    this._blocks[type] = data;
  }
}

export class SectionManager {
  constructor(target) {
    this.$target = target
  }

  get node() {
    return $(this.$target);
  }

  addSection(section) {
    this.node.append(section.initialize());
  }
}

export class Undo {
  constructor(builder) {
    this.builder = builder;
    this.mutations = [];
    this.undoIndex = -1;
    this.enabled = true;
  }
  /*		
	init: function() {
	}
	*/
  addMutation(mutation) {
    /*
			this.mutations.push(mutation);
			this.undoIndex++;
		*/
    this.mutations.splice(
      ++this.undoIndex,
      this.mutations.length - this.undoIndex,
      mutation
    );
    this.builder.Builder.frameBody.trigger("vvveb.undo.add", mutation);
  }

  restore(mutation, undo) {
    let FrameDocument = this.builder.Builder.iframe.contentWindow.document;
    let addedNodes, removedNodes, parent, sibling, value;
    switch (mutation.type) {
      case "childList":
        if (undo == true) {
          addedNodes = mutation.removedNodes;
          removedNodes = mutation.addedNodes;
        } //redo
        else {
          addedNodes = mutation.addedNodes;
          removedNodes = mutation.removedNodes;
        }

        if (addedNodes)
          for (let i in addedNodes) {
            let node = addedNodes[i];
            if (mutation.nextSibling) {
              mutation.nextSibling.parentNode.insertBefore(
                node,
                mutation.nextSibling
              );
            } else {
              mutation.target.append(node);
            }
          }

        if (removedNodes)
          for (let i in removedNodes) {
            let node = removedNodes[i];
            node.parentNode.removeChild(node);
          }
        break;
      case "move":
        if (undo == true) {
          parent = mutation.oldParent;
          sibling = mutation.oldNextSibling;
        } //redo
        else {
          parent = mutation.newParent;
          sibling = mutation.newNextSibling;
        }

        if (sibling) {
          sibling.parentNode.insertBefore(mutation.target, sibling);
        } else {
          parent.append(mutation.target);
        }
        break;
      case "characterData":
        mutation.target.innerHTML = undo
          ? mutation.oldValue
          : mutation.newValue;
        break;
      case "style":
        $("#vvvebjs-styles", FrameDocument).html(
          undo ? mutation.oldValue : mutation.newValue
        );
        break;
      case "attributes":
        value = undo ? mutation.oldValue : mutation.newValue;

        if (value || value === false || value === 0)
          mutation.target.setAttribute(mutation.attributeName, value);
        else mutation.target.removeAttribute(mutation.attributeName);

        break;
    }

    this.builder.Builder.frameBody.trigger("vvveb.undo.restore", mutation);
  }

  undo() {
    if (this.undoIndex >= 0) {
      this.restore(this.mutations[this.undoIndex--], true);
    }
  }

  redo() {
    if (this.undoIndex < this.mutations.length - 1) {
      this.restore(this.mutations[++this.undoIndex], false);
    }
  }

  hasChanges() {
    return this.mutations.length;
  }

  reset() {
    this.mutations = [];
    this.undoIndex = -1;
  }
}

export class StyleManager {
  constructor(instance) {
    this.builder = instance;
    this.styles = {};
    this.cssContainer = false;
    this.mobileWidth = "320px";
    this.tabletWidth = "768px";
    this.$selectorStates = new Map();
  }

  init(doc) {
    if (doc) {
      var style = false;
      var _style = false;

      //check if editor style is present
      for (let i = 0; i < doc.styleSheets.length; i++) {
        _style = doc.styleSheets[i];
        if (_style.ownerNode.id && _style.ownerNode.id == "vvvebjs-styles") {
          style = _style;
          break;
        }
      }

      //if style element does not exist create it
      if (!style) {
        this.cssContainer = $('<style id="vvvebjs-styles"></style>');
        $(doc.head).append(this.cssContainer);
        return this.cssContainer;
      }

      //if style exist then load all css styles for editor
      for (let j = 0; j < style.cssRules.length; j++) {
        media =
          typeof style.cssRules[j].media === "undefined"
            ? "desktop"
            : style.cssRules[j].media[0] === "screen and (max-width: 1220px)"
            ? "tablet"
            : style.cssRules[j].media[0] === "screen and (max-width: 320px)"
            ? "mobile"
            : "desktop";

        selector =
          media === "desktop"
            ? style.cssRules[j].selectorText
            : style.cssRules[j].cssRules[0].selectorText;
        styles =
          media === "desktop"
            ? style.cssRules[j].style
            : style.cssRules[j].cssRules[0].style;

        if (media) {
          this.styles[media] = {};
          if (selector) {
            this.styles[media][selector] = {};

            for (let k = 0; k < styles.length; k++) {
              property = styles[k];
              value = styles[property];

              this.styles[media][selector][property] = value;
            }
          }
        }
      }

      return (this.cssContainer = $("#vvvebjs-styles", doc));
    }
  }

  getSelectorForElement(element) {
    var currentElement = element;
    var selector = [];
    let self = this;

    while (currentElement.parentElement) {
      let elementSelector = "";
      let classSelector = Array.from(currentElement.classList)
        .map(function (className) {
          if (self.builder.Builder.ignoreClasses.indexOf(className) == -1) {
            return "." + className;
          }
        })
        .join("");

      //stop at a unique element (with id)
      if (currentElement.id) {
        elementSelector = "#" + currentElement.id;
        selector.push(elementSelector);
        break;
      } else if (classSelector) {
        //class selector
        elementSelector = classSelector;
      } else {
        //element (tag) selector
        var tag = currentElement.tagName.toLowerCase();
        //exclude top most element body unless the parent element is body
        if (tag != "body" || (tag == "body" && selector.length <= 1)) {
          elementSelector = tag;
        }
      }

      if (elementSelector) {
        selector.push(elementSelector);
      }

      currentElement = currentElement.parentElement;
    }

    return selector.reverse().join(" > ");
  }

  setStyle(element, styleProp, value) {
    let selector, selectorState;
    if (typeof element == "string") {
      selector = element;
    } else {
      selector = this.getSelectorForElement(element.get(0));
    }

    if ((selectorState = this.$selectorStates.get(element.get(0)))) {
      selector = selector + selectorState;
    }

    let media = $("#iframe-wrapper").hasClass("tablet")
      ? "tablet"
      : $("#iframe-wrapper").hasClass("mobile")
      ? "mobile"
      : "desktop";

    //styles[media][selector][styleProp] = value
    if (!this.styles[media]) {
      this.styles[media] = {};
    }
    if (!this.styles[media][selector]) {
      this.styles[media][selector] = {};
    }
    if (!this.styles[media][selector][styleProp]) {
      this.styles[media][selector][styleProp] = {};
    }
    this.styles[media][selector][styleProp] = value;

    this.generateCss(media);

    return element;
    //uncomment bellow code to set css in element's style attribute
    //return element.css(styleProp, value);
  }

  removeStyle(element, styleProp) {
    let selector, selectorState;
    if (typeof element == "string") {
      selector = element;
    } else {
      selector = this.getSelectorForElement(element.get(0));
    }

    if ((selectorState = this.$selectorStates.get(element.get(0)))) {
      selector = selector + selectorState;
    }

    let media = $("#iframe-wrapper").hasClass("tablet")
      ? "tablet"
      : $("#iframe-wrapper").hasClass("mobile")
      ? "mobile"
      : "desktop";

    if (!this.styles[media]) {
      return;
    }

    if (!this.styles[media][selector]) {
      return;
    }

    if (this.styles[media][selector][styleProp]) {
      delete this.styles[media][selector][styleProp];
    }

    this.generateCss(media);
    return element;
  }

  generateCss(media) {
    //var css = "";
    //for (selector in this.styles[media]) {

    //	css += `${selector} {`;
    //	for (property in this.styles[media][selector]) {
    //		value = this.styles[media][selector][property];
    //		css += `${property}: ${value};`;
    //	}
    //	css += '}';
    //}

    //this.cssContainer.html(css);

    //return element;
    var css = "";
    for (media in this.styles) {
      if (media === "tablet" || media === "mobile") {
        css += `@media screen and (max-width: ${
          media === "tablet" ? this.tabletWidth : this.mobileWidth
        }){`;
      }
      for (let selector in this.styles[media]) {
        css += `${selector} {`;
        for (let property in this.styles[media][selector]) {
          let value = this.styles[media][selector][property];
          css += `${property}: ${value};`;
        }
        css += "}";
      }
      if (media === "tablet" || media === "mobile") {
        css += `}`;
      }
    }

    this.cssContainer.html(css);
  }

  _getCssStyle(element, styleProp) {
    var value = "";
    var el = element.get(0);
    let selector;

    if (typeof element == "string") {
      selector = element;
    } else {
      selector = this.getSelectorForElement(el);
    }

    let media = $("#iframe-wrapper").hasClass("tablet")
      ? "tablet"
      : $("#iframe-wrapper").hasClass("mobile")
      ? "mobile"
      : "desktop";

    if (el.style && el.style.length > 0 && el.style[styleProp])
      //check inline
      var value = el.style[styleProp];
    else if (
      this.styles[media] !== undefined &&
      this.styles[media][selector] !== undefined &&
      this.styles[media][selector][styleProp] !== undefined
    ) {
      //check defined css
      var value = this.styles[media][selector][styleProp];
    } else if (window.getComputedStyle) {
      var value = document.defaultView.getDefaultComputedStyle
        ? document.defaultView
            .getDefaultComputedStyle(el, null)
            .getPropertyValue(styleProp)
        : window.getComputedStyle(el, null).getPropertyValue(styleProp);
    }

    return value;
  }

  getStyle(element, styleProp) {
    return this._getCssStyle(element, styleProp);
  }
}

export class ContentManager {
  getAttr(element, attrName) {
    return element.attr(attrName);
  }

  setAttr(element, attrName, value) {
    return element.attr(attrName, value);
  }

  setHtml(element, html) {
    return element.html(html);
  }

  getHtml(element) {
    return element.html();
  }

  setText(element, text) {
    return element.text(text);
  }

  getText(element) {
    return element.text();
  }
}

export class SectionList {
  constructor(instance) {
    this.builder = instance;
    this.selector = ".sections-container";
    this.allowedComponents = {};
    this.selected = null;
    this.dragover = null;
  }

  init(allowedComponents = {}) {
    let _this = this;
    this.allowedComponents = allowedComponents;

    $(this.selector)
      .on("click", "> div .controls", function (e) {
        var node = $(e.currentTarget.parentNode).data("node");
        if (node) {
          delay(
            () =>
              _this.builder.Builder.frameHtml.animate(
                {
                  scrollTop: $(node).offset().top - $(node).height() / 2,
                },
                500
              ),
            300
          );

          //node.click();
          _this.builder.Builder.selectNode(node);
          _this.builder.Builder.loadNodeComponent(node);
        }
      })
      .on("dblclick", "> div", function (e) {
        let node = $(e.currentTarget).data("node");
        node.click();
      });

    $(this.selector)
      .on("click", "li[data-component] label ", function (e) {
        let node = $(e.currentTarget.parentNode).data("node");

        delay(
          () =>
            _this.builder.Builder.frameHtml.animate(
              {
                scrollTop: $(node).offset().top - $(node).height() / 2,
              },
              1000
            ),
          300
        );

        node.click();
      })
      .on("mouseenter", "li[data-component] label", function (e) {
        let node = $($(e.currentTarget.parentNode).data("node"));
        node.css("outline", "1px dashed blue");
        /*
			delay(
				() => this.builder.Builder.frameHtml.animate({
					scrollTop: $(node).offset().top - ($(node).height() / 2)
				}, 500), 
			1000);

			$(node).trigger("mousemove");
			*/
      })
      .on("mouseleave", "li[data-component] label", function (e) {
        let node = $($(e.currentTarget.parentNode).data("node"));
        node.css("outline", "");
        if (node.attr("style") == "") node.removeAttr("style");
      });

    $(this.selector).on("dragstart", "> div", (e) => this.dragStart(e));
    $(this.selector).on("dragover", "> div", (e) => this.dragOver(e));
    $(this.selector).on("dragend", "> div", () => this.dragEnd());

    $(this.selector).on("click", ".delete-btn", function (e) {
      var section = $(e.currentTarget).parents(".section-item");
      var node = section.data("node");
      _this.builder.Undo.addMutation({
        type: "childList",
        target: node.parentNode,
        removedNodes: [node],
        nextSibling: node.nextSibling,
      });
      node.remove();
      section.remove();
      _this.builder.Builder.selectNode();

      e.stopPropagation();
      e.preventDefault();
    });

    $(".sections-list")
      .on("mouseenter", "li[data-section]", function () {
        var src = $("img", this).attr("src");
        $(".block-preview img").attr("src", src).show();
      })
      .on("mouseleave", "li[data-section]", function () {
        $(".block-preview img").attr("src", "").hide();
      });
    /*
		$(this.selector).on("click", ".up-btn", function (e) {
			var section = $(e.currentTarget).parents(".section-item");
			var node = section.data("node");
			this.builder.Builder.moveNodeUp(node);
			this.builder.Builder.moveNodeUp(section.get(0));
			
			e.preventDefault();
		});


		$(this.selector).on("click", ".down-btn", function (e) {
			var section = $(e.currentTarget).parents(".section-item");
			var node = section.data("node");
			this.builder.Builder.moveNodeDown(node);
			this.builder.Builder.moveNodeDown(section.get(0));
			
			e.preventDefault();
		});
		*/

    var self = this;
    $("#sections .sections-list").on(
      "click",
      " .add-section-btn",
      function (e) {
        e.preventDefault();

        var section = self.builder.Sections.get(this.parentNode.dataset.type);
        var node = $(section.html.node || section.html);
        var sectionType = node[0].tagName.toLowerCase();
        var afterSection = $(
          sectionType + ":last",
          self.builder.Builder.frameBody
        );

        if (afterSection.length) {
          afterSection.after(node);
        } else {
          if (sectionType != "footer") {
            afterSection = $("footer:first", self.builder.Builder.frameBody);

            if (afterSection.length) {
              afterSection.before(node);
            } else {
              $(self.builder.Builder.frameBody).append(node);
            }
          } else {
            $(self.builder.Builder.frameBody).append(node);
          }
        }

        self.builder.Builder.frameHtml.animate(
          {
            scrollTop: $(node).offset().top,
          },
          1000
        );

        delay(() => node.click(), 1000);

        node = node.get(0);
        self.builder.Undo.addMutation({
          type: "childList",
          target: node.parentNode,
          addedNodes: [node],
          nextSibling: node.nextSibling,
        });

        self.loadSections();
      }
    );

    $(this.selector).on("click", ".properties-btn", function (e) {
      var section = $(e.currentTarget).parents(".section-item");
      var node = section.data("node");
      node.click();

      e.preventDefault();
    });
  }

  getSections() {
    let FrameDocument = this.builder.Builder.iframe.contentWindow.document;

    var sections = [];
    var sectionList = $(
      "> section, > header, > footer, > main, > nav, > aside",
      FrameDocument.body
    );

    sectionList.each(function (i, node) {
      var id = node.id ? node.id : node.title ? node.title : node.className;
      if (!id) {
        id = "section-" + Math.floor(Math.random() * 10000);
      }
      var section = {
        name: id.replace(/[^\w+]+/g, " "),
        id: node.id,
        type: node.tagName.toLowerCase(),
        node: node,
      };
      sections.push(section);
    });

    return sections;
  }

  loadComponents(sectionListItem, section, allowedComponents = {}) {
    var tree = [];
    this.builder.getNodeTree(section, tree, allowedComponents);

    var html = this.builder.drawComponentsTree(tree);
    $("ol", sectionListItem).replaceWith(html);
  }

  addSection(data) {
    var section = $(tmpl("vvveb-section", data));
    section.data("node", data.node);
    $(this.selector).append(section);

    this.loadComponents(section, data.node, this.allowedComponents);
  }

  loadSections() {
    var sections = this.getSections();

    $(this.selector).html("");
    for (let i in sections) {
      this.addSection(sections[i]);
    }
  }

  //drag and drop
  dragOver(e) {
    e.preventDefault();
    if (e.currentTarget != this.dragover && e.currentTarget.classList.contains("section-item")) {
      if (this.dragover) {
        this.dragover.classList.remove("drag-over");
      }
      this.dragover = e.currentTarget;
      this.dragover.classList.add("drag-over");
    }
  }

  dragEnd() {
    if (this.dragover) {
      let parent = this.selected.parentNode;
      let selectedNode = $(this.selected).data("node");
      let replaceNode = $(this.dragover).data("node");
      let oldParent = selectedNode.parentNode;
      let oldNextSibling = selectedNode.nextSibling;

      if (this.dragover.offsetTop > this.selected.offsetTop) {
        //replace section item list
        parent.insertBefore(this.selected, this.dragover.nextElementSibling);
        //replace section
        replaceNode.parentNode.insertBefore(
          selectedNode,
          replaceNode.nextElementSibling
        );
      } else {
        //replace section item list
        parent.insertBefore(this.selected, this.dragover);
        //replace section
        replaceNode.parentNode.insertBefore(selectedNode, replaceNode);
      }

      this.dragover.classList.remove("drag-over");

      let node = selectedNode.get ? selectedNode.get(0) : selectedNode;

      this.builder.Undo.addMutation({
        type: "move",
        target: node,
        oldParent,
        oldNextSibling,
        newParent: node.parentNode,
        newNextSibling: node.nextSibling,
      });
      this.builder.Builder.selectNode();
    }

    this.selected = null;
    this.dragover = null;
  }

  dragStart(e) {
    this.selected = e.currentTarget;
  }
}

export class SectionGroup extends Plugin {}

export class BlocksGroup extends Plugin {}

export class Breadcrumb {
  constructor(instance) {
    this.builder = instance;
    this.tree = false;
  }

  init() {
    let self = this;
    this.tree = $(".breadcrumb-navigator > .breadcrumb").html("");

    $(this.tree)
      .on("click", ".breadcrumb-item", function (e) {
        let node = $(this).data("node");
        if (node) {
          node.click();

          delay(
            () =>
              self.builder.Builder.frameHtml.animate(
                {
                  scrollTop: $(node).offset().top - $(node).height() / 2,
                },
                500
              ),
            100
          );
        }
        e.preventDefault();
      })
      .on("mouseenter", ".breadcrumb-item", function () {
        let node = $($(this).data("node"));
        node.css("outline", "1px dashed blue");
        /*
			delay(
				() => this.builder.Builder.frameHtml.animate({
					scrollTop: $(node).offset().top - ($(node).height() / 2)
				}, 500),
			 1000);

			$(node).trigger("mousemove");
			*/
      })
      .on("mouseleave", ".breadcrumb-item", function () {
        let node = $($(this).data("node"));
        node.css("outline", "");
        if (node.attr("style") == "") node.removeAttr("style");
      });
  }

  addElement(data, element) {
    var li = $(tmpl("vvveb-breadcrumb-navigaton-item", data));
    li.data("node", element);
    $(this.tree).prepend(li);
  }

  loadBreadcrumb(element) {
    this.tree.html("");
    var currentElement = element;

    while (currentElement.parentElement) {
      this.addElement(
        {
          name: this.builder.Builder._getElementType(
            currentElement
          ).toLowerCase(),
        },
        currentElement
      );

      currentElement = currentElement.parentElement;
    }
  }
}

export class FontsManager {
  constructor(instance) {
    this.builder = instance;
    this.activeFonts = [];
    this.providers = {}; //{"google":GoogleFontsManager};
  }

  addProvider(provider, Obj) {
    this.providers[provider] = Obj;
  }

  //add also element so we can keep track of the used fonts to remove unused ones
  addFont(provider, fontFamily, element = false) {
    if (!provider) return;

    let providerObj = this.providers[provider];
    if (providerObj) {
      providerObj.addFont(fontFamily);
      this.activeFonts.push({ provider, fontFamily, element });
    }
  }

  removeFont(provider, fontFamily) {
    let providerObj = this.providers[provider];
    if (provider != "default" && providerObj) {
      providerObj.removeFont(fontFamily);
    }
  }

  //check if the added fonts are still used for the elements they were set and remove unused ones
  cleanUnusedFonts() {
    for (i in this.activeFonts) {
      let elementFont = this.activeFonts[i];
      if (elementFont.element) {
        //if (getComputedStyle(elementFont.element)['font-family'] != elementFont.fontFamily) {
        if (
          this.builder.Builder.currentPage.StyleManager.getStyle(
            element,
            "font-family"
          ) != elementFont.fontFamily
        ) {
          this.removeFont(elementFont.provider, elementFont.fontFamily);
        }
      }
    }
  }
}

export class ColorPaletteManager {
  constructor(instance) {
    this.builder = instance;
  }

  getAllCSSVariableNames(styleSheets = document.styleSheets, selector) {
    let cssVars = { font: {}, color: {}, dimensions: {} };
    for (var i = 0; i < styleSheets.length; i++) {
      try {
        let cssRules = styleSheets[i].cssRules;
        for (var j = 0; j < cssRules.length; j++) {
          try {
            let style = cssRules[j].style;
            if (
              selector &&
              cssRules[j].selectorText &&
              cssRules[j].selectorText != selector
            )
              continue;
            for (var k = 0; k < style.length; k++) {
              let name = style[k];
              let value = style.getPropertyValue(name).trim();
              let type = "";

              if (name.startsWith("--")) {
                //ignore bootstrap rgb variables
                if (name.endsWith("-rgb")) continue;
                //ignore variables depending on other variables
                if (value.startsWith("var(")) continue;

                let friendlyName = name
                  .replace("--bs-", "")
                  .replaceAll("-", " ");

                if (value.startsWith("#")) {
                  type = "color";
                } else if (value.indexOf('"') >= 0 || value.indexOf("'") >= 0) {
                  type = "font";
                } else if (
                  value.endsWith("em") > 0 ||
                  value.endsWith("px") > 0
                ) {
                  type = "dimensions";
                } else if (!isNaN(parseFloat(value))) {
                  type = "dimensions";
                }

                if (type) {
                  if (!cssVars[type]) cssVars[type] = {};
                  cssVars[type][name] = { value, type, friendlyName };
                }
              }
            }
          } catch (error) {}
        }
      } catch (error) {}
    }
    return cssVars;
  }

  getCssWithVars(styleSheets = document.styleSheets, vars) {
    let cssVars = {};
    let css = "";
    let cssStyles = "";
    for (var i = 0; i < styleSheets.length; i++) {
      try {
        let cssRules = styleSheets[i].cssRules;
        for (var j = 0; j < cssRules.length; j++) {
          try {
            let style = cssRules[j].style;
            //if (selector && cssRules[j].selectorText && cssRules[j].selectorText != selector) continue;
            cssStyles = "";
            for (var k = 0; k < style.length; k++) {
              let name = style[k];
              let value = style.getPropertyValue(name);
              if (name.startsWith("--bs-btn-")) {
                for (v in vars) {
                  if (value == vars[v]) {
                    cssVars[name] = v;
                    cssStyles += name + ":var(" + v + ");\n";
                  }
                }
              }
            }
            if (cssStyles) {
              css += cssRules[j].selectorText + "{\n";
              css += cssStyles;
              css += "}\n";
            }
          } catch (error) {}
        }
      } catch (error) {}
    }
    return cssVars;
  }

  init(document) {
    this.builder.Builder.selectedEl = $(document.body);
    this.builder.Components.render(
      "config/bootstrap",
      "#configuration .component-properties"
    );
  }
}

// Context Menu

export class Menu {
  #options = {
    fadeSpeed: 100,
    filter: function ($obj) {},
    above: true,
    left: true,
    preventDoubleContext: true,
    compress: true,
    event: "contextmenu",
  };

  constructor(config, children) {
    if (config instanceof Array) {
      this.children = config;
      this.config = children || {};
    } else {
      this.config = config;
      this.children = children;
    }
    this.currentContextSelector = undefined;
    this.functionCache = {};
    this.config = { ...this.#options, ...this.config };
  }

  createCallback(func, menu) {
    let _this = this;
    return function (event) {
      func(event, {
        menu: menu,
        selector: _this.currentContextSelector,
        Menu: _this,
      });
      menu.hide();
    };
  }

  attach(selector, event) {
    event && (this.config.event = event);
    $(selector).on(this.config.event, this.onContextMenu(selector));
  }

  initialize() {
    $(document).on("click", function () {
      $(".dropdown-context").fadeOut(this.config.fadeSpeed, function () {
        $(".dropdown-context")
          .css({ display: "" })
          .find(".drop-left")
          .removeClass("drop-left");
      });
    });

    if (this.config.preventDoubleContext) {
      $(document).on(this.config.event, ".dropdown-context", function (e) {
        e.preventDefault();
      });
    }

    $(document).on("mouseenter touchstart", ".dropdown-submenu", function () {
      let $sub = $(this).find(".dropdown-context-sub:first"),
        subWidth = $sub.width(),
        subLeft = $sub.offset().left,
        collision = subWidth + subLeft > window.innerWidth;
      if (collision) {
        $sub.addClass("drop-left");
      }
    });
  }

  buildMenu(data, id, subMenu) {
    let subClass = subMenu ? " dropdown-context-sub" : "",
      compressed = this.config.compress ? " compressed-context" : "",
      $menu = $(
        '<ul class="dropdown-menu dropdown-context' +
          subClass +
          compressed +
          '" id="dropdown-' +
          id +
          '"></ul>'
      );

    return this.buildMenuItems($menu, data, id, subMenu);
  }

  buildMenuItems($menu, data, id, subMenu, addDynamicTag) {
    let linkTarget = "";
    let $sub, $action;
    for (let item of data) {
      if (item instanceof SubMenu) {
        this.buildMenuItems($menu, item.children, id, subMenu, addDynamicTag);
      } else if (typeof item === "function") {
        let funcName;
        if (item.name === "") {
          // The function is declared like "foo = function() {}"
          for (let globalVar in window) {
            if (item == window[globalVar]) {
              funcName = globalVar;
              break;
            }
          }
        } else {
          funcName = item.name;
        }
        this.functionCache[funcName] = item;
        $menu.append(
          '<li class="dynamic-menu-src" data-src="' + funcName + '"></li>'
        );
      } else if (item.divider !== undefined) {
        let divider = '<li class="divider';
        divider += addDynamicTag ? " dynamic-menu-item" : "";
        divider += '"></li>';
        $menu.append(divider);
      } else if (item.header !== undefined) {
        let header = '<li class="nav-header';
        header += addDynamicTag ? " dynamic-menu-item" : "";
        header += '">' + item.header + "</li>";
        $menu.append(header);
      } else {
        if (item.href == undefined) {
          item.href = "#";
        }
        if (item.target !== undefined) {
          linkTarget = ' target="' + item.target + '"';
        }
        if (item.subMenu !== undefined) {
          let sub_menu = '<li class="dropdown-submenu';
          sub_menu += addDynamicTag ? " dynamic-menu-item" : "";
          sub_menu +=
            '"><a tabindex="-1" href="' +
            item.href +
            '">' +
            item.text +
            "</a></li>";
          $sub = sub_menu;
        } else {
          let element = "<li";
          element += addDynamicTag ? ' class="dynamic-menu-item"' : "";
          element +=
            '><a tabindex="-1" href="' + item.href + '"' + linkTarget + ">";
          if (item.icon !== undefined)
            element += '<span class="' + item.icon + '"></span> ';
          element += item.text + "</a></li>";
          $sub = $(element);
        }
        if (item.action !== undefined) {
          $action = item.action;
          $sub
            .find("a")
            .addClass("context-event")
            .on("click", this.createCallback($action, $menu));
        }
        $menu.append($sub);
        if (item.subMenu != undefined) {
          let subMenuData = this.buildMenu(item.subMenu, id, true);
          $menu.find("li:last").append(subMenuData);
        }
      }
      if (this.config.filter == "function") {
        this.config.filter($menu.find("li:last"));
      }
    }
    return $menu;
  }

  onContextMenu(selector) {
    let id;
    let _this = this;

    return (e) => {
      let data = _this.children;
      let $menu, $parentMenu;
      let builder = _this.config.builder;
      let options = _this.config;
      selector = selector || _this.config.selector;
      let target = builder.Builder.highlightEl || builder.Builder.selectedEl;
      _this.menu = $menu;

      if (data.id !== undefined && data.data !== undefined) {
        id = data.id;
        $menu = $("body")
          .find("#dropdown-" + id)
          .get(0);
        if (!$menu) {
          $menu = _this.buildMenu(data.data, id);
          $("body").append($menu);
        }
      } else {
        if (!id) {
          let d = new Date();
          id = d.getTime();
        }
        $("body")
          .find("#dropdown-" + id)
          .remove();
        $menu = _this.buildMenu(data, id);
        $("body").append($menu);
      }

      e.preventDefault();
      e.stopPropagation();
      _this.currentContextSelector = $(this);

      $(".dropdown-context:not(.dropdown-context-sub)").hide();

      let $dd = $("#dropdown-" + id);

      let page = builder.Builder.page;
      let iframe = page?.iframe;
      if (!iframe) return;

      let pageDoc = $(iframe.get(0).contentDocument);

      let ioffset = iframe.offset();

      pageDoc.find("body").on("click", (ev) => {
        if ($(ev.target).closest($menu.get(0))) {
          $menu.hide();
        }
      });

      $dd.find(".dynamic-menu-item").remove(); // Destroy any old dynamic menu items
      $dd.find(".dynamic-menu-src").each(function (idx, element) {
        let menuItems = _this.functionCache[$(element).data("src")](
          $(selector)
        );
        $parentMenu = $(element).closest(".dropdown-menu.dropdown-context");
        $parentMenu = _this.buildMenuItems(
          $parentMenu,
          menuItems,
          id,
          undefined,
          true
        );
      });

      if (typeof options.above == "boolean" && options.above) {
        $dd
          .addClass("dropdown-context-up")
          .css({
            top: ioffset.top + e.screenY - 70,
            left: ioffset.left + e.screenX - 13,
          })
          .fadeIn(options.fadeSpeed);
      } else if (typeof options.above == "string" && options.above == "auto") {
        $dd.removeClass("dropdown-context-up");
        var autoH = $dd.height() + 20;
        if (e.screenY + autoH > pageDoc.find("html").height()) {
          $dd
            .addClass("dropdown-context-up")
            .css({
              top: ioffset.top + e.screenY - 20 - autoH,
              left: ioffset.left + e.screenX - 13,
            })
            .fadeIn(options.fadeSpeed);
        } else {
          $dd
            .css({
              top: ioffset.top + e.screenY,
              left: ioffset.left + e.screenX,
            })
            .fadeIn(options.fadeSpeed);
        }
      }

      if (typeof options.left == "boolean" && options.left) {
        $dd
          .addClass("dropdown-context-left")
          .css({
            left: ioffset.left + e.screenX - $dd.width() - 70,
          })
          .fadeIn(options.fadeSpeed);
      } else if (typeof options.left == "string" && options.left == "auto") {
        $dd.removeClass("dropdown-context-left");
        var autoL = $dd.width() - 20;
        if (e.screenX + autoL > pageDoc.find("html").width()) {
          $dd.addClass("dropdown-context-left").css({
            left: ioffset.left + e.screenX - $dd.width() + 20,
          });
        }
      }
    };
  }
}

export class MenuItem {
  constructor(text, config) {
    if (typeof text === "string") {
      if (config) {
        this.text = text;
      } else {
        this.header = text;
      }
    } else if (typeof text === "boolean") {
      this.divider = text;
    }

    if (config) {
      if (config instanceof Array) {
        this.subMenu = config;
      } else if (typeof config === "function") {
        this.subMenu = [config];
      } else {
        Object.assign(this, config);
      }
    }
  }
}

export class SubMenu {
  constructor(header, config, children) {
    let defaultConfig = { divider: true, header: true };
    if (config instanceof Array) {
      this.children = config;
      this.config = { ...defaultConfig, ...(children || {}) };
    } else {
      this.config = { ...defaultConfig, ...config };
      this.children = children;
    }

    if (this.config.header) {
      this.children.splice(0, 0, new MenuItem(header));
    }

    if (this.config.divider) {
      this.children.splice(0, 0, new MenuItem(true));
    }
  }
}

export function MenuDivider() {
  return new MenuItem(true);
}

export function MenuHeader(text) {
  return new MenuItem(text);
}

export class CodeEditor {
  constructor(instance) {
    this.builder = instance;
    this.isActive = false;
    this.oldValue = "";
    this.doc = false;
  }

  init() {
    $("#vvveb-code-editor textarea").val(this.builder.Builder.getHtml());

    let self = this;
    $("#vvveb-code-editor textarea").off("keyup").keyup(function () {
      delay(() => self.builder.Builder.setHtml(this.value), 1000);
    });

    //load code on document changes
    this.builder.Builder.frameBody.on("vvveb.undo.add vvveb.undo.restore", () =>
      this.setValue()
    );
    //load code when a new url is loaded
    this.builder.Builder.page.iframe.on("load", () => this.setValue());

    this.isActive = true;
  }

  setValue() {
    if (this.isActive) {
      $("#vvveb-code-editor textarea").val(this.builder.Builder.getHtml());
    }
  }

  destroy() {
    this.isActive = false;
    // $("#vvveb-code-editor").hide()
  }

  toggle() {
    if (this.isActive != true) {
      return this.init();
    } else {
      this.destroy();
    }
  }
}

export class WYSIWYGEditor {
  constructor(instance) {
    this.builder = instance;
    this.isActive = false;
    this.oldValue = "";
    this.doc = false;
  }

  editorSetStyle(tag, style = {}, toggle = false) {
    let iframeWindow = this.builder.Builder.page?.iframe.get(0).contentWindow;
    let selection = iframeWindow.getSelection();
    let element = this.element;
    let range;

    if (!tag) {
      tag = "span";
    }

    if (selection.rangeCount > 0) {
      //check if the whole text is inside an existing node to use the node directly
      if (
        (selection.baseNode &&
          selection.baseNode.nextSibling == null &&
          selection.baseNode.previousSibling == null &&
          selection.anchorOffset == 0 &&
          selection.focusOffset == selection.baseNode.length) ||
        selection.anchorOffset == selection.focusOffset
      ) {
        element = selection.baseNode.parentNode;
      } else {
        element = document.createElement(tag);
        range = selection.getRangeAt(0);
        range.surroundContents(element);
        range.selectNodeContents(element.childNodes[0], 0);
      }
    }

    if (element && style) {
      for (let name in style) {
        if (!style[name] || (toggle && element.style.getPropertyValue(name))) {
          element.style.removeProperty(name);
        } else {
          element.style.setProperty(name, style[name]);
        }
      }
    }

    //if edited text is an empty span remove the span
    if (
      element.tagName == "SPAN" &&
      element.style.length == 0 &&
      element.attributes.length <= 1
    ) {
      let textNode = iframeWindow.document.createTextNode(element.innerText);
      element.replaceWith(textNode);
      element = textNode;

      range = iframeWindow.document.createRange();
      range.selectNodeContents(element);
      selection.removeAllRanges();
      selection.addRange(range);
    }

    //select link element to edit link etc
    if (tag == "a") {
      this.builder.Builder.selectNode(element);
      this.builder.Builder.loadNodeComponent(element);
    }
    return element;
  }

  init(doc) {
    this.doc = doc;
    if (this.bound) return;
    this.bound = true;
    let self = this;

    $("#bold-btn").on("click", function (e) {
      //doc.execCommand('bold',false,null);
      //self.editorSetStyle("b", {"font-weight" : "bold"}, true);
      self.editorSetStyle(false, { "font-weight": "bold" }, true);
      e.preventDefault();
      return false;
    });

    $("#italic-btn").on("click", function (e) {
      //doc.execCommand('italic',false,null);
      //self.editorSetStyle("i", {"font-style" : "italic"}, true);
      self.editorSetStyle(false, { "font-style": "italic" }, true);
      e.preventDefault();
      return false;
    });

    $("#underline-btn").on("click", function (e) {
      //doc.execCommand('underline',false,null);
      //self.editorSetStyle("u", {"text-decoration" : "underline"}, true);
      self.editorSetStyle(false, { "text-decoration": "underline" }, true);
      e.preventDefault();
      return false;
    });

    $("#strike-btn").on("click", function (e) {
      //doc.execCommand('strikeThrough',false,null);
      //self.editorSetStyle("strike",  {"text-decoration" : "line-through"}, true);
      self.editorSetStyle(false, { "text-decoration": "line-through" }, true);
      e.preventDefault();
      return false;
    });

    $("#link-btn").on("click", function (e) {
      //doc.execCommand('createLink',false,"#");
      self.editorSetStyle("a");
      e.preventDefault();
      return false;
    });

    $("#fore-color").on("change", function (e) {
      //doc.execCommand('foreColor',false,this.value);
      self.editorSetStyle(false, { color: this.value });
      e.preventDefault();
      return false;
    });

    $("#back-color").on("change", function (e) {
      //doc.execCommand('hiliteColor',false,this.value);
      self.editorSetStyle(false, { "background-color": this.value });
      e.preventDefault();
      return false;
    });

    $("#font-size").on("change", function (e) {
      //doc.execCommand('fontSize',false,this.value);
      self.editorSetStyle(false, { "font-size": this.value });
      e.preventDefault();
      return false;
    });

    let sizes = "<option value=''> - Font size - </option>";
    for (let i = 1; i <= 128; i++) {
      sizes += "<option value='" + i + "px'>" + i + "</option>";
    }
    $("#font-size").html(sizes);

    $("#font-family").on("change", function (e) {
      let option = this.options[this.selectedIndex];
      let element = self.editorSetStyle(false, { "font-family": this.value });
      self.builder.FontsManager.addFont(
        option.dataset.provider,
        this.value,
        element
      );
      //doc.execCommand('fontName',false,this.value);
      e.preventDefault();
      return false;
    });

    $("#justify-btn a").on("click", function (e) {
      //var command = "justify" + this.dataset.value;
      //doc.execCommand(command,false,"#");
      self.editorSetStyle(false, { "text-align": this.dataset.value });
      e.preventDefault();
      return false;
    });
  }

  undo() {
    this.doc.execCommand("undo", false, null);
  }

  redo() {
    this.doc.execCommand("redo", false, null);
  }

  edit(element) {
    element.attr({ contenteditable: true, spellcheckker: false });
    $("#wysiwyg-editor").show();

    this.element = element;
    this.isActive = true;
    this.oldValue = element.html();

    $("#font-familly").val(getComputedStyle(element[0])["font-family"]);
    element.focus();
  }

  destroy(element) {
    element.removeAttr("contenteditable spellcheckker");
    $("#wysiwyg-editor").hide();
    this.isActive = false;

    let node = this.element.get(0);
    this.builder.Undo.addMutation({
      type: "characterData",
      target: node,
      oldValue: this.oldValue,
      newValue: node.innerHTML,
    });
  }
}
