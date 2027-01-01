/* Changed for the portfolio demo. See license-notes.txt. */
import { dom, SectionGroup, BlocksGroup } from "vvveb/utils.js";
import * as inputs from "vvveb/inputs.js";
import {
  Component, ComponentGroup,
  Property, PropertyGroup
} from "vvveb/component.js";
import Plugin from "vvveb/plugin.js";
import * as HTML from "vvveb/components/html.js";

let bgcolorClasses = [
  "bg-primary",
  "bg-secondary",
  "bg-success",
  "bg-danger",
  "bg-warning",
  "bg-info",
  "bg-light-subtle",
  "bg-dark",
  "bg-white",
];

let bgcolorSelectOptions = [
  {
    value: "Default",
    text: "",
  },
  {
    value: "bg-primary",
    text: "Primary",
  },
  {
    value: "bg-secondary",
    text: "Secondary",
  },
  {
    value: "bg-success",
    text: "Success",
  },
  {
    value: "bg-danger",
    text: "Danger",
  },
  {
    value: "bg-warning",
    text: "Warning",
  },
  {
    value: "bg-info",
    text: "Info",
  },
  {
    value: "bg-light-subtle",
    text: "Light",
  },
  {
    value: "bg-dark",
    text: "Dark",
  },
  {
    value: "bg-white",
    text: "White",
  },
];

export class Bootstrap5ConfigComponent extends Component {
  name = "Bootstrap5 Variables";
  type = "config/bootstrap";
  panel = CONFIGURATION_PANEL;
  preserveSection = true;

  get properties() {
    let properties = [];
    var i = 0;
    var j = 0;
    let FrameDocument = this.builder.Builder.iframe.contentWindow.document;

    let cssVars = builder.ColorPaletteManager.getAllCSSVariableNames(
      FrameDocument.styleSheets /*, ":root"*/
    );

    for (let type in cssVars) {
      let group = new PropertyGroup(
        type[0].toUpperCase() + type.slice(1),
        { name: type, section: "content" },
        []
      );

      for (let selector in cssVars[type]) {
        let friendlyName = selector
          .replaceAll(/--bs-/g, "")
          .replaceAll("-", " ")
          .trim();
        friendlyName = friendlyName[0].toUpperCase() + friendlyName.slice(1);

        let value = cssVars[type][selector];
        let input;

        i++;

        let data = {
          selector,
          type: value.type,
          step: "any",
          key: "cssvar" + i,
          defaultValue: value.value,
        };

        if (value.type == "color") {
          input = new inputs.ColorInput({ ...data });
        } else if (value.type == "font") {
          data.options = fontList;
          input = new inputs.SelectInput({ ...data });
        } else if (value.type == "dimensions") {
          input = new inputs.CssUnitInput({ ...data });
        }

        group.properties.push(
          new Property(friendlyName, input, {
            col: value.type == "font" || value.type == "dimensions" ? 12 : 4,
            columnNode: this,
            onChange(node, value, input) {
              if (this.input.data.type == "font") {
                let option = input.options[input.selectedIndex];
                builder.FontsManager.addFont(
                  option.dataset.provider,
                  value,
                  node[0]
                );
              }

              builder.StyleManager.setStyle(
                ":root",
                this.input.data.selector,
                value
              );

              return node;
            },
          })
        );
      }
      properties.push(group);
    }

    return properties;
  }
}

export class BsContainerComponent extends HTML.HTMLDivComponent {
  name = "Container";
  image = "icons/container.svg";
  nodes = [
    (node) =>
      $(node).hasClass("container") || $(node).hasClass("container-fluid"),
  ];
  html = dom.div({ class: "container" }, "My Div");

  get properties() {
    return [
      new Property(
        "Type",
        new inputs.SelectInput({
          key: "type",
          htmlAttr: "class",
          options: [
            {
              value: "container",
              text: "Default",
            },
            {
              value: "container-fluid",
              text: "Fluid",
            },
          ],
        })
      ),
      new Property(
        "Background",
        new inputs.SelectInput({
          key: "background",
          htmlAttr: "class",
          options: bgcolorSelectOptions,
        })
      ),
      new Property(
        "Background Color",
        new inputs.ColorInput({ key: "background-color", htmlAttr: "style" })
      ),
      new Property(
        "Text Color",
        new inputs.ColorInput({ key: "color", htmlAttr: "style" })
      ),
      ...super.properties
    ];
  }
}

export class BsButtonComponent extends HTML.HTMLButtonComponent {
  nodes = [(node) => $(node).hasClass("btn")];
  html = dom.button({ class: "btn btn-primary" }, "Button");

  get properties() {
    return [
      new Property(
        "Background",
        new inputs.SelectInput({
          key: "background",
          htmlAttr: "class",
          options: [
            {
              value: "btn-default",
              text: "Default",
            },
            {
              value: "btn-primary",
              text: "Primary",
            },
            {
              value: "btn-info",
              text: "Info",
            },
            {
              value: "btn-success",
              text: "Success",
            },
            {
              value: "btn-warning",
              text: "Warning",
            },
            {
              value: "btn-danger",
              text: "Danger",
            },
            {
              value: "btn-info",
              text: "Info",
            },
            {
              value: "btn-light",
              text: "Light",
            },
            {
              value: "btn-dark",
              text: "Dark",
            },
            {
              value: "btn-outline-primary",
              text: "Primary outline",
            },
            {
              value: "btn-outline-info",
              text: "Info outline",
            },
            {
              value: "btn-outline-success",
              text: "Success outline",
            },
            {
              value: "btn-outline-warning",
              text: "Warning outline",
            },
            {
              value: "btn-outline-danger",
              text: "Danger outline",
            },
            {
              value: "btn-outline-info",
              text: "Info outline",
            },
            {
              value: "btn-outline-light",
              text: "Light outline",
            },
            {
              value: "btn-outline-dark",
              text: "Dark outline",
            },
            {
              value: "btn-link",
              text: "Link",
            },
          ],
        })
      ),
      new Property(
        "Size",
        new inputs.SelectInput({
          key: "size",
          htmlAttr: "class",
          options: [
            {
              value: "",
              text: "Default",
            },
            {
              value: "btn-lg",
              text: "Large",
            },
            {
              value: "btn-sm",
              text: "Small",
            },
          ],
        })
      ),
      ...super.properties
    ];
  }
}

