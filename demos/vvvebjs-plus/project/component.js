/* Changed for the portfolio demo. See license-notes.txt. */
import { DOMElement, tmpl, fontList } from "./utils.js";
import Plugin from "./plugin.js";
import {
  SectionInput,
  TextInput,
  DOMNodeInput,
  CodeInput,
  MultiInput,
  SelectInput,
  ButtonInput,
  CssUnitInput,
  ColorInput,
  RangeInput,
  RadioButtonInput,
  ToggleInput,
  ImageInput,
} from "./inputs.js";

let CONFIGURATION_PANEL = "#configuration .component-properties";
let PROPERTIES_PANEL = "#left-panel .component-properties";

export class PropertyGroup {
  constructor(name, config, properties) {
    this.name = name;
    this.key = `${this.name.toLowerCase()}_header`;

    if (config && config instanceof Array) {
      this.properties = config;
      this.config = properties || {};
    } else {
      this.properties = properties;
      this.config = config || {};
    }
    this.input = new SectionInput({
      key: this.key,
      ...this.config,
      header: this.name,
    });
  }

  get html() {
    return tmpl("vvveb-input-sectioninput", {
      header: this.name,
      key: this.key,
      ...this.config,
    });
  }
}

export class Property {
  constructor(name, input, config) {
    this.name = name;
    this.config = {
      col: 6,
      inline: false,
      canReset: true,
      sort: base_sort++,
      ...(config || {}),
    };
    this.input = this.config.input = input || new TextInput();
  }

  get html() {
    return tmpl("vvveb-property", {
      name: this.name,
      resetable: this.config.canReset,
      ...this.config.input.data, ...this.config
    });
  }
}

var base_sort = 100; //start sorting for base component from 100 to allow extended properties to be first
var content_section = "content";
var style_section = "style";
var advanced_section = "advanced";

function capitalize(name) {
  return name.slice(0, 1).toUpperCase() + name.slice(1).toLowerCase();
}

function toCamel(string) {
  let ret = string.split("-");
  return ret.slice(0, 1) + ret.slice(1).map(capitalize).join("");
}

export class Component extends Plugin {
  type = "_base";
  name = "Element";

  initialize() {
    this.builder.Components.add(this.type, this);
  }

  render(builder) {
    if (builder) {
      this.init(builder);
    }
    this.builder.Components.render(this.type, this.panel);
  }

