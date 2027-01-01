/** The language client's destroy() is empty: on a phone it stays until Acode restarts. This takes its parts away, so that switching it off shows at once. */
export function tidy() {
  const w = window as any, lsp = w.lsp; if (!lsp?.$client) return; const { editor } = w.editorManager, client = lsp.$client, { selectionMenu } = { selectionMenu: w.acode.require("selectionMenu") };
  editor.completers = editor.completers.filter((one: any) => one.id !== "lspCompleters"); if (lsp.$completers) editor.completers.splice(1, 0, ...lsp.$completers);
  for (const one of Object.values(client.$sessionLanguageProviders) as any[]) { one.session.doc.off("change", one.$changeListener); one.session.clearAnnotations(); one.state.diagnosticMarkers?.setMarkers([]); one.state.occurrenceMarkers?.setMarkers([]); }
  client.$hoverTooltip?.removeFromEditor(editor); client.$hoverTooltip?.hide(); client.$signatureTooltip.hide(); client.options.functionality = {}; client.$registerSession = () => {}; lsp.$manager.$services = {}; lsp.$breadcrumbsNode?.remove(); lsp.$breadcrumbsNode = document.createElement("ul"); lsp.$mainNode?.remove(); lsp.$footer?.remove(); lsp.$page?.remove?.();
  editor.setOption("enableCodeLens", false); for (const name of ["Go To Declaration", "Go To Definition", "Go To Type Definition", "Go To Implementations", "Show References", "Show Code Actions", "Rename Symbol", "Format Code"]) editor.commands.removeCommand(name);
  w.acode.unregisterFormatter("Acode Language Client"); void selectionMenu; delete w.lsp;
}