export class BsButtonGroupComponent extends Component {
  name = "Button Group";
  nodes = [(node) => $(node).hasClass("btn-group")];
  image = "icons/button_group.svg";
  html = dom.div(
    { class: "btn-group", role: "group", "aria-label": "Basic example" },
    dom.button({ type: "button", class: "btn btn-primary" }, "Left"),
    dom.button({ type: "button", class: "btn btn-secondary" }, "Middle"),
    dom.button({ type: "button", class: "btn btn-danger" }, "Right")
  );

  get properties() {
    return [
      new Property(
        "Size",
        new inputs.SelectInput({
          key: "size",
          htmlAttr: "class",
          options: [
            {
              value: "",
              text: "Default",
            },
            {
              value: "btn-group-lg",
              text: "Large",
            },
            {
              value: "btn-group-sm",
              text: "Small",
            },
          ],
        })
      ),
      new Property(
        "Alignment",
        new inputs.SelectInput({
          key: "alignment",
          htmlAttr: "class",
          options: [
            {
              value: "",
              text: "Default",
            },
            {
              value: "btn-group",
              text: "Horizontal",
            },
            {
              value: "btn-group-vertical",
              text: "Vertical",
            },
          ],
        })
      ),
      ...super.properties
    ];
  }
}

export class BsButtonToolbarCOmponent extends Component {
  name = "Button Toolbar";
  nodes = [(node) => $(node).hasClass("btn-toolbar")];
  image = "icons/button_toolbar.svg";
  html = dom.div(
    {
      class: "btn-toolbar",
      role: "toolbar",
      "aria-label": "Toolbar with button groups",
    },
    dom.div(
      { class: "btn-group me-2", role: "group", "aria-label": "Basic example" },
      dom.button({ type: "button", class: "btn btn-primary" }, "1"),
      dom.button({ type: "button", class: "btn btn-secondary" }, "2"),
      dom.button({ type: "button", class: "btn btn-danger" }, "3")
    ),
    dom.div(
      { class: "btn-group me-2", role: "group", "aria-label": "Basic example" },
      dom.button({ type: "button", class: "btn btn-primary" }, "4"),
      dom.button({ type: "button", class: "btn btn-secondary" }, "5"),
      dom.button({ type: "button", class: "btn btn-danger" }, "6")
    ),
    dom.div(
      { class: "btn-group me-2", role: "group", "aria-label": "Basic example" },
      dom.button({ type: "button", class: "btn btn-primary" }, "7"),
      dom.button({ type: "button", class: "btn btn-secondary" }, "8"),
      dom.button({ type: "button", class: "btn btn-danger" }, "9")
    )
  );
}

export class BsAlertComponent extends Component {
  name = "Alert";
  image = "icons/alert.svg";
  nodes = [(n) => $(n).hasClass("alert")];
  html = dom.div(
    { class: "alert alert-warning alert-dismissible fade show", role: "alert" },
    dom.button({
      type: "button",
      class: "btn-close",
      "data-bs-dismiss": "alert",
      "aria-label": "Close",
    }),
    dom.strong("Holy guacamole!"),
    " You should check in on some of those fields below."
  );

  get properties() {
    return [
      new Property(
        "Type",
        new inputs.SelectInput({
          key: "type",
          htmlAttr: "class",
          options: [
            {
              value: "alert-primary",
              text: "Default",
            },
            {
              value: "alert-secondary",
              text: "Secondary",
            },
            {
              value: "alert-success",
              text: "Success",
            },
            {
              value: "alert-danger",
              text: "Danger",
            },
            {
              value: "alert-warning",
              text: "Warning",
            },
            {
              value: "alert-info",
              text: "Info",
            },
            {
              value: "alert-light",
              text: "Light",
            },
            {
              value: "alert-dark",
              text: "Dark",
            },
          ],
        })
      ),
      ...super.properties
    ];
  }
}

export class BsBadgeComponent extends Component {
  name = "Badge";
  nodes = [(n) => $(n).hasClass("badge")];
  image = "icons/badge.svg";
  html = dom.span({ class: "badge bg-primary" }, "Primary Badge");

  get properties() {
    return [
      new Property(
        "Color",
        new inputs.SelectInput({
          key: "color",
          htmlAttr: "class",
          options: [
            {
              value: "",
              text: "Default",
            },
            {
              value: "bg-primary",
              text: "Primary",
            },
            {
              value: "bg-secondary",
              text: "Secondary",
            },
            {
              value: "bg-success",
              text: "Success",
            },
            {
              value: "bg-warning",
              text: "Warning",
            },
            {
              value: "bg-danger",
              text: "Danger",
            },
            {
              value: "bg-info",
              text: "Info",
            },
            {
              value: "bg-body-secondary",
              text: "Light",
            },
            {
              value: "bg-dark",
              text: "Dark",
            },
          ],
        })
      ),
      ...super.properties
    ];
  }
}

export class BsCardComponent extends Component {
  name = "Card";
  nodes = [(n) => $(n).hasClass("card")];
  image = "icons/panel.svg";
  html = dom.div(
    { class: "card" },
    dom.div(
      { class: "card-header" },
      dom.img({ src: "http://", alt: "Card Image" })
    ),
    dom.div(
      { class: "card-body" },
      dom.h4({ class: "class-title" }, "Card Title"),
      dom.p(
        { class: "card-text" },
        "Some wuick example text to build on card and make up the card's content"
      ),
      dom.a({ href: "#", class: "btn btn-primay" }, "Go somewhere")
    ),
    dom.div({ class: "card-footer" }, "Card footer content")
  );
}

