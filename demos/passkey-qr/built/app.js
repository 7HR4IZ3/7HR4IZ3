var process=globalThis.process||{env:{},stdin:{isTTY:true},stdout:{isTTY:true},platform:"linux"};
(()=>{var Hr=Object.create;var{getPrototypeOf:Fr,defineProperty:Jt,getOwnPropertyNames:Vr}=Object;var Gt=Object.prototype.hasOwnProperty;function $r(t){return this[t]}var zr,Jr,fe=(t,e,n)=>{var r=t!=null&&typeof t==="object";if(r){var o=e?zr??=new WeakMap:Jr??=new WeakMap,s=o.get(t);if(s)return s}n=t!=null?Hr(Fr(t)):{};let i=e||!t||!t.__esModule||!Gt.call(t,"default")?Jt(n,"default",{value:t,enumerable:!0}):n;if(t&&typeof t==="object"||typeof t==="function"){for(let a of Vr(t))if(!Gt.call(i,a))Jt(i,a,{get:$r.bind(t,a),enumerable:!0})}if(r)o.set(t,i);return i};var P=(t,e)=>()=>(e||t((e={exports:{}}).exports,e),e.exports);var te=P(function(he){var ht,Gr=[0,26,44,70,100,134,172,196,242,292,346,404,466,532,581,655,733,815,901,991,1085,1156,1258,1364,1474,1588,1706,1828,1921,2051,2185,2323,2465,2611,2761,2876,3034,3196,3362,3532,3706];he.getSymbolSize=function(e){if(!e)throw Error('"version" cannot be null or undefined');if(e<1||e>40)throw Error('"version" should be in range from 1 to 40');return e*4+17};he.getSymbolTotalCodewords=function(e){return Gr[e]};he.getBCHDigit=function(t){let e=0;while(t!==0)e++,t>>>=1;return e};he.setToSJISFunction=function(e){if(typeof e!=="function")throw Error('"toSJISFunc" is not a valid function.');ht=e};he.isKanjiModeEnabled=function(){return typeof ht<"u"};he.toSJIS=function(e){return ht(e)}});var gt=P(function(Ge){var Qr=te().getSymbolSize;Ge.getRowColCoords=function(e){if(e===1)return[];let n=Math.floor(e/7)+2,r=Qr(e),o=r===145?26:Math.ceil((r-13)/(2*n-2))*2,s=[r-7];for(let i=1;i<n-1;i++)s[i]=s[i-1]-o;return s.push(6),s.reverse()};Ge.getPositions=function(e){let n=[],r=Ge.getRowColCoords(e),o=r.length;for(let s=0;s<o;s++)for(let i=0;i<o;i++){if(s===0&&i===0||s===0&&i===o-1||s===o-1&&i===0)continue;n.push([r[s],r[i]])}return n}});var Re=P(function(G){G.L={bit:1};G.M={bit:0};G.Q={bit:3};G.H={bit:2};function Wr(t){if(typeof t!=="string")throw Error("Param is not a string");switch(t.toLowerCase()){case"l":case"low":return G.L;case"m":case"medium":return G.M;case"q":case"quartile":return G.Q;case"h":case"high":return G.H;default:throw Error("Unknown EC Level: "+t)}}G.isValid=function(e){return e&&typeof e.bit<"u"&&e.bit>=0&&e.bit<4};G.from=function(e,n){if(G.isValid(e))return e;try{return Wr(e)}catch(r){return n}}});var Ze=P(function(yt){var H=Re(),Qe=[1,1,1,1,1,1,1,1,1,1,2,2,1,2,2,4,1,2,4,4,2,4,4,4,2,4,6,5,2,4,6,6,2,5,8,8,4,5,8,8,4,5,8,11,4,8,10,11,4,9,12,16,4,9,16,16,6,10,12,18,6,10,17,16,6,11,16,19,6,13,18,21,7,14,21,25,8,16,20,25,8,17,23,25,9,17,23,34,9,18,25,30,10,20,27,32,12,21,29,35,12,23,34,37,12,25,34,40,13,26,35,42,14,28,38,45,15,29,40,48,16,31,43,51,17,33,45,54,18,35,48,57,19,37,51,60,19,38,53,63,20,40,56,66,21,43,59,70,22,45,62,74,24,47,65,77,25,49,68,81],We=[7,10,13,17,10,16,22,28,15,26,36,44,20,36,52,64,26,48,72,88,36,64,96,112,40,72,108,130,48,88,132,156,60,110,160,192,72,130,192,224,80,150,224,264,96,176,260,308,104,198,288,352,120,216,320,384,132,240,360,432,144,280,408,480,168,308,448,532,180,338,504,588,196,364,546,650,224,416,600,700,224,442,644,750,252,476,690,816,270,504,750,900,300,560,810,960,312,588,870,1050,336,644,952,1110,360,700,1020,1200,390,728,1050,1260,420,784,1140,1350,450,812,1200,1440,480,868,1290,1530,510,924,1350,1620,540,980,1440,1710,570,1036,1530,1800,570,1064,1590,1890,600,1120,1680,1980,630,1204,1770,2100,660,1260,1860,2220,720,1316,1950,2310,750,1372,2040,2430];yt.getBlocksCount=function(e,n){switch(n){case H.L:return Qe[(e-1)*4+0];case H.M:return Qe[(e-1)*4+1];case H.Q:return Qe[(e-1)*4+2];case H.H:return Qe[(e-1)*4+3];default:return}};yt.getTotalCodewordsCount=function(e,n){switch(n){case H.L:return We[(e-1)*4+0];case H.M:return We[(e-1)*4+1];case H.Q:return We[(e-1)*4+2];case H.H:return We[(e-1)*4+3];default:return}}});var mt=P(function(Yt){var be=te(),Zt=be.getBCHDigit(1335);Yt.getEncodedBits=function(e,n){let r=e.bit<<3|n,o=r<<10;while(be.getBCHDigit(o)-Zt>=0)o^=1335<<be.getBCHDigit(o)-Zt;return(r<<10|o)^21522}});var wt=P(function(Xe){var Le=new Uint8Array(512),Ye=new Uint8Array(256);(function(){let e=1;for(let n=0;n<255;n++)if(Le[n]=e,Ye[e]=n,e<<=1,e&256)e^=285;for(let n=255;n<512;n++)Le[n]=Le[n-255]})();Xe.log=function(e){if(e<1)throw Error("log("+e+")");return Ye[e]};Xe.exp=function(e){return Le[e]};Xe.mul=function(e,n){if(e===0||n===0)return 0;return Le[Ye[e]+Ye[n]]}});var Rn=P(function(As,Dn){function Tn(){this.buffer=[],this.length=0}Tn.prototype={get:function(t){let e=Math.floor(t/8);return(this.buffer[e]>>>7-t%8&1)===1},put:function(t,e){for(let n=0;n<e;n++)this.putBit((t>>>e-n-1&1)===1)},getLengthInBits:function(){return this.length},putBit:function(t){let e=Math.floor(this.length/8);if(this.buffer.length<=e)this.buffer.push(0);if(t)this.buffer[e]|=128>>>this.length%8;this.length++}};Dn.exports=Tn});var qn=P(function(Cs,Ln){function Oe(t){if(!t||t<1)throw Error("BitMatrix size must be defined and greater than 0");this.size=t,this.data=new Uint8Array(t*t),this.reservedBit=new Uint8Array(t*t)}Oe.prototype.set=function(t,e,n,r){let o=t*this.size+e;if(this.data[o]=n,r)this.reservedBit[o]=!0};Oe.prototype.get=function(t,e){return this.data[t*this.size+e]};Oe.prototype.xor=function(t,e,n){this.data[t*this.size+e]^=n};Oe.prototype.isReserved=function(t,e){return this.reservedBit[t*this.size+e]};Ln.exports=Oe});var On=P(function(Kn){var fo=te().getSymbolSize;Kn.getPositions=function(e){let n=fo(e);return[[0,0],[n-7,0],[0,n-7]]}});var _n=P(function(S){S.Patterns={PATTERN000:0,PATTERN001:1,PATTERN010:2,PATTERN011:3,PATTERN100:4,PATTERN101:5,PATTERN110:6,PATTERN111:7};var me={N1:3,N2:3,N3:40,N4:10};S.isValid=function(e){return e!=null&&e!==""&&!isNaN(e)&&e>=0&&e<=7};S.from=function(e){return S.isValid(e)?parseInt(e,10):void 0};S.getPenaltyN1=function(e){let n=e.size,r=0,o=0,s=0,i=null,a=null;for(let l=0;l<n;l++){o=s=0,i=a=null;for(let p=0;p<n;p++){let u=e.get(l,p);if(u===i)o++;else{if(o>=5)r+=me.N1+(o-5);i=u,o=1}if(u=e.get(p,l),u===a)s++;else{if(s>=5)r+=me.N1+(s-5);a=u,s=1}}if(o>=5)r+=me.N1+(o-5);if(s>=5)r+=me.N1+(s-5)}return r};S.getPenaltyN2=function(e){let n=e.size,r=0;for(let o=0;o<n-1;o++)for(let s=0;s<n-1;s++){let i=e.get(o,s)+e.get(o,s+1)+e.get(o+1,s)+e.get(o+1,s+1);if(i===4||i===0)r++}return r*me.N2};S.getPenaltyN3=function(e){let n=e.size,r=0,o=0,s=0;for(let i=0;i<n;i++){o=s=0;for(let a=0;a<n;a++){if(o=o<<1&2047|e.get(i,a),a>=10&&(o===1488||o===93))r++;if(s=s<<1&2047|e.get(a,i),a>=10&&(s===1488||s===93))r++}}return r*me.N3};S.getPenaltyN4=function(e){let n=0,r=e.data.length;for(let s=0;s<r;s++)n+=e.data[s];return Math.abs(Math.ceil(n*100/r/5)-10)*me.N4};function ho(t,e,n){switch(t){case S.Patterns.PATTERN000:return(e+n)%2===0;case S.Patterns.PATTERN001:return e%2===0;case S.Patterns.PATTERN010:return n%3===0;case S.Patterns.PATTERN011:return(e+n)%3===0;case S.Patterns.PATTERN100:return(Math.floor(e/2)+Math.floor(n/3))%2===0;case S.Patterns.PATTERN101:return e*n%2+e*n%3===0;case S.Patterns.PATTERN110:return(e*n%2+e*n%3)%2===0;case S.Patterns.PATTERN111:return(e*n%3+(e+n)%2)%2===0;default:throw Error("bad maskPattern:"+t)}}S.applyMask=function(e,n){let r=n.size;for(let o=0;o<r;o++)for(let s=0;s<r;s++){if(n.isReserved(s,o))continue;n.xor(s,o,ho(e,s,o))}};S.getBestMask=function(e,n){let r=Object.keys(S.Patterns).length,o=0,s=1/0;for(let i=0;i<r;i++){n(i),S.applyMask(i,e);let a=S.getPenaltyN1(e)+S.getPenaltyN2(e)+S.getPenaltyN3(e)+S.getPenaltyN4(e);if(S.applyMask(i,e),a<s)s=a,o=i}return o}});var jn=P(function(_e){var Ae=wt();_e.mul=function(e,n){let r=new Uint8Array(e.length+n.length-1);for(let o=0;o<e.length;o++)for(let s=0;s<n.length;s++)r[o+s]^=Ae.mul(e[o],n[s]);return r};_e.mod=function(e,n){let r=new Uint8Array(e);while(r.length-n.length>=0){let o=r[0];for(let i=0;i<n.length;i++)r[i]^=Ae.mul(n[i],o);let s=0;while(s<r.length&&r[s]===0)s++;r=r.slice(s)}return r};_e.generateECPolynomial=function(e){let n=new Uint8Array([1]);for(let r=0;r<e;r++)n=_e.mul(n,new Uint8Array([1,Ae.exp(r)]));return n}});var Fn=P(function(Bs,Hn){var lt=jn();function Bt(t){if(this.genPoly=void 0,this.degree=t,this.degree)this.initialize(this.degree)}Bt.prototype.initialize=function(e){this.degree=e,this.genPoly=lt.generateECPolynomial(this.degree)};Bt.prototype.encode=function(e){if(!this.genPoly)throw Error("Encoder not initialized");let n=new Uint8Array(e.length+this.degree);n.set(e);let r=lt.mod(n,this.genPoly),o=this.degree-r.length;if(o>0){let s=new Uint8Array(this.degree);return s.set(r,o),s}return r};Hn.exports=Bt});var St=P(function(Vn){Vn.isValid=function(e){return!isNaN(e)&&e>=1&&e<=40}});var Ut=P(function(se){var je="(?:[u3000-u303F]|[u3040-u309F]|[u30A0-u30FF]|[uFF00-uFFEF]|[u4E00-u9FAF]|[u2605-u2606]|[u2190-u2195]|u203B|[u2010u2015u2018u2019u2025u2026u201Cu201Du2225u2260]|[u0391-u0451]|[u00A7u00A8u00B1u00B4u00D7u00F7])+";je=je.replace(/u/g,"\\u");var go="(?:(?![A-Z0-9 $%*+\\-./:]|"+je+`)(?:.|[\r
]))+`;se.KANJI=new RegExp(je,"g");se.BYTE_KANJI=new RegExp("[^A-Z0-9 $%*+\\-./:]+","g");se.BYTE=new RegExp(go,"g");se.NUMERIC=new RegExp("[0-9]+","g");se.ALPHANUMERIC=new RegExp("[A-Z $%*+\\-./:]+","g");var yo=new RegExp("^"+je+"$"),mo=new RegExp("^[0-9]+$"),wo=new RegExp("^[A-Z0-9 $%*+\\-./:]+$");se.testKanji=function(e){return yo.test(e)};se.testNumeric=function(e){return mo.test(e)};se.testAlphanumeric=function(e){return wo.test(e)}});var ae=P(function(R){var $n=St(),Ce=Ut();R.NUMERIC={id:"Numeric",bit:1,ccBits:[10,12,14]};R.ALPHANUMERIC={id:"Alphanumeric",bit:2,ccBits:[9,11,13]};R.BYTE={id:"Byte",bit:4,ccBits:[8,16,16]};R.KANJI={id:"Kanji",bit:8,ccBits:[8,10,12]};R.MIXED={bit:-1};R.getCharCountIndicator=function(e,n){if(!e.ccBits)throw Error("Invalid mode: "+e);if(!$n.isValid(n))throw Error("Invalid version: "+n);if(n>=1&&n<10)return e.ccBits[0];else if(n<27)return e.ccBits[1];return e.ccBits[2]};R.getBestModeForData=function(e){if(Ce.testNumeric(e))return R.NUMERIC;else if(Ce.testAlphanumeric(e))return R.ALPHANUMERIC;else if(Ce.testKanji(e))return R.KANJI;else return R.BYTE};R.toString=function(e){if(e&&e.id)return e.id;throw Error("Invalid mode")};R.isValid=function(e){return e&&e.bit&&e.ccBits};function bo(t){if(typeof t!=="string")throw Error("Param is not a string");switch(t.toLowerCase()){case"numeric":return R.NUMERIC;case"alphanumeric":return R.ALPHANUMERIC;case"kanji":return R.KANJI;case"byte":return R.BYTE;default:throw Error("Unknown mode: "+t)}}R.from=function(e,n){if(R.isValid(e))return e;try{return bo(e)}catch(r){return n}}});var Qn=P(function(we){var le=te(),Jn=Ze(),ct=Re(),F=ae(),Ee=St(),zn=le.getBCHDigit(7973);function vo(t,e,n){for(let r=1;r<=40;r++)if(e<=we.getCapacity(r,n,t))return r;return}function Gn(t,e){return F.getCharCountIndicator(t,e)+4}function xo(t,e){let n=0;return t.forEach(function(r){let o=Gn(r.mode,e);n+=o+r.getBitsLength()}),n}function Ao(t,e){for(let n=1;n<=40;n++)if(xo(t,n)<=we.getCapacity(n,e,F.MIXED))return n;return}we.from=function(e,n){if(Ee.isValid(e))return parseInt(e,10);return n};we.getCapacity=function(e,n,r){if(!Ee.isValid(e))throw Error("Invalid QR Code version");if(typeof r>"u")r=F.BYTE;let o=le.getSymbolTotalCodewords(e),s=Jn.getTotalCodewordsCount(e,n),i=(o-s)*8;if(r===F.MIXED)return i;let a=i-Gn(r,e);switch(r){case F.NUMERIC:return Math.floor(a/10*3);case F.ALPHANUMERIC:return Math.floor(a/11*2);case F.KANJI:return Math.floor(a/13);case F.BYTE:default:return Math.floor(a/8)}};we.getBestVersionForData=function(e,n){let r,o=ct.from(n,ct.M);if(Array.isArray(e)){if(e.length>1)return Ao(e,o);if(e.length===0)return 1;r=e[0]}else r=e;return vo(r.mode,r.getLength(),o)};we.getEncodedBits=function(e){if(!Ee.isValid(e)||e<7)throw Error("Invalid QR Code version");let n=e<<12;while(le.getBCHDigit(n)-zn>=0)n^=7973<<le.getBCHDigit(n)-zn;return e<<12|n}});var Yn=P(function(Is,Zn){var Wn=ae();function ke(t){this.mode=Wn.NUMERIC,this.data=t.toString()}ke.getBitsLength=function(e){return 10*Math.floor(e/3)+(e%3?e%3*3+1:0)};ke.prototype.getLength=function(){return this.data.length};ke.prototype.getBitsLength=function(){return ke.getBitsLength(this.data.length)};ke.prototype.write=function(e){let n,r,o;for(n=0;n+3<=this.data.length;n+=3)r=this.data.substr(n,3),o=parseInt(r,10),e.put(o,10);let s=this.data.length-n;if(s>0)r=this.data.substr(n),o=parseInt(r,10),e.put(o,s*3+1)};Zn.exports=ke});var tr=P(function(Ts,er){var Xn=ae(),Pt=["0","1","2","3","4","5","6","7","8","9","A","B","C","D","E","F","G","H","I","J","K","L","M","N","O","P","Q","R","S","T","U","V","W","X","Y","Z"," ","$","%","*","+","-",".","/",":"];function Me(t){this.mode=Xn.ALPHANUMERIC,this.data=t}Me.getBitsLength=function(e){return 11*Math.floor(e/2)+6*(e%2)};Me.prototype.getLength=function(){return this.data.length};Me.prototype.getBitsLength=function(){return Me.getBitsLength(this.data.length)};Me.prototype.write=function(e){let n;for(n=0;n+2<=this.data.length;n+=2){let r=Pt.indexOf(this.data[n])*45;r+=Pt.indexOf(this.data[n+1]),e.put(r,11)}if(this.data.length%2)e.put(Pt.indexOf(this.data[n]),6)};er.exports=Me});var or=P(function(Ds,rr){var nr=ae();function Be(t){if(this.mode=nr.BYTE,typeof t==="string")this.data=new TextEncoder().encode(t);else this.data=new Uint8Array(t)}Be.getBitsLength=function(e){return e*8};Be.prototype.getLength=function(){return this.data.length};Be.prototype.getBitsLength=function(){return Be.getBitsLength(this.data.length)};Be.prototype.write=function(t){for(let e=0,n=this.data.length;e<n;e++)t.put(this.data[e],8)};rr.exports=Be});var lr=P(function(Rs,ar){var sr=ae(),ir=te();function Se(t){this.mode=sr.KANJI,this.data=t}Se.getBitsLength=function(e){return e*13};Se.prototype.getLength=function(){return this.data.length};Se.prototype.getBitsLength=function(){return Se.getBitsLength(this.data.length)};Se.prototype.write=function(t){let e;for(e=0;e<this.data.length;e++){let n=ir.toSJIS(this.data[e]);if(n>=33088&&n<=40956)n-=33088;else if(n>=57408&&n<=60351)n-=49472;else throw Error("Invalid SJIS character: "+this.data[e]+`
Make sure your charset is UTF-8`);n=(n>>>8&255)*192+(n&255),t.put(n,13)}};ar.exports=Se});var cr=P(function(Ls,Nt){var He={single_source_shortest_paths:function(t,e,n){var r={},o={};o[e]=0;var s=He.PriorityQueue.make();s.push(e,0);var i,a,l,p,u,y,c,f,m;while(!s.empty()){i=s.pop(),a=i.value,p=i.cost,u=t[a]||{};for(l in u)if(u.hasOwnProperty(l)){if(y=u[l],c=p+y,f=o[l],m=typeof o[l]>"u",m||f>c)o[l]=c,s.push(l,c),r[l]=a}}if(typeof n<"u"&&typeof o[n]>"u"){var w=["Could not find a path from ",e," to ",n,"."].join("");throw Error(w)}return r},extract_shortest_path_from_predecessor_list:function(t,e){var n=[],r=e,o;while(r)n.push(r),o=t[r],r=t[r];return n.reverse(),n},find_path:function(t,e,n){var r=He.single_source_shortest_paths(t,e,n);return He.extract_shortest_path_from_predecessor_list(r,n)},PriorityQueue:{make:function(t){var e=He.PriorityQueue,n={},r;t=t||{};for(r in e)if(e.hasOwnProperty(r))n[r]=e[r];return n.queue=[],n.sorter=t.sorter||e.default_sorter,n},default_sorter:function(t,e){return t.cost-e.cost},push:function(t,e){var n={value:t,cost:e};this.queue.push(n),this.queue.sort(this.sorter)},pop:function(){return this.queue.shift()},empty:function(){return this.queue.length===0}}};if(typeof Nt<"u")Nt.exports=He});var hr=P(function(Ue){var g=ae(),Tt=Yn(),Dt=tr(),Rt=or(),Lt=lr(),Y=Ut(),ce=te(),pr=cr();function ur(t){return unescape(encodeURIComponent(t)).length}function Fe(t,e,n){let r=[],o;while((o=t.exec(n))!==null)r.push({data:o[0],index:o.index,mode:e,length:o[0].length});return r}function fr(t){let e=Fe(Y.NUMERIC,g.NUMERIC,t),n=Fe(Y.ALPHANUMERIC,g.ALPHANUMERIC,t),r,o;if(ce.isKanjiModeEnabled())r=Fe(Y.BYTE,g.BYTE,t),o=Fe(Y.KANJI,g.KANJI,t);else r=Fe(Y.BYTE_KANJI,g.BYTE,t),o=[];return e.concat(n,r,o).sort(function(i,a){return i.index-a.index}).map(function(i){return{data:i.data,mode:i.mode,length:i.length}})}function It(t,e){switch(e){case g.NUMERIC:return Tt.getBitsLength(t);case g.ALPHANUMERIC:return Dt.getBitsLength(t);case g.KANJI:return Lt.getBitsLength(t);case g.BYTE:return Rt.getBitsLength(t)}}function Co(t){return t.reduce(function(e,n){let r=e.length-1>=0?e[e.length-1]:null;if(r&&r.mode===n.mode)return e[e.length-1].data+=n.data,e;return e.push(n),e},[])}function Eo(t){let e=[];for(let n=0;n<t.length;n++){let r=t[n];switch(r.mode){case g.NUMERIC:e.push([r,{data:r.data,mode:g.ALPHANUMERIC,length:r.length},{data:r.data,mode:g.BYTE,length:r.length}]);break;case g.ALPHANUMERIC:e.push([r,{data:r.data,mode:g.BYTE,length:r.length}]);break;case g.KANJI:e.push([r,{data:r.data,mode:g.BYTE,length:ur(r.data)}]);break;case g.BYTE:e.push([{data:r.data,mode:g.BYTE,length:ur(r.data)}])}}return e}function ko(t,e){let n={},r={start:{}},o=["start"];for(let s=0;s<t.length;s++){let i=t[s],a=[];for(let l=0;l<i.length;l++){let p=i[l],u=""+s+l;a.push(u),n[u]={node:p,lastCount:0},r[u]={};for(let y=0;y<o.length;y++){let c=o[y];if(n[c]&&n[c].node.mode===p.mode)r[c][u]=It(n[c].lastCount+p.length,p.mode)-It(n[c].lastCount,p.mode),n[c].lastCount+=p.length;else{if(n[c])n[c].lastCount=p.length;r[c][u]=It(p.length,p.mode)+4+g.getCharCountIndicator(p.mode,e)}}}o=a}for(let s=0;s<o.length;s++)r[o[s]].end=0;return{map:r,table:n}}function dr(t,e){let n,r=g.getBestModeForData(t);if(n=g.from(e,r),n!==g.BYTE&&n.bit<r.bit)throw Error('"'+t+'" cannot be encoded with mode '+g.toString(n)+`.
 Suggested mode is: `+g.toString(r));if(n===g.KANJI&&!ce.isKanjiModeEnabled())n=g.BYTE;switch(n){case g.NUMERIC:return new Tt(t);case g.ALPHANUMERIC:return new Dt(t);case g.KANJI:return new Lt(t);case g.BYTE:return new Rt(t)}}Ue.fromArray=function(e){return e.reduce(function(n,r){if(typeof r==="string")n.push(dr(r,null));else if(r.data)n.push(dr(r.data,r.mode));return n},[])};Ue.fromString=function(e,n){let r=fr(e,ce.isKanjiModeEnabled()),o=Eo(r),s=ko(o,n),i=pr.find_path(s.map,"start","end"),a=[];for(let l=1;l<i.length-1;l++)a.push(s.table[i[l]].node);return Ue.fromArray(Co(a))};Ue.rawSplit=function(e){return Ue.fromArray(fr(e,ce.isKanjiModeEnabled()))}});var vr=P(function(br){var de=te(),Pe=Re(),Mo=Rn(),Bo=qn(),gr=gt(),yr=On(),Ie=_n(),Te=Ze(),So=Fn(),ue=Qn(),mr=mt(),wr=ae(),Ne=hr();function Uo(t,e){let n=t.size,r=yr.getPositions(e);for(let o=0;o<r.length;o++){let s=r[o][0],i=r[o][1];for(let a=-1;a<=7;a++){if(s+a<=-1||n<=s+a)continue;for(let l=-1;l<=7;l++){if(i+l<=-1||n<=i+l)continue;if(a>=0&&a<=6&&(l===0||l===6)||l>=0&&l<=6&&(a===0||a===6)||a>=2&&a<=4&&l>=2&&l<=4)t.set(s+a,i+l,!0,!0);else t.set(s+a,i+l,!1,!0)}}}}function Po(t){let e=t.size;for(let n=8;n<e-8;n++){let r=n%2===0;t.set(n,6,r,!0),t.set(6,n,r,!0)}}function No(t,e){let n=gr.getPositions(e);for(let r=0;r<n.length;r++){let o=n[r][0],s=n[r][1];for(let i=-2;i<=2;i++)for(let a=-2;a<=2;a++)if(i===-2||i===2||a===-2||a===2||i===0&&a===0)t.set(o+i,s+a,!0,!0);else t.set(o+i,s+a,!1,!0)}}function Io(t,e){let n=t.size,r=ue.getEncodedBits(e),o,s,i;for(let a=0;a<18;a++)o=Math.floor(a/3),s=a%3+n-8-3,i=(r>>a&1)===1,t.set(o,s,i,!0),t.set(s,o,i,!0)}function qt(t,e,n){let r=t.size,o=mr.getEncodedBits(e,n),s,i;for(s=0;s<15;s++){if(i=(o>>s&1)===1,s<6)t.set(s,8,i,!0);else if(s<8)t.set(s+1,8,i,!0);else t.set(r-15+s,8,i,!0);if(s<8)t.set(8,r-s-1,i,!0);else if(s<9)t.set(8,15-s-1+1,i,!0);else t.set(8,15-s-1,i,!0)}t.set(r-8,8,1,!0)}function To(t,e){let n=t.size,r=-1,o=n-1,s=7,i=0;for(let a=n-1;a>0;a-=2){if(a===6)a--;while(!0){for(let l=0;l<2;l++)if(!t.isReserved(o,a-l)){let p=!1;if(i<e.length)p=(e[i]>>>s&1)===1;if(t.set(o,a-l,p),s--,s===-1)i++,s=7}if(o+=r,o<0||n<=o){o-=r,r=-r;break}}}}function Do(t,e,n){let r=new Mo;n.forEach(function(l){r.put(l.mode.bit,4),r.put(l.getLength(),wr.getCharCountIndicator(l.mode,t)),l.write(r)});let o=de.getSymbolTotalCodewords(t),s=Te.getTotalCodewordsCount(t,e),i=(o-s)*8;if(r.getLengthInBits()+4<=i)r.put(0,4);while(r.getLengthInBits()%8!==0)r.putBit(0);let a=(i-r.getLengthInBits())/8;for(let l=0;l<a;l++)r.put(l%2?17:236,8);return Ro(r,t,e)}function Ro(t,e,n){let r=de.getSymbolTotalCodewords(e),o=Te.getTotalCodewordsCount(e,n),s=r-o,i=Te.getBlocksCount(e,n),a=r%i,l=i-a,p=Math.floor(r/i),u=Math.floor(s/i),y=u+1,c=p-u,f=new So(c),m=0,w=Array(i),v=Array(i),k=0,I=new Uint8Array(t.buffer);for(let D=0;D<i;D++){let K=D<l?u:y;w[D]=I.slice(m,m+K),v[D]=f.encode(w[D]),m+=K,k=Math.max(k,K)}let q=new Uint8Array(r),V=0,T,M;for(T=0;T<k;T++)for(M=0;M<i;M++)if(T<w[M].length)q[V++]=w[M][T];for(T=0;T<c;T++)for(M=0;M<i;M++)q[V++]=v[M][T];return q}function Lo(t,e,n,r){let o;if(Array.isArray(t))o=Ne.fromArray(t);else if(typeof t==="string"){let p=e;if(!p){let u=Ne.rawSplit(t);p=ue.getBestVersionForData(u,n)}o=Ne.fromString(t,p||40)}else throw Error("Invalid data");let s=ue.getBestVersionForData(o,n);if(!s)throw Error("The amount of data is too big to be stored in a QR Code");if(!e)e=s;else if(e<s)throw Error(`
The chosen QR Code version cannot contain this amount of data.
Minimum version required to store current data is: `+s+`.
`);let i=Do(e,n,o),a=de.getSymbolSize(e),l=new Bo(a);if(Uo(l,e),Po(l),No(l,e),qt(l,n,0),e>=7)Io(l,e);if(To(l,i),isNaN(r))r=Ie.getBestMask(l,qt.bind(null,l,n));return Ie.applyMask(r,l),qt(l,n,r),{modules:l,version:e,errorCorrectionLevel:n,maskPattern:r,segments:o}}br.create=function(e,n){if(typeof e>"u"||e==="")throw Error("No input text");let r=Pe.M,o,s;if(typeof n<"u"){if(r=Pe.from(n.errorCorrectionLevel,Pe.M),o=ue.from(n.version),s=Ie.from(n.maskPattern),n.toSJISFunc)de.setToSJISFunction(n.toSJISFunc)}return Lo(e,o,r,s)}});var _=window.Demo;var ft=(t,e=[])=>{for(let n of t)if(Array.isArray(n))ft(n,e);else if(n===!1||n===null||n===void 0)continue;else if(typeof n==="object")e.push(n);else e.push({t:"#",p:{},c:[],x:String(n)});return e},d=(t,e,...n)=>({t,k:e?.key,p:e??{},c:ft(n)}),pt=(t,e,n,r)=>{if(e==="key"||e==="ref"||n===r)return;if(e.startsWith("on"))t[e]=n||null;else if(e==="value"){if(t.value!==n)t.value=n}else if(e==="html")t.innerHTML=n;else if(n===!1||n===null||n===void 0)t.removeAttribute(e);else t.setAttribute(e,n===!0?"":String(n))},Wt=(t,e,n,r)=>{let o=new Map,s={},i=(u,y)=>u.k!==void 0?`k${u.k}|${u.t}`:`${u.t}|${y[u.t]=(y[u.t]??0)+1}`;for(let u of e)o.set(i(u,s),u);let a={},l=t.firstChild,p=[];for(let u of n){let y=i(u,a),c=o.get(y),f=r||u.t==="svg";if(o.delete(y),u.t==="#"){if(u.el=c?.el??document.createTextNode(u.x),c&&c.x!==u.x)u.el.data=u.x}else{u.el=c?.el??(f?document.createElementNS("http://www.w3.org/2000/svg",u.t):document.createElement(u.t));let m=c?.p??{};for(let w in m)if(!(w in u.p))pt(u.el,w,null,m[w]);for(let w in u.p)if(w!=="value")pt(u.el,w,u.p[w],m[w]);if(!("html"in u.p))Wt(u.el,c?.c??[],u.c,f);if("value"in u.p)pt(u.el,"value",u.p.value,void 0);if(!c&&u.p.ref)p.push(u)}if(u.el===l)l=l.nextSibling;else t.insertBefore(u.el,l)}for(let u of o.values())u.el.remove();for(let u of p)u.p.ref(u.el)},Qt=new WeakMap,Je=(t,...e)=>{let n=ft(e);Wt(t,Qt.get(t)??[],n,!1),Qt.set(t,n)};var J=(t,e={})=>d("svg",{viewBox:"0 0 24 24","aria-hidden":"true",class:"ic",...e},...t.split("|").map((n)=>d("path",{d:n}))),L={lock:()=>J("M7 11V8a5 5 0 0 1 10 0v3|M6 11h12a1.5 1.5 0 0 1 1.5 1.5v6A1.5 1.5 0 0 1 18 20H6a1.5 1.5 0 0 1-1.5-1.5v-6A1.5 1.5 0 0 1 6 11Z"),bluetooth:()=>J("m7 7.5 10 9L12 21V3l5 4.5-10 9"),cable:()=>J("M9 3v5|M15 3v5|M7 8h10v3a5 5 0 0 1-10 0V8Z|M12 16v5"),again:()=>J("M4.5 12a7.5 7.5 0 1 0 2.4-5.5L4.5 8.8|M4.5 4.3v4.5H9"),wifi:()=>J("M4 10a11.5 11.5 0 0 1 16 0|M7 13.4a7.2 7.2 0 0 1 10 0|M10.2 16.8a2.6 2.6 0 0 1 3.6 0"),net:()=>J("M6 6h.01|M12 6h.01|M18 6h.01|M6 12h.01|M12 12h.01|M18 12h.01|M6 18h.01|M12 18h.01|M18 18h.01",{class:"ic dots"}),passkey:()=>J("M9.5 11.5a3.6 3.6 0 1 0 0-7.200 3.600 3.600 0 0 0 0 7.200Z|M3 19.500c.3-3.500 2.900-5.400 6.500-5.400 1.100 0 2.100.2 3 .5|M17.300 15.200v5.300l1.700-1.200|M17.300 15.200a2.700 2.700 0 1 0 0-5.300 2.700 2.700 0 0 0 0 5.300Z"),back:()=>J("M14.500 5.500 8 12l6.500 6.500"),reload:()=>J("M19 12a7 7 0 1 1-2.200-5.100L19 9|M19 4.500V9h-4.500"),key:()=>J("M8 15.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7Z|M11.500 12H21v3.500|M17 12v2.500"),close:()=>J("m7 7 10 10|M17 7 7 17"),enter:()=>J("M5 12h13|m13 7 5 5-5 5"),battery:()=>d("svg",{viewBox:"0 0 27 13","aria-hidden":"true",class:"bat"},d("rect",{x:0.6,y:0.6,width:22.8,height:11.8,rx:3.8,fill:"none",stroke:"currentColor","stroke-opacity":0.4}),d("rect",{x:2.2,y:2.2,width:17,height:8.6,rx:2.3,fill:"currentColor"}),d("path",{d:"M25 4.4v4.2c.9-.3 1.5-1.1 1.5-2.1S25.900 4.700 25 4.400Z",fill:"currentColor",opacity:0.5})),bars:()=>d("svg",{viewBox:"0 0 18 12","aria-hidden":"true",class:"bars"},...[0,1,2,3].map((t)=>d("rect",{x:t*4.7,y:8-t*2.6,width:3,height:4+t*2.6,rx:1,fill:"currentColor"}))),face:(t="")=>d("svg",{viewBox:"0 0 64 64","aria-hidden":"true",class:`face ${t}`},d("g",{class:"parts"},...["M4 18V11a7 7 0 0 1 7-7h7","M46 4h7a7 7 0 0 1 7 7v7","M60 46v7a7 7 0 0 1-7 7h-7","M18 60h-7a7 7 0 0 1-7-7v-7","M20 24v5","M44 24v5","M33 24v11a2.500 2.500 0 0 1-2.500 2.500H29","M21 43c5.500 5.200 16.500 5.200 22 0"].map((e)=>d("path",{d:e}))),d("g",{class:"tick"},d("circle",{cx:32,cy:32,r:28}),d("path",{d:"m20 33 8.500 8.500L45 24.500"}))),camera:()=>d("svg",{viewBox:"0 0 60 60","aria-hidden":"true"},d("path",{d:"M12 22a5 5 0 0 1 5-5h5l3-5h10l3 5h5a5 5 0 0 1 5 5v19a5 5 0 0 1-5 5H17a5 5 0 0 1-5-5Z",fill:"#3a3a3c"}),d("circle",{cx:30,cy:31,r:9.5,fill:"none",stroke:"#f2f2f7","stroke-width":3}),d("circle",{cx:42.5,cy:23,r:1.8,fill:"#ffd60a"})),shortcut:()=>d("svg",{viewBox:"0 0 24 24","aria-hidden":"true",class:"ic"},d("path",{d:"M8 4h5a5 5 0 0 1 0 10H9"}),d("path",{d:"M16 20h-5a5 5 0 0 1 0-10h4"}))};var en=fe(gt()),bt=fe(Ze()),tn=fe(mt()),N=fe(wt()),qe=fe(Re()),nn=fe(te());function Zr(t,e,n){let r=new Uint8Array(e*n);for(let a=0;a<r.length;a++)r[a]=t[a*4]*77+t[a*4+1]*150+t[a*4+2]*29>>8;let o=new Uint32Array((e+1)*(n+1));for(let a=0;a<n;a++)for(let l=0,p=0;l<e;l++)p+=r[a*e+l],o[(a+1)*(e+1)+l+1]=o[a*(e+1)+l+1]+p;let s=new Uint8Array(e*n),i=Math.max(8,Math.round(Math.min(e,n)/9));for(let a=0;a<n;a++)for(let l=0;l<e;l++){let p=Math.max(0,l-i),u=Math.min(e,l+i+1),y=Math.max(0,a-i),c=Math.min(n,a+i+1),f=(o[c*(e+1)+u]-o[y*(e+1)+u]-o[c*(e+1)+p]+o[y*(e+1)+p])/((u-p)*(c-y));s[a*e+l]=r[a*e+l]<f*0.92?1:0}return s}function Yr(t,e,n){let r=(i)=>{let a=(i[0]+i[1]+i[2]+i[3]+i[4])/7;return a>=1&&[1,1,3,1,1].every((l,p)=>Math.abs(i[p]-l*a)<l*a*0.62)?a:0},o=(i,a,l,p,u)=>{let y=(k)=>{let I=i+l*k,q=a+p*k;return I<0||q<0||I>=e||q>=n?-1:t[q*e+I]};if(y(0)!==1)return null;let c=[0,0,0,0,0],f=0;while(y(f)===1)c[2]++,f++;while(y(f)===0&&c[3]<u)c[3]++,f++;while(y(f)===1&&c[4]<u)c[4]++,f++;let m=f-c[4]-c[3];f=-1;while(y(f)===1)c[2]++,f--;let w=f+1;while(y(f)===0&&c[1]<u)c[1]++,f--;while(y(f)===1&&c[0]<u)c[0]++,f--;let v=r(c);return v?{middle:(w+m-1)/2,one:v}:null},s=[];for(let i=0;i<n;i++){let a=[],l=0;for(let p=1;p<=e;p++)if(p===e||t[i*e+p]!==t[i*e+p-1]){if(a.push(p-l),l=p,t[i*e+p-1]!==1||a.length<5)continue;let u=a.slice(-5),y=r(u);if(!y)continue;let c=Math.round(p-u[4]-u[3]-u[2]/2),f=o(c,i,0,1,y*4);if(!f)continue;let m=Math.round(i+f.middle),w=o(c,m,1,0,y*4);if(!w)continue;let v={x:c+w.middle+0.5,y:i+f.middle+0.5,size:(w.one+f.one)/2,seen:1},k=s.find((I)=>Math.hypot(I.x-v.x,I.y-v.y)<v.size*2.5);if(k)k.x=(k.x*k.seen+v.x)/(k.seen+1),k.y=(k.y*k.seen+v.y)/(k.seen+1),k.size=(k.size*k.seen+v.size)/(k.seen+1),k.seen++;else s.push(v)}}return s.sort((i,a)=>a.seen-i.seen).slice(0,8)}function Xr(t,e){let n=new Uint8Array(e),r=!1;for(let c=0;c<e;c++){let f=0;for(let m of t)f=N.default.mul(f,N.default.exp(c))^m;if(n[c]=f,f)r=!0}if(!r)return t;let o=[1],s=[1];for(let c=0;c<e;c++){s.push(0);let f=n[c];for(let w=1;w<o.length;w++)f^=N.default.mul(o[o.length-1-w],n[c-w]);if(!f)continue;if(s.length>o.length){let w=s.map((v)=>N.default.mul(v,f));s=o.map((v)=>N.default.mul(v,N.default.exp(255-N.default.log(f)))),o=w}let m=o.length-s.length;o=o.map((w,v)=>v>=m?w^N.default.mul(s[v-m],f):w)}while(o.length&&!o[0])o.shift();let i=o.length-1;if(i*2>e)return null;let a=[],l=(c,f)=>c.reduce((m,w)=>N.default.mul(m,f)^w,0);for(let c=0;c<t.length;c++)if(!l(o,N.default.exp((255-c)%255)))a.push(c);if(a.length!==i)return null;let p=[...o].reverse(),u=Array(e).fill(0);for(let c=0;c<e;c++)for(let f=0;f<=c&&f<p.length;f++)u[c]^=N.default.mul(p[f],n[c-f]);let y=Uint8Array.from(t);for(let c of a){let f=N.default.exp((255-c)%255),m=0,w=0;for(let v=u.length-1;v>=0;v--)m=N.default.mul(m,f)^u[v];for(let v=p.length-1;v>=1;v--)w=N.default.mul(w,f)^(v&1?p[v]:0);if(!w)return null;y[t.length-1-c]^=N.default.mul(N.default.mul(N.default.exp(c),m),N.default.exp(255-N.default.log(w)))}for(let c=0;c<e;c++){let f=0;for(let m of y)f=N.default.mul(f,N.default.exp(c))^m;if(f)return null}return y}var eo=[(t,e)=>(t+e)%2,(t)=>t%2,(t,e)=>e%3,(t,e)=>(t+e)%3,(t,e)=>(Math.floor(t/2)+Math.floor(e/3))%2,(t,e)=>t*e%2+t*e%3,(t,e)=>(t*e%2+t*e%3)%2,(t,e)=>(t*e%3+(t+e)%2)%2],Xt=[qe.default.M,qe.default.L,qe.default.H,qe.default.Q];function to(t,e){let n=(e-17)/4,r=0;for(let h=0;h<15;h++)r|=t(h<6?h:h<8?h+1:e-15+h,8)<<h;let o={off:4,level:0,mask:0};for(let h=0;h<4;h++)for(let b=0;b<8;b++){let x=tn.default.getEncodedBits(Xt[h],b)^r,U=0;while(x)U+=x&1,x>>>=1;if(U<o.off)o={off:U,level:h,mask:b}}if(o.off>3)return null;let s=Xt[o.level],i=eo[o.mask],a=en.default.getPositions(n),l=(h,b)=>h<9&&b<9||h<9&&b>=e-8||h>=e-8&&b<9||h===6||b===6||a.some(([x,U])=>Math.abs(x-h)<3&&Math.abs(U-b)<3)||n>6&&(h<6&&b>=e-11||b<6&&h>=e-11),p=nn.default.getSymbolTotalCodewords(n),u=new Uint8Array(p),y=0,c=!0;for(let h=e-1;h>0;h-=2){if(h===6)h--;for(let b=0;b<e;b++){let x=c?e-1-b:b;for(let U=0;U<2;U++){if(l(x,h-U)||y>=p*8)continue;let W=t(x,h-U)^(i(x,h-U)===0?1:0);u[y>>3]|=W<<7-(y&7),y++}}c=!c}let f=bt.default.getTotalCodewordsCount(n,s),m=bt.default.getBlocksCount(n,s),w=p-f,v=Math.floor(w/m),k=w%m,I=f/m,q=0,V=Array.from({length:m},(h,b)=>new Uint8Array(v+(b>=m-k?1:0)+I));for(let h=0;h<=v;h++)for(let b of V)if(h<b.length-I)b[h]=u[q++];for(let h=0;h<I;h++)for(let b of V)b[b.length-I+h]=u[q++];let T=[];for(let h of V){let b=Xr(h,I);if(!b)return null;T.push(...b.subarray(0,b.length-I))}let M=0,D=(h)=>{let b=0;for(let x=0;x<h;x++,M++)b=b*2+(T[M>>3]>>7-(M&7)&1);return b},K=n<10?0:n<27?1:2,ee=[],Z=(h)=>{for(let b of h)ee.push(b.charCodeAt(0))},Q="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";while(T.length*8-M>=4){let h=D(4);if(!h)break;if(h===1){let b=D([10,12,14][K]);while(b>0){let x=Math.min(3,b);Z(String(D([0,4,7,10][x])).padStart(x,"0")),b-=x}}else if(h===2){let b=D([9,11,13][K]);while(b>0)if(b>1){let x=D(11);Z(Q[Math.floor(x/45)]+Q[x%45]),b-=2}else Z(Q[D(6)]),b--}else if(h===4){let b=D([8,16,16][K]);for(let x=0;x<b;x++)ee.push(D(8))}else return null}return new TextDecoder().decode(Uint8Array.from(ee))}function rn(t){let{width:e,height:n}=t,r=Zr(t.data,e,n),o=Yr(r,e,n);for(let s=0;s<o.length;s++)for(let i=s+1;i<o.length;i++)for(let a=i+1;a<o.length;a++){let l=[o[s],o[i],o[a]],p=Math.max(...l.map((y)=>y.size)),u=Math.min(...l.map((y)=>y.size));if(p>u*1.5)continue;for(let y=0;y<3;y++){let c=l[y],f=l[(y+1)%3],m=l[(y+2)%3],w=Math.hypot(f.x-c.x,f.y-c.y),v=Math.hypot(m.x-c.x,m.y-c.y),k=((f.x-c.x)*(m.x-c.x)+(f.y-c.y)*(m.y-c.y))/(w*v);if(Math.abs(k)>0.3||w>v*1.3||v>w*1.3)continue;if((f.x-c.x)*(m.y-c.y)-(f.y-c.y)*(m.x-c.x)<0)[f,m]=[m,f];let I=Math.atan2(f.y-c.y,f.x-c.x),q=Math.max(Math.abs(Math.cos(I)),Math.abs(Math.sin(I))),V=Math.round(((w+v)/2/(c.size+f.size+m.size)*3/q+7-17)/4);for(let T of[V,V+1,V-1,V+2,V-2]){if(T<1||T>20)continue;let M=T*4+17,D=M-7,K=(h,b)=>{let x=(b+0.5-3.5)/D,U=(h+0.5-3.5)/D;return{x:c.x+(f.x-c.x)*x+(m.x-c.x)*U,y:c.y+(f.y-c.y)*x+(m.y-c.y)*U}},ee=(h,b)=>{let x=K(h,b),U=Math.floor(x.x),W=Math.floor(x.y);return U<0||W<0||U>=e||W>=n?0:r[W*e+U]},Z=0;for(let h=8;h<M-8;h++){if(ee(6,h)===(h%2?0:1))Z++;if(ee(h,6)===(h%2?0:1))Z++}if(Z<(M-16)*2*0.8)continue;let Q=to(ee,M);if(Q!==null)return{text:Q,corners:[K(-0.5,-0.5),K(-0.5,M-0.5),K(M-0.5,M-0.5),K(M-0.5,-0.5)]}}}}return null}var ne=(t)=>new TextEncoder().encode(t),B=(...t)=>{let e=new Uint8Array(t.reduce((r,o)=>r+o.length,0)),n=0;for(let r of t)e.set(r,n),n+=r.length;return e},Ke=(t)=>[...t].map((e)=>e.toString(16).padStart(2,"0")).join(""),ve=(t,e)=>t.length===e.length&&t.every((n,r)=>n===e[r]),re=(t)=>crypto.getRandomValues(new Uint8Array(t)),j={to:(t)=>btoa(String.fromCharCode(...new Uint8Array(t))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,""),from:(t)=>Uint8Array.from(atob(t.replace(/-/g,"+").replace(/_/g,"/")),(e)=>e.charCodeAt(0))};function z(t){let e=(n,r)=>r<24?[n<<5|r]:r<256?[n<<5|24,r]:r<65536?[n<<5|25,r>>8,r&255]:[n<<5|26,r>>>24,r>>>16&255,r>>>8&255,r&255];if(typeof t==="boolean")return Uint8Array.of(t?245:244);if(typeof t==="number")return Uint8Array.from(t<0?e(1,-1-t):e(0,t));if(typeof t==="string")return B(e(3,ne(t).length),ne(t));if(t instanceof Uint8Array)return B(e(2,t.length),t);if(Array.isArray(t))return B(e(4,t.length),...t.map(z));return B(e(5,t.size),...[...t].flatMap(([n,r])=>[z(n),z(r)]))}function oe(t){return tt(t,0)[0]}function tt(t,e){if(t[e]===245||t[e]===244)return[t[e]===245,e+1];let n=t[e]>>5,r=t[e]&31;if(e++,r>23){let o=[1,2,4][r-24];if(!o)throw Error("bad CBOR");r=0;for(let s=0;s<o;s++)r=r*256+t[e++]}if(n===0)return[r,e];if(n===1)return[-1-r,e];if(n===2)return[t.slice(e,e+r),e+r];if(n===3)return[new TextDecoder().decode(t.slice(e,e+r)),e+r];if(n===4){let o=[];for(let s=0;s<r;s++){let[i,a]=tt(t,e);o.push(i),e=a}return[o,e]}if(n===5){let o=new Map;for(let s=0;s<r;s++){let[i,a]=tt(t,e),[l,p]=tt(t,a);o.set(i,l),e=p}return[o,e]}throw Error("bad CBOR")}var O=(t)=>t,ie=async(t)=>new Uint8Array(await crypto.subtle.digest("SHA-256",O(t))),on=async(t,e)=>new Uint8Array(await crypto.subtle.sign("HMAC",await crypto.subtle.importKey("raw",O(t),{name:"HMAC",hash:"SHA-256"},!1,["sign"]),O(e))),nt=async(t,e,n,r)=>new Uint8Array(await crypto.subtle.deriveBits({name:"HKDF",hash:"SHA-256",salt:O(t),info:O(n)},await crypto.subtle.importKey("raw",O(e),"HKDF",!1,["deriveBits"]),r*8)),ge={EIDKey:1,TunnelID:2,Psk:3},ye=(t,e,n)=>nt(e??new Uint8Array(0),t,Uint8Array.of(n,0,0,0),64),sn=async(t,e,n)=>{let r=await crypto.subtle.importKey("raw",O(t),"AES-CBC",!1,["encrypt","decrypt"]),o={name:"AES-CBC",iv:new Uint8Array(16)};if(e==="encrypt")return new Uint8Array(await crypto.subtle.encrypt(o,r,O(n))).slice(0,16);let s=new Uint8Array(await crypto.subtle.encrypt({name:"AES-CBC",iv:O(n)},r,new Uint8Array(0)));return new Uint8Array(await crypto.subtle.decrypt(o,r,O(B(n,s)))).slice(0,16)};async function an(t){let e=new Uint8Array(16);e.set(re(13),1);let n=await sn(t.slice(0,32),"encrypt",e);return{plain:e,broadcast:B(n,(await on(t.slice(32),n)).slice(0,4))}}async function ln(t,e){if(e.length<20)return null;let n=e.slice(0,16);if(!ve((await on(t.slice(32),n)).slice(0,4),e.slice(16,20)))return null;let r=await sn(t.slice(0,32),"decrypt",n);return r[0]===0?r:null}var cn=[0,3,5,8,10,13,15];function un(t){let e="";for(let n=0;n<t.length;n+=7){let r=t.slice(n,n+7),o=0n;for(let s=r.length-1;s>=0;s--)o=o<<8n|BigInt(r[s]);e+=o.toString().padStart(r.length===7?17:cn[r.length],"0")}return e}function dn(t){let e=[];for(let n=0;n<t.length;n+=17){let r=t.slice(n,n+17),o=r.length===17?7:cn.indexOf(r.length),s=BigInt(r);for(let i=0;i<o;i++)e.push(Number(s&255n)),s>>=8n}return Uint8Array.from(e)}var vt=["cable.ua5v.com","cable.auth.com"],ot=async(t,e)=>`wss://${vt[e[14]|e[15]<<8]}/cable/connect/${Ke(e.slice(11,14))}/${Ke((await ye(t,null,ge.TunnelID)).slice(0,16))}`,pn={name:"ECDH",namedCurve:"P-256"},st=async()=>{let t=await crypto.subtle.generateKey(pn,!0,["deriveBits"]);return{secret:t.privateKey,point:new Uint8Array(await crypto.subtle.exportKey("raw",t.publicKey))}},fn=(t)=>B([2+(t[64]&1)],t.slice(1,33));function hn(t){let e=2n**256n-2n**224n+2n**192n+2n**96n-1n,n=0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604bn,r=BigInt(`0x${Ke(t.slice(1))}`),o=((r*r%e*r-3n*r+n)%e+e)%e,s=(e+1n)/4n,i=1n;for(;s;s>>=1n){if(s&1n)i=i*o%e;o=o*o%e}if(Number(i&1n)!==(t[0]&1))i=e-i;return B([4],t.slice(1),i.toString(16).padStart(64,"0").match(/../g).map((a)=>parseInt(a,16)))}var rt=async(t,e)=>new Uint8Array(await crypto.subtle.deriveBits({name:"ECDH",public:await crypto.subtle.importKey("raw",O(e),pn,!1,[])},t.secret,256)),et=async(t,e,n,r,o=new Uint8Array(0))=>{let s=new Uint8Array(12);return new DataView(s.buffer).setUint32(8,e),new Uint8Array(await crypto.subtle[n]({name:"AES-GCM",iv:s,additionalData:O(o)},await crypto.subtle.importKey("raw",O(t),"AES-GCM",!1,[n]),O(r)))};class gn{h=B(ne("Noise_KNpsk0_P256_AESGCM_SHA256"),[0]);ck=this.h;k=new Uint8Array(32);n=0;async mixHash(t){this.h=await ie(B(this.h,t))}async mixKey(t){let e=await nt(this.ck,t,new Uint8Array(0),64);this.ck=e.slice(0,32),this.k=e.slice(32),this.n=0}async mixKeyAndHash(t){let e=await nt(this.ck,t,new Uint8Array(0),96);this.ck=e.slice(0,32),await this.mixHash(e.slice(32,64)),this.k=e.slice(64),this.n=0}async point(t){await this.mixHash(t),await this.mixKey(t)}async seal(){let t=await et(this.k,this.n++,"encrypt",new Uint8Array(0),this.h);return await this.mixHash(t),t}async open(t){await et(this.k,this.n++,"decrypt",t,this.h),await this.mixHash(t)}async split(t){let e=await nt(this.ck,new Uint8Array(0),new Uint8Array(0),64),[n,r]=t?[e.slice(0,32),e.slice(32)]:[e.slice(32),e.slice(0,32)],o=0,s=0;return{async seal(i){let a=32-i.length%32,l=new Uint8Array(i.length+a);return l.set(i),l[l.length-1]=a-1,et(n,o++,"encrypt",l)},async open(i){let a=await et(r,s++,"decrypt",i);return a.slice(0,a.length-1-a[a.length-1])}}}}async function yn(t,e){let n=new gn;return await n.mixHash(Uint8Array.of(1)),await n.mixHash(e),await n.mixKeyAndHash(t),n}async function mn(t,e,n){let r=await yn(e,n.point),o=await st();await r.point(o.point),t.send(B(o.point,await r.seal()));let s=await t.receive();if(!s||s.length<65)throw Error("connection closed");let i=s.slice(0,65);return await r.point(i),await r.mixKey(await rt(o,i)),await r.mixKey(await rt(n,i)),await r.open(s.slice(65)),r.split(!0)}async function wn(t,e,n){let r=await t.receive();if(!r)throw Error("connection closed");let o=await yn(e,n),s=r.slice(0,65);await o.point(s),await o.open(r.slice(65));let i=await st();return await o.point(i.point),await o.mixKey(await rt(i,s)),await o.mixKey(await rt(i,n)),t.send(B(i.point,await o.seal())),o.split(!1)}var bn=()=>{let t=()=>({waiting:[],want:null,shut:!1}),e=t(),n=t(),r=(o,s)=>({send(i){if(s.want){let a=s.want;s.want=null,a(i)}else s.waiting.push(i)},receive:()=>o.waiting.length?Promise.resolve(o.waiting.shift()):o.shut?Promise.resolve(null):new Promise((i)=>{o.want=i}),close(){for(let i of[o,s])i.shut=!0,i.want?.(null),i.want=null}});return[r(e,n),r(n,e)]},vn={name:"ECDSA",namedCurve:"P-256"},xn={name:"ECDSA",hash:"SHA-256"},An=async()=>{let t=await crypto.subtle.generateKey(vn,!0,["sign","verify"]);return{secret:t.privateKey,point:new Uint8Array(await crypto.subtle.exportKey("raw",t.publicKey))}};async function Cn(t,e){let n=new Uint8Array(await crypto.subtle.sign(xn,t,O(e))),r=(s)=>{let i=0;while(i<31&&!s[i])i++;let a=s.slice(i),l=a[0]&128?B([0],a):a;return B([2,l.length],l)},o=B(r(n.slice(0,32)),r(n.slice(32)));return B([48,o.length],o)}async function En(t,e,n){let r=new Uint8Array(64),o=2;for(let s of[32,64]){let i=e[o+1],a=e.slice(o+2,o+2+i);while(a.length>32)a=a.slice(1);r.set(a,s-a.length),o+=2+i}return crypto.subtle.verify(xn,await crypto.subtle.importKey("raw",O(t),vn,!1,["verify"]),O(r),O(n))}var A={computerBluetooth:!0,phoneBluetooth:!0,qr:null,dialog:!1,title:"",site:"",headline:""},kn=[],xt=!1,Mn=(t)=>kn.push(t),E=()=>{if(xt)return;xt=!0,queueMicrotask(()=>{xt=!1,kn.forEach((t)=>t())})},xe=(t)=>new Promise((e)=>_.after(t,e)),At=new Set,it={listen(t){return At.add(t),()=>{At.delete(t)}},broadcast(t){if(A.phoneBluetooth&&A.computerBluetooth)for(let e of[...At])e(t)}},Ct=new Map,at={wait(t){return new Promise((e)=>Ct.set(t,e))},join(t,e){let n=Ct.get(t);if(Ct.delete(t),!n)throw Error("no such tunnel");n(e)}};var Et=[],C={app:"home",sheet:null,face:null,found:null},Pn=29,no=64,Bn=39,ro=46,oo=25,Nn=async(t,e)=>B(await ie(ne(t)),[e,0,0,0,0]),Sn=(t)=>(t??[]).map((e)=>e.get("id"));async function kt(t,e,n){let r=await An(),o=re(20);Et.push({rpId:t,id:o,user:e,name:n,secret:r.secret});let s=z(new Map([[1,2],[3,-7],[-1,1],[-2,r.point.slice(1,33)],[-3,r.point.slice(33)]]));return{id:o,point:r.point,auth:B(await Nn(t,Pn|no),new Uint8Array(16),[0,o.length],o,s)}}var so=()=>new Promise((t)=>{let e={state:"look",done:(n)=>{if(C.face!==e)return;C.face=null,E(),t(n)}};C.face=e,E(),_.after(1100,()=>{if(C.face!==e)return;e.state="ok",E(),_.after(420,()=>e.done(!0))})}),io=(t,e,n)=>new Promise((r)=>{C.sheet={kind:t,site:e,name:n,done:r},E()}),Un=async(t,e,n)=>{let r=await io(t,e,n);return C.sheet=null,E(),r&&await so()};async function ao(t){let e=oe(t.slice(2));if(t[1]===1){let i=e.get(2).get("id"),a=Sn(e.get(5)),l=e.get(3);if(Et.some((p)=>p.rpId===i&&a.some((u)=>ve(u,p.id))))return oo;if(!await Un("create",i,l.get("name")))return Bn;return z(new Map([[1,"none"],[2,(await kt(i,l.get("id"),l.get("name"))).auth],[3,new Map]]))}let n=e.get(1),r=Sn(e.get(3)),o=Et.findLast((i)=>i.rpId===n&&(!r.length||r.some((a)=>ve(a,i.id))));if(!o)return ro;if(!await Un("get",n,o.name))return Bn;let s=await Nn(n,Pn);return z(new Map([[1,new Map([["id",o.id],["type","public-key"]])],[2,s],[3,await Cn(o.secret,B(s,e.get(2)))],[4,new Map([["id",o.user]])]]))}var lo=new Map([[1,["FIDO_2_0"]],[3,new Uint8Array(16)],[4,new Map([["rk",!0],["uv",!0]])]]);async function co(t){if(C.found=null,C.app="home",!A.phoneBluetooth)return await new Promise((u)=>{C.sheet={kind:"off",done:u},E()}),C.sheet=null,E();let e=t.get(1),n=hn(t.get(0)),r=!1,o={kind:"busy",done:()=>{r=!0,C.sheet=null,E()}};C.sheet=o,E();let s=()=>C.sheet===o&&!r,{plain:i,broadcast:a}=await an(await ye(e,null,ge.EIDKey)),l=at.wait(await ot(e,i));if(await xe(380),!s())return;it.broadcast(a);let p=await Promise.race([l,xe(6000).then(()=>null)]);if(!p||!s()){if(C.sheet===o)C.sheet=null,E();return p?.close()}try{let u=await wn(p,(await ye(e,i,ge.Psk)).slice(0,32),n);p.send(await u.seal(z(new Map([[1,z(lo)]]))));let y=await p.receive();if(!y)throw Error("gone");let c=await u.open(y);if(await xe(260),!s())return p.close();C.sheet=null;let f=p.receive().then(()=>{if(C.sheet)C.sheet.done(!1);C.face?.done(!1)}),m=await ao(c);p.send(await u.seal(typeof m==="number"?Uint8Array.of(1,m):B([1,0],m))),_.did(typeof m==="number"?"no":"yes")}catch{}finally{if(C.sheet===o)C.sheet=null;E()}}function uo(t){let e=t.getContext("2d",{willReadFrequently:!0}),n=0,r=0,o=_.frame((s)=>{if(!t.isConnected)return o();if(!n)n=s;let i=(s-n)/1000,{width:a,height:l}=t,p=_.still?1:1-Math.exp(-i*1.6),u=_.still?0:1,y=matchMedia("(prefers-color-scheme: dark)").matches;e.setTransform(1,0,0,1,0,0),e.fillStyle="#1b1e26",e.fillRect(0,0,a,l),e.translate(a/2+Math.sin(i*1.1)*5*u-(1-p)*120,l*0.47+Math.cos(i*1.4)*5*u+(1-p)*110),e.rotate(0.085+Math.sin(i*0.8)*0.025*u+(1-p)*0.16);let c=0.6+p*0.32;if(e.scale(c,c),e.fillStyle="#20242e",e.fillRect(-520,-420,1040,840),e.fillStyle="#f3eee4",e.fillRect(-380,-370,620,740),A.dialog){if(e.fillStyle=y?"#1c1c1e":"#f6f6f4",e.shadowColor="#0007",e.shadowBlur=30,e.beginPath(),e.roundRect(-190,-265,380,540,12),e.fill(),e.shadowBlur=0,e.textAlign="center",e.fillStyle=y?"#a5a5a0":"#62625d",e.font="500 15px Inter, sans-serif",e.fillText(A.title,0,-222),e.fillStyle=y?"#f1f1ee":"#1d1d1b",e.font="600 21px Inter, sans-serif",e.fillText(A.site,0,-194),e.font="600 15px Inter, sans-serif",e.fillText(A.headline,0,188),A.qr){let{size:f,modules:m}=A.qr,w=290/(f+8);e.fillStyle="#fff",e.beginPath(),e.roundRect(-145,-145,290,290,12),e.fill(),e.fillStyle="#000";for(let v=0;v<m.length;v++)if(m[v]==="1")e.fillRect(-145+(v%f+4)*w,-145+(Math.floor(v/f)+4)*w,w+0.3,w+0.3)}}if(s-r>150&&i>0.7){r=s;let f=A.qr&&rn(e.getImageData(0,0,a,l)),m=null;if(f?.text.startsWith("FIDO:/"))try{let v=oe(dn(f.text.slice(6)));if(v.get(0).length===33&&v.get(1).length===16)m=v}catch{}let w=(v)=>v?Ke(v.get(1)):"";if(w(m)!==w(C.found))C.found=m,E()}})}var po=()=>new Date().toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"}),Mt=()=>{if(C.sheet||C.face)return;C.app="camera",C.found=null,E()};function In(){let{app:t,sheet:e,face:n,found:r}=C,o=r?.get(5)==="mc";return[d("div",{class:`glass ${t}`},d("div",{class:"status"},d("b",null,po()),d("span",null,L.bars(),L.battery())),d("div",{class:"island","aria-hidden":"true"}),t==="home"&&d("div",{class:"springboard",key:"home"},d("button",{class:`tile${A.phoneBluetooth?" on":""}`,"aria-pressed":String(A.phoneBluetooth),onclick:()=>{A.phoneBluetooth=!A.phoneBluetooth,E()}},d("i",null,L.bluetooth()),d("span",null,d("b",null,"Bluetooth"),d("span",null,A.phoneBluetooth?"On":"Off"))),d("div",{class:"apps"},d("button",{class:"app cam",onclick:Mt},d("i",null,L.camera()),d("span",null,"Camera")))),t==="camera"&&d("div",{class:"camera",key:"camera"},d("canvas",{width:320,height:540,ref:uo,role:"img","aria-label":"What the camera sees"}),d("div",{class:"aim","aria-hidden":"true"}),r&&d("button",{class:"found",onclick:()=>void co(r)},L.passkey(),d("span",null,o?"Save a passkey":"Sign in with a passkey"))),e&&d("div",{class:"veil",key:"sheet"},d("div",{class:`card ${e.kind}`,role:"dialog","aria-label":"Passkey"},d("button",{class:"x","aria-label":"Cancel",onclick:()=>e.done(!1)},L.close()),e.kind==="busy"?[d("div",{class:"spin","aria-hidden":"true"}),d("b",null,"Connecting…")]:e.kind==="off"?[d("i",{class:"badge"},L.bluetooth()),d("b",null,"Turn On Bluetooth"),d("p",null,"Bluetooth is needed to sign in on a nearby device."),d("button",{class:"go",onclick:()=>{A.phoneBluetooth=!0,e.done(!0)}},"Turn On")]:[d("i",{class:"badge"},L.passkey()),d("b",null,e.kind==="get"?"Sign In":"Create a passkey?"),d("p",null,e.kind==="get"?`Use your passkey for “${e.site}”?`:`A passkey for “${e.site}” will be saved on this iPhone.`),d("span",{class:"who"},d("em",null,e.name.slice(0,1).toUpperCase()),e.name),d("button",{class:"go",onclick:()=>e.done(!0)},"Continue")])),n&&d("div",{class:"veil see",key:"face"},d("div",{class:"hud",role:"status","aria-label":"Face ID"},L.face(n.state),d("span",null,"Face ID")),d("button",{class:"stop",onclick:()=>n.done(!1),disabled:n.state==="ok"||null},"Cancel")),d("button",{class:"homebar","aria-label":"Home Screen",onclick:()=>{if(e||n)return;C.app="home",C.found=null,E()}}))]}var Ar=fe(vr());class pe extends Error{constructor(t,e){super(e);this.name=t}}class X extends Error{code;constructor(t,e){super(e);this.code=t}}var qo=new Set(["com","org","net","io","dev","app","co.uk","org.uk","com.ng","ng","github.io","vercel.app","netlify.app"]);function Ko(t,e){let n;try{n=new URL(t)}catch{throw new pe("SecurityError","The request has no valid origin.")}if(n.origin!==t||!(n.protocol==="https:"||n.protocol==="http:"&&n.hostname==="localhost"))throw new pe("SecurityError","The request has no valid origin.");let r=n.hostname;if(e===void 0||e===r)return r;if(r.endsWith(`.${e}`)&&!qo.has(e))return e;throw new pe("SecurityError",`${r} may not use passkeys of ${e}.`)}var Oo={25:()=>new pe("InvalidStateError","This phone already has a passkey for the account."),38:()=>new pe("NotSupportedError","The phone supports none of the requested key types."),46:()=>new X("no-passkey","The phone has no passkey for this site."),39:()=>new X("declined","The request was declined on the phone."),45:()=>new X("declined","The request was declined on the phone."),48:()=>new X("declined","The request was declined on the phone."),47:()=>new X("timeout","The phone took too long to answer.")},xr=(t)=>t.map((e)=>new Map([["id",j.from(e.id)],["type","public-key"]]));function Cr(t,e){let n=!1,r=null,o=()=>{},s=(a)=>{if(!n)e(a)};return(async()=>{let a=t.publicKey,l=t.type==="create";if(!l&&t.type!=="get"||!t.origin||!a?.challenge||l&&!(a.rp&&a.user&&a.pubKeyCredParams))throw new pe("TypeError","The request is missing something.");let p=Ko(t.origin,l?a.rp.id:a.rpId),u=ne(JSON.stringify({type:l?"webauthn.create":"webauthn.get",challenge:a.challenge,origin:t.origin,crossOrigin:Boolean(t.topOrigin),...t.topOrigin&&{topOrigin:t.topOrigin}})),y=await ie(u);if(!A.computerBluetooth)throw new X("bluetooth-off","Bluetooth is off. Turn it on so your phone can be found.");let c=await st(),f=re(16),m=`FIDO:/${un(z(new Map([[0,fn(c.point)],[1,f],[2,vt.length],[3,Math.floor(Date.now()/1000)],[5,l?"mc":"ga"]])))}`,{size:w,data:v}=Ar.create(m,{errorCorrectionLevel:"L"}).modules;s({type:"qr",size:w,modules:[...v].map((x)=>x?"1":"0").join("")});let k=await ye(f,null,ge.EIDKey),I=await new Promise((x)=>{o=it.listen((U)=>void ln(k,U).then((W)=>{if(W)o(),x(W)}))});if(n)return;s({type:"status",state:"connecting"}),await xe(620);let[q,V]=bn();r=q,at.join(await ot(f,I),V);let T=()=>new X("connection","Lost the connection to the phone (Transport error: connection lost). Check its Bluetooth and internet."),M=await mn(q,(await ye(f,I,ge.Psk)).slice(0,32),c).catch(()=>{throw T()}),D=await q.receive();if(!D)throw T();oe(await M.open(D)),s({type:"status",state:"connected"});let K=(x)=>new Map(x.filter((U)=>U[1]!==void 0)),ee=l?K([[1,y],[2,K([["id",p],["name",a.rp.name??p]])],[3,K([["id",j.from(a.user.id)],["name",a.user.name],["displayName",a.user.displayName]])],[4,a.pubKeyCredParams.map((x)=>new Map([["alg",x.alg],["type","public-key"]]))],[5,a.excludeCredentials?.length?xr(a.excludeCredentials):void 0],[7,new Map([["rk",!0],["uv",!0]])]]):K([[1,p],[2,y],[3,a.allowCredentials?.length?xr(a.allowCredentials):void 0],[5,new Map([["uv",!0]])]]);q.send(await M.seal(B([1,l?1:2],z(ee))));let Z=await q.receive();if(!Z)throw T();let Q=await M.open(Z);if(Q[1])throw Oo[Q[1]]?.()??new X("phone-error",`The phone reported an error: ${Q[1]}.`);let h=oe(Q.slice(2)),b={type:"public-key",authenticatorAttachment:"cross-platform",clientExtensionResults:{}};if(l){let x=h.get(2),U=x[53]<<8|x[54],W=j.to(x.slice(55,55+U)),zt=oe(x.slice(55+U)),jr=B([48,89,48,19,6,7,42,134,72,206,61,2,1,6,8,42,134,72,206,61,3,1,7,3,66,0,4],zt.get(-2),zt.get(-3));s({type:"result",credential:{...b,id:W,rawId:W,response:{clientDataJSON:j.to(u),attestationObject:j.to(z(new Map([["fmt","none"],["attStmt",new Map],["authData",x]]))),authenticatorData:j.to(x),publicKey:j.to(jr),publicKeyAlgorithm:-7,transports:["hybrid","internal"]}}})}else{let x=j.to(h.get(1).get("id"));s({type:"result",credential:{...b,id:x,rawId:x,response:{clientDataJSON:j.to(u),authenticatorData:j.to(h.get(2)),signature:j.to(h.get(3)),userHandle:j.to(h.get(4).get("id"))}}})}})().catch((a)=>s(a instanceof pe?{type:"error",name:a.name,message:a.message}:a instanceof X?{type:"failed",code:a.code,message:a.message}:{type:"failed",code:"phone-error",message:`The phone's answer could not be used: ${a.message}.`})).finally(()=>{o(),r?.close()}),()=>{n=!0,o(),r?.close()}}var Er=`// Runs inside the page. Replaces navigator.credentials.get() and create() for
// passkey requests and hands them to bridge.js. Anything the extension cannot
// or should not handle goes to the browser's own implementation.
(() => {
  'use strict';
  if (!window.PublicKeyCredential || !window.CredentialsContainer) return;

  const REQUEST = 'passkey-qr:request';
  const RESPONSE = 'passkey-qr:response';

  const proto = CredentialsContainer.prototype;
  const nativeGet = proto.get;
  const nativeCreate = proto.create;
  const nativeCapabilities = PublicKeyCredential.getClientCapabilities;
  const nativePlatformCheck = PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable;

  // ------------------------------------------------------------- encoding

  const isBuffer = (value) =>
    ArrayBuffer.isView(value) || Object.prototype.toString.call(value) === '[object ArrayBuffer]';

  function toBase64url(source) {
    const bytes = ArrayBuffer.isView(source)
      ? new Uint8Array(source.buffer, source.byteOffset, source.byteLength)
      : new Uint8Array(source);
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '');
  }

  function fromBase64url(text) {
    const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(binary, (c) => c.charCodeAt(0)).buffer;
  }

  // ------------------------------------------------------------- options

  // These copy a site's options the way the browser reads them (Web IDL), with
  // binary values as base64url text. Members that are unknown, and unknown values
  // of known settings, are left out: a site may use them for other browsers.
  const object = (members) => (source) => {
    const copy = {};
    for (const [name, convert] of Object.entries(members)) {
      const value = source[name];
      if (value === undefined || value === null) continue;
      const converted = convert(value);
      if (converted !== undefined) copy[name] = converted;
    }
    return copy;
  };
  const list = (convert) => (values) => [...values].map((value) => convert(value));
  const record = (convert) => (values) =>
    Object.fromEntries(Object.entries(values).map(([key, value]) => [key, convert(value)]));
  const oneOf = (...known) => (value) => (known.includes(\`\${value}\`) ? \`\${value}\` : undefined);
  const text = (value) => \`\${value}\`;
  const integer = (value) => value | 0;
  const buffer = (value) => {
    if (!isBuffer(value)) throw new TypeError('Expected an ArrayBuffer or a view of one.');
    return toBase64url(value);
  };

  const userId = (value) => {
    if (value.byteLength > 64) throw new TypeError('The user id is longer than 64 bytes.');
    return buffer(value);
  };

  const descriptors = list(object({ type: text, id: buffer, transports: list(text) }));
  const usable = ({ type }) => type === undefined || type === 'public-key';
  const verification = oneOf('required', 'preferred', 'discouraged');
  const prfValues = object({ first: buffer, second: buffer });

  // Time limits are left out, because many are too short for reaching for a phone.
  // The helper has its own.
  const readOptions = {
    get: object({
      challenge: buffer,
      rpId: text,
      allowCredentials(values) {
        const all = descriptors(values);
        const known = all.filter(usable);
        // An empty list would mean "any passkey".
        if (all.length && !known.length) throw new DOMException('No usable credentials.', 'NotAllowedError');
        return known;
      },
      userVerification: verification,
      extensions: object({
        appid: text,
        getCredBlob: Boolean,
        largeBlob: object({ read: Boolean, write: buffer }),
        prf: object({ eval: prfValues, evalByCredential: record(prfValues) }),
      }),
    }),

    create: object({
      challenge: buffer,
      rp: object({ id: text, name: text }),
      user: object({ id: userId, name: text, displayName: text }),
      pubKeyCredParams(values) {
        const all = list(object({ type: text, alg: integer }))(values);
        if (!all.length) return [-7, -257].map((alg) => ({ type: 'public-key', alg }));
        const known = all.filter(usable);
        if (!known.length) throw new DOMException('No usable key types.', 'NotSupportedError');
        return known;
      },
      excludeCredentials: (values) => descriptors(values).filter(usable),
      authenticatorSelection: object({
        authenticatorAttachment: oneOf('platform', 'cross-platform'),
        residentKey: oneOf('required', 'preferred', 'discouraged'),
        requireResidentKey: Boolean,
        userVerification: verification,
      }),
      attestation: oneOf('none', 'indirect', 'direct', 'enterprise'),
      attestationFormats: list(text),
      extensions: object({
        appidExclude: text,
        credBlob: buffer,
        credProps: Boolean,
        hmacCreateSecret: Boolean,
        largeBlob: object({ support: text }),
        minPinLength: Boolean,
        prf: object({ eval: prfValues }),
      }),
    }),
  };

  // ------------------------------------------------------------- response

  // Writable, because some sites (GitHub) replace toJSON() on the result.
  function define(target, values) {
    for (const [name, value] of Object.entries(values)) {
      Object.defineProperty(target, name, {
        value, enumerable: typeof value !== 'function', configurable: true, writable: true,
      });
    }
    return target;
  }

  const bufferOrNull = (text) => (text === undefined ? null : fromBase64url(text));

  function extensionResults(json) {
    const results = structuredClone(json);
    const values = results.prf?.results;
    if (values) {
      values.first = fromBase64url(values.first);
      if (values.second !== undefined) values.second = fromBase64url(values.second);
    }
    if (results.largeBlob?.blob !== undefined) {
      results.largeBlob.blob = fromBase64url(results.largeBlob.blob);
    }
    return results;
  }

  // Builds the object a page expects from the helper's JSON.
  function toCredential(json) {
    const r = json.response;
    const common = { clientDataJSON: fromBase64url(r.clientDataJSON) };
    const response = r.attestationObject !== undefined
      ? define(Object.create(AuthenticatorAttestationResponse.prototype), {
          ...common,
          attestationObject: fromBase64url(r.attestationObject),
          getAuthenticatorData: () => fromBase64url(r.authenticatorData),
          getPublicKey: () => bufferOrNull(r.publicKey),
          getPublicKeyAlgorithm: () => r.publicKeyAlgorithm,
          getTransports: () => [...r.transports],
        })
      : define(Object.create(AuthenticatorAssertionResponse.prototype), {
          ...common,
          authenticatorData: fromBase64url(r.authenticatorData),
          signature: fromBase64url(r.signature),
          userHandle: bufferOrNull(r.userHandle),
        });
    return define(Object.create(PublicKeyCredential.prototype), {
      id: json.id,
      type: json.type,
      rawId: fromBase64url(json.rawId),
      response,
      authenticatorAttachment: json.authenticatorAttachment ?? null,
      getClientExtensionResults: () => extensionResults(json.clientExtensionResults),
      toJSON: () => structuredClone(json),
    });
  }

  function toError({ name, message }) {
    return name === 'TypeError' ? new TypeError(message) : new DOMException(message, name);
  }

  // -------------------------------------------------------------- request

  const post = (message) =>
    window.dispatchEvent(new CustomEvent(REQUEST, { detail: JSON.stringify(message) }));

  function requestFromPhone(type, options, useNative) {
    const { signal } = options;
    if (signal?.aborted) return Promise.reject(signal.reason);

    let publicKey;
    try {
      publicKey = readOptions[type](options.publicKey);
    } catch (error) {
      return Promise.reject(error);
    }

    const id = crypto.randomUUID();
    return new Promise((resolve, reject) => {
      let accepted = false;

      const finish = () => {
        window.removeEventListener(RESPONSE, onResponse);
        signal?.removeEventListener('abort', onAbort);
      };
      const onAbort = () => {
        finish();
        post({ id, type: 'cancel' });
        reject(signal.reason);
      };
      const onResponse = (event) => {
        const message = JSON.parse(event.detail);
        if (message.id !== id) return;
        if (message.type === 'accepted') {
          accepted = true;
          return;
        }
        finish();
        if (message.type === 'result') resolve(toCredential(message.credential));
        else if (message.type === 'error') reject(toError(message));
        else regainFocus().then(useNative).then(resolve, reject);
      };

      window.addEventListener(RESPONSE, onResponse);
      signal?.addEventListener('abort', onAbort);
      post({ id, type, publicKey });

      // Events are delivered synchronously, so by now bridge.js has answered,
      // unless the extension was removed while this page stayed open.
      if (!accepted) {
        finish();
        useNative().then(resolve, reject);
      }
    });
  }

  // The browser refuses requests from a window without focus, which this one
  // may still lack if the dialog has only just closed.
  async function regainFocus() {
    const focused = () => {
      try {
        return window.top.document.hasFocus();
      } catch {
        return document.hasFocus(); // inside a page of another site
      }
    };
    for (let waited = 0; waited < 3000 && !focused(); waited += 50) {
      await new Promise((resolve) => { setTimeout(resolve, 50); });
    }
  }

  // Whether the site only accepts security keys, which the browser handles.
  function needsSecurityKey({ hints, allowCredentials }) {
    try {
      if (hints?.length) return [...hints].every((hint) => hint === 'security-key');
      const has = (transports, ...wanted) => wanted.some((name) => [...transports ?? []].includes(name));
      return Boolean(allowCredentials?.length) && [...allowCredentials].every(({ transports }) =>
        has(transports, 'usb', 'nfc', 'ble', 'smart-card') && !has(transports, 'hybrid', 'internal', 'cable'));
    } catch {
      return false; // malformed, which is reported when the options are read
    }
  }

  // Other kinds of "mediation" must not open a window. "conditional" requests, for
  // example, wait in the background to suggest passkeys in form fields.
  const wanted = (options) =>
    Boolean(options?.publicKey)
    && ['optional', 'required'].includes(options.mediation ?? 'optional')
    && !needsSecurityKey(options.publicKey);

  function wrap(type, native) {
    // Method syntax keeps the function non-constructible, like the original.
    const wrapped = {
      [type](options) {
        const useNative = () => native.apply(this, arguments);
        return wanted(options) ? requestFromPhone(type, options, useNative) : useNative();
      },
    }[type];
    Object.defineProperty(proto, type, {
      value: wrapped, enumerable: true, configurable: true, writable: true,
    });
  }
  wrap('get', nativeGet);
  wrap('create', nativeCreate);

  // ------------------------------------------------------------ detection

  // Whether the helper is installed. Asked once per page.
  let phone;
  const phoneAvailable = () => phone ??= new Promise((resolve) => {
    const id = crypto.randomUUID();
    let accepted = false;
    const onResponse = (event) => {
      const message = JSON.parse(event.detail);
      if (message.id !== id) return;
      if (message.type === 'accepted') {
        accepted = true;
        return;
      }
      window.removeEventListener(RESPONSE, onResponse);
      resolve(message.value);
    };
    window.addEventListener(RESPONSE, onResponse);
    post({ id, type: 'available' });
    if (!accepted) resolve(false);
  });

  // Many sites hide passkeys without a built-in authenticator, even though a phone
  // would do. So the phone counts as one.
  PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable =
    async function isUserVerifyingPlatformAuthenticatorAvailable() {
      return await phoneAvailable() || nativePlatformCheck.call(PublicKeyCredential);
    };

  if (typeof nativeCapabilities === 'function') {
    PublicKeyCredential.getClientCapabilities = async function getClientCapabilities() {
      const capabilities = await nativeCapabilities.call(PublicKeyCredential);
      if (!await phoneAvailable()) return capabilities;
      return {
        ...capabilities,
        hybridTransport: true,
        passkeyPlatformAuthenticator: true,
        userVerifyingPlatformAuthenticator: true,
      };
    };
  }
})();
`;var kr=`// Runs next to the page, out of its reach. Passes messages between page.js and
// background.js, and vouches for facts that the page could lie about.
'use strict';

const REQUEST = 'passkey-qr:request';
const RESPONSE = 'passkey-qr:response';

const ports = new Map();

function respond(message) {
  window.dispatchEvent(new CustomEvent(RESPONSE, { detail: JSON.stringify(message) }));
}

function sharesOriginWithAncestors() {
  try {
    for (let w = window; w !== w.parent; w = w.parent) {
      if (w.parent.location.origin !== window.location.origin) return false;
    }
    return true;
  } catch {
    return false; // reading another origin's location throws
  }
}

window.addEventListener(REQUEST, (event) => {
  let message;
  try {
    message = JSON.parse(event.detail);
  } catch {
    return;
  }
  const { id, type, publicKey } = message;

  if (type === 'cancel') {
    ports.get(id)?.disconnect();
    ports.delete(id);
    return;
  }
  if (typeof id !== 'string') return;
  if (type === 'available') {
    respond({ id, type: 'accepted' });
    browser.runtime.sendMessage('available')
      .catch(() => false) // the extension was updated or removed
      .then((value) => respond({ id, type: 'available', value }));
    return;
  }
  if ((type !== 'get' && type !== 'create') || ports.has(id)) return;
  if (document.visibilityState !== 'visible') return;
  // Part of another site's page, like a sign-in box. The user must have clicked or
  // typed in it, so that an ad cannot open the window by itself.
  const embedded = !sharesOriginWithAncestors();
  if (embedded && !navigator.userActivation.hasBeenActive) return;

  let port;
  try {
    port = browser.runtime.connect({ name: 'request' });
  } catch {
    return; // the extension was updated or removed
  }
  ports.set(id, port);
  port.onMessage.addListener((answer) => {
    ports.delete(id);
    port.disconnect();
    respond({ ...answer, id });
  });
  port.onDisconnect.addListener(() => {
    if (ports.delete(id)) respond({ id, type: 'native' });
  });
  respond({ id, type: 'accepted' });
  port.postMessage({ type, publicKey, embedded });
});

// background.js asks the page at the top for the address that embeds a frame.
browser.runtime.onMessage.addListener((message) =>
  (message === 'origin' && window === window.top ? Promise.resolve(window.origin) : undefined));
`;var Mr=`// Owns the passkey request in progress: starts the native helper, shows the
// dialog, and returns the outcome to the page that asked.
'use strict';

const HELPER = 'passkey_qr';

let current = null;

class Request {
  constructor(port, type, publicKey, topOrigin) {
    this.port = port;
    this.message = { type, origin: port.sender.origin, topOrigin, publicKey };
    this.helper = null;
    this.windowId = null;
    this.dialog = null;
    this.done = false;
    this.view = {
      type,
      host: new URL(port.sender.origin).host,
      embedder: topOrigin && new URL(topOrigin).host,
      account: type === 'create' ? publicKey?.user?.name : undefined,
      state: 'starting',
    };
    port.onDisconnect.addListener(() => this.finish()); // aborted, or the page went away
  }

  start() {
    this.stopHelper();
    this.show({ state: 'starting', qr: undefined, message: undefined });

    const helper = browser.runtime.connectNative(HELPER);
    this.helper = helper;
    let answered = false;
    helper.onMessage.addListener((message) => {
      if (this.helper !== helper) return;
      answered = true;
      this.onHelperMessage(message);
    });
    helper.onDisconnect.addListener(() => {
      if (this.helper !== helper) return;
      this.helper = null;
      if (this.done) return;
      if (answered) {
        this.fail('The passkey helper stopped unexpectedly.');
      } else {
        // Not installed: behave as if the extension were not there.
        console.warn('Passkey QR helper is unavailable:', helper.error?.message);
        this.finish({ type: 'native' });
      }
    });
    helper.postMessage(this.message);
  }

  onHelperMessage(message) {
    switch (message.type) {
      case 'qr':
        this.show({ state: 'scan', qr: { size: message.size, modules: message.modules } });
        this.openDialog();
        break;
      case 'status':
        this.show({ state: message.state, qr: undefined });
        break;
      case 'result':
        this.finish({ type: 'result', credential: message.credential });
        break;
      case 'error':
        this.finish({ type: 'error', name: message.name, message: message.message });
        break;
      case 'failed':
        this.fail(message.message);
        this.openDialog();
        break;
    }
  }

  fail(message) {
    this.stopHelper();
    this.show({ state: 'failed', message, qr: undefined });
  }

  show(change) {
    Object.assign(this.view, change);
    this.dialog?.postMessage(this.view);
  }

  async openDialog() {
    if (this.windowId !== null) return;
    this.windowId = browser.windows.WINDOW_ID_NONE; // being opened
    const { id } = await browser.windows.create({
      url: 'dialog.html', type: 'popup', width: 400, height: 680,
    });
    this.windowId = id;
    if (this.done) this.closeDialog();
  }

  closeDialog() {
    if (this.windowId === null || this.windowId === browser.windows.WINDOW_ID_NONE) return;
    browser.windows.remove(this.windowId).catch(() => {}); // already closed
    this.windowId = null;
  }

  attachDialog(port) {
    this.dialog = port;
    port.onMessage.addListener(({ action }) => {
      if (action === 'retry') this.start();
      else if (action === 'native') this.finish({ type: 'native' });
      else if (action === 'cancel') this.cancel();
    });
    port.onDisconnect.addListener(() => {
      this.dialog = null;
      this.cancel(); // the window was closed
    });
    port.postMessage(this.view);
  }

  cancel() {
    this.finish({
      type: 'error', name: 'NotAllowedError', message: 'The passkey request was cancelled.',
    });
  }

  stopHelper() {
    const { helper } = this;
    this.helper = null;
    helper?.disconnect();
  }

  // Ends the request. Without an answer, the page is already gone.
  finish(answer) {
    if (this.done) return;
    this.done = true;
    if (current === this) current = null;
    this.stopHelper();
    this.closeDialog();
    if (answer?.type === 'native' && this.port.sender.tab) {
      browser.windows.update(this.port.sender.tab.windowId, { focused: true });
    }
    if (answer) this.port.postMessage(answer);
  }
}

// Panels and Zen's start page are not tabs, so fall back to the document.
const requester = ({ tab, documentId }) => tab?.id ?? documentId;

function onRequest(port) {
  let gone = false;
  port.onDisconnect.addListener(() => { gone = true; });

  port.onMessage.addListener(async ({ type, publicKey, embedded }) => {
    // Set by the browser. Sandboxed pages have the origin "null".
    if (!/^(https:\\/\\/|http:\\/\\/localhost(:|$))/.test(port.sender.origin ?? '')) {
      port.postMessage({ type: 'native' });
      return;
    }
    let topOrigin;
    if (embedded) {
      topOrigin = await browser.tabs.sendMessage(port.sender.tab?.id, 'origin', { frameId: 0 })
        .catch(() => undefined);
      if (gone) return;
      if (!topOrigin) {
        port.postMessage({ type: 'native' });
        return;
      }
    }
    const replaces = current && requester(current.port.sender) === requester(port.sender)
      && !(embedded && current.port.sender.frameId !== port.sender.frameId);
    if (current && !replaces) {
      port.postMessage({
        type: 'error', name: 'NotAllowedError', message: 'Another passkey request is in progress.',
      });
      return;
    }
    current?.cancel(); // a newer request from the same place wins
    current = new Request(port, type, publicKey, topOrigin);
    current.start();
  });
}

// Whether the helper is installed and the computer has Bluetooth.
let available = false;
browser.runtime.onMessage.addListener(async (message) => {
  if (message !== 'available') return undefined;
  if (!available) {
    const answer = await browser.runtime.sendNativeMessage(HELPER, { type: 'ping' }).catch(() => null);
    available = answer?.type === 'pong' && answer.bluetooth !== 'missing';
  }
  return available;
});

browser.runtime.onConnect.addListener((port) => {
  if (port.name === 'request') {
    onRequest(port);
  } else if (port.name === 'dialog') {
    const isDialog = port.sender.url === browser.runtime.getURL('dialog.html');
    if (isDialog && current && !current.dialog) current.attachDialog(port);
    else port.disconnect();
  }
});
`;var Br=`'use strict';

const QUIET_ZONE = 4; // modules of white around the code, as the QR standard asks

const STATUS = {
  starting: ['Preparing a code…', ''],
  scan: ['Scan with your phone’s camera', 'Keep the phone nearby, with Bluetooth and internet on.'],
  connecting: ['Phone found, connecting…', ''],
  connected: ['Continue on your phone', 'Confirm with your fingerprint, face or PIN.'],
  failed: ['That didn’t work', ''],
};

const $ = (id) => document.getElementById(id);

function drawQr({ size, modules }) {
  let path = '';
  for (let i = 0; i < modules.length; i++) {
    if (modules[i] === '1') path += \`M\${i % size} \${Math.floor(i / size)}h1v1h-1z\`;
  }
  const full = size + 2 * QUIET_ZONE;
  $('qr').setAttribute('viewBox', \`\${-QUIET_ZONE} \${-QUIET_ZONE} \${full} \${full}\`);
  $('qr').firstElementChild.setAttribute('d', path);
}

const port = browser.runtime.connect({ name: 'dialog' });

port.onMessage.addListener((view) => {
  const creating = view.type === 'create';
  document.title = \`Passkey for \${view.host}\`;
  $('title').textContent = creating ? 'Save a passkey on your phone for' : 'Sign in with your phone to';
  $('site').textContent = view.host;
  $('embedder').hidden = !view.embedder;
  $('embedder').textContent = \`embedded in \${view.embedder}\`;
  $('account').hidden = !view.account;
  $('account').textContent = view.account ?? '';

  document.body.dataset.state = view.state;
  if (view.qr) drawQr(view.qr);
  const [headline, detail] = STATUS[view.state];
  $('headline').textContent = headline;
  $('detail').textContent = view.message ?? detail;
});

port.onDisconnect.addListener(() => window.close());

for (const action of ['retry', 'cancel', 'native']) {
  $(action).addEventListener('click', () => port.postMessage({ action }));
}
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') port.postMessage({ action: 'cancel' });
});
`;var Sr=`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width">
  <title>Passkey</title>
  <link rel="stylesheet" href="dialog.css">
  <script src="dialog.js" defer></script>
</head>
<body data-state="starting">
  <header>
    <h1 id="title"></h1>
    <p id="site"></p>
    <p id="embedder" hidden></p>
    <p id="account" hidden></p>
  </header>

  <main>
    <svg id="qr" role="img" aria-label="QR code to scan with your phone" shape-rendering="crispEdges"><path></path></svg>
    <div id="progress" aria-hidden="true"></div>
    <div id="status" role="status">
      <p id="headline"></p>
      <p id="detail"></p>
    </div>
  </main>

  <footer>
    <button id="retry" class="primary">Try again</button>
    <button id="cancel">Cancel</button>
    <button id="native" class="link">Use a security key instead</button>
  </footer>
</body>
</html>
`;var Ur=`:root {
  color-scheme: light dark;
  --bg: #f6f6f4;
  --text: #1d1d1b;
  --muted: #62625d;
  --line: #d9d9d3;
  --accent: #2b5fd0;
  --on-accent: #ffffff;
}
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #1c1c1e;
    --text: #f1f1ee;
    --muted: #a5a5a0;
    --line: #3b3b3e;
    --accent: #8fb0ff;
    --on-accent: #10182b;
  }
}

* { box-sizing: border-box; margin: 0; }
[hidden] { display: none !important; }

/* Tiling window managers may stretch the window: keep the dialog compact. */
html { min-height: 100vh; display: flex; background: var(--bg); }

body {
  width: 100%;
  max-width: 420px;
  min-height: min(100vh, 640px);
  margin: auto;
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 24px;
  color: var(--text);
  font: 15px/1.45 system-ui, sans-serif;
  text-align: center;
}

h1 { font-size: 15px; font-weight: 500; color: var(--muted); }
#site { font-size: 21px; font-weight: 650; line-height: 1.25; overflow-wrap: anywhere; }
#account, #embedder { color: var(--muted); overflow-wrap: anywhere; }

main {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
}

/* Always dark on white: many phones cannot read an inverted code. */
#qr {
  display: none;
  width: min(100%, 300px, max(180px, 100vh - 330px)); /* leave room for the buttons */
  aspect-ratio: 1;
  background: #fff;
  border-radius: 12px;
}
#qr path { fill: #000; }
[data-state="scan"] #qr { display: block; }

#progress {
  display: none;
  width: 36px;
  height: 36px;
  border: 3px solid var(--line);
  border-top-color: var(--accent);
  border-radius: 50%;
  animation: spin 0.9s linear infinite;
}
:is([data-state="starting"], [data-state="connecting"], [data-state="connected"]) #progress { display: block; }
@keyframes spin { to { transform: rotate(1turn); } }
@media (prefers-reduced-motion: reduce) { #progress { animation-duration: 6s; } }

#headline { font-weight: 600; }
#detail { color: var(--muted); max-width: 32ch; margin-inline: auto; }

footer { display: flex; flex-wrap: wrap; gap: 8px; }
button {
  flex: 1;
  min-height: 40px;
  padding: 0 16px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
button:hover { border-color: var(--muted); }
button:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
button.primary { background: var(--accent); border-color: var(--accent); color: var(--on-accent); font-weight: 600; }
button.link { flex-basis: 100%; border-color: transparent; color: var(--accent); }
button.link:hover { text-decoration: underline; }
#retry { display: none; }
[data-state="failed"] #retry { display: block; }
`;var Ve=()=>{let t=new Set;return{addListener:(e)=>{t.add(e)},fire:(...e)=>[...t].map((n)=>n(...e))}},zo=(t)=>t===void 0?void 0:JSON.parse(JSON.stringify(t));function Kt(t,e){let n=(s)=>({name:t,onMessage:Ve(),onDisconnect:Ve(),shut:!1,...s}),r=n({}),o=n({sender:e});for(let[s,i]of[[r,o],[o,r]])s.postMessage=(a)=>{if(s.shut)throw Error("Attempt to postMessage on disconnected port");let l=zo(a);queueMicrotask(()=>{if(!i.shut||i.last)i.onMessage.fire(l)})},s.disconnect=()=>{if(s.shut)return;s.shut=i.shut=!0,i.last=!0,queueMicrotask(()=>{i.last=!1,i.onDisconnect.fire(i)})};return[r,o]}var dt=(t,e)=>Function(...Object.keys(e),t)(...Object.values(e)),Ot=Ve(),Nr=Ve(),Jo=0,Pr=()=>{},Ir={runtime:{onConnect:Ot,onMessage:Nr,getURL:(t)=>`moz-extension://passkey-qr/${t}`,connectNative(){let[t,e]=Kt("native",null),n=()=>{};return e.onMessage.addListener((r)=>{n=Cr(r,(o)=>{if(!e.shut)e.postMessage(o)})}),e.onDisconnect.addListener(()=>n()),t},sendNativeMessage:async()=>({type:"pong",version:"1.1.0",bluetooth:A.computerBluetooth?"on":"off"})},windows:{WINDOW_ID_NONE:-1,async create(){return Pr=Go(),{id:++Jo}},async remove(){Pr()},async update(){}},tabs:{sendMessage:async()=>{return}}},_t=null;function Go(){let t=document.getElementById("dialog"),e=_t=t.shadowRoot??t.attachShadow({mode:"open"}),n=/<body[^>]*>([\s\S]*)<\/body>/.exec(Sr)[1];e.innerHTML=`<style>${String(Ur).replaceAll(":root",":host").replace(/^html \{/m,".html {").replace(/^body \{/m,".body {").replaceAll("100vh","var(--tall)")} .html { height: 100%; overflow-y: auto; scrollbar-width: none; } button:active { opacity: .8; }</style><div class="html"><div class="body" data-state="starting">${n}</div></div>`;let r=e.querySelector(".body"),[o,s]=Kt("dialog",{url:Ir.runtime.getURL("dialog.html")}),i=!0,a=(p)=>{if(!i||p.key!=="Escape")return;p.preventDefault(),o.shut||o.postMessage({action:"cancel"})},l=()=>{if(!i)return;i=!1,A.dialog=!1,A.qr=null,document.removeEventListener("keydown",a),o.disconnect(),E()};return dt(String(Br),{browser:{runtime:{connect:()=>o}},window:{close:l},document:{body:r,set title(p){},getElementById:(p)=>e.getElementById(p),addEventListener(){}}}),o.onMessage.addListener((p)=>{A.qr=p.state==="scan"?p.qr:null,A.title=e.getElementById("title").textContent,A.site=p.host,A.headline=e.getElementById("headline").textContent,E()}),document.addEventListener("keydown",a),A.dialog=!0,Ot.fire(s),E(),l}dt(String(Mr),{browser:Ir});class ut{static async isUserVerifyingPlatformAuthenticatorAvailable(){return!1}}class Tr{}class Dr{}function Rr(t,e){class n{get(i){return e("get")}create(i){return e("create")}}let r=Object.assign(new EventTarget,{PublicKeyCredential:ut,CredentialsContainer:n,origin:t,location:{origin:t}});r.parent=r.top=r,r.document={hasFocus:()=>!0};let o={origin:t,url:`${t}/`,frameId:0,tab:{id:t,windowId:1},documentId:t},s={runtime:{connect:({name:i})=>{let[a,l]=Kt(i,o);return Ot.fire(l),a},sendMessage:async(i)=>(await Promise.all(Nr.fire(i))).find((a)=>a!==void 0),onMessage:Ve()}};return dt(String(kr),{browser:s,window:r,document:{visibilityState:"visible"},navigator:{userActivation:{hasBeenActive:!0}}}),dt(String(Er),{window:r,document:r.document,CredentialsContainer:n,PublicKeyCredential:ut,AuthenticatorAttestationResponse:Tr,AuthenticatorAssertionResponse:Dr,setTimeout:(i,a)=>_.after(a,i)}),{credentials:new n,PublicKeyCredential:ut}}var jt=(t,e,n,r)=>{let o={host:t,name:e,rpId:n,user:{id:re(16),name:r},keys:[],signedIn:!1,busy:!1,said:"",bad:!1,key:null,page:null};return o.page=Rr(`https://${t}`,()=>new Promise((s,i)=>{o.key=()=>{o.key=null,E(),i(new DOMException("The operation was aborted.","NotAllowedError"))},E()})),o},De=[jt("lantern.example","Lantern","lantern.example","ada"),jt("fernhill.example","Fernhill","fernhill.example","ada.grows"),jt("lantern-signin.example","Lantern","lantern.example","ada")],$e={at:0};async function qr(){let t=De[0],e=await kt(t.rpId,t.user.id,t.user.name);t.keys.push({id:j.to(e.id),point:e.point})}var Kr=async(t,e,n,r,o)=>{let s=JSON.parse(new TextDecoder().decode(r));if(s.type!==e||s.challenge!==j.to(n)||s.origin!==`https://${t.host}`||!ve(o.slice(0,32),await ie(ne(t.rpId)))||!(o[32]&4))throw Error("That answer isn’t for this page.")};async function Or(t,e){if(t.busy)return;t.busy=!0,t.said="",t.bad=!1,E();try{t.said=await e()}catch(n){if(t.bad=!0,t.said=n.name==="NotAllowedError"?"Cancelled.":n.name==="Error"?n.message:`${n.name}: ${n.message}`,n.name==="SecurityError")_.did("no")}t.busy=!1,E()}var Ft=(t)=>Or(t,async()=>{let e=re(32),{response:n,id:r}=await t.page.credentials.get({publicKey:{challenge:e,rpId:t.rpId,userVerification:"required"}}),o=new Uint8Array(n.clientDataJSON),s=new Uint8Array(n.authenticatorData),i=t.keys.find((a)=>a.id===r);if(await Kr(t,"webauthn.get",e,o,s),!i||!await En(i.point,new Uint8Array(n.signature),B(s,await ie(o))))throw Error("This passkey isn’t known here.");return t.signedIn=!0,""}),Lr=(t)=>Or(t,async()=>{let e=re(32),{response:n,id:r}=await t.page.credentials.create({publicKey:{challenge:e,rp:{id:t.rpId,name:t.name},user:{...t.user,displayName:t.user.name},pubKeyCredParams:[{type:"public-key",alg:-7}],excludeCredentials:t.keys.map((s)=>({type:"public-key",id:j.from(s.id)})),authenticatorSelection:{residentKey:"required",userVerification:"required"}}}),o=oe(new Uint8Array(n.attestationObject)).get("authData");return await Kr(t,"webauthn.create",e,new Uint8Array(n.clientDataJSON),o),t.keys.push({id:r,point:new Uint8Array(n.getPublicKey()).slice(26)}),t.signedIn=!0,"Passkey saved"}),Ht=(t,e,n="")=>d("svg",{viewBox:t,class:n,"aria-hidden":"true",html:e}),Vt=(t)=>t.name==="Fernhill"?Ht("0 0 32 32",'<rect width="32" height="32" rx="9" fill="#2f6b4a"/><path d="M16 26V10M16 14c-4.500.5-7-1.500-7.500-5.500C13 8 15.500 10 16 14Zm0 6c4.500.5 7-1.500 7.500-5.500-4.500-.5-7 1.500-7.500 5.500Z" fill="#d9efc8" stroke="#d9efc8" stroke-width="1.800" stroke-linejoin="round" stroke-linecap="round"/>',"logo"):Ht("0 0 32 32",'<rect width="32" height="32" rx="9" fill="#26324d"/><path d="M12.500 8.500h7M16 5.500v3M11 25h10" stroke="#f2b84b" stroke-width="2" stroke-linecap="round"/><path d="M11.500 11.500h9l1.500 10.500H10Z" fill="#f2b84b"/><path d="M16 13.800c2 2 2.300 3.300 2.300 4.300a2.300 2.300 0 0 1-4.600 0c0-1 .3-2.300 2.300-4.300Z" fill="#fff6dd"/>',"logo"),Qo=["#b5533c,The Salt Road","#2f5d73,Nine Bays","#c9973f,Small Hours","#5d4a7a,Paper Birds","#3f6b52,Under Elm","#8c3b55,Letters Home"].map((t)=>t.split(",")),Wo=["Beans","Kale","Beetroot","Squash","Chard","Peas"],Zo=(t)=>[d("h2",null,t.name==="Fernhill"?"Plot 14":"Keep reading"),t.name==="Fernhill"?d("div",{class:"beds"},...Wo.map((e,n)=>d("div",null,Ht("0 0 80 50",Array.from({length:10},(r,o)=>{let s=8+o%5*16,i=16+Math.floor(o/5)*20;return`<path d="M${s} ${i+5}c-5-1-6-5-5-8 4 0 6 4 5 8Zm0 0c5-1 6-5 5-8-4 0-6 4-5 8Z" fill="${["#7fb069","#5b8f5b","#a14f6b","#d9a441","#6fa86f","#8cc27a"][n]}"/>`}).join("")),d("span",null,e)))):d("div",{class:"shelf"},...Qo.map(([e,n])=>d("div",{class:"book",style:`--c:${e}`},d("b",null,n))))];function _r(){let t=De[$e.at];return d("div",{class:`site ${t.name.toLowerCase()}`,key:t.host},d("header",null,Vt(t),d("b",null,t.name),t.signedIn&&d("span",{class:"me"},d("span",null,t.user.name),d("button",{onclick:()=>{t.signedIn=!1,t.said="",E()}},"Sign out"))),t.signedIn?d("div",{class:"in"},...Zo(t),d("div",{class:"more"},d("button",{onclick:()=>Lr(t),disabled:t.busy||null},L.passkey(),"Add a passkey"),t.said&&d("p",{role:"status",class:t.bad?"bad":null},t.said))):d("div",{class:"door"},d("h2",null,t.name==="Fernhill"?"Your plot is waiting":"Welcome back"),d("button",{class:"main",onclick:()=>Ft(t),disabled:t.busy||null},L.passkey(),"Sign in with a passkey"),d("button",{onclick:()=>Lr(t),disabled:t.busy||null},"Create a passkey"),d("p",{role:"status",class:t.bad?"bad":null},t.said)),t.key&&d("div",{class:"native",role:"dialog","aria-label":"Security key"},L.key(),d("p",null,"Touch your security key to continue with ",d("b",null,t.host),"."),d("button",{onclick:()=>t.key?.()},"Cancel")))}var ze=(t)=>document.getElementById(t),Yo=()=>new Date().toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"});function $t(){let t=De[$e.at];Je(ze("bar"),d("b",null,Yo()),d("button",{class:A.computerBluetooth?"on":null,"aria-label":"Computer’s Bluetooth","aria-pressed":String(A.computerBluetooth),onclick:()=>{A.computerBluetooth=!A.computerBluetooth,E()}},L.bluetooth())),Je(ze("zen"),d("nav",{"aria-label":"Tabs"},d("div",{class:"tools","aria-hidden":"true"},L.back(),L.reload()),d("div",{class:"url"},L.lock(),d("span",null,t.host)),...De.map((e,n)=>d("button",{class:"tab","aria-current":n===$e.at?"page":null,"aria-label":e.host,onclick:()=>{$e.at=n,E()}},Vt(e),d("span",null,e.name,d("small",null,e.host))))),d("div",{class:"view"},_r())),ze("dialog").hidden=!A.dialog,Je(ze("phone"),...In())}Mn($t);_.every(1e4,$t);ze("dialog").addEventListener("click",(t)=>{if(t.composedPath()[0].closest?.("#qr")&&_t)Mt()});$t();qr().then(()=>{Ft(De[0]),_.after(350,()=>_.ready())});})();
