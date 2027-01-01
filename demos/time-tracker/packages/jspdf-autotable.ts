type Sheet = { autoTable: unknown; table: unknown };
/** Adds autoTable to jsPDF, as the plugin does. */
export const applyPlugin = (kind: { prototype: object }) => { const to = kind.prototype as Sheet; to.autoTable = to.table; };
