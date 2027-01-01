/** Unpacks the app and the editor (app.bin, made by pack.ts) and starts them. */
void (async () => {
  const packed = await fetch("app.bin"), code = await new Response(packed.body!.pipeThrough(new DecompressionStream("gzip"))).text(), script = document.createElement("script");
  script.textContent = code; document.head.append(script); script.remove();
})();
