var process=globalThis.process||{env:{},stdin:{isTTY:true},stdout:{isTTY:true},platform:"linux"};
(()=>{var be=new Map,tt=(e)=>be.has(e),Ie=()=>{return},Ne=(e,t)=>{be.set(e,String(t))},de=(...e)=>e.join("/"),nt=(e)=>e.replace(/\/[^/]*$/,""),ot=()=>"/tmp",it=()=>"/plugin/index.js";globalThis.Buffer??={from:(e)=>e};var Te={describe:()=>Te,optional:()=>Te},Oe=Object.assign((e)=>e,{schema:{string:()=>Te}});class st{out;ears={};constructor(e){this.out=e}on(e,t){(this.ears[e]??=[]).push(t)}hear(e,t){this.ears[e]?.forEach((n)=>n(t))}send(e){this.out(e)}close(){this.hear("close")}}class De{meet=[];socket=null;constructor(e,t){queueMicrotask(t),addEventListener("message",({data:n,source:o})=>{if(!n||typeof n.wire!=="string")return;if(n.wire==="open")this.socket?.close(),this.socket=new st((i)=>o.postMessage({wire:"message",text:i},"*")),this.meet.forEach((i)=>i(this.socket)),o.postMessage({wire:"open"},"*");if(n.wire==="message")this.socket?.hear("message",n.text);if(n.wire==="close")this.socket?.close(),this.socket=null})}on(e,t){if(e==="connection")this.meet.push(t)}close(e){this.socket?.close(),e()}}class Re{static CONNECTING=0;static OPEN=1;static CLOSING=2;static CLOSED=3;readyState=0;onopen=null;onclose=null;onerror=null;onmessage=null;hear=({data:e})=>{if(!e||this.readyState===3)return;if(e.wire==="open"&&this.readyState===0)this.readyState=1,this.onopen?.();if(e.wire==="message")this.onmessage?.({data:e.text})};constructor(){addEventListener("message",this.hear),parent.postMessage({wire:"open"},"*")}send(e){parent.postMessage({wire:"message",text:e.replaceAll(JSON.stringify(location.href),'"http://localhost:5173/"')},"*")}close(){this.readyState=3,removeEventListener("message",this.hear),parent.postMessage({wire:"close"},"*")}}var ve=new Map;function He(e){let t={code:e,clients:new Set,createdAt:new Date};return ve.set(e,t),t}function xe(e){return ve.get(e)}function Pe(e){return xe(e)??He(e)}function Be(){let t="ann_";for(let n=0;n<6;n++)t+="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"[Math.floor(Math.random()*62)];if(ve.has(t))return Be();return t}function at(){return ve}var ye={min:10300,max:10399},Lt=30000;async function lt(e,t){let n=ye.min,o=null;while(n<=ye.max)try{o=await new Promise((i,s)=>{let l=new De({port:n},()=>{i(l)});l.on("error",s)});break}catch(i){n++}if(!o)throw Error(`No available port in range ${ye.min}-${ye.max}`);return await t.log({level:"info",message:`[annotate] WebSocket server listening on port ${n}`}),o.on("connection",(i)=>{let s=null,l=setTimeout(()=>{if(!s)i.close(1000,"Connection timeout - no session assigned")},Lt);i.on("message",async(r)=>{let a=r.toString();await t.log({level:"info",message:`[annotate] Raw WS message (${a.length} bytes): ${a.substring(0,500)}`});try{let c=JSON.parse(a);if(await t.log({level:"info",message:`[annotate] Parsed message: type=${c.type}, sessionCode=${c.sessionCode}`}),c.type==="ping"){if(c.sessionCode&&!s){let p=Pe(c.sessionCode);s=c.sessionCode,p.clients.add(i),clearTimeout(l)}i.send(JSON.stringify({type:"pong"}));return}if(c.type==="annotate"||c.type==="annotate_batch"){if(!c.sessionCode||typeof c.sessionCode!=="string"){await t.log({level:"error",message:`[annotate] Missing session code. Active sessions: ${rt()}`});let y={type:"error",code:"INVALID_SESSION",message:"Missing annotation session code. Set data-session or pass session to AnnotateClient.init()."};i.send(JSON.stringify(y));return}let p=xe(c.sessionCode),v=p??Pe(c.sessionCode);if(!p)await t.log({level:"warn",message:`[annotate] Auto-created browser session ${c.sessionCode}. Active sessions: ${rt()}`});s=c.sessionCode,v.clients.add(i),clearTimeout(l),await t.log({level:"info",message:`[annotate] Processing annotation for session ${v.code}...`});try{await e(v,c)}catch(y){await t.log({level:"error",message:`[annotate] Error processing annotation: ${y}`}),i.send(JSON.stringify({type:"error",code:"ANNOTATION_FAILED",message:"Failed to send annotation to the active opencode session. Your annotations were kept in the browser for retry."}));return}let m={type:"ack",messageId:c.clientMessageId||`msg_${Date.now()}`};i.send(JSON.stringify(m));return}i.send(JSON.stringify({type:"error",code:"UNKNOWN_MESSAGE_TYPE",message:`Unknown message type: ${c.type}`}))}catch(c){await t.log({level:"error",message:`[annotate] Error processing message: ${c}`});let p={type:"error",code:"PARSE_ERROR",message:"Invalid message format. Expected JSON with type field."};i.send(JSON.stringify(p))}}),i.on("close",()=>{if(s){let r=xe(s);if(r)r.clients.delete(i)}})}),{port:n,close:()=>new Promise((i)=>{o?.close(()=>i())})}}function rt(){let e=Array.from(at().keys());return e.length>0?e.join(", "):"(none)"}var wn=nt(it(""));function Tt(e,t){try{let n=e.replace(/^data:image\/\w+;base64,/,""),o=Buffer.from(n,"base64"),i=de(ot(),"opencode-annotate");Ie(i,{recursive:!0});let s=Date.now(),l=`screenshot-${t}-${s}.png`,r=de(i,l);return Ne(r,o),r}catch(n){return null}}var It=`---
description: Start an annotation session for UI element annotations
---

## Usage

- \`/annotate\` — Creates a new session with a random code
- \`/annotate mycode\` — Creates a new session with custom code \`mycode\`

## Instructions

1. If the user provides a code after the command, pass it as the \`code\` argument to \`annotate_create_session\`
2. If no code is provided, call \`annotate_create_session\` without arguments (generates random code)
3. After creating the session, provide the user with:
   - The session code
   - The WebSocket URL returned by the tool
   - Instructions to add the script tag to their HTML page with \`data-server\` set to that WebSocket URL
   - Instructions to initialize the client manually

## Example Output Format

\`\`\`
## Annotation Session Created

**Session Code**: \`mycode\`

### Browser Integration

Add this script tag to your HTML page:

<script src="path/to/annotate.js" data-session="mycode" data-server="ws://localhost:10300"></script>

Or initialize manually:

AnnotateClient.init({
  session: "mycode",
  server: "ws://localhost:10300",
})
\`\`\`
`;async function Nt(e){try{let n=(await e.path.get()).data?.config;if(!n)return;let o=de(n,"command");Ie(o,{recursive:!0});let i=de(o,"annotate.md");if(!tt(i))Ne(i,It)}catch{}}var ct=async(e)=>{let{client:t}=e;await t.app.log({body:{service:"annotate",level:"info",message:"[annotate] Plugin initializing..."}}),Nt(t);let n=null,o={log:async(i)=>{await t.app.log({body:{service:"annotate",level:i.level,message:i.message}})}};try{n=await lt(async(i,s)=>{if(await t.app.log({body:{service:"annotate",level:"info",message:"[annotate] === ON ANNOTATION CALLBACK ENTERED ==="}}),await t.app.log({body:{service:"annotate",level:"info",message:`[annotate] Session: ${i.code}, type: ${s.type}`}}),s.type==="annotate"||s.type==="annotate_batch"){await t.app.log({body:{service:"annotate",level:"info",message:"[annotate] Building context..."}});let l=s.type==="annotate_batch"?s.annotations:[{element:s.element,annotation:s.annotation,screenshot:s.screenshot}],r=[s.type==="annotate_batch"?"## UI Annotations":"## UI Annotation","",`**Page**: ${s.page.url}`,`**Page Title**: ${s.page.title}`,""];l.forEach((a,c)=>{if(l.length>1)r.push(`### Annotation ${c+1}`);if(r.push(`**Element**: \`${a.element.selector}\``),r.push(`**Element Text**: "${a.element.text}"`),r.push(`**Element Position**: x=${a.element.rect.x}, y=${a.element.rect.y}, ${a.element.rect.width}×${a.element.rect.height}px`),r.push(""),a.screenshot){let p=Tt(a.screenshot,i.code);if(p)r.push("**Screenshot**:"),r.push(`![annotation screenshot](file://${p})`),r.push("")}r.push("**User Annotation**:"),r.push(a.annotation),r.push("")}),r.push(""),r.push("---"),r.push(l.length>1?"Please review these UI annotations together and help resolve them.":"Please review this UI annotation and help resolve it."),await t.app.log({body:{service:"annotate",level:"info",message:"[annotate] Context built, getting sessions..."}});try{let a=await t.session.list(),c=a.data?.map((v)=>v.id)||[];await t.app.log({body:{service:"annotate",level:"info",message:`[annotate] Sessions found: ${c.join(", ")}`}});let p=a.data?.[0];if(!p)throw await t.app.log({body:{service:"annotate",level:"error",message:"[annotate] No active session found"}}),Error("No active session found");await t.app.log({body:{service:"annotate",level:"info",message:`[annotate] Calling session.prompt for: ${p.id}`}}),await t.session.prompt({path:{id:p.id},body:{parts:[{type:"text",text:r.join(`
`)}]}}),await t.app.log({body:{service:"annotate",level:"info",message:"[annotate] Annotation sent successfully"}})}catch(a){throw await t.app.log({body:{service:"annotate",level:"error",message:`[annotate] Failed: ${a}`}}),a}}},o),await t.app.log({body:{service:"annotate",level:"info",message:`[annotate] WebSocket server listening on port ${n.port}`}})}catch(i){throw await t.app.log({body:{service:"annotate",level:"error",message:`[annotate] Failed to start server: ${i}`}}),i}return{tool:{annotate_create_session:Oe({description:"Create a new annotation session for UI element annotations. Returns a session code and connection details. Optionally pass a custom session code.",args:{code:Oe.schema.string().describe("Optional custom session code. If not provided, a random code is generated.").optional()},async execute(i){try{let s=i.code||Be();return He(s),["## Annotation Session Created","",`**Session Code**: \`${s}\``,`**WebSocket**: \`ws://localhost:${n.port}\``,"","### Browser Integration","","Add this script tag to your HTML page:","","```html",`<script src="path/to/annotate.js" data-session="${s}" data-server="ws://localhost:${n.port}"></script>`,"```","","Or initialize manually:","","```javascript","AnnotateClient.init({",`  session: "${s}",`,`  server: "ws://localhost:${n.port}",`,"})","```"].join(`
`)}catch(s){return`Failed to create annotation session: ${s}`}}})}}};var _e={orange:"#ea6a2a",red:"#d63f3a",green:"#2f9459",blue:"#2f6fe0",navy:"#1c2a4f",yellow:"#f6c944",purple:"#7a4fd0",violet:"#7a4fd0",pink:"#ef7fa9",teal:"#1f8f88",turquoise:"#35b8b0",brown:"#8a5a3a",black:"#16181d",white:"#ffffff",grey:"#8a8f9b",gray:"#8a8f9b",gold:"#dba62c",cream:"#fbf4df",lilac:"#b9a4ea",mint:"#9fdcc0",peach:"#f9bd98"},we=(e)=>e.replace(/\s+/g,"").toLowerCase();function Ot(e){return e.split(/\*\*Element\*\*: /).slice(1).map((t)=>({selector:/^`([^`]*)`/.exec(t)?.[1]??"",text:/\*\*Element Text\*\*: "([\s\S]*?)"\n\*\*Element Position/.exec(t)?.[1]??"",wish:(/\*\*User Annotation\*\*:\n([\s\S]*?)\n(?:\n### Annotation \d+\n?$|\n\n---\n)/.exec(t)?.[1]??t.split(`**User Annotation**:
`)[1]??"").trim()}))}class pt{files;doc;constructor(e){this.files=e;this.doc=new DOMParser().parseFromString(e["index.html"],"text/html")}find(e,t){if(e.startsWith("area selection")){let n=we(t);if(!n)return[];let o=[...this.doc.body.querySelectorAll("*")].filter((i)=>{let s=we(i.textContent??"");return s&&n.includes(s)});return o.filter((i)=>!o.some((s)=>s!==i&&s.contains(i)))}if(!e||e==="html")return[this.doc.body];try{let n=this.doc.querySelector(e.replace(/:nth-child\((\d+)\)/g,":nth-of-type($1)"));if(n)return[n]}catch{}return[...this.doc.body.querySelectorAll("*")].filter((n)=>t&&we(n.textContent??"")===we(t)).slice(-1)}rules(){return[...this.files["styles.css"].matchAll(/([^{}]+)\{([^}]*)\}/g)].map((e)=>({selector:e[1].trim(),body:e[2],at:e.index+e[1].length+1}))}get(e,t,n=!1){return this.rules().filter((i)=>e.matches(i.selector)).map((i)=>new RegExp(`(?:^|[\\s;])${t}:\\s*([^;]+)`).exec(i.body)?.[1]).filter(Boolean).pop()??(n&&e.parentElement?this.get(e.parentElement,t,!0):void 0)}name(e){let t="",n=e;while(n&&n!==this.doc.body){let o=n.classList[0]?`.${n.classList[n.classList.length-1]}`:n.tagName.toLowerCase(),s=[...n.parentElement?.children??[]].filter((l)=>l.matches(o)).length>1?`${o}:nth-of-type(${[...n.parentElement.children].filter((l)=>l.tagName===n.tagName).indexOf(n)+1})`:o;if(t=t?`${s} ${t}`:s,this.doc.querySelectorAll(t).length===1)return t;n=n.parentElement}return t||"body"}set(e,t,n){let o=this.files["styles.css"],i=this.rules().filter((r)=>e.matches(r.selector)&&this.doc.querySelectorAll(r.selector).length===1).pop();if(!i){this.files["styles.css"]=`${o}${this.name(e)} {
  ${t}: ${n};
}
`;return}let s=new RegExp(`(^|[\\s;])(${t}:\\s*)[^;]+`),l=s.test(i.body)?i.body.replace(s,`$1$2${n}`):i.body.includes(`
`)?`${i.body}  ${t}: ${n};
`:`${i.body.trimEnd()} ${t}: ${n}; `;this.files["styles.css"]=o.slice(0,i.at)+l+o.slice(i.at+i.body.length)}write(e,t){let n=this.files["index.html"],o=`<${e.tagName.toLowerCase()}`,i=[...this.doc.body.querySelectorAll(e.tagName)].indexOf(e);if(i<0)return!1;let s=-1;for(let a=0;a<=i;a+=1){s+=1;do s=n.indexOf(o,s+(a?1:0));while(s>=0&&/[\w-]/.test(n[s+o.length])&&(s+=1));if(s<0)return!1}let l=`</${e.tagName.toLowerCase()}>`,r=n.indexOf(l,s);if(r<0)return!1;return this.files["index.html"]=n.slice(0,s)+t(n.slice(s,r+l.length))+n.slice(r+l.length),this.doc=new DOMParser().parseFromString(this.files["index.html"],"text/html"),!0}}var dt=(e)=>{let t=parseInt(e.slice(1),16);return((t>>16)*299+(t>>8&255)*587+(t&255)*114)/1000>158},Dt=(e,t)=>`#${[1,3,5].map((n)=>Math.round(Math.max(0,Math.min(255,parseInt(e.slice(n,n+2),16)*(t<0?1+t:1-t)+(t>0?255*t:0)))).toString(16).padStart(2,"0")).join("")}`,pe=(e,t)=>e.replace(/[\d.]+(?=px)|(?<![\d.])0(?![\d.a-z])/g,(n)=>Number(n)?String(Math.max(1,Math.round(Number(n)*t))):n);function Rt(e,t,n){let o=[],i=(h)=>h.test(n.toLowerCase()),s=/["“'‘]([^"”]+?)["”'’](?=$|[\s.,!])/.exec(n)?.[1],l=s&&i(/\b(say|says|read|reads|text|word|wording|label|title|name|call|rename|change|replace|write|to)\b/)?s:/\b(?:(?:should |to )?(?:say|read)s?|call (?:it|this|that)|re(?:name|word|write) (?:it |this |that )?(?:to|as)|(?:text|wording|label|name|words?|title|heading|copy) (?:should be|to|into|=))[:\s]+(.+)$/i.exec(n)?.[1]?.replace(/[.”"']+$/,""),r=(l?n.replace(l," "):n).toLowerCase(),a=(h)=>h.test(r),c=t.namespaceURI?.endsWith("svg")??!1,p=c&&t.tagName.toLowerCase()==="path",v=[...t.childNodes].some((h)=>h.nodeType===3&&h.textContent?.trim());if(a(/\b(remove|delete|get rid of|drop|take (this|it|that) (out|away|off))\b/)&&!a(/\b(border|shadow|underline|space|padding|gap|bold)\b/)){if(e.write(t,()=>""))return e.files["index.html"]=e.files["index.html"].replace(/\n[ \t]*(?=\n)/g,""),["removed"]}if(a(/\b(hide|hidden|invisible)\b/))return e.set(t,"display","none"),["hidden"];let m=/#(?:[\da-f]{6}|[\da-f]{3})\b/i.exec(n)?.[0],y=Object.keys(_e).find((h)=>new RegExp(`\\b${h}\\b`).test(r)),H=m&&(m.length===4?`#${[...m.slice(1)].map((h)=>h+h).join("")}`:m).toLowerCase(),b=e.get(t,"background"),A=!p&&(a(/\b(background|behind|fill)\b/)||b!==void 0&&!a(/\b(text|words?|letters?|font)\b/)),N=p?"fill":A?"background":"color",W=c&&!p?[...t.querySelectorAll("path:not(.tail)")]:[t],L=H??(y&&_e[y]);if(!L&&a(/\b(darker|lighter|brighter|stronger contrast|more contrast|stand out|pop)\b/)){let h=(A?b:e.get(t,N,!0))??"#1c2a4f";L=a(/\b(stand out|pop)\b/)?_e.orange:Dt(h,a(/darker|contrast/)?-0.35:0.35)}if(L){for(let h of W)e.set(h,p||c?"fill":N,L);if(N==="background"&&t.textContent?.trim()){let h=dt(L)?"#1c2a4f":"#ffffff";for(let f of[t,...t.querySelectorAll("*")])if(f===t||e.get(f,"color")&&!e.get(f,"background")){if(v||!dt(L))e.set(f,"color",h)}}o.push(y??(H?H:a(/darker|contrast/)?"darker":a(/stand out|pop/)?"orange":"lighter"))}let w=/(\d{1,3})\s*px\b/.exec(r)?.[1],D=a(/\b(space|spacing|spaced|padding|margin|gap|room|breath\w*|air|airy|tight\w*|cramped|crowded|closer|apart)\b/),P=a(/\b(bigger|larger|big|large|huge|enlarge|increase|taller|wider|grow)\b/),G=a(/\b(smaller|small|tiny|shrink|reduce|decrease|less tall|narrower)\b/);if(!D&&!a(/\bradius|corner|round/)&&(P||G||w)){let h=a(/\b(huge|much|way|a lot)\b/)?P?1.7:0.6:P?1.35:0.78;if(p);else if(c)e.set(t,"width",w?`${w}px`:pe(e.get(t,"width")??"60px",h)),o.push(w?`${w}px wide`:P?"bigger":"smaller");else if(v){e.set(t,"font-size",w?`${w}px`:pe(e.get(t,"font-size",!0)??"15px",h));let f=e.get(t,"padding");if(f&&!w)e.set(t,"padding",pe(f,h));o.push(w?`${w}px`:P?"bigger":"smaller")}else if(e.set(t,"zoom",w?"1":String(Math.round((P?1.2:0.85)*100)/100)),!w)o.push(P?"bigger":"smaller")}if(D&&!c){let h=a(/\b(less|tight\w*|closer|reduce|smaller|remove|no)\b/)&&!a(/\btoo (tight|close)|cramped|crowded/),f=h?0.5:1.7,B=e.get(t,"gap"),X=a(/\bmargin|above|below|under\b/)?a(/\babove\b/)?"margin-top":"margin-bottom":B&&!a(/\bpadding|inside\b/)?"gap":"padding";e.set(t,X,w?`${w}px`:pe(e.get(t,X)??(h?"4px":"10px"),f)),o.push(h?"tighter":"more space")}if(!c){if(a(/\b(round|rounder|rounded|pill|corners?)\b/)&&!a(/\bsquare|sharp/))e.set(t,"border-radius",w?`${w}px`:a(/pill|fully/)?"99px":pe(e.get(t,"border-radius")??"8px",2.5)),o.push("rounder");else if(a(/\b(square|sharp)\b/))e.set(t,"border-radius","0"),o.push("square");if(a(/\b(bold|bolder|heavier)\b/))e.set(t,"font-weight",a(/\b(not|less|no|un)\b/)?"400":"800"),o.push(a(/\b(not|less|no)\b/)?"lighter":"bold");else if(a(/\b(thin|thinner|light weight|regular)\b/))e.set(t,"font-weight","400"),o.push("lighter");if(a(/\bitalic\b/))e.set(t,"font-style","italic"),o.push("italic");if(a(/\b(uppercase|upper case|all caps|capitals)\b/))e.set(t,"text-transform","uppercase"),o.push("in capitals");if(a(/\bunderline\b/)){let h=a(/\b(remove|no|without|drop)\b/);e.set(t,"text-decoration",h?"none":"underline"),o.push(h?"no underline":"underlined")}if(a(/\bshadow\b/))e.set(t,"box-shadow","0 6px 18px rgba(28, 42, 79, 0.22)"),o.push("with a shadow");if(a(/\b(border|outline)\b/)){let h=a(/\b(remove|no|without|drop)\b/);e.set(t,"border",h?"none":"2px solid currentColor"),o.push(h?"no border":"with a border")}}if(a(/\b(transparent|faded?|fainter|see.?through)\b/))e.set(t,"opacity","0.5"),o.push("fainter");if(l){let h=v?t:[...t.querySelectorAll("*")].find((B)=>!B.children.length&&B.textContent?.trim()),f=l.replace(/&/g,"&amp;").replace(/</g,"&lt;");if(h&&e.write(h,(B)=>B.replace(/>[\s\S]*</,()=>`>${f}<`)))o.push(`says “${l}”`)}return o}var Ht=(e)=>e.length<2?e.join(""):`${e.slice(0,-1).join(", ")} and ${e[e.length-1]}`,Pt="I can change colour, size, spacing, wording, corners and bold, or hide something.";function ut(e,t){let n=new pt({...t}),o=[],i=!0,s=Ot(e);for(let r of s){let a=n.find(r.selector,r.text),c=a.length===1?n.name(a[0]):`${a.length} elements`,p=a.length?[...new Set(a.map((v)=>n.name(v)).reverse().flatMap((v)=>{let m=n.doc.querySelector(v);return m?Rt(n,m,r.wish):[]}))]:[];if(p.length)o.push(`\`${c}\`: ${Ht(p)}.`);else i=!1,o.push(a.length?`\`${c}\`: I can't do “${r.wish.slice(0,80)}”. I'm a small script, not a real model.`:"I couldn't find that in the page's files.")}if(!i)o.push(Pt);return{turn:{edits:["index.html","styles.css"].filter((r)=>t[r]!==n.files[r]).map((r)=>({file:r,before:t[r],after:n.files[r]})),say:o.join(`
`),could:i},files:n.files}}function ht(e,t){let n=e.split(`
`),o=t.split(`
`),i=n.map(()=>new Uint16Array(o.length+1));i.push(new Uint16Array(o.length+1));for(let a=n.length-1;a>=0;a-=1)for(let c=o.length-1;c>=0;c-=1)i[a][c]=n[a]===o[c]?i[a+1][c+1]+1:Math.max(i[a+1][c],i[a][c+1]);let s=[],l=0,r=0;while(l<n.length||r<o.length)if(l<n.length&&r<o.length&&n[l]===o[r])s.push({kind:" ",line:r+1,text:n[l]}),l+=1,r+=1;else if(l<n.length&&(r>=o.length||i[l+1][r]>=i[l][r+1]))s.push({kind:"-",line:l+1,text:n[l]}),l+=1;else s.push({kind:"+",line:r+1,text:o[r]}),r+=1;return s.filter((a,c)=>s.slice(Math.max(0,c-1),c+2).some((p)=>p.kind!==" "))}class We{ws=null;options;retryCount=0;maxRetries=3;retryDelays=[0,1000,2000];pingInterval=null;reconnectTimer=null;shouldReconnect=!0;session;constructor(e){this.options=e,this.session=e.session}get connected(){return this.ws?.readyState===WebSocket.OPEN}connect(){this.shouldReconnect=!0,this.ws=new WebSocket(this.options.server),this.ws.onopen=()=>{this.sendPing(),this.options.onConnect?.(),this.startPing()},this.ws.onclose=(e)=>{this.stopPing(),this.options.onDisconnect?.(e),this.attemptReconnect()},this.ws.onerror=(e)=>{this.options.onError?.(e)},this.ws.onmessage=(e)=>{let t=JSON.parse(e.data);this.handleMessage(t)}}handleMessage(e){switch(e.type){case"welcome":break;case"ack":this.options.onAck?.(e.messageId);break;case"error":this.options.onServerError?.(e.message);break;case"pong":break}}attemptReconnect(){if(!this.shouldReconnect||this.retryCount>=this.maxRetries)return;let e=this.retryDelays[this.retryCount];this.reconnectTimer=setTimeout(()=>{this.reconnectTimer=null,this.retryCount++,this.connect()},e)}send(e){if(this.ws?.readyState===WebSocket.OPEN)return this.ws.send(JSON.stringify(e)),!0;return!1}disconnect(){if(this.shouldReconnect=!1,this.stopPing(),this.reconnectTimer)clearTimeout(this.reconnectTimer),this.reconnectTimer=null;if(this.ws)this.ws.onopen=null,this.ws.onclose=null,this.ws.onerror=null,this.ws.onmessage=null,this.ws.close();this.ws=null}startPing(){this.stopPing(),this.pingInterval=setInterval(()=>{this.sendPing()},15000)}sendPing(){if(this.ws?.readyState===WebSocket.OPEN)this.ws.send(JSON.stringify({type:"ping",sessionCode:this.session}))}stopPing(){if(this.pingInterval)clearInterval(this.pingInterval),this.pingInterval=null}}var Bt=new Set(["SCRIPT","STYLE","NOSCRIPT","TEMPLATE","HEAD","META","LINK","TITLE","SVG","PATH","DEFS"]);function Ee(e){if(_t(e))return"";if(!(e instanceof HTMLElement))return"";return e.innerText.replace(/\s+/g," ").trim()}function _t(e){return Bt.has(e.tagName)}class qe{highlight=null;dragBox=null;selectedHighlights=[];currentElement=null;onSelect;onKeyDown;onMouseMove;onMouseDown;onMouseUp;onClick;_started=!1;_mode="queue";dragStartX=0;dragStartY=0;hasDragStart=!1;isDragging=!1;suppressNextClick=!1;constructor(e){this.onSelect=e,this.onKeyDown=this.handleKeyDown.bind(this),this.onMouseMove=this.handleMouseMove.bind(this),this.onMouseDown=this.handleMouseDown.bind(this),this.onMouseUp=this.handleMouseUp.bind(this),this.onClick=this.handleClick.bind(this)}get isStarted(){return this._started}setMode(e){this._mode=e}start(){if(this._started)return;this._started=!0,document.addEventListener("keydown",this.onKeyDown),document.addEventListener("mousemove",this.onMouseMove),document.addEventListener("mousedown",this.onMouseDown,!0),document.addEventListener("mouseup",this.onMouseUp,!0),document.addEventListener("click",this.onClick,!0),document.body.style.cursor="crosshair"}stop(e={}){if(!this._started)return;if(this._started=!1,document.removeEventListener("keydown",this.onKeyDown),document.removeEventListener("mousemove",this.onMouseMove),document.removeEventListener("mousedown",this.onMouseDown,!0),document.removeEventListener("mouseup",this.onMouseUp,!0),document.removeEventListener("click",this.onClick,!0),document.body.style.cursor="",this.removeHighlight(),this.removeDragBox(),!e.preserveSelectedHighlights)this.removeSelectedHighlights();this.isDragging=!1,this.suppressNextClick=!1,this.hasDragStart=!1}handleKeyDown(e){if(e.key==="Escape")this.stop()}handleMouseMove(e){if(this.isDragging){this.updateDragBox(e.clientX,e.clientY);return}if(e.buttons===1&&this.hasDragStart){let n=e.clientX-this.dragStartX,o=e.clientY-this.dragStartY;if(Math.hypot(n,o)>6){e.preventDefault(),this.isDragging=!0,this.removeHighlight(),this.createDragBox(),this.updateDragBox(e.clientX,e.clientY);return}}let t=e.target;if(t&&t!==this.currentElement)this.currentElement=t,this.showHighlight(t)}handleMouseDown(e){if(e.button!==0)return;let t=e.target;if(!t||this.isOwnUi(t))return;this.dragStartX=e.clientX,this.dragStartY=e.clientY,this.hasDragStart=!0,this.isDragging=!1,this.suppressNextClick=!1}handleMouseUp(e){if(!this.isDragging){this.dragStartX=0,this.dragStartY=0,this.hasDragStart=!1;return}e.preventDefault(),e.stopPropagation();let t=this.getDragRect(e.clientX,e.clientY);if(this.removeDragBox(),this.isDragging=!1,this.suppressNextClick=!0,this.dragStartX=0,this.dragStartY=0,this.hasDragStart=!1,t.width<8||t.height<8)return;let n=this.getElementsInRect(t);this.showSelectedHighlights(n);let o={element:document.body,selector:`area selection (${n.length} elements)`,text:n.map(Ee).filter(Boolean).join(" ").slice(0,1000),rect:t};if(this._mode==="steer")this.stop({preserveSelectedHighlights:!0});this.onSelect(o)}handleClick(e){if(this.suppressNextClick){e.preventDefault(),e.stopPropagation(),this.suppressNextClick=!1;return}let t=e.target;if(!t)return;if(this.isOwnUi(t))return;e.preventDefault(),e.stopPropagation();let n={element:t,selector:this.getSelector(t),text:Ee(t),rect:t.getBoundingClientRect()};if(this.showSelectedHighlights([t]),this._mode==="steer")this.stop({preserveSelectedHighlights:!0});else this.removeHighlight();this.onSelect(n)}showHighlight(e){if(this.removeHighlight(),this.isOwnUi(e))return;let t=e.getBoundingClientRect();this.highlight=document.createElement("div"),this.highlight.setAttribute("data-annotate-highlight",""),Object.assign(this.highlight.style,{position:"fixed",left:`${t.left}px`,top:`${t.top}px`,width:`${t.width}px`,height:`${t.height}px`}),document.body.appendChild(this.highlight)}removeHighlight(){this.highlight?.remove(),this.highlight=null}createDragBox(){this.removeDragBox(),this.removeSelectedHighlights(),this.dragBox=document.createElement("div"),this.dragBox.setAttribute("data-annotate-drag-box",""),document.body.appendChild(this.dragBox)}updateDragBox(e,t){if(!this.dragBox)return;let n=this.getDragRect(e,t);Object.assign(this.dragBox.style,{left:`${n.left}px`,top:`${n.top}px`,width:`${n.width}px`,height:`${n.height}px`})}removeDragBox(){this.dragBox?.remove(),this.dragBox=null}showSelectedHighlights(e){this.removeSelectedHighlights();for(let t of e){let n=t.getBoundingClientRect();if(n.width<=0||n.height<=0)continue;let o=document.createElement("div");o.setAttribute("data-annotate-selected-highlight",""),Object.assign(o.style,{left:`${n.left}px`,top:`${n.top}px`,width:`${n.width}px`,height:`${n.height}px`}),document.body.appendChild(o),this.selectedHighlights.push(o)}}removeSelectedHighlights(){for(let e of this.selectedHighlights)e.remove();this.selectedHighlights=[]}getDragRect(e,t){let n=Math.min(this.dragStartX,e),o=Math.min(this.dragStartY,t),i=Math.abs(e-this.dragStartX),s=Math.abs(t-this.dragStartY);return new DOMRect(n,o,i,s)}getElementsInRect(e){let t=Array.from(document.body.querySelectorAll("*")).filter((n)=>{if(this.isOwnUi(n))return!1;if(!(n instanceof HTMLElement))return!1;if(n.offsetParent===null&&getComputedStyle(n).position!=="fixed")return!1;let o=n.getBoundingClientRect();if(o.width<=0||o.height<=0)return!1;return o.left>=e.left&&o.right<=e.right&&o.top>=e.top&&o.bottom<=e.bottom});return t.filter((n)=>!t.some((o)=>o!==n&&o.contains(n)))}isOwnUi(e){return Boolean(e.closest("[data-annotate-toolbar]")||e.closest("[data-annotate-orb]")||e.closest("[data-annotate-popup]")||e.closest("[data-annotate-badge]")||e.closest("[data-annotate-drag-box]")||e.closest("[data-annotate-selected-highlight]"))}getSelector(e){let t=[],n=e;while(n&&n!==document.body){let o=n.tagName.toLowerCase();if(n.id){o=`#${n.id}`,t.unshift(o);break}let i=n.parentElement;if(i){let s=Array.from(i.children).filter((l)=>l.tagName===n.tagName);if(s.length>1){let l=s.indexOf(n)+1;o+=`:nth-child(${l})`}}if(n.classList.length>0){let s=Array.from(n.classList).filter((l)=>!l.startsWith("ac-")&&!l.startsWith("data-annotate")).slice(0,2).map((l)=>`.${l}`).join("");if(s)o+=s}t.unshift(o),n=n.parentElement}return t.join(" > ")}}async function Se(e,{scale:t=1}){let n=document.createElement("canvas"),o=e===document.body,i=e.getBoundingClientRect(),s=o?{left:-scrollX,top:-scrollY}:i;n.width=Math.max(1,Math.round((o?document.documentElement.scrollWidth:i.width)*t)),n.height=Math.max(1,Math.round((o?document.documentElement.scrollHeight:i.height)*t));let l=n.getContext("2d");return l.scale(t,t),l.translate(-s.left,-s.top),gt(e,l),n}function gt(e,t){if(e.matches("[data-annotate-orb],[data-annotate-popup],[data-annotate-badge],[data-annotate-highlight],[data-annotate-selected-highlight],[data-annotate-drag-box],script,style"))return;let n=getComputedStyle(e),o=e.getBoundingClientRect();if(n.display==="none"||n.visibility==="hidden"||!o.width)return;if(t.save(),t.globalAlpha*=Number(n.opacity),e instanceof SVGSVGElement)qt(e,o,t);else{let i=parseFloat(n.borderTopWidth);if(t.beginPath(),t.roundRect(o.left+i/2,o.top+i/2,o.width-i,o.height-i,Math.min(parseFloat(n.borderTopLeftRadius)||0,o.height/2)),t.fillStyle=n.backgroundColor,t.fill(),i&&n.borderTopStyle!=="none")t.lineWidth=i,t.strokeStyle=n.borderTopColor,t.stroke();for(let s of e.childNodes)if(s instanceof Element)gt(s,t);else if(s instanceof Text)Wt(s,n,t)}t.restore()}function Wt(e,t,n){let o=document.createRange();if(n.font=`${t.fontStyle} ${t.fontWeight} ${t.fontSize} ${t.fontFamily}`,n.fillStyle=t.color,n.textBaseline="alphabetic","letterSpacing"in n)n.letterSpacing=t.letterSpacing==="normal"?"0px":t.letterSpacing;for(let{0:i,index:s}of e.data.matchAll(/\S+/g)){o.setStart(e,s),o.setEnd(e,s+i.length);let l=o.getBoundingClientRect(),r=n.measureText(i),a=t.textTransform==="uppercase"?i.toUpperCase():t.textTransform==="lowercase"?i.toLowerCase():i;if(n.fillText(a,l.left,l.top+(l.height-r.fontBoundingBoxAscent-r.fontBoundingBoxDescent)/2+r.fontBoundingBoxAscent),t.textDecorationLine.includes("underline"))n.fillRect(l.left,l.bottom-2,l.width,1)}}function qt(e,t,n){let o=e.viewBox.baseVal,i=Math.min(t.width/o.width,t.height/o.height);n.translate(t.left+(t.width-o.width*i)/2,t.top+(t.height-o.height*i)/2),n.scale(i,i),n.translate(-o.x,-o.y);for(let s of e.querySelectorAll("path")){let l=getComputedStyle(s),r=new Path2D(s.getAttribute("d"));if(l.display==="none")continue;if(l.fill!=="none")n.fillStyle=l.fill,n.fill(r);if(l.stroke!=="none")n.strokeStyle=l.stroke,n.lineWidth=parseFloat(l.strokeWidth),n.lineCap="round",n.stroke(r)}}var ke=!1;function ft(e){ke=e}function k(...e){if(ke)console.log(...e)}function Z(...e){if(ke)console.warn(...e)}function J(...e){if(ke)console.error(...e)}async function mt(e){try{return(await Se(e,{backgroundColor:null,scale:2,useCORS:!0})).toDataURL("image/png")}catch(t){return J("[annotate] Screenshot capture failed:",t),null}}async function bt(e){try{let t=await Se(document.body,{backgroundColor:null,scale:2,useCORS:!0,windowWidth:document.documentElement.scrollWidth,windowHeight:document.documentElement.scrollHeight}),n=t.width/document.documentElement.scrollWidth,o=Math.max(0,(e.left+window.scrollX)*n),i=Math.max(0,(e.top+window.scrollY)*n),s=Math.min(t.width-o,e.width*n),l=Math.min(t.height-i,e.height*n);if(s<=0||l<=0)return null;let r=document.createElement("canvas");r.width=s,r.height=l;let a=r.getContext("2d");if(!a)return null;return a.drawImage(t,o,i,s,l,0,0,s,l),r.toDataURL("image/png")}catch(t){return J("[annotate] Area screenshot capture failed:",t),null}}function ze(e){let{element:t,onAdd:n,onCancel:o,existingAnnotation:i,onModeChange:s}=e,l=e.mode;document.querySelectorAll("[data-annotate-popup]").forEach((f)=>f.remove());let r=document.createElement("div");r.setAttribute("data-annotate-popup","");let a=i?zt(i):"";r.innerHTML=`
    <button class="ac-popup-icon-btn ac-popup-cancel" type="button" data-action="cancel" title="Cancel annotation" aria-label="Cancel annotation"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>
    <textarea
      class="ac-popup-textarea"
      rows="1"
      placeholder="${i?"Update comment...":"Add a comment..."}"
      aria-label="Annotation comment"
    >${a}</textarea>
    <button class="ac-popup-icon-btn ac-popup-leading" type="button" data-action="mode" title="" aria-label=""></button>
    <button class="ac-popup-icon-btn ac-popup-submit" type="button" data-action="add" title="${i?"Update annotation":"Add annotation"}" aria-label="${i?"Update annotation":"Add annotation"}"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg></button>
  `,document.body.appendChild(r);let c=t.rect,p=336,v=44,m=c.right-124,y=c.top+c.height/2-v/2,{innerWidth:H,innerHeight:b}=window;if(m+p>H-8)m=H-p-8;if(m<8)m=8;if(y+v>b-8)y=b-v-8;if(y<8)y=8;r.style.left=`${m}px`,r.style.top=`${y}px`;let A=r.querySelector(".ac-popup-textarea"),N=r.querySelector("[data-action='mode']");if(D(),A.focus(),i)A.select();function W(){let f=A.value.trim();if(!f)return;r.remove(),document.removeEventListener("keydown",G),document.removeEventListener("mousedown",h),n(f)}let L=!1;function w(){if(L)return;L=!0,r.remove(),document.removeEventListener("keydown",G),document.removeEventListener("mousedown",h),o()}function D(){let f=l==="queue"?"Queue mode":"Steer mode";N.innerHTML=l==="queue"?'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>':'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>',N.title=l==="queue"?"Queue annotations":"Send immediately",N.setAttribute("aria-label",`${f}. Click to switch mode.`),N.classList.toggle("ac-popup-mode-steer",l==="steer")}function P(){l=l==="queue"?"steer":"queue",s(l),D(),A.focus()}function G(f){if(f.key==="Escape")f.stopPropagation(),w()}function h(f){if(!r.contains(f.target))w()}setTimeout(()=>{document.addEventListener("keydown",G),document.addEventListener("mousedown",h)},0),r.querySelectorAll("[data-action]").forEach((f)=>{f.addEventListener("click",(B)=>{B.stopPropagation();let X=f.dataset.action;if(X==="add")W();else if(X==="cancel")w();else if(X==="mode")P()})}),A.addEventListener("keydown",(f)=>{if(f.key==="Enter"&&!f.shiftKey)f.preventDefault(),W()})}function zt(e){let t=document.createElement("div");return t.textContent=e,t.innerHTML}function vt(){if(document.querySelector("style[data-annotate-styles]"))return;let e=document.createElement("style");e.setAttribute("data-annotate-styles",""),e.textContent=`
  :root {
    --ac-bg: #ffffff;
    --ac-bg-secondary: #f4f4f5;
    --ac-bg-tertiary: #e4e4e7;
    --ac-border: #d4d4d8;
    --ac-border-hover: #a1a1aa;
    --ac-text: #18181b;
    --ac-text-secondary: #71717a;
    --ac-text-tertiary: #a1a1aa;
    --ac-primary: #18181b;
    --ac-primary-hover: #27272a;
    --ac-accent: #3b82f6;
    --ac-accent-hover: #2563eb;
    --ac-destructive: #ef4444;
    --ac-destructive-hover: #dc2626;
    --ac-success: #22c55e;
    --ac-radius: 6px;
    --ac-radius-sm: 4px;
    --ac-shadow: 0 1px 3px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.06);
    --ac-shadow-lg: 0 4px 12px rgba(0, 0, 0, 0.1), 0 2px 4px rgba(0, 0, 0, 0.06);
    --ac-font: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    --ac-font-mono: "SF Mono", SFMono-Regular, ui-monospace, "DejaVu Sans Mono", Menlo, Consolas, monospace;
    --ac-transition: 120ms ease;
  }

  /* Highlight */
  [data-annotate-highlight] {
    position: fixed;
    pointer-events: none;
    z-index: 2147483646;
    border: 2px solid var(--ac-accent);
    background: rgba(59, 130, 246, 0.06);
    border-radius: 2px;
  }

  [data-annotate-drag-box] {
    position: fixed;
    pointer-events: none;
    z-index: 2147483646;
    border: 1px solid var(--ac-accent);
    background: rgba(59, 130, 246, 0.08);
    box-shadow: inset 0 0 0 1px rgba(255,255,255,0.35);
  }

  [data-annotate-selected-highlight] {
    position: fixed;
    pointer-events: none;
    z-index: 2147483645;
    border: 1px solid var(--ac-accent);
    background: rgba(59, 130, 246, 0.05);
    border-radius: 2px;
  }

  /* Badge */
  [data-annotate-badge] {
    position: fixed;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: var(--ac-accent);
    color: white;
    font-family: var(--ac-font);
    font-size: 11px;
    font-weight: 600;
    line-height: 20px;
    text-align: center;
    cursor: pointer;
    z-index: 2147483646;
    box-shadow: 0 0 0 2px white;
    transform: translate(35%, -35%);
    transition: background var(--ac-transition), scale var(--ac-transition);
    user-select: none;
  }

  [data-annotate-badge]:hover {
    scale: 1.15;
    background: var(--ac-accent-hover);
  }

  [data-annotate-badge].ac-badge-hidden {
    display: none;
  }

  /* Popup */
  [data-annotate-popup] {
    position: fixed;
    z-index: 2147483647;
    display: flex;
    align-items: center;
    gap: 8px;
    background: #2b2b2b;
    border: 1px solid #3a3a3a;
    border-radius: 22px;
    box-shadow: 0 2px 8px rgba(0,0,0,0.18);
    padding: 0 10px;
    width: 336px;
    height: 44px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    font-size: 13px;
    color: #e5e5e5;
    animation: ac-popup-in 100ms ease;
  }

  @keyframes ac-popup-in {
    from { opacity: 0; transform: translateY(3px); }
    to { opacity: 1; transform: translateY(0); }
  }

  [data-annotate-popup] .ac-popup-icon-btn {
    width: 26px;
    height: 26px;
    flex: 0 0 26px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    border-radius: 13px;
    background: transparent;
    color: #8f8f8f;
    cursor: pointer;
    padding: 0;
    touch-action: manipulation;
    transition: color 120ms, background 120ms;
  }

  [data-annotate-popup] .ac-popup-icon-btn:hover {
    background: #363636;
    color: #d4d4d4;
  }

  [data-annotate-popup] .ac-popup-cancel {
    width: 20px;
    flex-basis: 20px;
  }

  [data-annotate-popup] .ac-popup-icon-btn:disabled {
    color: #5f5f5f;
    cursor: not-allowed;
  }

  [data-annotate-popup] .ac-popup-icon-btn:disabled:hover {
    background: transparent;
    color: #5f5f5f;
  }

  [data-annotate-popup] .ac-popup-mode-steer {
    color: #d4d4d4;
    background: #363636;
  }

  [data-annotate-popup] .ac-popup-submit {
    margin-left: auto;
    color: #d4d4d4;
  }

  [data-annotate-popup] .ac-popup-textarea {
    flex: 1;
    min-width: 0;
    height: 24px;
    min-height: 24px;
    max-height: 24px;
    padding: 3px 0 0;
    border: none;
    border-left: 1px solid #4a4a4a;
    border-radius: 0;
    padding-left: 10px;
    font-family: inherit;
    font-size: 13px;
    line-height: 18px;
    color: #e5e5e5;
    background: transparent;
    resize: none;
    box-sizing: border-box;
    outline: none;
    overflow: hidden;
  }

  [data-annotate-popup] .ac-popup-textarea::placeholder {
    color: #777;
  }

  [data-annotate-popup] .ac-popup-icon-btn svg {
    display: block;
    pointer-events: none;
  }

  /* Orb */
  [data-annotate-orb] {
    position: fixed;
    bottom: 20px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 2147483646;
    font-family: var(--ac-font);
    pointer-events: none;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    user-select: none;
    -webkit-user-select: none;
  }

  [data-annotate-orb] > * {
    pointer-events: auto;
  }

  [data-annotate-orb] {
    position: fixed;
    z-index: 2147483647;
    bottom: 24px;
    right: 24px;
    left: auto;
    transform: none;
  }

  [data-annotate-orb-btn] {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    border: 1px solid var(--ac-border);
    background: var(--ac-bg);
    color: var(--ac-text-tertiary);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    touch-action: none;
    transition: all 180ms ease;
    user-select: none;
    -webkit-user-select: none;
  }

  [data-annotate-orb-btn] svg {
    display: block;
    fill: none;
    stroke: currentColor;
  }

  [data-annotate-orb-btn]:hover {
    border-color: #a1a1aa;
    color: #18181b;
    box-shadow: 0 1px 3px rgba(0,0,0,0.1);
  }

  [data-annotate-orb-btn].ac-on {
    border-color: #3b82f6;
    color: #3b82f6;
    background: rgba(59, 130, 246, 0.04);
  }

  [data-annotate-orb-btn].ac-on:hover {
    background: rgba(59, 130, 246, 0.08);
  }

  [data-annotate-orb-btn] svg {
    display: block;
    pointer-events: none;
  }

  [data-annotate-orb-badge] {
    position: absolute;
    top: -4px;
    right: -4px;
    min-width: 18px;
    height: 18px;
    border-radius: 9px;
    background: #3b82f6;
    color: white;
    font-size: 10px;
    font-weight: 600;
    line-height: 18px;
    text-align: center;
    padding: 0 4px;
    box-shadow: 0 0 0 2px white;
    pointer-events: none;
  }

  [data-annotate-orb-panel] {
    position: fixed;
    z-index: 2147483647;
    background: #fff;
    border: 1px solid #e4e4e7;
    border-radius: 6px;
    box-shadow: 0 4px 16px rgba(0,0,0,0.12), 0 1px 4px rgba(0,0,0,0.06);
    padding: 0;
    width: 260px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    animation: ac-orb-in 100ms ease;
    overflow: hidden;
  }

  @keyframes ac-orb-in {
    from { opacity: 0; transform: translateY(3px); }
    to { opacity: 1; transform: translateY(0); }
  }

  .orb-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 12px;
  }

  .orb-title {
    font-size: 12px;
    font-weight: 600;
    color: #09090b;
  }

  .orb-header-title {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  .orb-header-actions {
    display: flex;
    align-items: center;
    gap: 2px;
  }

  .orb-toggle {
    width: 28px;
    height: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    border-radius: 4px;
    background: transparent;
    color: #a1a1aa;
    cursor: pointer;
    transition: background 120ms, color 120ms;
  }

  .orb-toggle svg {
    display: block;
    pointer-events: none;
  }

  .orb-toggle:hover {
    background: #f4f4f5;
    color: #18181b;
  }

  .orb-toggle.ac-on {
    color: #3b82f6;
  }

  .orb-icon-btn {
    width: 28px;
    height: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    border-radius: 4px;
    background: transparent;
    color: #a1a1aa;
    cursor: pointer;
    transition: background 120ms, color 120ms;
  }

  .orb-icon-btn svg {
    display: block;
    pointer-events: none;
  }

  .orb-icon-btn:hover {
    background: #f4f4f5;
    color: #18181b;
  }

  .orb-icon-btn:disabled {
    opacity: 0.3;
    cursor: default;
  }

  .orb-icon-btn:disabled:hover {
    background: transparent;
  }

  .orb-icon-btn.ac-send {
    width: auto;
    min-width: 60px;
    gap: 5px;
    padding: 0 8px;
    color: #3b82f6;
  }

  .orb-icon-btn.ac-send:hover {
    background: rgba(59, 130, 246, 0.08);
  }

  .orb-divider {
    height: 1px;
    background: #f4f4f5;
  }

  .orb-list {
    max-height: 200px;
    overflow-y: auto;
  }

  .orb-empty {
    padding: 20px 12px;
    text-align: center;
    color: #a1a1aa;
    font-size: 12px;
  }

  .orb-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 6px 12px;
    transition: background 120ms;
  }

  .orb-item:hover {
    background: #fafafa;
  }

  .orb-item-text {
    flex: 1;
    font-size: 12px;
    color: #3f3f46;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
  }

  .orb-item-actions {
    display: flex;
    align-items: center;
    gap: 3px;
  }

  .orb-item-btn {
    width: 28px;
    height: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    border-radius: 3px;
    background: transparent;
    color: #a1a1aa;
    cursor: pointer;
    transition: background 120ms, color 120ms;
  }

  .orb-item-btn svg {
    display: block;
    width: 15px;
    height: 15px;
    pointer-events: none;
  }

  .orb-item-btn:hover {
    background: #f4f4f5;
    color: #18181b;
  }

  .orb-item-btn-danger:hover {
    background: rgba(239, 68, 68, 0.08);
    color: #ef4444;
  }

  .orb-footer {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 8px 12px;
  }

  .orb-mode-btn {
    display: flex;
    align-items: center;
    gap: 6px;
    flex: 1;
    min-width: 0;
    padding: 6px 8px;
    border: 1px solid #e4e4e7;
    border-radius: 4px;
    background: #fafafa;
    color: #3f3f46;
    font-family: inherit;
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    transition: background 120ms, border-color 120ms;
  }

  .orb-mode-btn svg {
    display: block;
    pointer-events: none;
    color: #a1a1aa;
  }

  .orb-mode-btn:hover {
    background: #f4f4f5;
    border-color: #d4d4d8;
  }

  .orb-clear-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    min-width: 68px;
    height: 31px;
    padding: 0 8px;
    border: 1px solid #e4e4e7;
    border-radius: 4px;
    background: #fff;
    color: #71717a;
    font-family: inherit;
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    transition: background 120ms, border-color 120ms, color 120ms;
  }

  .orb-clear-btn svg {
    display: block;
    pointer-events: none;
  }

  .orb-clear-btn:hover {
    background: rgba(239, 68, 68, 0.08);
    border-color: rgba(239, 68, 68, 0.24);
    color: #ef4444;
  }

  .orb-clear-btn:disabled {
    opacity: 0.35;
    cursor: default;
  }

  .orb-clear-btn:disabled:hover {
    background: #fff;
    border-color: #e4e4e7;
    color: #71717a;
  }

  .orb-tooltip {
    position: fixed;
    z-index: 2147483647;
    background: #fff;
    border: 1px solid #e4e4e7;
    border-radius: 6px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.1);
    padding: 4px;
    width: 220px;
    display: none;
  }

  .orb-tooltip-row {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 8px;
    border-radius: 4px;
    cursor: pointer;
    transition: background 120ms;
  }

  .orb-tooltip-row:hover {
    background: #f4f4f5;
  }

  .orb-tooltip-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    flex-shrink: 0;
    color: #a1a1aa;
  }

  .orb-tooltip-icon svg {
    display: block;
  }

  .orb-tooltip-label {
    font-size: 12px;
    font-weight: 500;
    color: #18181b;
    margin-bottom: 1px;
  }

  .orb-tooltip-desc {
    font-size: 11px;
    color: #71717a;
    line-height: 1.3;
  }
