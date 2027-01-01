# Acode Language Client
_____

> **Note** This plugin is meant to replace `Acode Language Servers` plugin. Uninstall before installing this plugin

> **WARNING** Please update your server to the npm version.

> **WARNING** Please update your server to v1.0.6 or higher for this plugin to work properly.

Acode plugin that adds support for language servers.

_____
## Udate your server

To update the server from npm run
```bash
npm update -g acode-lsp
```

_____
## Supported Features

- Auto Complettion
- Import Completion (Javascript/Typescript/Python)
- Code Formatting (Full / Selected Text)
- Go to definition, declaration, implementation, references
- Rename Symbol
- Code actions
- Error Diagnostics
- Code navigations via breadcrumbs
- Supports code lens

___
## New in v1.0.4
- Support for bottom footer showing server info
- Fixed major bug issue

## New in v1.0.2
- Support for breadcrumb navigation.
- Added support for code lens.


## Supported Languages


The following programming languages are currently supported.


> These are supported without starting the server.

- HTML
- CSS 
- SCSS 
- LESS
- JSON
- JSON5

> The following requires the server to work.

- JAVASCRIPT (Uses typescript)
- TYPESCRIPT (Uses typescript)
- JSX (Uses typescript)
- TSX (Uses typescript)
- PYTHON (Uses pylsp)
- JAVA (Uses jdtls)
- C-CPP (Uses clangd)
- RUST (Uses rust-analyzer)
- VUE (Uses vue-language-server)


