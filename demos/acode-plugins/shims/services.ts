/** The plugin also checks some languages inside the app, with big Microsoft packages that are not in its repo. JSON is checked here by a small service; HTML, CSS, YAML, Lua and PHP are left out. */
import { BaseService } from "../project/language-client/src/ace-linters/src/services/base-service";
import { TextDocument } from "./textdocument";
class Quiet extends BaseService { $service = null; constructor(mode: string) { super(mode); } }
export class HtmlService extends Quiet {} export class CssService extends Quiet {} export class YamlService extends Quiet {} export class LuaService extends Quiet {} export class PhpService extends Quiet {}
export class JsonService extends Quiet {
  serviceCapabilities = { diagnosticProvider: { interFileDependencies: false, workspaceDiagnostics: false } };
  async doValidation({ uri }: { uri: string }) {
    const text = this.getDocumentValue(uri) ?? ""; try { if (text.trim()) JSON.parse(text); return []; }
    catch (error) { const doc = TextDocument.create(uri, "json", 1, text), at = Number(String(error).match(/position (\d+)/)?.[1] ?? text.length), start = doc.positionAt(Math.min(at, text.length)); return [{ severity: 1 as const, message: String((error as Error).message).replace(/( in JSON)? at position.*$|, \.{3}.*$/s, ""), range: { start, end: { line: start.line, character: start.character + 1 } } }]; }
  }
}