export class BsListGroupComponent extends Component {
  name = "List Group";
  image = "icons/list_group.svg";
  nodes = [(n) => $(n).hasClass("list-group")];
  html = dom.ul(
    { class: "list-group" },
    dom.li(
      { class: "list-group-item" },
      dom.span({ class: "badge bg-success" }, "1"),
      "Cras justo odio"
    ),
    dom.li(
      { class: "list-group-item" },
      dom.span({ class: "badge bg-primary" }, "2"),
      "Cras justo odio"
    ),
    dom.li(
      { class: "list-group-item" },
      dom.span({ class: "badge bg-danger" }, "3"),
      "Cras justo odio"
    )
  );

  get properties() {
    return [
      new Property(
        "Flush",
        new inputs.ToggleInput({
          key: "flush",
          htmlAttr: "class",
          on: "list-group-flush",
          off: "",
        })
      ),
      new Property(
        "Numbered",
        new inputs.ToggleInput({
          key: "numbered",
          htmlAttr: "class",
          on: "list-group-numbered",
          off: "",
        })
      ),
      new Property(
        "Horizontal",
        new inputs.ToggleInput({
          key: "horizontal",
          htmlAttr: "class",
          on: "list-group-horizontal",
          off: "",
        })
      ),
      ...super.properties
    ];
  }
}

export class BsListItemComponent extends Component {
  name = "List Item";
  nodes = [(n) => $(n).hasClass("list-group-item")];
  html = dom.li(
    { class: "list-group-item" },
    dom.span({ class: "badge bg-primary" }, "1"),
    "Cras justo odio"
  );

  get properties() {
    return [
      new Property(
        "Background",
        new inputs.SelectInput({
          key: "background",
          htmlAttr: "class",
          options: [
            {
              value: "",
              text: "Default",
            },
            {
              value: "list-group-item-primary",
              text: "Primary",
            },
            {
              value: "list-group-item-secondary",
              text: "Secondary",
            },
            {
              value: "list-group-item-success",
              text: "Success",
            },
            {
              value: "list-group-item-warning",
              text: "Warning",
            },
            {
              value: "list-group-item-danger",
              text: "Danger",
            },
            {
              value: "list-group-item-info",
              text: "Info",
            },
            {
              value: "list-group-item-light",
              text: "Light",
            },
            {
              value: "list-group-item-dark",
              text: "Dark",
            },
          ],
        })
      ),
      new Property(
        "Active",
        new inputs.ToggleInput({
          key: "active",
          htmlAttr: "class",
          on: "active",
          off: "",
        })
      ),
      new Property(
        "Disabled",
        new inputs.ToggleInput({
          key: "disabled",
          htmlAttr: "class",
          on: "disabled",
          off: "",
        })
      ),
      ...super.properties
    ];
  }
}

export class BsBreadcrumbComponent extends HTML.HTMLListComponent {
  name = "Breadcrumb";
  image = "icons/breadcrumbs.svg";
  nodes = [(n) => $(n).hasClass("breadcrumb")];
  html = dom.ol(
    { class: "breadcrumb" },
    dom.li({ class: "breadcrumb-item" }, dom.a({ href: "#" }, "Home")),
    dom.li(
      { class: "breadcrumb-item active" },
      dom.a({ href: "#" }, "Library")
    ),
    dom.li({ class: "breadcrumb-item" }, dom.a({ href: "#" }, "Book"))
  );

  get properties() {
    return [
      new Property(
        "Divider",
        new inputs.TextInput({ key: "--bs-breadcrumb-divider", htmlAttr: "style" })
      ),
      ...super.properties
    ];
  }
}

export class BsBreadcrumbItemComponent extends HTML.HTMLListItemComponent {
  name = "Breadcrumb Item";
  nodes = [(n) => $(n).hasClass("breadcrumb-item")];
  html = dom.li({ class: "breadcrumb-item" }, dom.a({ href: "#" }, "Item"));

  get properties() {
    return [
      new Property(
        "Active",
        new inputs.ToggleInput({
          key: "active",
          htmlAttr: "class",
          on: "active",
          off: "",
        })
      ),
      ...super.properties
    ];
  }
}

export class BsPaginationComponent extends HTML.HTMLNavComponent {
  name = "Pagination";
  nodes = [(n) => $(n).hasClass("pagination")];
  image = "icons/pagination.svg";
  html = dom.nav(
    dom.ul(
      { class: "pagination" },
      dom.li(
        { class: "page-item" },
        dom.a({ class: "page-link", href: "#" }, "Previous")
      ),
      dom.li(
        { class: "page-item" },
        dom.a({ class: "page-link", href: "#" }, "1")
      ),
      dom.li(
        { class: "page-item" },
        dom.a({ class: "page-link", href: "#" }, "2")
      ),
      dom.li(
        { class: "page-item" },
        dom.a({ class: "page-link", href: "#" }, "3")
      ),
      dom.li(
        { class: "page-item" },
        dom.a({ class: "page-link", href: "#" }, "Next")
      )
    )
  );

  get properties() {
    return [
      new Property(
        "Size",
        new inputs.SelectInput({
          key: "size",
          htmlAttr: "class",
          options: [
            {
              value: "",
              text: "Default",
            },
            {
              value: "pagination-lg",
              text: "Large",
            },
            {
              value: "pagination-sm",
              text: "Small",
            },
          ],
        })
      ),
      new Property(
        "Alignment",
        new inputs.SelectInput({
          key: "alignment",
          htmlAttr: "class",
          options: [
            {
              value: "",
              text: "Default",
            },
            {
              value: "justify-content-center",
              text: "Center",
            },
            {
              value: "justify-content-end",
              text: "Right",
            },
          ],
        })
      ),
      ...super.properties
    ];
  }
}

export class BsPaginationItemComponent extends HTML.HTMLListItemComponent {
  name = "Page Item";
  nodes = [(n) => $(n).hasClass("page-item")];
  html = dom.li(
    { class: "page-item" },
    dom.a({ class: "page-link", href: "#" }, "1")
  );