  get properties() {
    let self = this;
    return [
      new PropertyGroup(
        "Attributes",
        {
          section: content_section,
          beforeInit(element) {
            for (let attr of element.attributes) {
              let name = attr.name;
              if (name !== "class" && name !== "id" && name !== "style") {
                let prop;
                if (name.startsWith("on")) {
                  prop = new Property(
                    name,
                    new CodeInput({
                      key: name,
                      htmlAttr: name,
                      defaultValue: attr.value,
                      config: {
                        mode: "javascript",
                      },
                    }),
                    { col: 12 }
                  );
                } else {
                  prop = new Property(
                    name,
                    new TextInput({
                      key: name,
                      htmlAttr: name,
                      defaultValue: attr.value,
                    })
                  );
                }
                this.properties.splice(0, 0, prop);
              }
            }
          },
        },
        [
          new Property(
            "Id",
            new TextInput({
              key: "id",
              htmlAttr: "id",
            }),
            { section: content_section }
          ),
          new Property(
            "Class",
            new TextInput({
              key: "class",
              htmlAttr: "class",
            })
          ),
          // new Property("Inner Text",
          //   new TextareaInput({ key: "innertext", htmlAttr: "innerText" }),
          //   { col: 12 }
          // ),
          // new Property("Inner HTML",
          //   new code_input({ key: "innerhtml", htmlAttr: "innerHTML" }),
          //   { col: 12 }
          // )
          new PropertyGroup("Add Attribute", [
            new Property(
              "",
              new MultiInput({
                name: new TextInput({ col: 12 }),
                value: new TextInput({ col: 12 }),
                "Add Attr": new ButtonInput({
                  key: "addAttr",
                  icon: "la-plus",
                  text: "",
                  class: "col-12",
                }),
              }),
              {
                col: 12,
                onChange(node, value, input, component, caller, caller_input) {
                  if (caller == "Add Attr") {
                    $(node).attr(value.name, value.value);
                    //render component properties again to include the new column inputs
                    self.builder.Builder.loadNodeComponent(node);
                  }
                  return node;
                },
              }
            ),
          ]),
        ]
      ),
      new PropertyGroup("Element State", { section: style_section }, [
        new Property(
          "",
          new SelectInput({
            key: "selector",
            options: [
              { value: "", text: "Normal" },
              { value: ":hover", text: "Hovered (:hover)" },
            ],
          }),
          {
            col: 12,
            onChange: (element, value) => {
              let page = this.builder.Builder.page;
              page.StyleManager.$selectorStates.set(element.get(0), value);
            },
            canReset: false
          }
        ),
      ]),
      new PropertyGroup("Add Style", { section: style_section }, [
        new Property(
          "",
          new MultiInput({
            name: new TextInput({ col: 12 }),
            value: new TextInput({ col: 12 }),
            "Add Attr": new ButtonInput({
              key: "addAttr",
              icon: "la-plus",
              text: "",
            }),
          }),
          {
            col: 12,
            onChange(node, value, input, component, caller, caller_input) {
              if (caller == "Add Attr") {
                let style = {};
                style[value.name] = value.value;
                $(node).css(style);
                //render component properties again to include the new column inputs
                self.builder.Builder.loadNodeComponent(node);
              }
              return node;
            },
          }
        ),
      ]),
      new PropertyGroup("Display", { section: style_section }, [
        new Property(
          "Mode",
          new SelectInput({
            key: "display",
            htmlAttr: "style",
            options: [
              {
                value: "none",
                text: "None",
              },
              {
                value: "block",
                text: "Block",
              },
              {
                value: "inline",
                text: "Inline",
              },
              {
                value: "run-in",
                text: "Run In",
              },
              {
                value: "contents",
                text: "Contents",
              },
              {
                value: "flow",
                text: "Flow",
              },
              {
                value: "flow-root",
                text: "Flow Root",
              },
              {
                value: "flex",
                text: "Flex",
              },
              {
                value: "table",
                text: "Table",
              },
              {
                value: "grid",
                text: "Grid",
              },
              {
                value: "ruby",
                text: "Ruby",
              },
              {
                value: "table",
                text: "Table",
              },
              {
                value: "inline block",
                text: "Inline Block",
              },
              {
                value: "inline flex",
                text: "Inline Flex",
              },
              {
                value: "inline table",
                text: "Inline Table",
              },
              {
                value: "inline grid",
                text: "Inline Grid",
              },
            ],
          }),
          {canReset: false}
        ),
        new Property(
          "Position",
          new SelectInput({
            key: "position",
            htmlAttr: "style",
            options: [
              {
                value: "static",
                text: "Static",
              },
              {
                value: "fixed",
                text: "Fixed",
              },
              {
                value: "relative",
                text: "Relative",
              },
              {
                value: "absolute",
                text: "Absolute",
              },
            ],
          })
        ),
        new Property(
          "Top",
          new CssUnitInput({ key: "top", htmlAttr: "style" })
        ),
        new Property(
          "Bottom",
          new CssUnitInput({ key: "bottom", htmlAttr: "style" })
        ),
        new Property(
          "Left",
          new CssUnitInput({ key: "left", htmlAttr: "style" })
        ),
        new Property(
          "Right",
          new CssUnitInput({ key: "right", htmlAttr: "style" })
        ),
        new Property(
          "Float",
          new RadioButtonInput({
            key: "float",
            htmlAttr: "style",
            extraclass: "btn-group-sm btn-group-fullwidth",
            options: [
              {
                value: "none",
                icon: "la la-times",
                //text: "None",
                title: "None",
                checked: true,
              },
              {
                value: "left",
                //text: "Left",
                title: "Left",
                icon: "la la-align-left",
                checked: false,
              },
              {
                value: "right",
                //text: "Right",
                title: "Right",
                icon: "la la-align-right",
                checked: false,
              },
            ],
          }),
          { col: 12 }
        ),
        new Property(
          "Opacity",
          new RangeInput({
            key: "opacity",
            htmlAttr: "style",
            max: 1,
            min: 0,
            step: 0.1,
          }),
          { parent: "" }
        ),
        new Property(
          "Background Color",
          new ColorInput({ key: "background-color", htmlAttr: "style" })
        ),
        new Property(
          "Text Color",
          new ColorInput({ key: "color", htmlAttr: "style" })
        ),
      ]),
      new PropertyGroup("Typography", { section: style_section }, [
        new Property(
          "Font Size",
          new CssUnitInput({ key: "font-size", htmlAttr: "style" })
        ),
        new Property(
          "Font Weight",
          new SelectInput({
            key: "font-weight",
            htmlAttr: "style",
            options: [
              {
                value: "",
                text: "Default",
              },
              {
                value: "100",
                text: "Thin",
              },
              {
                value: "200",
                text: "Extra-Light",
              },
              {
                value: "300",
                text: "Light",
              },
              {
                value: "400",
                text: "Normal",
              },
              {
                value: "500",
                text: "Medium",
              },
              {
                value: "600",
                text: "Semi-Bold",
              },
              {
                value: "700",
                text: "Bold",
              },
              {
                value: "800",
                text: "Extra-Bold",
              },
              {
                value: "900",
                text: "Ultra-Bold",
              },
            ],
          })
        ),
        new Property(
          "Font Family",
          new SelectInput({
            key: "font-family",
            htmlAttr: "style",
            options: fontList,
          }),
          { col: 12 }
        ),
        new Property(
          "Text Align",
          new RadioButtonInput({
            key: "text-align",
            htmlAttr: "style",
            extraclass: "btn-group-sm btn-group-fullwidth",
            options: [
              {
                value: "",
                icon: "la la-times",
                //text: "None",
                title: "None",
                checked: true,
              },
              {
                value: "left",
                //text: "Left",
                title: "Left",
                icon: "la la-align-left",
                checked: false,
              },
              {
                value: "center",
                //text: "Center",
                title: "Center",
                icon: "la la-align-center",
                checked: false,
              },
              {
                value: "right",
                //text: "Right",
                title: "Right",
                icon: "la la-align-right",
                checked: false,
              },
              {
                value: "justify",
                //text: "justify",
                title: "Justify",
                icon: "la la-align-justify",
                checked: false,
              },
            ],
          }),
          { col: 12 }
        ),
        new Property(
          "Line Height",
          new CssUnitInput({ key: "line-height", htmlAttr: "style" })
        ),
        new Property(
          "Letter Spacing",
          new CssUnitInput({ key: "letter-spacing", htmlAttr: "style" })
        ),
        new Property(
          "Text Decoration",
          new RadioButtonInput({
            key: "text-decoration-line",
            htmlAttr: "style",
            extraclass: "btn-group-sm btn-group-fullwidth",
            options: [
              {
                value: "none",
                icon: "la la-times",
                //text: "None",
                title: "None",
                checked: true,
              },
              {
                value: "underline",
                //text: "Left",
                title: "underline",
                icon: "la la-long-arrow-alt-down",
                checked: false,
              },
              {
                value: "overline",
                //text: "Right",
                title: "overline",
                icon: "la la-long-arrow-alt-up",
                checked: false,
              },
              {
                value: "line-through",
                //text: "Right",
                title: "Line Through",
                icon: "la la-strikethrough",
                checked: false,
              },
              {
                value: "underline overline",
                //text: "justify",
                title: "Underline Overline",
                icon: "la la-arrows-alt-v",
                checked: false,
              },
            ],
          }),
          { col: 12 }
        ),
        new Property(
          "Decoration Color",
          new ColorInput({ key: "text-decoration-color", htmlAttr: "style" })
        ),
        new Property(
          "Decoration Style",
          new SelectInput({
            key: "text-decoration-style",
            htmlAttr: "style",
            options: [
              {
                value: "",
                text: "Default",
              },
              {
                value: "unset",
                text: "Unset",
              },
              {
                value: "solid",
                text: "Solid",
              },
              {
                value: "wavy",
                text: "Wavy",
              },
              {
                value: "dotted",
                text: "Dotted",
              },
              {
                value: "dashed",
                text: "Dashed",
              },
              {
                value: "double",
                text: "Double",
              },
            ],
          })
        ),
      ]),
      new PropertyGroup("Size", { expanded: true, section: style_section }, [
        new Property(
          "Width",
          new CssUnitInput({ key: "width", htmlAttr: "style" })
        ),
        new Property(
          "Height",
          new CssUnitInput({ key: "height", htmlAttr: "style" })
        ),
        new Property(
          "Min Width",
          new CssUnitInput({ key: "min-width", htmlAttr: "style" })
        ),
        new Property(
          "Min Height",
          new CssUnitInput({ key: "min-height", htmlAttr: "style" })
        ),
        new Property(
          "Max Width",
          new CssUnitInput({ key: "max-width", htmlAttr: "style" })
        ),
        new Property(
          "ax Height",
          new CssUnitInput({ key: "max-height", htmlAttr: "style" })
        ),
      ]),
      new PropertyGroup("Margin", { section: style_section }, [
        new Property(
          "Top",
          new CssUnitInput({ key: "margin-top", htmlAttr: "style" })
        ),
        new Property(
          "Bottom",
          new CssUnitInput({ key: "margin-bottom", htmlAttr: "style" })
        ),
        new Property(
          "Left",
          new CssUnitInput({ key: "margin-left", htmlAttr: "style" })
        ),
        new Property(
          "Right",
          new CssUnitInput({ key: "margin-right", htmlAttr: "style" })
        ),
      ]),
      new PropertyGroup("Padding", { section: style_section }, [
        new Property(
          "Top",
          new CssUnitInput({ key: "padding-top", htmlAttr: "style" })
        ),
        new Property(
          "Bottom",
          new CssUnitInput({ key: "padding-bottom", htmlAttr: "style" })
        ),
        new Property(
          "Left",
          new CssUnitInput({ key: "padding-left", htmlAttr: "style" })
        ),
        new Property(
          "Right",
          new CssUnitInput({ key: "padding-right", htmlAttr: "style" })
        ),
      ]),
      new PropertyGroup("Border", { section: style_section }, [
        new Property(
          "Top",
          new TextInput({ key: "border-top", htmlAttr: "style" }),
          { col: 12 }
        ),
        new Property(
          "Bottom",
          new TextInput({ key: "border-bottom", htmlAttr: "style" }),
          { col: 12 }
        ),
        new Property(
          "Style",
          new SelectInput({
            key: "border-style",
            htmlAttr: "style",
            options: [
              {
                value: "",
                text: "Default",
              },
              {
                value: "solid",
                text: "Solid",
              },
              {
                value: "dotted",
                text: "Dotted",
              },
              {
                value: "dashed",
                text: "Dashed",
              },
            ],
          }),
          { col: 12 }
        ),
        new Property(
          "Width",
          new CssUnitInput({ key: "border-width", htmlAttr: "style" })
        ),
        new Property(
          "Color",
          new ColorInput({ key: "border-color", htmlAttr: "style" })
        ),
        new PropertyGroup("Radius", { section: style_section }, [
          new Property(
            "Top Left",
            new CssUnitInput({
              key: "border-top-left-radius",
              htmlAttr: "style",
            })
          ),
          new Property(
            "Top Right",
            new CssUnitInput({
              key: "border-top-right-radius",
              htmlAttr: "style",
            })
          ),
          new Property(
            "Bottom Left",
            new CssUnitInput({
              key: "border-bottom-left-radius",
              htmlAttr: "style",
            })
          ),
          new Property(
            "Bottom Right",
            new CssUnitInput({
              key: "border-bottom-right-radius",
              htmlAttr: "style",
            })
          ),
        ]),
      ]),
      new PropertyGroup("Background", { section: style_section }, [
        new PropertyGroup("Image", [
          new Property("Image", new ImageInput({ key: "image" }), {
            init(node) {
              var image = $(node)
                .css("background-image")
                .replace(/url\(['"]?([^"\)$]+?)['"]?\).*/, "$1");
              return image;
            },

            onChange(node, value) {
              $(node).css("background-image", "url(" + value + ")");
              return node;
            },
          }),
          new Property(
            "Repeat",
            new SelectInput({
              key: "background-repeat",
              htmlAttr: "style",
              options: [
                {
                  value: "",
                  text: "Default",
                },
                {
                  value: "repeat-x",
                  text: "repeat-x",
                },
                {
                  value: "repeat-y",
                  text: "repeat-y",
                },
                {
                  value: "no-repeat",
                  text: "no-repeat",
                },
              ],
            })
          ),
          new Property(
            "Size",
            new SelectInput({
              key: "background-size",
              htmlAttr: "style",
              options: [
                {
                  value: "",
                  text: "Default",
                },
                {
                  value: "contain",
                  text: "contain",
                },
                {
                  value: "cover",
                  text: "cover",
                },
              ],
            })
          ),
          new Property(
            "Position X",
            new SelectInput({
              key: "backgrounnd-position-x",
              htmlAttr: "style",
              options: [
                {
                  value: "",
                  text: "Default",
                },
                {
                  value: "center",
                  text: "center",
                },
                {
                  value: "right",
                  text: "right",
                },
                {
                  value: "left",
                  text: "left",
                },
              ],
            })
          ),
          new Property(
            "Position Y",
            new SelectInput({
              key: "backgrounnd-position-y",
              htmlAttr: "style",
              options: [
                {
                  value: "",
                  text: "Default",
                },
                {
                  value: "center",
                  text: "center",
                },
                {
                  value: "right",
                  text: "right",
                },
                {
                  value: "left",
                  text: "left",
                },
              ],
            })
          ),
        ]),
        new Property(
          "Color",
          new ColorInput({ key: "background-color", htmlAttr: "style" })
        ),
      ]),

      new PropertyGroup("Device Visibility", { section: advanced_section }, [
        new Property(
          "Extra Small Devices",
          new ToggleInput({
            key: "hidexs",
            htmlAttr: "class",
            on: "d-xs-none",
            off: "",
            validValues: ["d-xs-none"],
          }),
          { inline: true }
        ),
        new Property(
          "Small Devices",
          new ToggleInput({
            key: "hidesm",
            htmlAttr: "class",
            on: "d-sm-none",
            off: "",
            validValues: ["d-sm-none"],
          }),
          { inline: true }
        ),
        new Property(
          "Medium Devices",
          new ToggleInput({
            key: "hidemd",
            htmlAttr: "class",
            on: "d-md-none",
            off: "",
            validValues: ["d-md-none"],
          }),
          { inline: true }
        ),
        new Property(
          "Large Devices",
          new ToggleInput({
            key: "hidelg",
            htmlAttr: "class",
            on: "d-lg-none",
            off: "",
            validValues: ["d-lg-none"],
          }),
          { inline: true }
        ),
        new Property(
          "Extra Large Devices",
          new ToggleInput({
            key: "hidexl",
            htmlAttr: "class",
            on: "d-xl-none",
            off: "",
            validValues: ["d-xl-none"],
          }),
          { inline: true }
        ),
        new Property(
          "Extra Extra Large Devices",
          new ToggleInput({
            key: "hidexxl",
            htmlAttr: "class",
            on: "d-xxl-none",
            off: "",
            validValues: ["d-xxl-none"],
          }),
          { inline: true }
        ),
      ]),
    ];
  }
}

export class PagePropertiesConfigComponent extends Component {
  panel = CONFIGURATION_PANEL;
  name = "";
  type = "config/page";
  preserveSection = true;
  installed = [];

  get properties() {
    let FrameDocument = this.builder.Builder.frameDoc.get(0);
    let properties = [
      new PropertyGroup("Page Properties", { section: content_section }, [
        new PropertyGroup("Styles", { section: content_section }, [
          new Property(
            "",
            new DOMNodeInput(FrameDocument, "link[rel='stylesheet'], style", [
              "href",
              "innerText",
            ]),
            { col: 12 }
          ),
        ]),
        new PropertyGroup("Scripts", { section: content_section }, [
          new Property(
            "",
            new DOMNodeInput(FrameDocument, "script", ["src", "innerText"]),
            { col: 12 }
          ),
        ]),
        new PropertyGroup(
          "Simulate Event",
          {
            section: content_section,
            beforeInit(element) {
              if (!element) return;
              for (let attr in element) {
                if (attr.startsWith("on") && element[attr]) {
                  let prop = new Property(
                    "",
                    new ButtonInput({
                      key: attr,
                      text: capitalize(attr.slice(2)),
                      icon: "la-play",
                    }),
                    {
                      onChange(node) {
                        $(node).trigger(attr.slice(2));
                        return node;
                      },
                    }
                  );
                  this.properties.push(prop);
                }
              }
            },
          },
          [
            new PropertyGroup("Custom Event", { section: content_section }, [
              new Property(
                "Event Name",
                new TextInput({
                  key: "eventName",
                  htmlAttr: "vvveb-event-name",
                })
              ),
              new Property(
                "",
                new ButtonInput({
                  key: "trigger",
                  text: "Trigger",
                  icon: "la-play",
                }),
                {
                  onChange(node) {
                    console.log(node);
                    node = $(node);
                    attr = node.attr("vvveb-event-name");
                    if (attr) {
                      $(node).trigger(attr);
                    }
                    return node;
                  },
                }
              ),
            ]),
          ]
        ),
        // new PropertyGroup("Event Listeners", {
        //   section: advanced_section,
        //   beforeInit(element) {
        //     if (!element) return
        //     for (let attr in element) {
        //       if (attr.startsWith("on")) {
        //         let prop = new Property(
        //           capitalize(attr.slice(2)),
        //           new code_input({ key: attr, htmlAttr: attr }),
        //           { col: 12 }
        //         )
        //         this.properties.push(prop)
        //       }
        //     }
        //   }
        // }, [])
      ]),
    ];
    for (let prop of this.installed) {
      properties.push(new PropertyGroup(prop.name, prop.properties));
    }
    return properties;
  }

  install(prop) {
    prop.init && prop.init(this.builder);
    this.installed.push(prop);
  }
}

export class ComponentGroup extends Plugin {
  prefix = "_base";
  name = "base";

  initialize() {
    let keys = Reflect.ownKeys(this).filter(
      (i) => this[i] instanceof Component
    );

    this.builder.ComponentsGroup[this.name] = keys.map(
      (i) => `${this.prefix}/${i}`
    );
    for (let key of keys) {
      let component = this[key];
      component.type = `${this.prefix}/${key}`;
      component.init(this.builder);
      component.name = component.name || key;
    }
  }
}

export class Components {
  constructor(instance) {
    this.builder = instance;
    this.$components = {};
    this.$nodesLookup = {};
    this.$functionLookups = [];
    this.$attributesLookup = {};
    this.$classesLookup = {};
    this.$classesRegexLookup = {};
    this.componentPropertiesElement = PROPERTIES_PANEL;
    this.componentPropertiesDefaultSection = "content";
  }

  get(type) {
    return this.$components[type];
  }

  updateProperty(type, key, value) {
    let properties = this.$components[type]["properties"];
    for (let property in properties) {
      if (key == properties[property]["key"]) {
        return (this.$components[type]["properties"][property] = Object.assign(
          properties[property],
          value
        ));
      }
    }
  }

  getProperty(type, key) {
    let properties = this.$components[type]
      ? this.$components[type]["properties"]
      : [];
    for (let property in properties) {
      if (key == properties[property]["key"]) {
        return properties[property];
      }
    }
  }

  add(type, data) {
    data.type = type;

    this.$components[type] = data;

    if (data.nodes) {
      for (var i of data.nodes) {
        if (typeof i === "function") {
          this.$functionLookups.push([i, data]);
        } else {
          this.$nodesLookup[i] = data;
        }
      }
    }

    if (data.attributes) {
      if (data.attributes instanceof Array) {
        for (var i of data.attributes) {
          this.$attributesLookup[i] = data;
        }
      } else {
        for (var i in data.attributes) {
          if (typeof this.$attributesLookup[i] === "undefined") {
            this.$attributesLookup[i] = {};
          }

          if (
            typeof this.$attributesLookup[i][data.attributes[i]] === "undefined"
          ) {
            this.$attributesLookup[i][data.attributes[i]] = {};
          }

          this.$attributesLookup[i][data.attributes[i]] = data;
        }
      }
    }

    if (data.classes) {
      for (var i of data.classes) {
        this.$classesLookup[i] = data;
      }
    }

    if (data.classesRegex) {
      for (var i of data.classesRegex) {
        this.$classesRegexLookup[i] = data;
      }
    }
  }

  extend(inheritType, type, data) {
    var newData = data;
    let inheritData;

    if ((inheritData = this.$components[inheritType])) {
      newData = $.extend(true, {}, inheritData, data);
      newData.properties = $.merge(
        $.merge([], inheritData.properties ? inheritData.properties : []),
        data.properties ? data.properties : []
      );
    }

    //sort by order
    newData.properties.sort(function (a, b) {
      if (typeof a.sort === "undefined") a.sort = 0;
      if (typeof b.sort === "undefined") b.sort = 0;

      if (a.sort < b.sort) return -1;
      if (a.sort > b.sort) return 1;
      return 0;
    });
    this.add(type, newData);
  }

  matchNode(node) {
    var component = {};

    if (!node || !node.tagName) return false;

    if (node.attributes && node.attributes.length) {
      //search for attributes
      for (var i in node.attributes) {
        if (node.attributes[i]) {
          let attr = node.attributes[i].name;
          let value = node.attributes[i].value;

          if (attr in this.$attributesLookup) {
            let component = this.$attributesLookup[attr];

            //currently we check that is not a component by looking at name attribute
            //if we have a collection of objects it means that attribute value must be checked
            if (typeof component["name"] === "undefined") {
              if (value in component) {
                return component[value];
              }
            } else return component;
          }
          if (attr == "class") {
            let classes = value.split(" ");

            for (let j in classes) {
              if (classes[j] in this.$classesLookup)
                return this.$classesLookup[classes[j]];
            }

            for (let regex in this.$classesRegexLookup) {
              let regexObj = new RegExp(regex);
              if (regexObj.exec(value)) {
                return this.$classesRegexLookup[regex];
              }
            }
          }
        }
      }
    }

    let tagName = node.tagName.toLowerCase();
    for (let item of this.$functionLookups) {
      let test = item[0](node);
      if (test) {
        return item[1];
      }
    }

    for (let i in this.$nodesLookup) {
      if (i === tagName) {
        return this.$nodesLookup[i];
      }
    }
    return false;
  }

  render(type, panel = false) {
    return new Promise((resolve, reject) => {
      let self = this;
      let page = this.builder.Builder.page;
      let FrameDocument = page.iframe.get(0).contentDocument;

      var componentsPanel;
      var component = this.$components[type];
      if (!component) return;

      if (panel) {
        componentsPanel = panel;
      } else {
        panel = component.panel || this.componentPropertiesElement;
      }

      componentsPanel = $(panel);
      var defaultSection = this.componentPropertiesDefaultSection;
      var componentsPanelSections = {};

      $(panel + " .tab-pane").each(function () {
        var sectionName = this.dataset.section;
        componentsPanelSections[sectionName] = $(this);
        $('.section[data-section!="default"]', this).remove();
        $('label[for!="header_default"]', this).remove();
        $('input[id!="header_default"]', this).remove();
      });

      var section = componentsPanelSections[defaultSection].find(
        '.section[data-section="default"]'
      );

      if (!(self.builder.preservePropertySections && section.length)) {
        let s = componentsPanelSections[defaultSection];
        s.html("");
        component.name &&
          s.append(
            tmpl("vvveb-input-sectioninput", {
              key: "default",
              header: component.name,
            })
          );
        section = componentsPanelSections[defaultSection].find(".section");
      }

      componentsPanelSections[defaultSection]
        .find('[data-header="default"] span')
        .html(component.name);
      section.html("");

      if (component.beforeInit)
        component.beforeInit(self.builder.Builder.selectedEl.get(0));

      let fn = (component, property) => {
        if (property.input.resetable && property instanceof Property) {
          let resetBtn = property.input_node
            .parent()
            .parent()
            .find("span.reset-btn")
            .first();
          if (resetBtn.get(0)) {
            resetBtn.on("click", (event) => {
              let selectedElement;
              let FrameDocument =
                self.builder.Builder.iframe.contentWindow.document;
              let element = (selectedElement = self.builder.Builder.selectedEl);

              if (property.config.child)
              element = element.find(property.config.child);
            if (property.config.parent)
              element = element.parent(property.config.parent);

              if (property.config.onReset) {
                property.config.onReset.bind(property)();
              } else if (property.config.onReset) {
                property.config.onReset.bind(property)();
              } else if (property.input.data.htmlAttr) {
                let oldStyle,
                  htmlattr,
                  page = self.builder.Builder.page;
                if (typeof property.input.data.htmlAttr === "function") {
                  htmlattr = property.input.data.htmlAttr(property);
                } else {
                  htmlattr = property.input.data.htmlAttr;
                }
                let oldValue = element.attr(htmlattr);

                if (htmlattr == "class") {
                  element.removeClass();
                } else if (htmlattr == "style") {
                  oldStyle = $("#vvvebjs-styles", FrameDocument).html();
                  element = page.StyleManager.removeStyle(
                    element,
                    property.input.data.key
                  );
                  // } else if (htmlattr == "innerHTML") {
                  //   element = self.builder.ContentManager.setHtml(element, value);
                  // } else if (htmlattr == "innerText") {
                  //   element = self.builder.ContentManager.setText(element, value);
                } else if (htmlattr === "value") {
                  element.val("");
                } else {
                  //if value is empty then remove attribute useful for attributes without values like disabled
                  // if (value) {
                  //   element.attr(htmlattr, value);
                  // } else {
                    // }
                  element = element.removeAttr(htmlattr);
                }
                property.input.setValue("");

                if (htmlattr == "style") {
                  let mutation = {
                    type: "style",
                    target: element.get(0),
                    attributeName: htmlattr,
                    oldValue: oldStyle,
                    newValue: $("#vvvebjs-styles", FrameDocument).html(),
                  };

                  self.builder.Undo.addMutation(mutation);
                } else {
                  self.builder.Undo.addMutation({
                    type: "attributes",
                    target: element.get(0),
                    attributeName: htmlattr,
                    oldValue: oldValue,
                    newValue: element.attr(htmlattr),
                  });
                }
              }
            });
          }
        }
        property.input_node.on(
          "propertyChange",
          (event, value, input, ...args) => {
            let selectedElement;
            let FrameDocument =
              self.builder.Builder.iframe.contentWindow.document;
            var element = (selectedElement = self.builder.Builder.selectedEl);

            if (property.config.child)
              element = element.find(property.config.child);
            if (property.config.parent)
              element = element.parent(property.config.parent);

            if (property.config.onChange) {
              let ret = property.config.onChange.bind(property)(
                element,
                value,
                input,
                component,
                ...args
              );
              //if on change returns an object then is returning the dom node otherwise is returning the new value
              if (ret instanceof Element) {
                self.builder.Undo.addMutation({
                  type: "childList",
                  target: ret.parentNode,
                  addedNodes: [ret],
                  removedNodes: [element.get(0)],
                  nextSibling: ret.nextSibling,
                });
                element = self.builder.Builder.selectedEl = $(ret);
              } else if (ret?.html) {
                element = ret;
              } else {
                value = ret;
              }
            } /* else */
            if (property.input.data.htmlAttr) {
              let oldStyle;
              let htmlattr;
              if (typeof property.input.data.htmlAttr === "function") {
                htmlattr = property.input.data.htmlAttr(property);
              } else {
                htmlattr = property.input.data.htmlAttr;
              }
              let oldValue = element.attr(htmlattr);

              if (htmlattr == "class" && property.input.data.validValues) {
                element.removeClass(property.input.data.validValues.join(" "));
                element = element.addClass(value);
              } else if (htmlattr == "style") {
                //keep old style for undo
                oldStyle = $("#vvvebjs-styles", FrameDocument).html();
                element = self.builder.Builder.page.StyleManager.setStyle(
                  element,
                  property.input.data.key,
                  value
                );
                element;
              } else if (htmlattr == "innerHTML") {
                element = self.builder.ContentManager.setHtml(element, value);
              } else if (htmlattr == "innerText") {
                element = self.builder.ContentManager.setText(element, value);
              } else if (htmlattr === "value") {
                element.val(value);
              } else {
                //if value is empty then remove attribute useful for attributes without values like disabled
                if (value) {
                  element.attr(htmlattr, value);
                } else {
                  element = element.removeAttr(htmlattr);
                }
              }

              if (htmlattr == "style") {
                let mutation = {
                  type: "style",
                  target: element.get(0),
                  attributeName: htmlattr,
                  oldValue: oldStyle,
                  newValue: $("#vvvebjs-styles", FrameDocument).html(),
                };

                self.builder.Undo.addMutation(mutation);
              } else {
                self.builder.Undo.addMutation({
                  type: "attributes",
                  target: element.get(0),
                  attributeName: htmlattr,
                  oldValue: oldValue,
                  newValue: element.attr(htmlattr),
                });
              }
            }

            if (component.onChange) {
              element = component.onChange(element, property, value, input);
            }

            if (property.config.child || property.config.parent) {
              self.builder.Builder.selectNode(selectedElement);
            } else {
              self.builder.Builder.selectNode(element);
            }

            return element;
          }
        );
      };

      let nodeElement = self.builder.Builder.selectedEl;
      let properties = component.properties;

      function getNode(item) {
        if (item instanceof DOMElement) {
          return $(item.node);
        }
        return $(item);
      }

      function handleProperty(property) {
        let element = nodeElement;

        if (element === null) {
          element = $("body");
        }

        if (property.config.beforeInit) {
          if (
            property.config.beforeInit.bind(property)(element.get(0)) === false
          ) {
            return;
          }
        }

        if (property.config.child)
          element = element.find(property.config.child);
        if (property.config.parent)
          element = element.parent(property.config.parent);

        property.key = property.key || property.input?.key || "";

        // if (property.data) {
        //   property.data["key"] = property.key;
        // } else {
        //   property.data = { key: property.key };
        // }

        if (typeof property.group === "undefined") property.group = null;

        let property_input = property.input;
        property.input_node = $(
          property.input.html.node || property.input.html
        );

        // if (property instanceof PropertyGroup) {
        //   property.input_node = $(property.input.html);
        // } else {
        // }

        let value = "";
        if (property.config.init) {
          property_input.setValue(
            property.config.init.bind(property)(element.get(0))
          );
        } else if (property.input.data.htmlAttr) {
          let htmlAttr;
          if (typeof property.input.data.htmlAttr === "function") {
            htmlAttr = property.input.data.htmlAttr(property);
          } else {
            htmlAttr = property.input.data.htmlAttr;
          }
          if (htmlAttr == "style") {
            //value = element.css(property.key);//jquery css returns computed style
            value = self.builder.Builder.page.StyleManager.getStyle(
              element,
              property.input.data.key
            ); //getStyle returns declared style
          } else if (htmlAttr == "innerHTML") {
            value = self.builder.ContentManager.getHtml(element);
          } else if (htmlAttr == "innerText") {
            value = self.builder.ContentManager.getText(element);
          } else {
            try {
              value = element.attr(htmlAttr);
            } catch (err) {}
          }

          //if attribute is class check if one of valid values is included as class to set the select
          if (value && htmlAttr == "class" && property.input.data.validValues) {
            let valid = value.split(" ").filter(function (el) {
              return property.input.data.validValues.indexOf(el) != -1;
            });
            if (valid && valid.length) {
              value = valid[0];
            }
          }

          if (!value && property.input.data.defaultValue) {
            value = property.input.data.defaultValue;
          }

          property_input.setValue(value);
        } else {
          if (!value && property.input.data.defaultValue) {
            value = property.input.data.defaultValue;
          }

          property_input.setValue(value);
        }

        let propertySection = defaultSection;
        if (property.config.section) {
          propertySection = property.config.section;
        }

        if (property instanceof PropertyGroup) {
          section = componentsPanelSections[propertySection].find(
            '.section[data-section="' + property.key + '"]'
          );

          if (self.builder.preservePropertySections && section.length) {
            section.html("");
          } else {
            let target = componentsPanelSections[propertySection];
            if (property.section) {
              property.section.append(property.input_node);
            } else {
              target.append(property.input_node);
            }
            section = target.find(
              '.section[data-section="' + property.key + '"]'
            );
          }

          for (let i of property.properties) {
            if (i instanceof PropertyGroup) {
              i.section = section;
            }
            if (i.config && !i.config.section) {
              i.config.section = property.config.section;
            }
            handleProperty(i);
          }
          if (property.section) {
            section = property.section;
          }
        } else {
          let row = getNode(property.html.node || property.html);
          row.find(".input").append(property.input_node);
          section.append(row);
          property.input.init && property.input.init(property.input_node);
        }

        fn(component, property);

        if (property.config.afterInit) {
          property.config.afterInit(element.get(0), property.input_node);
        }
      }

      for (let i in properties) {
        let property = properties[i];

        if (typeof property === "function") {
          let props = property.bind(component)(nodeElement.get(0));
          for (let p of props) {
            handleProperty(p);
          }
        } else {
          handleProperty(property);
        }
      }
      // if (component.config.init) component.config.init(self.builder.Builder.selectedEl.get(0));
    });
  }
}
