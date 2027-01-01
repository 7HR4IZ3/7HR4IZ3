// The project's own QR package (qrcode, MIT), only the part that draws an SVG. The text is kept beside the picture so the other screen's camera can read it.
import { create } from "./qrcode/core/qrcode";
import { render } from "./qrcode/renderer/svg-tag";

const toString = async (value: string, options: Record<string, unknown>) => (render(create(value, options), options) as string).replace("<svg ", `<svg data-text="${value.replace(/[&"<>]/g, "")}" `);
export default { toString };