  get properties() {
    return [
      new Property("Target", new inputs.LinkInput({ key: "href", htmlAttr: "href" }), {
        child: ".page-link",
      }),
      new Property(
        "Active",
        new inputs.ToggleInput({
          key: "active",
          htmlAttr: "class",
          on: "active",
          off: "",
        })
      ),
      new Property(
        "Disabled",
        new inputs.ToggleInput({
          key: "disabled",
          htmlAttr: "class",
          on: "disabled",
          off: "",
        })
      ),
      ...super.properties
    ];
  }
}

export class BsProgressComponent extends Component {
  name = "Progress Bar";
  nodes = [(n) => $(n).hasClass("progress")];
  image = "icons/progress.svg";
  html = dom.div(
    { class: "progress" },
    dom.div({ class: "progress-bar w-25" })
  );

  get properties() {
    return [
      new Property(
        "Background",
        new inputs.SelectInput({
          key: "background",
          htmlAttr: "class",
          options: bgcolorSelectOptions,
        })
      ),
      new Property(
        "Progress",
        new inputs.SelectInput({
          key: "process",
          htmlAttr: "class",
          options: [
            {
              value: "",
              text: "None",
            },
            {
              value: "w-25",
              text: "25%",
            },
            {
              value: "w-50",
              text: "50%",
            },
            {
              value: "w-75",
              text: "75%",
            },
            {
              value: "w-100",
              text: "100%",
            },
          ],
        }),
        { child: ".progress-bar" }
      ),
      new Property(
        "Striped",
        new inputs.ToggleInput({
          key: "striped",
          htmlAttr: "class",
          on: "progress-bar-striped",
          off: "",
        }),
        { child: ".progress-bar" }
      ),
      new Property(
        "Animated",
        new inputs.ToggleInput({
          key: "animated",
          htmlAttr: "class",
          on: "progress-bar-animated",
          off: "",
        }),
        { child: ".progress-bar" }
      ),
      ...super.properties
    ];
  }
}

export class BsNavbarComponent extends Component {
  name = "Navbar";
  nodes = [(n) => $(n).hasClass("navbar")];
  image = "icons/navbar.svg";
  html = dom.nav(
    { class: "navbar navbar-expand-lg bg-body-secondary" },
    dom.div(
      { class: "container-fluid" },
      dom.a({ class: "navbar-brand", href: "#" }, "Navbar"),
      dom.button(
        {
          class: "navbar-toggler",
          type: "button",
          "data-bs-toggle": "collapse",
          "data-bs-target": "#navbarTogglerDemo02",
          "aria-controls": "navbarTogglerDemo02",
          "aria-expanded": "false",
          "aria-label": "Toggle navigation",
        },
        dom.span({ class: "navbar-toggler-icon" })
      ),

      dom.div(
        { class: "collapse navbar-collapse", id: "navbarTogglerDemo02" },
        dom.ul(
          { class: "navbar me-auto mb-2 mb-lg-0" },
          dom.li(
            { class: "nav-item" },
            dom.a({ class: "nav-link active", href: "#" }, "Home")
          ),
          dom.li(
            { class: "nav-item" },
            dom.a({ class: "nav-link", href: "#" }, "Link")
          ),
          dom.li(
            { class: "nav-item" },
            dom.a({ class: "nav-link disabled", href: "#" }, "Disabled")
          )
        ),
        dom.form(
          { class: "d-flex", role: "search" },
          dom.input({
            class: "form-control me-2",
            type: "search",
            placeholder: "Search",
            "aria-label": "Search",
          }),
          dom.button(
            { class: "btn btn-outline-success", type: "submit" },
            "Search"
          )
        )
      )
    )
  );

  get properties() {
    return [
      new Property(
        "Theme",
        new inputs.SelectInput({
          key: "color",
          htmlAttr: "class",
          options: [
            {
              value: "",
              text: "Default",
            },
            {
              value: "navbar-light",
              text: "Light",
            },
            {
              value: "navbar-dark",
              text: "Dark",
            },
          ],
        })
      ),
      new Property(
        "Color",
        new inputs.SelectInput({
          key: "background",
          htmlAttr: "class",
          options: bgcolorSelectOptions,
        })
      ),
      new Property(
        "Placement",
        new inputs.SelectInput({
          key: "placement",
          htmlAttr: "class",
          options: [
            {
              value: "",
              text: "Default",
            },
            {
              value: "fixed-top",
              text: "Fixed Top",
            },
            {
              value: "fixed-bottom",
              text: "Fixed Bottom",
            },
            {
              value: "sticky-top",
              text: "Sticky top",
            },
          ],
        })
      ),
      ...super.properties
    ];
  }
}

export class BsGridColumnComponent extends Component {
  name = "Grid Column";
  classesRegex = ["col"];
  image = "icons/grid_row.svg";
  html = dom.div({ class: "col" }, "Column");

  get properties() {
    return [
      new Property(
        "Column",
        new inputs.GridInput({
          key: "column",
          hide_remove: true,
        }),
        {
          col: 12,
          inline: false,
          beforeInit(node) {
            let _class = $(node).attr("class");
            let reg = /col-([^-\$ ]*)?-?(\d+)/g;
            let match;
            while ((match = reg.exec(_class)) != null) {
              this.input.data[
                "col" + (match[1] != undefined ? "_" + match[1] : "")
              ] = match[2];
            }
          },
          onChange(node, value, input) {
            let _class = node.attr("class");
            //remove previous breakpoint column size
            _class = _class.replace(new RegExp(input.name + "-\\d+?"), "");
            //add new column size
            if (value) _class += " " + input.name + "-" + value;
            node.attr("class", _class.replace(new RegExp("  ", "g"), ""));
            return node;
          },
        }
      ),
      ...super.properties,
    ];
  }
}

export class BsGridRowComponent extends Component {
  name = "Row";
  nodes = [(n) => $(n).hasClass("row")];
  image = "icons/grid_row.svg";
  html = dom.div(
    { class: "row" },
    dom.div({ class: "col-sm" }, "Column 1"),
    dom.div({ class: "col-sm" }, "Column 2"),
    dom.div({ class: "col-sm" }, "Column 3")
  );

