/** bun demos/wsgic-bridgeio/shorten.ts : the project's own js_bridge.js as the page loads it, with only its comments and spaces taken out. `require` is the file's own, so it is hidden from Bun while it works. */
const from = await Bun.file(`${import.meta.dir}/project/js_bridge.js`).text();
const short = new Bun.Transpiler({ loader: "js", minifyWhitespace: true, deadCodeElimination: false, treeShaking: false }).transformSync(from.replace(/\brequire\b/g, "need$")).replaceAll("need$", "require");
await Bun.write(`${import.meta.dir}/../../public/demos/wsgic-bridgeio/js_bridge.js`, short);
console.log(`${Math.round(from.length / 1024)} KB to ${Math.round(short.length / 1024)} KB`);
