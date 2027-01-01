import { marked } from "../../acode-ionic/shims/marked";
export default { Converter: class { makeHtml(text: string) { return marked(text); } } };