  constructor() {
    super();
    this._properties = [
      new Property("Column", new inputs.GridInput({ key: "column1" })),
      new Property("Column", new inputs.GridInput({ key: "column2" })),
      new Property(
        "",
        new inputs.ButtonInput({
          key: "addChild",
          text: "Add Column",
          icon: "la la-plus",
        }),
        {
          onChange(node) {
            $(node).append('<div class="col">Col</div>');
            //render component properties again to include the new column inputs
            this.builder.Components.render("html/gridrow");
            return node;
          },
        }
      ),
    ];
  }

  beforeInit(node) {
    let self = this;
    let properties = [...super.properties];
    let i = 0;
    let j = 0;
    // window.node = node

    $(node)
      .find('[class*="col"]')
      .each(function () {
        let elem = this;
        let _class = $(this).attr("class");

        let reg = /col([^-\$ ]*)?-?(\d+)/g;
        let match;
        let data = {};

        while ((match = reg.exec(_class)) != null) {
          data["col" + (match[1] != undefined ? "_" + match[1] : "")] =
            match[2];
        }

        i++;
        let prop = new Property(
          "Column " + i,
          new inputs.GridInput({
            key: "column " + i,
            ...data,
          }),
          {
            col: 12,
            inline: false,
            onChange(node, value, input) {
              //column = $('[class*="col-"]:eq(' + this.index + ')', node);
              let column = $(elem);
              //if remove button is clicked remove column and render row properties
              if (input.nodeName == "BUTTON") {
                column.remove();
                self.builder.Components.render("html/gridrow");
                return node;
              }
              //if select input then change column class
              _class = column.attr("class");
              //remove previous breakpoint column size
              _class = _class.replace(new RegExp(input.name + "-\\d+?"), "");
              //add new column size
              if (value) _class += " " + input.name + "-" + value;
              column.attr("class", _class.trim());

              return node;
            },
          }
        );
        properties.push(prop);
      });

    //remove all column properties
    this.properties = this.properties.filter(function (item) {
      return item.input.data.key.indexOf("column") === -1;
    });

    //add remaining properties to generated column properties
    properties.push(this.properties[0]);

    this.properties = properties;
    return node;
  }

  get properties() {
    return this._properties;
  }
  set properties(value) {
    this._properties = value;
  }
}

export class BsFlexComponent extends Component {
  name = "Row";
  nodes = [(n) => $(n).hasClass("d-flex")];
  image = "icons/flex.svg";
  html = dom.div(
    { class: "d-flex" },
    dom.div({ class: "col-sm" }, "Column 1"),
    dom.div({ class: "col-sm" }, "Column 2"),
    dom.div({ class: "col-sm" }, "Column 3")
  );
}

export class Bootstrap5Components extends ComponentGroup {
  name = "Bootstrap 5";
  prefix = "html";

  container = new BsContainerComponent();
  button = new BsButtonComponent();
  button_group = new BsButtonGroupComponent();
  button_toolbar = new BsButtonToolbarCOmponent();
  alert = new BsAlertComponent();
  badge = new BsBadgeComponent();
  card = new BsCardComponent();
  list_group = new BsListGroupComponent();
  list_item = new BsListItemComponent();
  breadcrumb = new BsBreadcrumbComponent();
  breadcrumb_item = new BsBreadcrumbItemComponent();
  pagination = new BsProgressComponent();
  pagination_item = new BsPaginationItemComponent();
  navbar = new BsNavbarComponent();
  grid_row = new BsGridRowComponent();
  grid_column = new BsGridColumnComponent();
  flex = new BsFlexComponent();
}

export class Bootstrap5ColorInput extends inputs.ColorInput {
  events = [["change", "onChange", "input"]];

  setValue(value) {
    var color = this.rgb2hex(value);
    $("input", this.element).val();
    $("i", this.element).css("background-color", value);
  }

  init(data) {
    var colorinput = this.render("bootstrap-color-picker-input", data);
    var colorpicker = $(".input-group", colorinput).colorpicker();
    return colorinput;
  }
}

