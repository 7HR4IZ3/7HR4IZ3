var process=globalThis.process||{env:{},stdin:{isTTY:true},stdout:{isTTY:true},platform:"linux"};
(()=>{(async()=>{let t=await fetch("app.bin"),n=await new Response(t.body.pipeThrough(new DecompressionStream("gzip"))).text(),e=document.createElement("script");e.textContent=n,document.head.append(e),e.remove()})();})();