`,document.head.appendChild(e)}function xt(e){let{onToggle:t,onOrbDoubleClick:n,onSendAll:o,onClear:i,onModeChange:s,onEditItem:l,onRemoveItem:r}=e,a=!1,c="steer",p=!1,v=[],m=document.createElement("div");m.setAttribute("data-annotate-orb","");let y=document.createElement("button");y.setAttribute("data-annotate-orb-btn",""),y.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#a1a1aa" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>';let H=document.createElement("div");H.setAttribute("data-annotate-orb-badge",""),H.textContent="0",H.style.display="none";let b=document.createElement("div");b.setAttribute("data-annotate-orb-panel",""),b.style.display="none",m.appendChild(H),m.appendChild(b),m.appendChild(y);let A=null,N=0,W=0,L=!1,w=!1,D=null;y.addEventListener("pointerdown",(u)=>{if(u.button!==0)return;A=u.pointerId,N=u.clientX,W=u.clientY,L=!1,y.setPointerCapture(u.pointerId)}),document.addEventListener("pointermove",(u)=>{if(A!==u.pointerId)return;let V=u.clientX-N,q=u.clientY-W;if(!L&&Math.hypot(V,q)<=4)return;L=!0;let M=40,I=8,d=u.clientX-M/2,g=u.clientY-M/2;if(d=Math.max(I,Math.min(window.innerWidth-M-I,d)),g=Math.max(I,Math.min(window.innerHeight-M-I,g)),m.style.left=`${d}px`,m.style.top=`${g}px`,m.style.bottom="auto",m.style.right="auto",m.style.transform="none",p)P()}),document.addEventListener("pointerup",(u)=>{if(A!==u.pointerId)return;if(w=L,A=null,L=!1,y.hasPointerCapture(u.pointerId))y.releasePointerCapture(u.pointerId)}),document.addEventListener("pointercancel",(u)=>{if(A!==u.pointerId)return;A=null,L=!1,w=!1}),y.addEventListener("click",(u)=>{if(u.stopPropagation(),u.detail>1)return;if(w){w=!1,u.preventDefault();return}D=window.setTimeout(()=>{D=null,p?h():G()},180)}),y.addEventListener("dblclick",(u)=>{if(u.stopPropagation(),u.preventDefault(),D)window.clearTimeout(D),D=null;n?.()}),document.addEventListener("mousedown",(u)=>{if(p&&!m.contains(u.target))h()}),window.addEventListener("resize",()=>{let q=m.getBoundingClientRect(),{left:M,top:I}=q;if(M=Math.max(8,Math.min(window.innerWidth-40-8,M)),I=Math.max(8,Math.min(window.innerHeight-40-8,I)),m.style.left=`${M}px`,m.style.top=`${I}px`,p)P()});function P(){let u=m.getBoundingClientRect(),V=260,q=8,M=u.left+u.width/2-130;if(M+260>window.innerWidth-8)M=window.innerWidth-260-8;if(M<8)M=8;let I=b.offsetHeight||200,d;if(u.top-8-I<8)d=u.bottom+8;else d=u.top-8-I;b.style.left=`${M}px`,b.style.top=`${d}px`,b.style.width="260px"}function G(){p=!0,f(),b.style.display="",P()}function h(){p=!1,b.style.display="none",document.querySelectorAll(".orb-tooltip").forEach((u)=>u.remove())}function f(){b.innerHTML="",document.querySelectorAll(".orb-tooltip").forEach((S)=>S.remove());let u=document.createElement("div");u.className="orb-header";let V=document.createElement("span");V.className="orb-title",V.textContent="Annotations";let q=document.createElement("div");q.className="orb-header-actions";let M=document.createElement("div");M.className="orb-header-title";let I=document.createElement("button");I.className=`orb-toggle ${a?"ac-on":""}`,I.title=a?"Disable annotator":"Enable annotator",I.innerHTML=a?'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>':'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#a1a1aa" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>',I.addEventListener("click",(S)=>{S.stopPropagation(),a=!a,t(a),X(),f()});let d=document.createElement("button");d.className="orb-icon-btn ac-send",d.title="Send all",d.innerHTML='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg><span>Send</span>',d.disabled=v.length===0,d.addEventListener("click",(S)=>{S.stopPropagation(),o()}),M.appendChild(I),M.appendChild(V),q.appendChild(d),u.appendChild(M),u.appendChild(q),b.appendChild(u);let g=document.createElement("div");g.className="orb-divider",b.appendChild(g);let E=document.createElement("div");if(E.className="orb-list",v.length===0){let S=document.createElement("div");S.className="orb-empty",S.textContent="No annotations",E.appendChild(S)}else v.forEach((S,ne)=>{let K=document.createElement("div");K.className="orb-item";let fe=document.createElement("span");fe.className="orb-item-text",fe.textContent=`"${S.annotation||S.selector}"`,fe.title=S.annotation||S.selector;let me=document.createElement("div");me.className="orb-item-actions";let le=document.createElement("button");le.className="orb-item-btn",le.innerHTML='<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>',le.title="Edit",le.addEventListener("click",(Le)=>{Le.stopPropagation(),l(ne)});let ce=document.createElement("button");ce.className="orb-item-btn orb-item-btn-danger",ce.innerHTML='<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',ce.title="Remove",ce.addEventListener("click",(Le)=>{Le.stopPropagation(),r(ne)}),me.appendChild(le),me.appendChild(ce),K.appendChild(fe),K.appendChild(me),E.appendChild(K)});b.appendChild(E);let O=document.createElement("div");O.className="orb-divider",b.appendChild(O);let x=document.createElement("div");x.className="orb-footer";let T=document.createElement("button");T.className="orb-mode-btn";let F=c==="steer"?'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>':'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>',te=c==="steer"?"Steer":"Queue";T.innerHTML=`${F} <span>Mode: ${te}</span>`;let Q=document.createElement("button");Q.className="orb-clear-btn",Q.title="Clear annotations",Q.innerHTML='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg><span>Clear</span>',Q.disabled=v.length===0,Q.addEventListener("click",(S)=>{S.stopPropagation(),i()});let _=document.createElement("div");_.className="orb-tooltip",_.innerHTML=`
      <div class="orb-tooltip-row" data-mode="steer">
        <span class="orb-tooltip-icon"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg></span>
        <div>
          <div class="orb-tooltip-label">Steer</div>
          <div class="orb-tooltip-desc">Sends immediately on selection</div>
        </div>
      </div>
      <div class="orb-tooltip-row" data-mode="queue">
        <span class="orb-tooltip-icon"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg></span>
        <div>
          <div class="orb-tooltip-label">Queue</div>
          <div class="orb-tooltip-desc">Batches annotations, send all at once</div>
        </div>
      </div>
    `,_.querySelectorAll(".orb-tooltip-row").forEach((S)=>{S.addEventListener("click",(ne)=>{ne.stopPropagation(),c=S.dataset.mode,s(c),_.remove(),f()})});function At(){_.style.display="";let S=T.getBoundingClientRect(),ne=220,K=S.left;if(K+ne>window.innerWidth-8)K=window.innerWidth-ne-8;if(K<8)K=8;_.style.left=`${K}px`,_.style.top=`${S.top-4}px`,_.style.transform="translateY(-100%)",document.body.appendChild(_)}function et(){setTimeout(()=>{if(!_.matches(":hover")&&!T.matches(":hover"))_.style.display="none"},150)}T.addEventListener("mouseenter",At),T.addEventListener("mouseleave",et),_.addEventListener("mouseenter",()=>{}),_.addEventListener("mouseleave",et),T.addEventListener("click",(S)=>{S.stopPropagation(),c=c==="steer"?"queue":"steer",s(c),_.remove(),f()}),x.appendChild(T),x.appendChild(Q),b.appendChild(x)}function B(u){H.textContent=String(u),H.style.display=u>0?"":"none"}function X(){y.classList.toggle("ac-on",a),y.innerHTML=a?'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>':'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#a1a1aa" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>'}return{element:m,updateEnabled:(u)=>{if(a=u,X(),p)f()},updateCount:(u)=>{B(u)},updateMode:(u)=>{if(c=u,p)f()},updateQueue:(u)=>{if(v=u,B(u.length),p)f()},showQueue:()=>{},hideQueue:()=>h()}}class je{badges=new Map;listening=!1;onReposition=()=>this.updatePositions();addBadge(e,t,n,o){let i=document.createElement("div");return i.setAttribute("data-annotate-badge",""),i.textContent=String(n+1),i.title="Click to edit annotation",i.addEventListener("click",(s)=>{s.stopPropagation(),s.preventDefault(),o()}),document.body.appendChild(i),this.badges.set(t,{badge:i,target:e}),this.updateBadgePosition(i,e),this.ensurePositionListeners(),i}removeBadge(e){let t=this.badges.get(e);if(t)t.badge.remove(),this.badges.delete(e),this.teardownPositionListeners()}updateBadgeIndex(e,t){let n=this.badges.get(e);if(n)n.badge.textContent=String(t+1),this.updateBadgePosition(n.badge,n.target)}removeAll(){this.badges.forEach(({badge:e})=>e.remove()),this.badges.clear(),this.teardownPositionListeners()}hide(){this.badges.forEach(({badge:e})=>e.classList.add("ac-badge-hidden"))}show(){this.badges.forEach(({badge:e,target:t})=>{this.updateBadgePosition(e,t),e.classList.remove("ac-badge-hidden")})}updatePositions(){this.badges.forEach(({badge:e,target:t})=>{this.updateBadgePosition(e,t)})}updateBadgePosition(e,t){let n=this.getTargetRect(t),o=yt(n.right,10,window.innerWidth-10),i=yt(n.top,10,window.innerHeight-10);e.style.left=`${o}px`,e.style.top=`${i}px`}getTargetRect(e){if(e.selector.startsWith("area selection"))return e.rect;if(e.element.isConnected)return e.element.getBoundingClientRect();return e.rect}ensurePositionListeners(){if(this.listening)return;this.listening=!0,window.addEventListener("resize",this.onReposition),window.addEventListener("scroll",this.onReposition,!0)}teardownPositionListeners(){if(!this.listening||this.badges.size>0)return;this.listening=!1,window.removeEventListener("resize",this.onReposition),window.removeEventListener("scroll",this.onReposition,!0)}}function yt(e,t,n){return Math.max(t,Math.min(n,e))}var z=null,Y=null,ee=null,R=null,j=!1,U="queue",C=[],Fe=!0,Me=!1,Ue=!0,re=!1,ie="",se="",he="",oe=null,Ce=null,jt="opencode-annotate:annotations:",Ut="opencode-annotate:pending-annotations:",Ft="opencode-annotate:mode:";function Qe(e){Yt();let{session:t,server:n="ws://localhost:10300",captureScreenshots:o=!0,debug:i=!1,hotkeys:s=!0}=e;Fe=o,Me=i,Ue=s,ft(Me);let l=tn();if(ie=`${jt}${t}:${l}`,se=`${Ut}${t}:${l}`,he=`${Ft}${t}:${l}`,U=en(),wt(),k(`[annotate] Initializing with session: ${t}, server: ${n}`),k(`[annotate] Storage scope: ${l}, mode: ${U}`),vt(),R=new je,z=new We({session:t,server:n,onConnect:()=>{k("[annotate] Connected to server")},onDisconnect:(r)=>{let a=r.reason?`, reason: ${r.reason}`:"";k(`[annotate] Disconnected from server (code: ${r.code}${a})`),ue()},onAck:(r)=>{if(k(`[annotate] Ack received: ${r}`),oe&&r===oe)oe=null,$e(),Ve()},onServerError:(r)=>{J(`[annotate] Server error: ${r}`),ue()}}),z.connect(),Y=new qe(Xt),Y.setMode(U),ee=xt({onToggle:Ye,onOrbDoubleClick:()=>Ye(!j),onSendAll:Jt,onClear:Gt,onModeChange:Ke,onEditItem:(r)=>{let a=C[r];if(a)Je(a)},onRemoveItem:(r)=>{Kt(r)}}),document.body.appendChild(ee.element),ee.updateMode(U),Ue&&!re)document.addEventListener("keydown",Xe),re=!0;else if(!Ue&&re)document.removeEventListener("keydown",Xe),re=!1;ue(),Vt(),k("[annotate] Ready. Click toolbar toggle to enable.")}function Yt(){if($e(),z?.disconnect(),z=null,Y?.stop(),Y=null,ee?.element.remove(),ee=null,R?.removeAll(),R=null,document.querySelectorAll("[data-annotate-popup]").forEach((e)=>e.remove()),re)document.removeEventListener("keydown",Xe),re=!1;j=!1,C=[]}function Ye(e){if(j=e,ee?.updateEnabled(j),k(`[annotate] Annotator ${j?"enabled":"disabled"}`),j)Y?.start(),R?.show();else Y?.stop(),R?.hide()}function Ke(e){U=e,Y?.setMode(U),ee?.updateMode(U),wt(),k(`[annotate] Mode changed to: ${U}`)}async function Xt(e){if(!z||!j)return;k(`[annotate] Element selected: ${e.selector}`);let t=null;if(Fe&&e.selector.startsWith("area selection"))t=await bt(e.rect),k(`[annotate] Area screenshot captured: ${t?"yes":"no"}`);else if(Fe&&e.element instanceof HTMLElement)t=await mt(e.element),k(`[annotate] Screenshot captured: ${t?"yes":"no"}`);ze({element:e,screenshot:t,mode:U,onModeChange:Ke,debug:Me,onAdd:(n)=>{if(k(`[annotate] Add clicked, mode: ${U}`),U==="queue")Qt(e,t,n),setTimeout(()=>Y?.start(),50);else nn(e,t,n),setTimeout(()=>Y?.start(),50)},onCancel:()=>{if(j)setTimeout(()=>Y?.start(),50)}})}function Qt(e,t,n){let o=`q_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,i={id:o,element:e,screenshot:t,annotation:n,badge:null};if(C.push(i),k(`[annotate] Added to queue (${C.length} total): ${e.selector}`),R)i.badge=R.addBadge(e,o,C.length-1,()=>Je(i));ae(),ge()}function Kt(e){let t=C[e];if(!t)return;if(R&&t.badge)R.removeBadge(t.id);C.splice(e,1),C.forEach((n,o)=>{if(R)R.updateBadgeIndex(n.id,o)}),ae(),ge()}function Je(e){if(C.findIndex((n)=>n.id===e.id)===-1)return;ze({element:e.element,screenshot:e.screenshot,existingAnnotation:e.annotation,mode:U,onModeChange:Ke,debug:Me,onAdd:(n)=>{if(e.annotation=n,ae(),ge(),j)setTimeout(()=>Y?.start(),50)},onCancel:()=>{if(j)setTimeout(()=>Y?.start(),50)}})}function Jt(){if(C.length===0){k("[annotate] Queue empty, nothing to send");return}k(`[annotate] Sending all ${C.length} annotations...`);let e=`batch_${Date.now()}_${Math.random().toString(36).slice(2,8)}`;if(Zt(e,C),!on(e,C)){J("[annotate] Cannot send queue: not connected to server"),ue();return}oe=e,Ce=window.setTimeout(()=>{Z("[annotate] Batch send timed out; restoring annotations for retry"),ue()},1e4),R?.removeAll(),C=[],ae(),Ge()}function Gt(){k("[annotate] Queue cleared"),R?.removeAll(),C=[],oe=null,$e(),ae(),Ge(),Ve()}function Vt(){if(!ie)return;let e=[];try{let t=sessionStorage.getItem(ie);if(!t)return;let n=JSON.parse(t);if(!Array.isArray(n))return;e=n.filter(Et)}catch(t){Z("[annotate] Failed to restore cached annotations",t);return}if(kt(e),!j)R?.hide();if(ae(),C.length!==e.length)ge();if(e.length>0)k(`[annotate] Restored ${C.length} cached annotations`)}function ge(){if(!ie)return;if(C.length===0){Ge();return}let e=St(C);try{sessionStorage.setItem(ie,JSON.stringify(e)),k(`[annotate] Cached ${e.length} annotations`)}catch(t){Z("[annotate] Failed to cache annotations",t)}}function Ge(){if(!ie)return;try{sessionStorage.removeItem(ie)}catch(e){Z("[annotate] Failed to clear cached annotations",e)}}function Zt(e,t){if(!se)return;try{sessionStorage.setItem(se,JSON.stringify({messageId:e,annotations:St(t)}))}catch(n){Z("[annotate] Failed to store pending annotations",n)}}function ue(){if(!se)return;try{let e=sessionStorage.getItem(se);if(!e)return;let t=JSON.parse(e);if(!t||typeof t!=="object"||!Array.isArray(t.annotations))return;if(oe=typeof t.messageId==="string"?t.messageId:null,kt(t.annotations.filter(Et)),oe=null,$e(),Ve(),ge(),!j)R?.hide();ae()}catch(e){Z("[annotate] Failed to restore pending annotations",e)}}function $e(){if(!Ce)return;window.clearTimeout(Ce),Ce=null}function Ve(){if(!se)return;try{sessionStorage.removeItem(se)}catch(e){Z("[annotate] Failed to clear pending annotations",e)}}function en(){if(!he)return"queue";try{let e=sessionStorage.getItem(he);return e==="steer"||e==="queue"?e:"queue"}catch{return"queue"}}function wt(){if(!he)return;try{sessionStorage.setItem(he,U)}catch(e){Z("[annotate] Failed to cache annotation mode",e)}}function tn(){return`${window.location.origin&&window.location.origin!=="null"?window.location.origin:"file://"}${window.location.pathname}`}function Et(e){if(!e||typeof e!=="object")return!1;let t=e;return typeof t.id==="string"&&typeof t.selector==="string"&&typeof t.text==="string"&&typeof t.annotation==="string"&&(typeof t.screenshot==="string"||t.screenshot===null)}function St(e){return e.map((t)=>({id:t.id,selector:t.element.selector,text:t.element.text,screenshot:t.screenshot,annotation:t.annotation}))}function kt(e){for(let t of e){if(C.some((i)=>i.id===t.id))continue;let n=null;try{n=document.querySelector(t.selector)}catch{n=null}if(!n)continue;let o={id:t.id,element:{element:n,selector:t.selector,text:t.text||Ee(n),rect:n.getBoundingClientRect()},screenshot:t.screenshot,annotation:t.annotation,badge:null};if(C.push(o),R)o.badge=R.addBadge(o.element,o.id,C.length-1,()=>Je(o))}}function nn(e,t,n){if(!z){J("[annotate] Cannot send: no wsClient");return}if(!z.connected){J("[annotate] Cannot send: not connected to server");return}let o=`msg_${Date.now()}_${Math.random().toString(36).slice(2,8)}`;k(`[annotate] Sending annotation: ${e.selector}`),z.send({type:"annotate",clientMessageId:o,sessionCode:z.session,page:{url:window.location.href,title:document.title},element:{selector:e.selector,text:e.text,rect:{x:e.rect.x,y:e.rect.y,width:e.rect.width,height:e.rect.height}},annotation:n,screenshot:t}),k(`[annotate] Annotation written to WebSocket: ${o}`)}function on(e,t){if(!z)return J("[annotate] Cannot send: no wsClient"),!1;if(!z.connected)return J("[annotate] Cannot send: not connected to server"),!1;k(`[annotate] Sending annotation batch: ${t.length}`);let n=z.send({type:"annotate_batch",clientMessageId:e,sessionCode:z.session,page:{url:window.location.href,title:document.title},annotations:t.map((o)=>({element:{selector:o.element.selector,text:o.element.text,rect:{x:o.element.rect.x,y:o.element.rect.y,width:o.element.rect.width,height:o.element.rect.height}},annotation:o.annotation,screenshot:o.screenshot}))});if(n)k("[annotate] Batch message sent");return n}function Xe(e){if(sn(e.target))return;if(!(e.shiftKey&&(e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="a"))return;e.preventDefault(),Ye(!j)}function sn(e){if(!(e instanceof HTMLElement))return!1;return Boolean(e.closest("[data-annotate-popup]")||e.isContentEditable||e instanceof HTMLInputElement||e instanceof HTMLTextAreaElement||e instanceof HTMLSelectElement)}function ae(){ee?.updateQueue(C.map((e)=>({selector:e.element.selector,annotation:e.annotation})))}if(typeof document<"u"){let e=document.querySelector("script[data-session]");if(e){let t=e.getAttribute("data-session")?.trim(),n=e.getAttribute("data-server")?.trim(),o=e.getAttribute("data-screenshots")?.trim(),i=e.getAttribute("data-debug")?.trim(),s=e.getAttribute("data-hotkeys")?.trim();if(t)Qe({session:t,server:n||void 0,captureScreenshots:o==="true",debug:i==="true",hotkeys:s!=="false"})}}function Ct(){let e=new Map,t={getItem:(s)=>e.get(s)??null,setItem:(s,l)=>{e.set(s,l)},removeItem:(s)=>{e.delete(s)}};Object.defineProperty(window,"sessionStorage",{value:t,configurable:!0}),Object.defineProperty(window,"WebSocket",{value:Re,configurable:!0});let n=HTMLElement.prototype.focus,o=!1;HTMLElement.prototype.focus=function(s){if(o)n.call(this,s)};for(let s of["pointerdown","keydown"])addEventListener(s,()=>{o=!0},{capture:!0});let i=(s,l)=>{let r=`${location.origin&&location.origin!=="null"?location.origin:"file://"}${location.pathname}`;if(l)t.setItem(`opencode-annotate:mode:${s}:${r}`,"steer");Qe({session:s,server:"ws://localhost:10300",captureScreenshots:!0,hotkeys:!0}),document.querySelector("[data-annotate-orb-btn]").setAttribute("aria-label","Annotations"),document.querySelector("[data-annotate-orb-btn]").dispatchEvent(new MouseEvent("dblclick",{bubbles:!0}));let a=l&&document.querySelector(l.on);if(!a)return;a.dispatchEvent(new MouseEvent("click",{bubbles:!0,cancelable:!0})),setTimeout(()=>{let c=document.querySelector(".ac-popup-textarea");if(c)c.value=l.say;parent.postMessage({shown:!0},"*")},30)};addEventListener("message",({data:s,source:l})=>{if(l!==parent||!s)return;if(s.start)i(s.start,s.first);if(s.files){let r=document.documentElement;if(!s.still)r.classList.add("hmr"),setTimeout(()=>r.classList.remove("hmr"),600);document.querySelector("#css").textContent=s.files["styles.css"];let a=new DOMParser().parseFromString(s.files["index.html"],"text/html").body,c=[...document.body.children].filter((p)=>p.matches("header, main"));[...a.children].forEach((p)=>{let v=c.find((m)=>m.tagName===p.tagName);if(v)Ze(v,p);else document.body.prepend(document.adoptNode(p))}),c.filter((p)=>![...a.children].some((v)=>v.tagName===p.tagName)).forEach((p)=>p.remove()),document.querySelectorAll("[data-annotate-selected-highlight]").forEach((p)=>p.remove()),setTimeout(()=>dispatchEvent(new Event("scroll")),s.still?0:400)}}),addEventListener("keydown",(s)=>{if(s.key==="Escape"&&!document.querySelector("[data-annotate-popup]"))parent.postMessage({leave:!0},"*")},{capture:!0}),parent.postMessage({page:!0},"*")}function Ze(e,t){if(e.outerHTML===t.outerHTML)return;if(e.children.length!==t.children.length){let n=[...e.children].findIndex((o,i)=>o.outerHTML!==t.children[i]?.outerHTML);if(e.children.length===t.children.length+1&&n>=0){if(e.children[n].remove(),e.children.length){[...e.children].forEach((o,i)=>Ze(o,t.children[i]));return}}e.replaceWith(document.importNode(t,!0));return}if(!e.children.length){e.textContent=t.textContent;return}[...e.children].forEach((n,o)=>Ze(n,t.children[o]))}var Ae=(e,t=1)=>`<svg class="${e}" viewBox="0 0 120 150" aria-hidden="true">
        <path class="left" d="M60 6 14 52h46z" />
        <path class="right" d="M60 6l46 46H60z" />
        <path class="low" d="M14 52h46v${t===1?58:50}z" />
        <path class="tip" d="M106 52H60v${t===1?58:50}z" />
        <path class="tail" d="M60 ${t===1?110:102}c10 9-9 14 2 22s-4 12 3 16" />
      </svg>`,Mt=(e)=>({"index.html":`<header class="top">
  <a class="logo">Updraft</a>
  <nav class="links">
    <a>Kites</a>
    <a>Wind</a>
    <a>Repairs</a>
  </nav>
</header>
<main>
  <section class="hero">
    <div class="words">
      <h1 class="title">Kites for light wind</h1>
      <p class="lead">Paper, cane and four metres of tail.</p>
      <div class="actions">
        <button class="buy">Click here</button>
        <button class="plain">See the tails</button>
      </div>
    </div>
    <div class="sky">
      ${Ae("kite")}
    </div>
  </section>
  <section class="shelf">
    <article class="card moth">
      ${Ae("small",2)}
      <h2 class="name">Moth</h2>
      <p class="price">$38</p>
    </article>
    <article class="card heron">
      ${Ae("small",2)}
      <h2 class="name">Heron</h2>
      <p class="price">$54</p>
    </article>
    <article class="card comet">
      ${Ae("small",2)}
      <h2 class="name">Comet</h2>
      <p class="price">$61</p>
    </article>
  </section>
</main>
`,"styles.css":`body {
  background: #f5f1e6;
  color: #1c2a4f;
  font-size: 15px;
}
.top {
  padding: ${e?"9px 16px":"18px 30px"};
}
.logo {
  font-size: ${e?17:21}px;
  font-weight: 700;
}
.links {
  gap: ${e?14:24}px;
  font-size: 13px;
}
.hero {
  padding: ${e?"8px 16px 18px":"34px 30px 44px"};
  gap: ${e?8:24}px;
}
.title {
  font-size: ${e?29:52}px;
  font-weight: 700;
}
.lead {
  font-size: ${e?13:17}px;
  color: #56617f;
}
.actions {
  gap: ${e?6:10}px;
}
.buy {
  background: #a9adb8;
  color: #ffffff;
  font-size: ${e?12:13}px;
  padding: ${e?"7px 11px":"8px 13px"};
  border-radius: 4px;
}
.plain {
  color: #1c2a4f;
  font-size: ${e?12:13}px;
  padding: ${e?"7px 8px":"8px 12px"};
}
.sky {
  background: #bfdcea;
  border-radius: ${e?14:20}px;
}
.kite {
  width: ${e?92:190}px;
}
.left { fill: #e4572e; }
.right { fill: #f2b632; }
.low { fill: #f2b632; }
.tip { fill: #1c2a4f; }
.shelf {
  padding: ${e?"0 16px 70px":"0 30px 84px"};
  gap: ${e?8:16}px;
}
.card {
  background: #ffffff;
  border-radius: 12px;
  padding: ${e?11:18}px;
}
.small {
  width: ${e?42:66}px;
}
.name {
  font-size: ${e?14:17}px;
}
.price {
  font-size: 13px;
  color: #56617f;
}
`}),$t='*{box-sizing:border-box;margin:0}html{height:100%;scrollbar-width:none}body{min-height:100%;font-family:Avenir Next,Avenir,Nunito Sans,"Segoe UI",Inter,system-ui,sans-serif;line-height:1.4;overflow-x:hidden;-webkit-tap-highlight-color:transparent}button{font:inherit;color:inherit;background:none;border:0;cursor:inherit;white-space:nowrap}a{cursor:inherit}.top,.links,.actions,.shelf{display:flex;align-items:center}.top{justify-content:space-between}.hero{display:flex;align-items:stretch}.words{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;align-items:flex-start}.title{line-height:1.04;letter-spacing:-.025em;text-wrap:balance}.lead{margin-top:.5em}.actions{margin-top:13px;flex-wrap:wrap}.buy,.plain{font-weight:600;line-height:1.35}.plain{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px}.sky{flex:0 0 36%;display:grid;place-items:center;padding:12px;min-height:130px}.kite,.small{display:block;height:auto;max-width:100%;transform:rotate(9deg)}.tail{fill:none;stroke:#1c2a4f;stroke-width:2.500}.shelf{align-items:stretch}.card{flex:1;min-width:0}.small{transform:none;margin-bottom:8px}.heron .left,.comet .tip{fill:#2a8c82}.heron .tip{fill:#e4572e}.comet .left{fill:#f2b632}.comet .low{fill:#e4572e}.name{font-weight:700;line-height:1.3}header,main{user-select:none;-webkit-user-select:none}.orb-list{max-height:min(200px,calc(100vh - 184px))!important}@media (max-height:300px){.orb-empty{padding:7px 12px!important}}.hmr *{transition:all .35s ease}@media (pointer:coarse){[data-annotate-popup] .ac-popup-textarea{font-size:16px!important}[data-annotate-popup] .ac-popup-icon-btn,.orb-item-btn,.orb-toggle{position:relative}[data-annotate-popup] .ac-popup-icon-btn::after,.orb-item-btn::after,.orb-toggle::after{content:"";position:absolute;inset:-7px -4px}}[data-annotate-orb] button:focus-visible,[data-annotate-popup] button:focus-visible{outline:2px solid #3b82f6;outline-offset:2px}';if(document.documentElement.dataset.role==="page")Ct();else an();async function an(){let e=(d)=>document.getElementById(d),t=e("web"),n=e("log"),o=e("input"),i=e("tui"),s=e("now"),l=e("peek"),r=Demo.place==="tv",a=(d)=>new Promise((g)=>{Demo.after(Demo.still?Math.min(d,60):d,g)}),c,p=[],v="",m=!1,y=!0,H=()=>{},b=(d,g="",E="div")=>{let O=document.createElement(E);return O.className=d,O.textContent=g,O},A=(d)=>{n.append(d);while(n.childElementCount>60)n.firstElementChild.remove();return n.scrollTop=n.scrollHeight,d},N=(d,g=!1)=>{s.textContent=d,i.classList.toggle("busy",g)},W=(d)=>{if(!r)return;if(H(),i.classList.toggle("open",d),e("bar").setAttribute("aria-expanded",String(d)),d)Demo.after(Demo.still?0:260,()=>{n.scrollTop=n.scrollHeight})},L=(d)=>{let g=b("user");for(let E of d.split(/(!\[[^\]]*\]\(file:\/\/[^)]+\))/)){let O=/\(file:\/\/([^)]+)\)/.exec(E)?.[1];if(!O){g.append(E);continue}let x=b("shot",E,"button");x.type="button",x.title="Show the screenshot",x.onclick=()=>{let T=new Image;T.src=`data:image/png;base64,${be.get(O)}`,T.alt="The screenshot sent with the annotation",l.replaceChildren(T),l.hidden=!1,l.focus({preventScroll:!0})},g.append(x)}return A(g)},w=(d)=>new Promise((g)=>{let E=n.scrollTop,O=n.scrollHeight-n.clientHeight,x=0,T=Demo.frame((F,te)=>{if(x=Math.min(1,x+te*1000/d),n.scrollTop=E+(O-E)*x*x*(3-2*x),x===1)T(),g()})}),D=(d)=>{let g=b("say");for(let E of d.split(/(`[^`]+`|\*\*[^*]+\*\*)/))g.append(/^[`*]/.test(E)?b(E[0]==="`"?"code":"strong",E.replace(/^(`|\*\*)|(`|\*\*)$/g,""),"span"):E);A(g)},P=(d,g)=>A(b("tool",`${d} ${g}`)),G=(d)=>{let g=b("end");g.append(b("mark","▣","span")," Build",b("dim",` · scripted agent · ${((performance.now()-d)/1000).toFixed(1)}s`,"span")),A(g)},h=(d,g,E)=>{let O=b("edit");O.append(b("tool",`← Edit ${d}`));let x=0;for(let{kind:T,line:F,text:te}of ht(g,E)){if(x&&F>x+1&&T===" ")O.append(b("gap","⋮"));x=F;let Q=b(T==="+"?"line add":T==="-"?"line cut":"line");Q.append(b("no",String(F),"span"),b("sign",T,"span"),b("text",te||" ","span")),O.append(Q)}A(O)};l.onclick=()=>{l.hidden=!0};let f=(d)=>t.contentWindow.postMessage({files:d,still:Demo.still},"*"),B=[];async function X(){if(m)return;m=!0;while(B.length){let d=B.shift(),g=performance.now(),E=c,O=L(d);if(W(!0),N("Working",!0),r&&!Demo.still)await a(300),n.scrollTop=O.offsetTop-n.offsetTop,await a(500),await w(1500),await a(500),W(!1);else await a(r?1600:1000);if(E!==c)break;let{turn:x,files:T}=ut(d,c);for(let{file:F}of x.edits.length?x.edits:[{file:"index.html"}])P("→",`Read ${F}`),N(`Read ${F}`,!0),await a(380);if(E!==c)break;for(let{file:F,before:te,after:Q}of x.edits)h(F,te,Q),N(`Edit ${F}`,!0),await a(160);if(x.edits.length)p.push(c),c=T,f(c),await a(700);if(D(x.say),G(g),N(x.could?x.say.split(`
`).pop().replaceAll("`",""):"I can't do that one"),i.classList.remove("busy"),!x.could)Demo.did("no");if(r){if(!x.could)W(!0);H=Demo.after(x.could?400:5200,()=>W(!1))}}m=!1}let V=await ct({client:{app:{log:async()=>{return}},path:{get:async()=>({data:{config:"/home/you/.config/opencode"}})},session:{list:async()=>({data:[{id:"ses_demo"}]}),prompt:async({body:d})=>{Demo.did("yes"),B.push(d.parts.map((g)=>g.text).join("")),X()}}}});async function q(d){let g=d.split(/\s+/)[1]?.replace(/[^\w-]/g,"");L(d),P("⚙","annotate_create_session");let E=await V.tool.annotate_create_session.execute(g?{code:g}:{});v=/Session Code\*\*: `([^`]+)`/.exec(E)[1],D(E.split("### Browser")[0].replace(/^## (.+)$/m,"**$1**").trim())}let M=()=>{c=Mt(t.clientWidth<560),p=[],B.length=0,t.srcdoc=`<!doctype html><html lang="en" data-role="page"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Updraft kites</title><style>${$t}</style><style id="css">${c["styles.css"]}</style></head><body>${c["index.html"]}<script>${document.getElementById("app-code").textContent}</script></body></html>`};addEventListener("message",({data:d,source:g})=>{if(g!==t.contentWindow||!d)return;if(d.page)t.contentWindow.postMessage({start:v,first:{on:".sky",say:"Make the sky pink"}},"*");if(d.shown&&y)y=!1,Demo.ready();if(d.leave)dispatchEvent(new KeyboardEvent("keydown",{key:"Escape"}))});let I=async(d)=>{if(!d||m)return;if(d==="/new"){n.replaceChildren(),await q("/annotate"),M(),N("Ready");return}if(d==="/undo"){let g=p.pop();if(L(d),g)c=g,f(c),D("Put back.");else D("Nothing to undo.");N("Ready");return}if(/^\/annotate\b/.test(d)){await q(d),t.contentWindow.postMessage({start:v},"*");return}L(d),D("Point at it in the page and say it there."),Demo.did("no")};e("prompt").addEventListener("submit",(d)=>{d.preventDefault();let g=o.value.trim();o.value="",I(g)}),document.querySelectorAll("[data-type]").forEach((d)=>{d.onclick=()=>void I(d.dataset.type)}),e("bar").onclick=()=>W(!i.classList.contains("open")),n.addEventListener("click",()=>{if(!getSelection()?.toString()&&matchMedia("(pointer: fine)").matches)o.focus({preventScroll:!0})}),addEventListener("keydown",(d)=>{if(d.key==="Escape"&&!l.hidden)d.preventDefault(),l.hidden=!0}),await q("/annotate"),N("Ready"),M()}})();