export class Bootstrap5Sections extends SectionGroup {
  initialize() {
    let Vvveb = this.builder;

    Vvveb.SectionsGroup["Bootstrap"] = ["bootstrap4/about-team", "bootstrap4/image-gallery", "bootstrap4/portfolio-three-column"];

    Vvveb.Sections.add("bootstrap4/image-gallery", {
      name: "Image gallery",
      image:
        "previews/image-gallery.webp",
      dragHtml: '<img src="' + Vvveb.baseUrl + 'icons/product.png">',
      html: `
<section data-name="image-gallery">    
<div class="container">

  <h1 class="font-weight-light text-center text-lg-left">Thumbnail Gallery</h1>

  <hr class="mt-2 mb-5">

  <div class="row text-center text-lg-left">

    <div class="col-lg-3 col-md-4 col-6">
      <a href="#" class="d-block mb-4 h-100">
            <img class="img-fluid img-thumbnail" src="pictures/cactus.svg" alt="">
          </a>
    </div>
    <div class="col-lg-3 col-md-4 col-6">
      <a href="#" class="d-block mb-4 h-100">
            <img class="img-fluid img-thumbnail" src="pictures/fig.svg" alt="">
          </a>
    </div>
    <div class="col-lg-3 col-md-4 col-6">
      <a href="#" class="d-block mb-4 h-100">
            <img class="img-fluid img-thumbnail" src="pictures/fern.svg" alt="">
          </a>
    </div>
    <div class="col-lg-3 col-md-4 col-6">
      <a href="#" class="d-block mb-4 h-100">
            <img class="img-fluid img-thumbnail" src="pictures/cactus.svg" alt="">
          </a>
    </div>
    <div class="col-lg-3 col-md-4 col-6">
      <a href="#" class="d-block mb-4 h-100">
            <img class="img-fluid img-thumbnail" src="pictures/fig.svg" alt="">
          </a>
    </div>
    <div class="col-lg-3 col-md-4 col-6">
      <a href="#" class="d-block mb-4 h-100">
            <img class="img-fluid img-thumbnail" src="pictures/fern.svg" alt="">
          </a>
    </div>
    <div class="col-lg-3 col-md-4 col-6">
      <a href="#" class="d-block mb-4 h-100">
            <img class="img-fluid img-thumbnail" src="pictures/cactus.svg" alt="">
          </a>
    </div>
    <div class="col-lg-3 col-md-4 col-6">
      <a href="#" class="d-block mb-4 h-100">
            <img class="img-fluid img-thumbnail" src="pictures/fig.svg" alt="">
          </a>
    </div>
    <div class="col-lg-3 col-md-4 col-6">
      <a href="#" class="d-block mb-4 h-100">
            <img class="img-fluid img-thumbnail" src="pictures/fern.svg" alt="">
          </a>
    </div>
    <div class="col-lg-3 col-md-4 col-6">
      <a href="#" class="d-block mb-4 h-100">
            <img class="img-fluid img-thumbnail" src="pictures/cactus.svg" alt="">
          </a>
    </div>
    <div class="col-lg-3 col-md-4 col-6">
      <a href="#" class="d-block mb-4 h-100">
            <img class="img-fluid img-thumbnail" src="pictures/fig.svg" alt="">
          </a>
    </div>
    <div class="col-lg-3 col-md-4 col-6">
      <a href="#" class="d-block mb-4 h-100">
            <img class="img-fluid img-thumbnail" src="pictures/fern.svg" alt="">
          </a>
    </div>
  </div>

</div>
</section>
`,
    });

    Vvveb.Sections.add("bootstrap4/about-team", {
      name: "About and Team Section",
      dragHtml: '<img src="' + Vvveb.baseUrl + 'icons/image.svg">',
      image:
        "previews/about-team.webp",
      html: `
<section data-name="about-team">    
<header class="bg-primary text-center py-5 mb-4">
  <div class="container">
    <h1 class="font-weight-light text-white">Meet the Team</h1>
  </div>
</header>

<div class="container">
  <div class="row">
    <!-- Team Member 1 -->
    <div class="col-xl-3 col-md-6 mb-4">
      <div class="card border-0 shadow">
        <img src="pictures/person-2.svg" class="card-img-top" alt="...">
        <div class="card-body text-center">
          <h5 class="card-title mb-0">Team Member</h5>
          <div class="card-text text-black-50">Web Developer</div>
        </div>
      </div>
    </div>
    <!-- Team Member 2 -->
    <div class="col-xl-3 col-md-6 mb-4">
      <div class="card border-0 shadow">
        <img src="pictures/person-3.svg" class="card-img-top" alt="...">
        <div class="card-body text-center">
          <h5 class="card-title mb-0">Team Member</h5>
          <div class="card-text text-black-50">Web Developer</div>
        </div>
      </div>
    </div>
    <!-- Team Member 3 -->
    <div class="col-xl-3 col-md-6 mb-4">
      <div class="card border-0 shadow">
        <img src="pictures/person-4.svg" class="card-img-top" alt="...">
        <div class="card-body text-center">
          <h5 class="card-title mb-0">Team Member</h5>
          <div class="card-text text-black-50">Web Developer</div>
        </div>
      </div>
    </div>
    <!-- Team Member 4 -->
    <div class="col-xl-3 col-md-6 mb-4">
      <div class="card border-0 shadow">
        <img src="pictures/person-1.svg" class="card-img-top" alt="...">
        <div class="card-body text-center">
          <h5 class="card-title mb-0">Team Member</h5>
          <div class="card-text text-black-50">Web Developer</div>
        </div>
      </div>
    </div>
  </div>
  <!-- /.row -->

</div>
</section>
`,
    });

    Vvveb.Sections.add("bootstrap4/portfolio-three-column", {
      name: "Three Column Portfolio Layout",
      dragHtml: '<img src="' + Vvveb.baseUrl + 'icons/image.svg">',
      image:
        "previews/portfolio.webp",
      html: `
<section data-name="portfolio-three-column">    
<div class="container">

  <!-- Page Heading -->
  <h1 class="my-4">Page Heading
    <small>Secondary Text</small>
  </h1>

  <div class="row">
    <div class="col-lg-4 col-sm-6 mb-4">
      <div class="card h-100">
        <a href="#"><img class="card-img-top" src="pictures/fig.svg" alt=""></a>
        <div class="card-body">
          <h4 class="card-title">
            <a href="#">Project One</a>
          </h4>
          <p class="card-text">Lorem ipsum dolor sit amet, consectetur adipisicing elit. Amet numquam aspernatur eum quasi sapiente nesciunt? Voluptatibus sit, repellat sequi itaque deserunt, dolores in, nesciunt, illum tempora ex quae? Nihil, dolorem!</p>
        </div>
      </div>
    </div>
    <div class="col-lg-4 col-sm-6 mb-4">
      <div class="card h-100">
        <a href="#"><img class="card-img-top" src="pictures/fern.svg" alt=""></a>
        <div class="card-body">
          <h4 class="card-title">
            <a href="#">Project Two</a>
          </h4>
          <p class="card-text">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nam viverra euismod odio, gravida pellentesque urna varius vitae.</p>
        </div>
      </div>
    </div>
    <div class="col-lg-4 col-sm-6 mb-4">
      <div class="card h-100">
        <a href="#"><img class="card-img-top" src="pictures/cactus.svg" alt=""></a>
        <div class="card-body">
          <h4 class="card-title">
            <a href="#">Project Three</a>
          </h4>
          <p class="card-text">Lorem ipsum dolor sit amet, consectetur adipisicing elit. Quos quisquam, error quod sed cumque, odio distinctio velit nostrum temporibus necessitatibus et facere atque iure perspiciatis mollitia recusandae vero vel quam!</p>
        </div>
      </div>
    </div>
    <div class="col-lg-4 col-sm-6 mb-4">
      <div class="card h-100">
        <a href="#"><img class="card-img-top" src="pictures/fig.svg" alt=""></a>
        <div class="card-body">
          <h4 class="card-title">
            <a href="#">Project Four</a>
          </h4>
          <p class="card-text">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nam viverra euismod odio, gravida pellentesque urna varius vitae.</p>
        </div>
      </div>
    </div>
    <div class="col-lg-4 col-sm-6 mb-4">
      <div class="card h-100">
        <a href="#"><img class="card-img-top" src="pictures/fern.svg" alt=""></a>
        <div class="card-body">
          <h4 class="card-title">
            <a href="#">Project Five</a>
          </h4>
          <p class="card-text">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nam viverra euismod odio, gravida pellentesque urna varius vitae.</p>
        </div>
      </div>
    </div>
    <div class="col-lg-4 col-sm-6 mb-4">
      <div class="card h-100">
        <a href="#"><img class="card-img-top" src="pictures/cactus.svg" alt=""></a>
        <div class="card-body">
          <h4 class="card-title">
            <a href="#">Project Six</a>
          </h4>
          <p class="card-text">Lorem ipsum dolor sit amet, consectetur adipisicing elit. Itaque earum nostrum suscipit ducimus nihil provident, perferendis rem illo, voluptate atque, sit eius in voluptates, nemo repellat fugiat excepturi! Nemo, esse.</p>
        </div>
      </div>
    </div>
  </div>
  <!-- /.row -->

  <!-- Pagination -->
  <ul class="pagination justify-content-center">
    <li class="page-item">
      <a class="page-link" href="#" aria-label="Previous">
            <span aria-hidden="true">&laquo;</span>
            <span class="sr-only">Previous</span>
          </a>
    </li>
    <li class="page-item">
      <a class="page-link" href="#">1</a>
    </li>
    <li class="page-item">
      <a class="page-link" href="#">2</a>
    </li>
    <li class="page-item">
      <a class="page-link" href="#">3</a>
    </li>
    <li class="page-item">
      <a class="page-link" href="#" aria-label="Next">
            <span aria-hidden="true">&raquo;</span>
            <span class="sr-only">Next</span>
          </a>
    </li>
  </ul>

</div>
</section>`,
    });
  }
}

export class Bootstrap5Blocks extends BlocksGroup {
  initialize() {
    let Vvveb = this.builder;

    Vvveb.BlocksGroup["Bootstrap"] = ["bootstrap4/pricing-1", "bootstrap4/subscribe-newsletter", "bootstrap4/loading-circle", "bootstrap4/about-team"];

    Vvveb.Blocks.add("bootstrap4/about-team", {
      name: "About and Team Section",
      image:
        "previews/about-team-block.webp",
      html: `
<div class="container">
  <div class="row">
    <!-- Team Member 1 -->
    <div class="col-xl-3 col-md-6 mb-4">
      <div class="card border-0 shadow">
        <img src="pictures/person-4.svg" class="card-img-top" alt="...">
        <div class="card-body text-center">
          <h5 class="card-title mb-0">Team Member</h5>
          <div class="card-text text-black-50">Web Developer</div>
        </div>
      </div>
    </div>
    <!-- Team Member 2 -->
    <div class="col-xl-3 col-md-6 mb-4">
      <div class="card border-0 shadow">
        <img src="pictures/person-1.svg" class="card-img-top" alt="...">
        <div class="card-body text-center">
          <h5 class="card-title mb-0">Team Member</h5>
          <div class="card-text text-black-50">Web Developer</div>
        </div>
      </div>
    </div>
    <!-- Team Member 3 -->
    <div class="col-xl-3 col-md-6 mb-4">
      <div class="card border-0 shadow">
        <img src="pictures/person-2.svg" class="card-img-top" alt="...">
        <div class="card-body text-center">
          <h5 class="card-title mb-0">Team Member</h5>
          <div class="card-text text-black-50">Web Developer</div>
        </div>
      </div>
    </div>
    <!-- Team Member 4 -->
    <div class="col-xl-3 col-md-6 mb-4">
      <div class="card border-0 shadow">
        <img src="pictures/person-3.svg" class="card-img-top" alt="...">
        <div class="card-body text-center">
          <h5 class="card-title mb-0">Team Member</h5>
          <div class="card-text text-black-50">Web Developer</div>
        </div>
      </div>
    </div>
  </div>
  <!-- /.row -->

</div>
`,
    });

    Vvveb.Blocks.add("bootstrap4/pricing-1", {
      name: "Pricing table",
      image:
        "previews/pricing.webp",
      html: `
<div id="plans">
  <div class="container">
	<div class="row">

		<!-- item -->
		<div class="col-md-4 text-center">
			<div class="panel panel-danger panel-pricing">
				<div class="panel-heading">
					<i class="fa fa-desktop"></i>
					<h3>Plan 1</h3>
				</div>
				<div class="panel-body text-center">
					<p><strong>$100 / Month</strong></p>
				</div>
				<ul class="list-group text-center">
					<li class="list-group-item"><i class="fa fa-check"></i> Personal use</li>
					<li class="list-group-item"><i class="fa fa-check"></i> Unlimited projects</li>
					<li class="list-group-item"><i class="fa fa-check"></i> 27/7 support</li>
				</ul>
				<div class="panel-footer">
					<a class="btn btn-lg w-100 btn-danger" href="#">BUY NOW!</a>
				</div>
			</div>
		</div>
		<!-- /item -->

		<!-- item -->
		<div class="col-md-4 text-center">
			<div class="panel panel-warning panel-pricing">
				<div class="panel-heading">
					<i class="fa fa-desktop"></i>
					<h3>Plan 2</h3>
				</div>
				<div class="panel-body text-center">
					<p><strong>$200 / Month</strong></p>
				</div>
				<ul class="list-group text-center">
					<li class="list-group-item"><i class="fa fa-check"></i> Personal use</li>
					<li class="list-group-item"><i class="fa fa-check"></i> Unlimited projects</li>
					<li class="list-group-item"><i class="fa fa-check"></i> 27/7 support</li>
				</ul>
				<div class="panel-footer">
					<a class="btn btn-lg w-100 btn-warning" href="#">BUY NOW!</a>
				</div>
			</div>
		</div>
		<!-- /item -->

		<!-- item -->
		<div class="col-md-4 text-center">
			<div class="panel panel-success panel-pricing">
				<div class="panel-heading">
					<i class="fa fa-desktop"></i>
					<h3>Plan 3</h3>
				</div>
				<div class="panel-body text-center">
					<p><strong>$300 / Month</strong></p>
				</div>
				<ul class="list-group text-center">
					<li class="list-group-item"><i class="fa fa-check"></i> Personal use</li>
					<li class="list-group-item"><i class="fa fa-check"></i> Unlimited projects</li>
					<li class="list-group-item"><i class="fa fa-check"></i> 27/7 support</li>
				</ul>
				<div class="panel-footer">
					<a class="btn btn-lg w-100 btn-success" href="#">BUY NOW!</a>
				</div>
			</div>
		</div>
		<!-- /item -->

		</div>
	</div>
<style>

.panel-pricing {
  -moz-transition: all .3s ease;
  -o-transition: all .3s ease;
  -webkit-transition: all .3s ease;
}
.panel-pricing:hover {
  box-shadow: 0px 0px 30px rgba(0, 0, 0, 0.2);
}
.panel-pricing .panel-heading {
  padding: 20px 10px;
}
.panel-pricing .panel-heading .fa {
  margin-top: 10px;
  font-size: 58px;
}
.panel-pricing .list-group-item {
  color: #777777;
  border-bottom: 1px solid rgba(250, 250, 250, 0.5);
}
.panel-pricing .list-group-item:last-child {
  border-bottom-right-radius: 0px;
  border-bottom-left-radius: 0px;
}
.panel-pricing .list-group-item:first-child {
  border-top-right-radius: 0px;
  border-top-left-radius: 0px;
}
.panel-pricing .panel-body {
  background-color: #f0f0f0;
  font-size: 40px;
  color: #777777;
  padding: 20px;
  margin: 0px;
}
</style>
</div>
`,
    });

    Vvveb.Blocks.add("bootstrap4/loading-circle", {
      name: "Loading circle",
      image:
        "previews/loading.webp",
      html: `
<div class="loading-circle">
  <div class="loader">
    <div class="loader">
        <div class="loader">
           <div class="loader">

           </div>
        </div>
    </div>
  </div>
<style>  

.loading-circle {
	width: 150px;
    height: 150px;	
}

.loader {
    width: calc(100% - 0px);
	height: calc(100% - 0px);
	border: 8px solid #162534;
	border-top: 8px solid #09f;
	border-radius: 50%;
	animation: rotate 5s linear infinite;
}

@keyframes rotate {
100% {transform: rotate(360deg);}
} 
</style>  
</div> 
`,
    });

    Vvveb.Blocks.add("bootstrap4/subscribe-newsletter", {
      name: "Subscribe newsletter",
      image:
        "previews/subscribe.webp",
      html: `
<div class="subscribe-area pb-50 pt-70">
<div class="container">
	<div class="row">

					<div class="col-md-4">
						<div class="subscribe-text mb-15">
							<span>JOIN OUR NEWSLETTER</span>
							<h2>subscribe newsletter</h2>
						</div>
					</div>
					<div class="col-md-8">
						<div class="subscribe-wrapper subscribe2-wrapper mb-15">
							<div class="subscribe-form">
								<form action="#">
									<input placeholder="enter your email address" type="email">
									<button>subscribe <i class="fas fa-long-arrow-alt-right"></i></button>
								</form>
							</div>
						</div>
					</div>
				</div>

</div>
<style>
.subscribe-area {
background-image: linear-gradient(to top, #00c6fb 0%, #005bea 100%);
}

.pb-50 {
    padding-bottom: 50px;
}
.pt-70 {
    padding-top: 70px;
}

.mb-15 {
    margin-bottom: 15px;
}

.subscribe-text span {
    font-size: 12px;
    font-weight: 700;
    color: #fff;
    letter-spacing: 5px;
}
.subscribe-text h2 {
    color: #fff;
    font-size: 36px;
    font-weight: 300;
    margin-bottom: 0;
    margin-top: 6px;
}
.subscribe-wrapper {
    overflow: hidden;
}
.mb-15 {
    margin-bottom: 15px;
}
.subscribe-form {
}
.subscribe2-wrapper .subscribe-form input {
    background: none;
    border: 1px solid #fff;
    border-radius: 30px;
    color: #fff;
    display: inline-block;
    font-size: 15px;
    font-weight: 300;
    height: 57px;
    margin-right: 17px;
    padding-left: 35px;
    width: 70%;
    cursor: pointer;
}
 
.subscribe2-wrapper .subscribe-form button {
    background: #ffff;
    border: none;
    border-radius: 30px;
    color: #4b5d73;
    display: inline-block;
    font-size: 18px;
    font-weight: 400;
    line-height: 1;
    padding: 18px 46px;
    transition: all 0.3s ease 0s;
}
.subscribe2-wrapper .subscribe-form button i {
    font-size: 18px;
    padding-left: 5px;
}
</style>
</div>
`,
    });
  }
}

export class Bootstrap5Plugin extends Plugin {
  constructor(config) {
    super();
    this.config = config || {};
  }

  initialize() {
    if (this.config.components || true) {
      this.builder.config.components.push(new Bootstrap5Components());
    }
    if (this.config.sections || true) {
      this.builder.config.sections.push(new Bootstrap5Sections());
    }
    if (this.config.blocks || true) {
      this.builder.config.blocks.push(new Bootstrap5Blocks());
    }
    if (this.config.colorinput || true) {
      // inputs.ColorInput = Bootstrap5ColorInput;
    }
    this.builder.once("gui.init", () => {
      this.builder.Gui.pageProperties.install(
        new Bootstrap5ConfigComponent()
      );
    });
  }
}
