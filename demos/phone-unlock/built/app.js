var process=globalThis.process||{env:{},stdin:{isTTY:true},stdout:{isTTY:true},platform:"linux"};
(()=>{var Ro=Object.create;var{getPrototypeOf:Po,defineProperty:qt,getOwnPropertyNames:Bo}=Object;var Ft=Object.prototype.hasOwnProperty;function Io(t){return this[t]}var Uo,Lo,Z=(t,e,n)=>{var o=t!=null&&typeof t==="object";if(o){var r=e?Uo??=new WeakMap:Lo??=new WeakMap,s=r.get(t);if(s)return s}n=t!=null?Ro(Po(t)):{};let i=e||!t||!t.__esModule||!Ft.call(t,"default")?qt(n,"default",{value:t,enumerable:!0}):n;if(t&&typeof t==="object"||typeof t==="function"){for(let a of Bo(t))if(!Ft.call(i,a))qt(i,a,{get:Io.bind(t,a),enumerable:!0})}if(o)r.set(t,i);return i};var R=(t,e)=>()=>(e||t((e={exports:{}}).exports,e),e.exports);var Y=R(function(ce){var lt,$o=[0,26,44,70,100,134,172,196,242,292,346,404,466,532,581,655,733,815,901,991,1085,1156,1258,1364,1474,1588,1706,1828,1921,2051,2185,2323,2465,2611,2761,2876,3034,3196,3362,3532,3706];ce.getSymbolSize=function(e){if(!e)throw Error('"version" cannot be null or undefined');if(e<1||e>40)throw Error('"version" should be in range from 1 to 40');return e*4+17};ce.getSymbolTotalCodewords=function(e){return $o[e]};ce.getBCHDigit=function(t){let e=0;while(t!==0)e++,t>>>=1;return e};ce.setToSJISFunction=function(e){if(typeof e!=="function")throw Error('"toSJISFunc" is not a valid function.');lt=e};ce.isKanjiModeEnabled=function(){return typeof lt<"u"};ce.toSJIS=function(e){return lt(e)}});var Re=R(function(V){V.L={bit:1};V.M={bit:0};V.Q={bit:3};V.H={bit:2};function Do(t){if(typeof t!=="string")throw Error("Param is not a string");switch(t.toLowerCase()){case"l":case"low":return V.L;case"m":case"medium":return V.M;case"q":case"quartile":return V.Q;case"h":case"high":return V.H;default:throw Error("Unknown EC Level: "+t)}}V.isValid=function(e){return e&&typeof e.bit<"u"&&e.bit>=0&&e.bit<4};V.from=function(e,n){if(V.isValid(e))return e;try{return Do(e)}catch(o){return n}}});var zt=R(function(Xr,Vt){function Jt(){this.buffer=[],this.length=0}Jt.prototype={get:function(t){let e=Math.floor(t/8);return(this.buffer[e]>>>7-t%8&1)===1},put:function(t,e){for(let n=0;n<e;n++)this.putBit((t>>>e-n-1&1)===1)},getLengthInBits:function(){return this.length},putBit:function(t){let e=Math.floor(this.length/8);if(this.buffer.length<=e)this.buffer.push(0);if(t)this.buffer[e]|=128>>>this.length%8;this.length++}};Vt.exports=Jt});var Wt=R(function(es,Gt){function Pe(t){if(!t||t<1)throw Error("BitMatrix size must be defined and greater than 0");this.size=t,this.data=new Uint8Array(t*t),this.reservedBit=new Uint8Array(t*t)}Pe.prototype.set=function(t,e,n,o){let r=t*this.size+e;if(this.data[r]=n,o)this.reservedBit[r]=!0};Pe.prototype.get=function(t,e){return this.data[t*this.size+e]};Pe.prototype.xor=function(t,e,n){this.data[t*this.size+e]^=n};Pe.prototype.isReserved=function(t,e){return this.reservedBit[t*this.size+e]};Gt.exports=Pe});var ct=R(function(He){var jo=Y().getSymbolSize;He.getRowColCoords=function(e){if(e===1)return[];let n=Math.floor(e/7)+2,o=jo(e),r=o===145?26:Math.ceil((o-13)/(2*n-2))*2,s=[o-7];for(let i=1;i<n-1;i++)s[i]=s[i-1]-r;return s.push(6),s.reverse()};He.getPositions=function(e){let n=[],o=He.getRowColCoords(e),r=o.length;for(let s=0;s<r;s++)for(let i=0;i<r;i++){if(s===0&&i===0||s===0&&i===r-1||s===r-1&&i===0)continue;n.push([o[s],o[i]])}return n}});var Qt=R(function(Yt){var Oo=Y().getSymbolSize;Yt.getPositions=function(e){let n=Oo(e);return[[0,0],[n-7,0],[0,n-7]]}});var Zt=R(function(C){C.Patterns={PATTERN000:0,PATTERN001:1,PATTERN010:2,PATTERN011:3,PATTERN100:4,PATTERN101:5,PATTERN110:6,PATTERN111:7};var ue={N1:3,N2:3,N3:40,N4:10};C.isValid=function(e){return e!=null&&e!==""&&!isNaN(e)&&e>=0&&e<=7};C.from=function(e){return C.isValid(e)?parseInt(e,10):void 0};C.getPenaltyN1=function(e){let n=e.size,o=0,r=0,s=0,i=null,a=null;for(let l=0;l<n;l++){r=s=0,i=a=null;for(let f=0;f<n;f++){let d=e.get(l,f);if(d===i)r++;else{if(r>=5)o+=ue.N1+(r-5);i=d,r=1}if(d=e.get(f,l),d===a)s++;else{if(s>=5)o+=ue.N1+(s-5);a=d,s=1}}if(r>=5)o+=ue.N1+(r-5);if(s>=5)o+=ue.N1+(s-5)}return o};C.getPenaltyN2=function(e){let n=e.size,o=0;for(let r=0;r<n-1;r++)for(let s=0;s<n-1;s++){let i=e.get(r,s)+e.get(r,s+1)+e.get(r+1,s)+e.get(r+1,s+1);if(i===4||i===0)o++}return o*ue.N2};C.getPenaltyN3=function(e){let n=e.size,o=0,r=0,s=0;for(let i=0;i<n;i++){r=s=0;for(let a=0;a<n;a++){if(r=r<<1&2047|e.get(i,a),a>=10&&(r===1488||r===93))o++;if(s=s<<1&2047|e.get(a,i),a>=10&&(s===1488||s===93))o++}}return o*ue.N3};C.getPenaltyN4=function(e){let n=0,o=e.data.length;for(let s=0;s<o;s++)n+=e.data[s];return Math.abs(Math.ceil(n*100/o/5)-10)*ue.N4};function _o(t,e,n){switch(t){case C.Patterns.PATTERN000:return(e+n)%2===0;case C.Patterns.PATTERN001:return e%2===0;case C.Patterns.PATTERN010:return n%3===0;case C.Patterns.PATTERN011:return(e+n)%3===0;case C.Patterns.PATTERN100:return(Math.floor(e/2)+Math.floor(n/3))%2===0;case C.Patterns.PATTERN101:return e*n%2+e*n%3===0;case C.Patterns.PATTERN110:return(e*n%2+e*n%3)%2===0;case C.Patterns.PATTERN111:return(e*n%3+(e+n)%2)%2===0;default:throw Error("bad maskPattern:"+t)}}C.applyMask=function(e,n){let o=n.size;for(let r=0;r<o;r++)for(let s=0;s<o;s++){if(n.isReserved(s,r))continue;n.xor(s,r,_o(e,s,r))}};C.getBestMask=function(e,n){let o=Object.keys(C.Patterns).length,r=0,s=1/0;for(let i=0;i<o;i++){n(i),C.applyMask(i,e);let a=C.getPenaltyN1(e)+C.getPenaltyN2(e)+C.getPenaltyN3(e)+C.getPenaltyN4(e);if(C.applyMask(i,e),a<s)s=a,r=i}return r}});var Ve=R(function(ut){var q=Re(),Ke=[1,1,1,1,1,1,1,1,1,1,2,2,1,2,2,4,1,2,4,4,2,4,4,4,2,4,6,5,2,4,6,6,2,5,8,8,4,5,8,8,4,5,8,11,4,8,10,11,4,9,12,16,4,9,16,16,6,10,12,18,6,10,17,16,6,11,16,19,6,13,18,21,7,14,21,25,8,16,20,25,8,17,23,25,9,17,23,34,9,18,25,30,10,20,27,32,12,21,29,35,12,23,34,37,12,25,34,40,13,26,35,42,14,28,38,45,15,29,40,48,16,31,43,51,17,33,45,54,18,35,48,57,19,37,51,60,19,38,53,63,20,40,56,66,21,43,59,70,22,45,62,74,24,47,65,77,25,49,68,81],Je=[7,10,13,17,10,16,22,28,15,26,36,44,20,36,52,64,26,48,72,88,36,64,96,112,40,72,108,130,48,88,132,156,60,110,160,192,72,130,192,224,80,150,224,264,96,176,260,308,104,198,288,352,120,216,320,384,132,240,360,432,144,280,408,480,168,308,448,532,180,338,504,588,196,364,546,650,224,416,600,700,224,442,644,750,252,476,690,816,270,504,750,900,300,560,810,960,312,588,870,1050,336,644,952,1110,360,700,1020,1200,390,728,1050,1260,420,784,1140,1350,450,812,1200,1440,480,868,1290,1530,510,924,1350,1620,540,980,1440,1710,570,1036,1530,1800,570,1064,1590,1890,600,1120,1680,1980,630,1204,1770,2100,660,1260,1860,2220,720,1316,1950,2310,750,1372,2040,2430];ut.getBlocksCount=function(e,n){switch(n){case q.L:return Ke[(e-1)*4+0];case q.M:return Ke[(e-1)*4+1];case q.Q:return Ke[(e-1)*4+2];case q.H:return Ke[(e-1)*4+3];default:return}};ut.getTotalCodewordsCount=function(e,n){switch(n){case q.L:return Je[(e-1)*4+0];case q.M:return Je[(e-1)*4+1];case q.Q:return Je[(e-1)*4+2];case q.H:return Je[(e-1)*4+3];default:return}}});var dt=R(function(Ge){var Be=new Uint8Array(512),ze=new Uint8Array(256);(function(){let e=1;for(let n=0;n<255;n++)if(Be[n]=e,ze[e]=n,e<<=1,e&256)e^=285;for(let n=255;n<512;n++)Be[n]=Be[n-255]})();Ge.log=function(e){if(e<1)throw Error("log("+e+")");return ze[e]};Ge.exp=function(e){return Be[e]};Ge.mul=function(e,n){if(e===0||n===0)return 0;return Be[ze[e]+ze[n]]}});var Xt=R(function(Ie){var pe=dt();Ie.mul=function(e,n){let o=new Uint8Array(e.length+n.length-1);for(let r=0;r<e.length;r++)for(let s=0;s<n.length;s++)o[r+s]^=pe.mul(e[r],n[s]);return o};Ie.mod=function(e,n){let o=new Uint8Array(e);while(o.length-n.length>=0){let r=o[0];for(let i=0;i<n.length;i++)o[i]^=pe.mul(n[i],r);let s=0;while(s<o.length&&o[s]===0)s++;o=o.slice(s)}return o};Ie.generateECPolynomial=function(e){let n=new Uint8Array([1]);for(let o=0;o<e;o++)n=Ie.mul(n,new Uint8Array([1,pe.exp(o)]));return n}});var tn=R(function(as,en){var We=Xt();function ht(t){if(this.genPoly=void 0,this.degree=t,this.degree)this.initialize(this.degree)}ht.prototype.initialize=function(e){this.degree=e,this.genPoly=We.generateECPolynomial(this.degree)};ht.prototype.encode=function(e){if(!this.genPoly)throw Error("Encoder not initialized");let n=new Uint8Array(e.length+this.degree);n.set(e);let o=We.mod(n,this.genPoly),r=this.degree-o.length;if(r>0){let s=new Uint8Array(this.degree);return s.set(o,r),s}return o};en.exports=ht});var ft=R(function(nn){nn.isValid=function(e){return!isNaN(e)&&e>=1&&e<=40}});var pt=R(function(Q){var Ue="(?:[u3000-u303F]|[u3040-u309F]|[u30A0-u30FF]|[uFF00-uFFEF]|[u4E00-u9FAF]|[u2605-u2606]|[u2190-u2195]|u203B|[u2010u2015u2018u2019u2025u2026u201Cu201Du2225u2260]|[u0391-u0451]|[u00A7u00A8u00B1u00B4u00D7u00F7])+";Ue=Ue.replace(/u/g,"\\u");var qo="(?:(?![A-Z0-9 $%*+\\-./:]|"+Ue+`)(?:.|[\r
]))+`;Q.KANJI=new RegExp(Ue,"g");Q.BYTE_KANJI=new RegExp("[^A-Z0-9 $%*+\\-./:]+","g");Q.BYTE=new RegExp(qo,"g");Q.NUMERIC=new RegExp("[0-9]+","g");Q.ALPHANUMERIC=new RegExp("[A-Z $%*+\\-./:]+","g");var Fo=new RegExp("^"+Ue+"$"),Ho=new RegExp("^[0-9]+$"),Ko=new RegExp("^[A-Z0-9 $%*+\\-./:]+$");Q.testKanji=function(e){return Fo.test(e)};Q.testNumeric=function(e){return Ho.test(e)};Q.testAlphanumeric=function(e){return Ko.test(e)}});var ee=R(function(U){var on=ft(),ge=pt();U.NUMERIC={id:"Numeric",bit:1,ccBits:[10,12,14]};U.ALPHANUMERIC={id:"Alphanumeric",bit:2,ccBits:[9,11,13]};U.BYTE={id:"Byte",bit:4,ccBits:[8,16,16]};U.KANJI={id:"Kanji",bit:8,ccBits:[8,10,12]};U.MIXED={bit:-1};U.getCharCountIndicator=function(e,n){if(!e.ccBits)throw Error("Invalid mode: "+e);if(!on.isValid(n))throw Error("Invalid version: "+n);if(n>=1&&n<10)return e.ccBits[0];else if(n<27)return e.ccBits[1];return e.ccBits[2]};U.getBestModeForData=function(e){if(ge.testNumeric(e))return U.NUMERIC;else if(ge.testAlphanumeric(e))return U.ALPHANUMERIC;else if(ge.testKanji(e))return U.KANJI;else return U.BYTE};U.toString=function(e){if(e&&e.id)return e.id;throw Error("Invalid mode")};U.isValid=function(e){return e&&e.bit&&e.ccBits};function Jo(t){if(typeof t!=="string")throw Error("Param is not a string");switch(t.toLowerCase()){case"numeric":return U.NUMERIC;case"alphanumeric":return U.ALPHANUMERIC;case"kanji":return U.KANJI;case"byte":return U.BYTE;default:throw Error("Unknown mode: "+t)}}U.from=function(e,n){if(U.isValid(e))return e;try{return Jo(e)}catch(o){return n}}});var ln=R(function(de){var te=Y(),sn=Ve(),Ye=Re(),F=ee(),me=ft(),rn=te.getBCHDigit(7973);function Vo(t,e,n){for(let o=1;o<=40;o++)if(e<=de.getCapacity(o,n,t))return o;return}function an(t,e){return F.getCharCountIndicator(t,e)+4}function zo(t,e){let n=0;return t.forEach(function(o){let r=an(o.mode,e);n+=r+o.getBitsLength()}),n}function Go(t,e){for(let n=1;n<=40;n++)if(zo(t,n)<=de.getCapacity(n,e,F.MIXED))return n;return}de.from=function(e,n){if(me.isValid(e))return parseInt(e,10);return n};de.getCapacity=function(e,n,o){if(!me.isValid(e))throw Error("Invalid QR Code version");if(typeof o>"u")o=F.BYTE;let r=te.getSymbolTotalCodewords(e),s=sn.getTotalCodewordsCount(e,n),i=(r-s)*8;if(o===F.MIXED)return i;let a=i-an(o,e);switch(o){case F.NUMERIC:return Math.floor(a/10*3);case F.ALPHANUMERIC:return Math.floor(a/11*2);case F.KANJI:return Math.floor(a/13);case F.BYTE:default:return Math.floor(a/8)}};de.getBestVersionForData=function(e,n){let o,r=Ye.from(n,Ye.M);if(Array.isArray(e)){if(e.length>1)return Go(e,r);if(e.length===0)return 1;o=e[0]}else o=e;return Vo(o.mode,o.getLength(),r)};de.getEncodedBits=function(e){if(!me.isValid(e)||e<7)throw Error("Invalid QR Code version");let n=e<<12;while(te.getBCHDigit(n)-rn>=0)n^=7973<<te.getBCHDigit(n)-rn;return e<<12|n}});var gt=R(function(un){var ye=Y(),cn=ye.getBCHDigit(1335);un.getEncodedBits=function(e,n){let o=e.bit<<3|n,r=o<<10;while(ye.getBCHDigit(r)-cn>=0)r^=1335<<ye.getBCHDigit(r)-cn;return(o<<10|r)^21522}});var fn=R(function(fs,hn){var dn=ee();function be(t){this.mode=dn.NUMERIC,this.data=t.toString()}be.getBitsLength=function(e){return 10*Math.floor(e/3)+(e%3?e%3*3+1:0)};be.prototype.getLength=function(){return this.data.length};be.prototype.getBitsLength=function(){return be.getBitsLength(this.data.length)};be.prototype.write=function(e){let n,o,r;for(n=0;n+3<=this.data.length;n+=3)o=this.data.substr(n,3),r=parseInt(o,10),e.put(r,10);let s=this.data.length-n;if(s>0)o=this.data.substr(n),r=parseInt(o,10),e.put(r,s*3+1)};hn.exports=be});var mn=R(function(ps,gn){var pn=ee(),mt=["0","1","2","3","4","5","6","7","8","9","A","B","C","D","E","F","G","H","I","J","K","L","M","N","O","P","Q","R","S","T","U","V","W","X","Y","Z"," ","$","%","*","+","-",".","/",":"];function we(t){this.mode=pn.ALPHANUMERIC,this.data=t}we.getBitsLength=function(e){return 11*Math.floor(e/2)+6*(e%2)};we.prototype.getLength=function(){return this.data.length};we.prototype.getBitsLength=function(){return we.getBitsLength(this.data.length)};we.prototype.write=function(e){let n;for(n=0;n+2<=this.data.length;n+=2){let o=mt.indexOf(this.data[n])*45;o+=mt.indexOf(this.data[n+1]),e.put(o,11)}if(this.data.length%2)e.put(mt.indexOf(this.data[n]),6)};gn.exports=we});var wn=R(function(gs,bn){var yn=ee();function ke(t){if(this.mode=yn.BYTE,typeof t==="string")this.data=new TextEncoder().encode(t);else this.data=new Uint8Array(t)}ke.getBitsLength=function(e){return e*8};ke.prototype.getLength=function(){return this.data.length};ke.prototype.getBitsLength=function(){return ke.getBitsLength(this.data.length)};ke.prototype.write=function(t){for(let e=0,n=this.data.length;e<n;e++)t.put(this.data[e],8)};bn.exports=ke});var vn=R(function(ms,Sn){var kn=ee(),xn=Y();function xe(t){this.mode=kn.KANJI,this.data=t}xe.getBitsLength=function(e){return e*13};xe.prototype.getLength=function(){return this.data.length};xe.prototype.getBitsLength=function(){return xe.getBitsLength(this.data.length)};xe.prototype.write=function(t){let e;for(e=0;e<this.data.length;e++){let n=xn.toSJIS(this.data[e]);if(n>=33088&&n<=40956)n-=33088;else if(n>=57408&&n<=60351)n-=49472;else throw Error("Invalid SJIS character: "+this.data[e]+`
Make sure your charset is UTF-8`);n=(n>>>8&255)*192+(n&255),t.put(n,13)}};Sn.exports=xe});var An=R(function(ys,yt){var Le={single_source_shortest_paths:function(t,e,n){var o={},r={};r[e]=0;var s=Le.PriorityQueue.make();s.push(e,0);var i,a,l,f,d,b,c,h,g;while(!s.empty()){i=s.pop(),a=i.value,f=i.cost,d=t[a]||{};for(l in d)if(d.hasOwnProperty(l)){if(b=d[l],c=f+b,h=r[l],g=typeof r[l]>"u",g||h>c)r[l]=c,s.push(l,c),o[l]=a}}if(typeof n<"u"&&typeof r[n]>"u"){var w=["Could not find a path from ",e," to ",n,"."].join("");throw Error(w)}return o},extract_shortest_path_from_predecessor_list:function(t,e){var n=[],o=e,r;while(o)n.push(o),r=t[o],o=t[o];return n.reverse(),n},find_path:function(t,e,n){var o=Le.single_source_shortest_paths(t,e,n);return Le.extract_shortest_path_from_predecessor_list(o,n)},PriorityQueue:{make:function(t){var e=Le.PriorityQueue,n={},o;t=t||{};for(o in e)if(e.hasOwnProperty(o))n[o]=e[o];return n.queue=[],n.sorter=t.sorter||e.default_sorter,n},default_sorter:function(t,e){return t.cost-e.cost},push:function(t,e){var n={value:t,cost:e};this.queue.push(n),this.queue.sort(this.sorter)},pop:function(){return this.queue.shift()},empty:function(){return this.queue.length===0}}};if(typeof yt<"u")yt.exports=Le});var Mn=R(function(Se){var y=ee(),wt=fn(),kt=mn(),xt=wn(),St=vn(),W=pt(),ne=Y(),Cn=An();function Tn(t){return unescape(encodeURIComponent(t)).length}function $e(t,e,n){let o=[],r;while((r=t.exec(n))!==null)o.push({data:r[0],index:r.index,mode:e,length:r[0].length});return o}function Nn(t){let e=$e(W.NUMERIC,y.NUMERIC,t),n=$e(W.ALPHANUMERIC,y.ALPHANUMERIC,t),o,r;if(ne.isKanjiModeEnabled())o=$e(W.BYTE,y.BYTE,t),r=$e(W.KANJI,y.KANJI,t);else o=$e(W.BYTE_KANJI,y.BYTE,t),r=[];return e.concat(n,o,r).sort(function(i,a){return i.index-a.index}).map(function(i){return{data:i.data,mode:i.mode,length:i.length}})}function bt(t,e){switch(e){case y.NUMERIC:return wt.getBitsLength(t);case y.ALPHANUMERIC:return kt.getBitsLength(t);case y.KANJI:return St.getBitsLength(t);case y.BYTE:return xt.getBitsLength(t)}}function Wo(t){return t.reduce(function(e,n){let o=e.length-1>=0?e[e.length-1]:null;if(o&&o.mode===n.mode)return e[e.length-1].data+=n.data,e;return e.push(n),e},[])}function Yo(t){let e=[];for(let n=0;n<t.length;n++){let o=t[n];switch(o.mode){case y.NUMERIC:e.push([o,{data:o.data,mode:y.ALPHANUMERIC,length:o.length},{data:o.data,mode:y.BYTE,length:o.length}]);break;case y.ALPHANUMERIC:e.push([o,{data:o.data,mode:y.BYTE,length:o.length}]);break;case y.KANJI:e.push([o,{data:o.data,mode:y.BYTE,length:Tn(o.data)}]);break;case y.BYTE:e.push([{data:o.data,mode:y.BYTE,length:Tn(o.data)}])}}return e}function Qo(t,e){let n={},o={start:{}},r=["start"];for(let s=0;s<t.length;s++){let i=t[s],a=[];for(let l=0;l<i.length;l++){let f=i[l],d=""+s+l;a.push(d),n[d]={node:f,lastCount:0},o[d]={};for(let b=0;b<r.length;b++){let c=r[b];if(n[c]&&n[c].node.mode===f.mode)o[c][d]=bt(n[c].lastCount+f.length,f.mode)-bt(n[c].lastCount,f.mode),n[c].lastCount+=f.length;else{if(n[c])n[c].lastCount=f.length;o[c][d]=bt(f.length,f.mode)+4+y.getCharCountIndicator(f.mode,e)}}}r=a}for(let s=0;s<r.length;s++)o[r[s]].end=0;return{map:o,table:n}}function En(t,e){let n,o=y.getBestModeForData(t);if(n=y.from(e,o),n!==y.BYTE&&n.bit<o.bit)throw Error('"'+t+'" cannot be encoded with mode '+y.toString(n)+`.
 Suggested mode is: `+y.toString(o));if(n===y.KANJI&&!ne.isKanjiModeEnabled())n=y.BYTE;switch(n){case y.NUMERIC:return new wt(t);case y.ALPHANUMERIC:return new kt(t);case y.KANJI:return new St(t);case y.BYTE:return new xt(t)}}Se.fromArray=function(e){return e.reduce(function(n,o){if(typeof o==="string")n.push(En(o,null));else if(o.data)n.push(En(o.data,o.mode));return n},[])};Se.fromString=function(e,n){let o=Nn(e,ne.isKanjiModeEnabled()),r=Yo(o),s=Qo(r,n),i=Cn.find_path(s.map,"start","end"),a=[];for(let l=1;l<i.length-1;l++)a.push(s.table[i[l]].node);return Se.fromArray(Wo(a))};Se.rawSplit=function(e){return Se.fromArray(Nn(e,ne.isKanjiModeEnabled()))}});var At=R(function(Un){var re=Y(),ve=Re(),Zo=zt(),Xo=Wt(),Rn=ct(),Pn=Qt(),Te=Zt(),Ee=Ve(),er=tn(),oe=ln(),Bn=gt(),In=ee(),Ae=Mn();function tr(t,e){let n=t.size,o=Pn.getPositions(e);for(let r=0;r<o.length;r++){let s=o[r][0],i=o[r][1];for(let a=-1;a<=7;a++){if(s+a<=-1||n<=s+a)continue;for(let l=-1;l<=7;l++){if(i+l<=-1||n<=i+l)continue;if(a>=0&&a<=6&&(l===0||l===6)||l>=0&&l<=6&&(a===0||a===6)||a>=2&&a<=4&&l>=2&&l<=4)t.set(s+a,i+l,!0,!0);else t.set(s+a,i+l,!1,!0)}}}}function nr(t){let e=t.size;for(let n=8;n<e-8;n++){let o=n%2===0;t.set(n,6,o,!0),t.set(6,n,o,!0)}}function or(t,e){let n=Rn.getPositions(e);for(let o=0;o<n.length;o++){let r=n[o][0],s=n[o][1];for(let i=-2;i<=2;i++)for(let a=-2;a<=2;a++)if(i===-2||i===2||a===-2||a===2||i===0&&a===0)t.set(r+i,s+a,!0,!0);else t.set(r+i,s+a,!1,!0)}}function rr(t,e){let n=t.size,o=oe.getEncodedBits(e),r,s,i;for(let a=0;a<18;a++)r=Math.floor(a/3),s=a%3+n-8-3,i=(o>>a&1)===1,t.set(r,s,i,!0),t.set(s,r,i,!0)}function vt(t,e,n){let o=t.size,r=Bn.getEncodedBits(e,n),s,i;for(s=0;s<15;s++){if(i=(r>>s&1)===1,s<6)t.set(s,8,i,!0);else if(s<8)t.set(s+1,8,i,!0);else t.set(o-15+s,8,i,!0);if(s<8)t.set(8,o-s-1,i,!0);else if(s<9)t.set(8,15-s-1+1,i,!0);else t.set(8,15-s-1,i,!0)}t.set(o-8,8,1,!0)}function sr(t,e){let n=t.size,o=-1,r=n-1,s=7,i=0;for(let a=n-1;a>0;a-=2){if(a===6)a--;while(!0){for(let l=0;l<2;l++)if(!t.isReserved(r,a-l)){let f=!1;if(i<e.length)f=(e[i]>>>s&1)===1;if(t.set(r,a-l,f),s--,s===-1)i++,s=7}if(r+=o,r<0||n<=r){r-=o,o=-o;break}}}}function ir(t,e,n){let o=new Zo;n.forEach(function(l){o.put(l.mode.bit,4),o.put(l.getLength(),In.getCharCountIndicator(l.mode,t)),l.write(o)});let r=re.getSymbolTotalCodewords(t),s=Ee.getTotalCodewordsCount(t,e),i=(r-s)*8;if(o.getLengthInBits()+4<=i)o.put(0,4);while(o.getLengthInBits()%8!==0)o.putBit(0);let a=(i-o.getLengthInBits())/8;for(let l=0;l<a;l++)o.put(l%2?17:236,8);return ar(o,t,e)}function ar(t,e,n){let o=re.getSymbolTotalCodewords(e),r=Ee.getTotalCodewordsCount(e,n),s=o-r,i=Ee.getBlocksCount(e,n),a=o%i,l=i-a,f=Math.floor(o/i),d=Math.floor(s/i),b=d+1,c=f-d,h=new er(c),g=0,w=Array(i),x=Array(i),A=0,S=new Uint8Array(t.buffer);for(let j=0;j<i;j++){let H=j<l?d:b;w[j]=S.slice(g,g+H),x[j]=h.encode(w[j]),g+=H,A=Math.max(A,H)}let P=new Uint8Array(o),D=0,_,M;for(_=0;_<A;_++)for(M=0;M<i;M++)if(_<w[M].length)P[D++]=w[M][_];for(_=0;_<c;_++)for(M=0;M<i;M++)P[D++]=x[M][_];return P}function lr(t,e,n,o){let r;if(Array.isArray(t))r=Ae.fromArray(t);else if(typeof t==="string"){let f=e;if(!f){let d=Ae.rawSplit(t);f=oe.getBestVersionForData(d,n)}r=Ae.fromString(t,f||40)}else throw Error("Invalid data");let s=oe.getBestVersionForData(r,n);if(!s)throw Error("The amount of data is too big to be stored in a QR Code");if(!e)e=s;else if(e<s)throw Error(`
The chosen QR Code version cannot contain this amount of data.
Minimum version required to store current data is: `+s+`.
`);let i=ir(e,n,r),a=re.getSymbolSize(e),l=new Xo(a);if(tr(l,e),nr(l),or(l,e),vt(l,n,0),e>=7)rr(l,e);if(sr(l,i),isNaN(o))o=Te.getBestMask(l,vt.bind(null,l,n));return Te.applyMask(o,l),vt(l,n,o),{modules:l,version:e,errorCorrectionLevel:n,maskPattern:o,segments:r}}Un.create=function(e,n){if(typeof e>"u"||e==="")throw Error("No input text");let o=ve.M,r,s;if(typeof n<"u"){if(o=ve.from(n.errorCorrectionLevel,ve.M),r=oe.from(n.version),s=Te.from(n.maskPattern),n.toSJISFunc)re.setToSJISFunction(n.toSJISFunc)}return lr(e,r,o,s)}});var N=window.Demo;var at=(t,e=[])=>{for(let n of t)if(Array.isArray(n))at(n,e);else if(n===!1||n===null||n===void 0)continue;else if(typeof n==="object")e.push(n);else e.push({t:"#",p:{},c:[],x:String(n)});return e},u=(t,e,...n)=>({t,k:e?.key,p:e??{},c:at(n)}),it=(t,e,n,o)=>{if(e==="key"||e==="ref"||n===o)return;if(e.startsWith("on"))t[e]=n||null;else if(e==="value"){if(t.value!==n)t.value=n}else if(e==="html")t.innerHTML=n;else if(n===!1||n===null||n===void 0)t.removeAttribute(e);else t.setAttribute(e,n===!0?"":String(n))},Kt=(t,e,n,o)=>{let r=new Map,s={},i=(d,b)=>d.k!==void 0?`k${d.k}|${d.t}`:`${d.t}|${b[d.t]=(b[d.t]??0)+1}`;for(let d of e)r.set(i(d,s),d);let a={},l=t.firstChild,f=[];for(let d of n){let b=i(d,a),c=r.get(b),h=o||d.t==="svg";if(r.delete(b),d.t==="#"){if(d.el=c?.el??document.createTextNode(d.x),c&&c.x!==d.x)d.el.data=d.x}else{d.el=c?.el??(h?document.createElementNS("http://www.w3.org/2000/svg",d.t):document.createElement(d.t));let g=c?.p??{};for(let w in g)if(!(w in d.p))it(d.el,w,null,g[w]);for(let w in d.p)if(w!=="value")it(d.el,w,d.p[w],g[w]);if(!("html"in d.p))Kt(d.el,c?.c??[],d.c,h);if("value"in d.p)it(d.el,"value",d.p.value,void 0);if(!c&&d.p.ref)f.push(d)}if(d.el===l)l=l.nextSibling;else t.insertBefore(d.el,l)}for(let d of r.values())d.el.remove();for(let d of f)d.p.ref(d.el)},Ht=new WeakMap,le=(t,...e)=>{let n=at(e);Kt(t,Ht.get(t)??[],n,!1),Ht.set(t,n)};var X=(t,e={})=>u("svg",{viewBox:"0 0 24 24","aria-hidden":"true",class:"ic",...e},...t.split("|").map((n)=>u("path",{d:n}))),I={lock:()=>X("M7 11V8a5 5 0 0 1 10 0v3|M6 11h12a1.5 1.5 0 0 1 1.5 1.5v6A1.5 1.5 0 0 1 18 20H6a1.5 1.5 0 0 1-1.5-1.5v-6A1.5 1.5 0 0 1 6 11Z"),bluetooth:()=>X("m7 7.5 10 9L12 21V3l5 4.5-10 9"),cable:()=>X("M9 3v5|M15 3v5|M7 8h10v3a5 5 0 0 1-10 0V8Z|M12 16v5"),again:()=>X("M4.5 12a7.5 7.5 0 1 0 2.4-5.5L4.5 8.8|M4.5 4.3v4.5H9"),wifi:()=>X("M4 10a11.5 11.5 0 0 1 16 0|M7 13.4a7.2 7.2 0 0 1 10 0|M10.2 16.8a2.6 2.6 0 0 1 3.6 0"),net:()=>X("M6 6h.01|M12 6h.01|M18 6h.01|M6 12h.01|M12 12h.01|M18 12h.01|M6 18h.01|M12 18h.01|M18 18h.01",{class:"ic dots"}),close:()=>X("m7 7 10 10|M17 7 7 17"),enter:()=>X("M5 12h13|m13 7 5 5-5 5"),battery:()=>u("svg",{viewBox:"0 0 27 13","aria-hidden":"true",class:"bat"},u("rect",{x:0.6,y:0.6,width:22.8,height:11.8,rx:3.8,fill:"none",stroke:"currentColor","stroke-opacity":0.4}),u("rect",{x:2.2,y:2.2,width:17,height:8.6,rx:2.3,fill:"currentColor"}),u("path",{d:"M25 4.4v4.2c.9-.3 1.5-1.1 1.5-2.1S25.900 4.700 25 4.400Z",fill:"currentColor",opacity:0.5})),bars:()=>u("svg",{viewBox:"0 0 18 12","aria-hidden":"true",class:"bars"},...[0,1,2,3].map((t)=>u("rect",{x:t*4.7,y:8-t*2.6,width:3,height:4+t*2.6,rx:1,fill:"currentColor"}))),face:(t="")=>u("svg",{viewBox:"0 0 64 64","aria-hidden":"true",class:`face ${t}`},u("g",{class:"parts"},...["M4 18V11a7 7 0 0 1 7-7h7","M46 4h7a7 7 0 0 1 7 7v7","M60 46v7a7 7 0 0 1-7 7h-7","M18 60h-7a7 7 0 0 1-7-7v-7","M20 24v5","M44 24v5","M33 24v11a2.500 2.500 0 0 1-2.500 2.500H29","M21 43c5.500 5.200 16.500 5.200 22 0"].map((e)=>u("path",{d:e}))),u("g",{class:"tick"},u("circle",{cx:32,cy:32,r:28}),u("path",{d:"m20 33 8.500 8.500L45 24.500"}))),camera:()=>u("svg",{viewBox:"0 0 60 60","aria-hidden":"true"},u("path",{d:"M12 22a5 5 0 0 1 5-5h5l3-5h10l3 5h5a5 5 0 0 1 5 5v19a5 5 0 0 1-5 5H17a5 5 0 0 1-5-5Z",fill:"#3a3a3c"}),u("circle",{cx:30,cy:31,r:9.5,fill:"none",stroke:"#f2f2f7","stroke-width":3}),u("circle",{cx:42.5,cy:23,r:1.8,fill:"#ffd60a"})),shortcut:()=>u("svg",{viewBox:"0 0 24 24","aria-hidden":"true",class:"ic"},u("path",{d:"M8 4h5a5 5 0 0 1 0 10H9"}),u("path",{d:"M16 20h-5a5 5 0 0 1 0-10h4"}))};var No=Z(At());var Ln=new Uint32Array(64),$n=new Uint32Array(8);{let t=0;for(let e=2;t<64;e++){let n=!0;for(let o=2;o*o<=e;o++)if(e%o===0){n=!1;break}if(!n)continue;if(t<8)$n[t]=e**0.5%1*4294967296;Ln[t++]=e**0.3333333333333333%1*4294967296}}function Qe(t){let e=t.length+72>>6<<6,n=new Uint8Array(e);n.set(t),n[t.length]=128;let o=new DataView(n.buffer);o.setUint32(e-8,Math.floor(t.length/536870912)),o.setUint32(e-4,t.length<<3);let r=Uint32Array.from($n),s=new Uint32Array(64),i=(f,d)=>f>>>d|f<<32-d;for(let f=0;f<e;f+=64){for(let S=0;S<16;S++)s[S]=o.getUint32(f+S*4);for(let S=16;S<64;S++){let P=s[S-15],D=s[S-2];s[S]=(i(D,17)^i(D,19)^D>>>10)+s[S-7]+(i(P,7)^i(P,18)^P>>>3)+s[S-16]}let[d,b,c,h,g,w,x,A]=r;for(let S=0;S<64;S++){let P=A+(i(g,6)^i(g,11)^i(g,25))+(g&w^~g&x)+Ln[S]+s[S]|0,D=(i(d,2)^i(d,13)^i(d,22))+(d&b^d&c^b&c)|0;A=x,x=w,w=g,g=h+P|0,h=c,c=b,b=d,d=P+D|0}[d,b,c,h,g,w,x,A].forEach((S,P)=>{r[P]=r[P]+S})}let a=new Uint8Array(32),l=new DataView(a.buffer);return r.forEach((f,d)=>l.setUint32(d*4,f)),a}var jn=(t)=>new TextEncoder().encode(t);class G extends Uint8Array{static from(t,e){if(typeof t!=="string")return new G(t);if(e==="hex")return new G((t.match(/../g)??[]).map((n)=>parseInt(n,16)));if(e==="base64url"||e==="base64")return new G([...atob(t.replace(/-/g,"+").replace(/_/g,"/"))].map((n)=>n.charCodeAt(0)));return new G(jn(t))}static concat(t){let e=new G(t.reduce((o,r)=>o+r.length,0)),n=0;for(let o of t)e.set(o,n),n+=o.length;return e}toString(t="utf8"){if(t==="hex")return[...this].map((e)=>e.toString(16).padStart(2,"0")).join("");if(t==="base64url")return btoa(String.fromCharCode(...this)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");return new TextDecoder().decode(this)}}var z=new Map,On=[],cr=(t)=>Object.assign(Error(`ENOENT: no such file or directory, open '${t}'`),{code:"ENOENT"}),Dn=(t)=>N.after(0,()=>On.forEach((e)=>e("change",t.split("/").pop()))),ur={readFileSync(t){let e=String(t.pathname??t);if(!z.has(e))throw cr(e);return z.get(e)},writeFileSync(t,e){z.set(t,e)},renameSync(t,e){z.set(e,z.get(t)),z.delete(t),Dn(e)},rmSync(t){if(z.delete(t))Dn(t)},mkdirSync(){},chmodSync(){},watch(t,e){On.push(e)}},he={run:async()=>"",print(){},watchUsb:()=>()=>{}},_n=new Map,Tt=(t,e)=>new Promise((n,o)=>{let r=_n.get(t);if(!r)return o(Error("ECONNREFUSED"));let s=200,i={};r({method:e.method,url:e.path,headers:e.headers??{},async*[Symbol.asyncIterator](){if(e.body)yield G.from(e.body)}},{writeHead(a,l){s=a,i=l},end(a){n({status:s,headers:i,body:String(a??"")})}})}),dr=(t,e)=>he.run(t,e).then((n)=>({stdout:n})),Ce={"node:fs":ur,"node:os":{homedir:()=>"/home/you",hostname:()=>"laptop"},"node:path":{join:(...t)=>t.join("/").replace(/\/+/g,"/")},"node:url":{fileURLToPath:(t)=>t.pathname},"node:util":{promisify:(t)=>t},"node:http":{createServer:(...t)=>({listen(e,n,o){_n.set(e,t.pop()),o()},on(){}})},"node:readline":{createInterface:({input:t})=>({on:(e,n)=>t.push(n)})},"node:crypto":{createHash:()=>{let t=[],e={update(n){return t.push(typeof n==="string"?jn(n):n),e},digest:(n)=>new G(Qe(G.concat(t))).toString(n)};return e},randomBytes:(t)=>crypto.getRandomValues(new G(t)),timingSafeEqual:(t,e)=>{if(t.length!==e.length)throw RangeError("Input buffers must have the same byte length");let n=0;for(let o=0;o<t.length;o++)n|=t[o]^e[o];return n===0}},"node:child_process":{execFile:dr,spawnSync:(t,e)=>he.print(e.at(-1)),spawn:(t,e)=>{let n=[],o=he.watchUsb(e[3],e[4],(r)=>n.forEach((s)=>s(r)));return{stdout:n,on(){},kill:o}}}},hr=Object.getPrototypeOf(async()=>{}).constructor;function Ze(t,e,n={}){let o=[],r=e.replace(/^#!.*\n/,"").replace(/import\s*(\{[^}]+\})\s*from\s*'([^']+)';/g,"const $1 = need('$2');").replace(/^export ((?:async )?(?:const|function|class)) (\w+)/gm,(s,i,a)=>(o.push(a),`${i} ${a}`)).replaceAll("import.meta.url",`'file:///app/${t}'`);return new hr("need","process","console","Buffer","setTimeout",`${r}
return { ${o.join(", ")} };`)((s)=>Ce[s],{env:{},pid:1,argv:[],...n.process},n.console??console,G,(s,i)=>N.after(i,s))}var L={to:(t)=>btoa(String.fromCharCode(...new Uint8Array(t))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,""),from:(t)=>Uint8Array.from(atob(t.replace(/-/g,"+").replace(/_/g,"/")),(e)=>e.charCodeAt(0))},K=(...t)=>Uint8Array.from(t.flatMap((e)=>[...e])),Oe=async(t)=>new Uint8Array(await crypto.subtle.digest("SHA-256",typeof t==="string"?new TextEncoder().encode(t):t));function De(t){let e=(n,o)=>o<24?[n<<5|o]:o<256?[n<<5|24,o]:[n<<5|25,o>>8,o&255];if(typeof t==="number")return Uint8Array.from(t<0?e(1,-1-t):e(0,t));if(typeof t==="string"){let n=new TextEncoder().encode(t);return K(e(3,n.length),n)}if(t instanceof Uint8Array)return K(e(2,t.length),t);if(Array.isArray(t))return K(e(4,t.length),...t.map(De));return K(e(5,t.size),...[...t].flatMap(([n,o])=>[De(n),De(o)]))}function je(t,e=0){let n=t[e]>>5,o=t[e]&31;if(e++,o===24)o=t[e++];else if(o===25)o=t[e]<<8|t[e+1],e+=2;else if(o>25)throw Error("bad data");if(n===0)return[o,e];if(n===1)return[-1-o,e];if(n===2)return[t.slice(e,e+o),e+o];if(n===3)return[new TextDecoder().decode(t.slice(e,e+o)),e+o];if(n===4){let r=[];for(let s=0;s<o;s++){let[i,a]=je(t,e);r.push(i),e=a}return[r,e]}if(n===5){let r=new Map;for(let s=0;s<o;s++){let[i,a]=je(t,e),[l,f]=je(t,a);r.set(i,l),e=f}return[r,e]}throw Error("bad data")}var fr=(t)=>{let e=(o)=>{let r=0;while(r<o.length-1&&!o[r])r++;let s=o.slice(r),i=s[0]&128?K([0],s):s;return K([2,i.length],i)},n=K(e(t.slice(0,32)),e(t.slice(32)));return K([48,n.length],n)},pr=(t)=>{let e=new Uint8Array(64),n=2;for(let o of[32,64]){let r=t[n+1],s=t.slice(n+2,n+2+r);while(s.length>32)s=s.slice(1);e.set(s,o-s.length),n+=2+r}return e},Fn={name:"ECDSA",namedCurve:"P-256"},Hn={name:"ECDSA",hash:"SHA-256"},Kn=[],Jn=29,Vn=(t,e,n)=>new TextEncoder().encode(JSON.stringify({type:t,challenge:L.to(e),origin:n,crossOrigin:!1}));async function Xe(t,e){let n=await crypto.subtle.generateKey(Fn,!0,["sign","verify"]),o=new Uint8Array(await crypto.subtle.exportKey("raw",n.publicKey)),r=crypto.getRandomValues(new Uint8Array(20));Kn.push({id:r,rpId:t.rp.id,user:new Uint8Array(t.user.id),name:t.user.name,key:n.privateKey});let s=De(new Map([[1,2],[3,-7],[-1,1],[-2,o.slice(1,33)],[-3,o.slice(33)]])),i=K(await Oe(t.rp.id),[Jn|64,0,0,0,0],new Uint8Array(16),[0,r.length],r,s);return{id:L.to(r),rawId:r.buffer,type:"public-key",response:{clientDataJSON:Vn("webauthn.create",t.challenge,e),attestationObject:De(new Map([["fmt","none"],["attStmt",new Map],["authData",i]])),getTransports:()=>["hybrid","internal"]}}}var zn=(t)=>Kn.findLast((e)=>e.rpId===t.rpId&&(!t.allowCredentials?.length||t.allowCredentials.some((n)=>L.to(n.id)===L.to(e.id))));async function Gn(t,e,n){let o=K(await Oe(t.rpId),[Jn,0,0,0,0]),r=Vn("webauthn.get",e.challenge,n),s=fr(new Uint8Array(await crypto.subtle.sign(Hn,t.key,K(o,await Oe(r)))));return{id:L.to(t.id),rawId:t.id,type:"public-key",response:{clientDataJSON:r,authenticatorData:o,signature:s,userHandle:t.user}}}var Et=(t)=>L.to(crypto.getRandomValues(new Uint8Array(t)));async function qn(t,{response:e,expectedChallenge:n,expectedOrigin:o,expectedRPID:r},s){let i=JSON.parse(new TextDecoder().decode(L.from(e.response.clientDataJSON)));if(i.type!==t)throw Error(`Unexpected ${t} response type: ${i.type}`);if(!await n(i.challenge))throw Error("Custom challenge verifier returned false");if(i.origin!==o)throw Error(`Unexpected response origin "${i.origin}", expected "${o}"`);if(L.to(s.slice(0,32))!==L.to(await Oe(r)))throw Error("Unexpected RP ID hash");if(!(s[32]&1))throw Error("User not present");if(!(s[32]&4))throw Error("User verification required, but user could not be verified")}var Wn={generateRegistrationOptions:async({rpName:t,rpID:e,userName:n,userDisplayName:o,excludeCredentials:r,authenticatorSelection:s})=>({challenge:Et(32),rp:{name:t,id:e},user:{id:Et(32),name:n,displayName:o},pubKeyCredParams:[-8,-7,-257].map((i)=>({alg:i,type:"public-key"})),timeout:60000,attestation:"none",excludeCredentials:r.map((i)=>({...i,type:"public-key"})),authenticatorSelection:s}),generateAuthenticationOptions:async({rpID:t,userVerification:e,allowCredentials:n})=>({rpId:t,challenge:Et(32),allowCredentials:n.map((o)=>({...o,type:"public-key"})),timeout:60000,userVerification:e}),async verifyRegistrationResponse(t){let n=je(L.from(t.response.response.attestationObject))[0].get("authData");await qn("webauthn.create",t,n);let o=n[53]<<8|n[54];return{verified:!0,registrationInfo:{credential:{id:L.to(n.slice(55,55+o)),publicKey:n.slice(55+o),counter:0,transports:t.response.response.transports}}}},async verifyAuthenticationResponse(t){let e=t.response.response,n=L.from(e.authenticatorData);await qn("webauthn.get",t,n);let o=je(t.credential.publicKey)[0],r=await crypto.subtle.importKey("raw",K([4],o.get(-2),o.get(-3)),Fn,!1,["verify"]);return{verified:await crypto.subtle.verify(Hn,r,pr(L.from(e.signature)),K(n,await Oe(L.from(e.clientDataJSON)))),authenticationInfo:{newCounter:0}}}};var Yn=`// Serves the unlock page on localhost. \`tailscale serve\` puts HTTPS in front of it.
import { spawn } from 'node:child_process';
import { readFileSync, watch } from 'node:fs';
import { createServer } from 'node:http';
import { createInterface } from 'node:readline';
import {
  generateAuthenticationOptions, generateRegistrationOptions,
  verifyAuthenticationResponse, verifyRegistrationResponse,
} from '@simplewebauthn/server';
import { randomBytes } from 'node:crypto';
import { LAN_PORT, PORT, STATE, config, enrollTokenValid, load, localAnswerValid, localUrl, newLocalKey, newShortcutKey, phoneNearby, remove, save, shortcutKeyValid, unlockScreen, usbScript } from './lib.js';

const { origin } = config();
if (!origin) throw new Error('No origin in config.json');
const { hostname: rpID, host } = new URL(origin);
const file = (name) => readFileSync(new URL(name, import.meta.url));
const page = file('page.html');
const icon = file('icon.png');
const worker = file('sw.js');
const shortcutPage = file('shortcut.html');
const localPage = file('local.html');

// Each challenge works once, and only for the purpose it was made for. Unlock challenges
// last a week and survive restarts, because the phone keeps one ready for its next visit.
const LIFETIME = { register: 120_000, unlock: 7 * 24 * 3600_000 };
const challenges = new Map(load('challenges.json', []));
const saveChallenges = () => save('challenges.json', [...challenges]);
function addChallenge(challenge, purpose) {
  const now = Date.now();
  for (const [c, v] of challenges) if (v.expires < now) challenges.delete(c);
  if (challenges.size >= 100) challenges.delete(challenges.keys().next().value);
  challenges.set(challenge, { purpose, expires: now + LIFETIME[purpose] });
  saveChallenges();
}
function takeChallenge(challenge, purpose) {
  const found = challenges.get(challenge);
  if (!found) return false;
  challenges.delete(challenge);
  saveChallenges(); // before anything is unlocked, so it can never be used again
  return found.purpose === purpose && found.expires >= Date.now();
}

// The Bluetooth check starts while Face ID is still on screen. Its answer counts for 10
// seconds, and only a "yes" is reused, so moving closer and trying again works. Opening the
// page or a shortcut starts a new one, or an old answer could run out during Face ID.
let check = null;
let opened = 0;
function startCheck(maxAge = 10_000) {
  if (check && (!check.done || (check.near && Date.now() - check.done < maxAge))) return check;
  const c = { done: 0, near: false };
  c.result = phoneNearby().catch((e) => {
    console.error(\`bluetooth check: \${e.message}\`);
    return { near: false, reason: 'not-seen' };
  }).then((r) => { c.done = Date.now(); c.near = r.near; return r; });
  return (check = c);
}

function open() {
  opened = Date.now();
  startCheck(2000);
}

class Refused extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const NOT_NEAR = {
  'not-paired': 'Pair this iPhone with the laptop over Bluetooth first.',
  'not-seen': 'Your iPhone isn’t near the laptop, or Bluetooth is off.',
  'too-far': 'Move your iPhone closer to the laptop.',
};

const api = {
  async '/api/register/options'({ token }) {
    if (!enrollTokenValid(token, 'passkey')) throw new Refused(403, 'This setup link has expired. Make a new one on the laptop.');
    const options = await generateRegistrationOptions({
      rpName: 'Laptop unlock', rpID, userName: 'Laptop unlock', userDisplayName: 'Laptop unlock',
      excludeCredentials: load('passkeys.json', []).map(({ id, transports }) => ({ id, transports })),
      authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
    });
    addChallenge(options.challenge, 'register');
    return options;
  },

  async '/api/register/verify'({ token, response }) {
    if (!enrollTokenValid(token, 'passkey')) throw new Refused(403, 'This setup link has expired. Make a new one on the laptop.');
    const { verified, registrationInfo } = await verifyRegistrationResponse({
      response, expectedOrigin: origin, expectedRPID: rpID, requireUserVerification: true,
      expectedChallenge: (c) => takeChallenge(c, 'register'),
    });
    // Checked again because another request may have used the link in the meantime.
    if (!verified || !enrollTokenValid(token, 'passkey')) throw new Refused(403, 'The passkey could not be verified.');
    remove('enroll.json');
    const { id, publicKey, counter, transports } = registrationInfo.credential;
    save('passkeys.json', [...load('passkeys.json', []), {
      id, publicKey: Buffer.from(publicKey).toString('base64url'), counter, transports, created: new Date().toISOString(),
    }]);
    console.log('passkey registered');
    return { ok: true };
  },

  async '/api/unlock/options'({ check: wanted = true }) {
    const options = await generateAuthenticationOptions({
      rpID, userVerification: 'required',
      // Naming the passkey, and that it is on this phone, skips the iPhone's list of choices
      allowCredentials: load('passkeys.json', []).map(({ id }) => ({ id, transports: ['internal'] })),
    });
    addChallenge(options.challenge, 'unlock');
    if (wanted) open();
    return options;
  },

  async '/api/unlock/verify'({ response }) {
    const passkey = load('passkeys.json', []).find((p) => p.id === response?.id);
    if (!passkey) throw new Refused(403, 'This passkey isn’t registered on the laptop.');
    const { verified, authenticationInfo } = await verifyAuthenticationResponse({
      response, expectedOrigin: origin, expectedRPID: rpID, requireUserVerification: true,
      expectedChallenge: (c) => {
        if (takeChallenge(c, 'unlock')) return true;
        throw new Refused(409, 'That request had expired. Tap to try again.');
      },
      credential: { ...passkey, publicKey: new Uint8Array(Buffer.from(passkey.publicKey, 'base64url')) },
    });
    if (!verified) throw new Refused(403, 'The passkey could not be verified.');
    save('passkeys.json', load('passkeys.json', []).map((p) => (p.id === passkey.id ? { ...p, counter: authenticationInfo.newCounter } : p)));

    return { result: await unlockIfNear('passkey') };
  },

  async '/api/shortcut/key'({ token }) {
    if (!enrollTokenValid(token, 'shortcut')) throw new Refused(403, 'This setup link has expired. Make a new one on the laptop.');
    remove('enroll.json');
    console.log('shortcut key created');
    return { key: newShortcutKey() };
  },

  async '/api/local/key'({ token }) {
    if (!enrollTokenValid(token, 'local')) throw new Refused(403, 'This setup link has expired. Make a new one on the laptop.');
    remove('enroll.json');
    console.log('local shortcut key created');
    return { key: newLocalKey(), url: localUrl };
  },
};

async function unlockIfNear(source, from = opened) {
  const answered = Date.now();
  const nearby = await startCheck().result;
  if (!nearby.near) {
    console.log(\`\${source} ok, not unlocking: \${nearby.reason} (signal \${nearby.rssi ?? 'none'})\`);
    throw new Refused(403, NOT_NEAR[nearby.reason]);
  }
  const result = await unlockScreen();
  console.log(\`\${source}: \${result} (signal \${nearby.rssi}, bluetooth \${nearby.ms} ms, open to Face ID answer \${from ? answered - from : '?'} ms, then \${Date.now() - answered} ms)\`);
  return result;
}

// Called by the iPhone shortcut, which asks for Face ID between the two. The laptop can't
// see that happen: here the key and the Bluetooth check are what count. Answers are plain
// text, because the shortcut shows them as a notification.
const shortcutApi = {
  async '/api/shortcut/ready'() {
    open();
    return 'Ready';
  },
  async '/api/shortcut/unlock'() {
    return (await unlockIfNear('shortcut')) === 'unlocked' ? 'Laptop unlocked' : 'The laptop was already unlocked';
  },
};

async function readJson(req) {
  if (!/^application\\/json\\b/.test(req.headers['content-type'] || '')) throw new Refused(415, 'Expected JSON.');
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 65536) throw new Refused(413, 'Request too large.');
    chunks.push(chunk);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString());
    if (body && typeof body === 'object') return body;
  } catch {}
  throw new Refused(400, 'Invalid JSON.');
}

const server = createServer(async (req, res) => {
  const send = (status, type, body) => {
    res.writeHead(status, {
      'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer',
      'content-security-policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self'; connect-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    });
    res.end(body);
  };
  let shortcut = false;
  const json = (status, value) => shortcut ? send(status, 'text/plain; charset=utf-8', value.error ?? value) : send(status, 'application/json', JSON.stringify(value));
  try {
    if (req.headers.host !== host) return json(421, { error: 'Wrong address.' });
    const path = req.url.split('?')[0];
    if (req.method === 'GET' && path === '/') return send(200, 'text/html; charset=utf-8', page);
    if (req.method === 'GET' && path === '/shortcut') return send(200, 'text/html; charset=utf-8', shortcutPage);
    if (req.method === 'GET' && path === '/local') return send(200, 'text/html; charset=utf-8', localPage);
    if (req.method === 'GET' && path === '/sw.js') return send(200, 'text/javascript', worker);
    if (req.method === 'GET' && path === '/icon.png') return send(200, 'image/png', icon);
    shortcut = Object.hasOwn(shortcutApi, path);
    if (shortcut && req.method === 'POST') {
      // Browsers always say which site a request comes from. The Shortcuts app doesn't.
      if (req.headers.origin !== undefined) return json(403, { error: 'Only for the shortcut.' });
      if (!shortcutKeyValid((await readJson(req)).key)) {
        console.log('shortcut refused: wrong key');
        throw new Refused(403, 'Wrong key. Set the shortcut up again.');
      }
      return json(200, await shortcutApi[path]());
    }
    if (req.method !== 'POST' || !Object.hasOwn(api, path)) return json(404, { error: 'Not found.' });
    if (req.headers.origin !== origin) return json(403, { error: 'Wrong origin.' });
    json(200, await api[path](await readJson(req)));
  } catch (e) {
    if (e instanceof Refused) return json(e.status, { error: e.message });
    console.error(\`\${req.url}: \${e.message}\`);
    // Bad passkey data also lands here, so give nothing away beyond "it failed".
    json(500, { error: 'That didn’t work. Try again, or use your password.' });
  }
});
server.requestTimeout = 30_000;
server.listen(PORT, '127.0.0.1', () => console.log(\`serving \${origin} from 127.0.0.1:\${PORT}\`));

// The fast way in, straight over the shared Wi-Fi or hotspot. This is plain HTTP, so nothing
// secret may cross it: /start gives out a one-time number, and /unlock/<answer> takes
// SHA-256(key + number). Overhearing an answer is useless, because each number works once.
const numbers = new Map();
let lastStart = 0;
async function local(path) {
  if (!load('local.json', null)) throw new Refused(404, 'The local shortcut isn’t set up.');
  const now = Date.now();
  for (const [n, given] of numbers) if (now - given > 60_000) numbers.delete(n);
  if (path === '/start') {
    if (numbers.size >= 200) throw new Refused(429, 'Too many tries. Wait a minute.');
    // Anyone on the Wi-Fi can ask for a number, so don't let that keep Bluetooth busy
    if (now - lastStart > 2000) startCheck(2000);
    lastStart = now;
    const number = randomBytes(16).toString('hex');
    numbers.set(number, now);
    console.log('local shortcut: started');
    return number;
  }
  const answer = path.match(/^\\/unlock\\/(.*)$/)?.[1];
  if (answer === undefined) throw new Refused(404, 'Not found.');
  const number = [...numbers.keys()].find((n) => localAnswerValid(answer, n));
  if (!number) {
    const why = !answer ? 'no hash' : /^[0-9a-f]{64}$/i.test(answer) ? 'wrong key or expired number' : 'not SHA256';
    console.log(\`local shortcut refused: \${why}\`);
    throw new Refused(403, {
      'no hash': 'The hash is missing from the end of the second address.',
      'not SHA256': 'Set Generate Hash to SHA256.',
    }[why] ?? 'Wrong key, or it took over a minute. Try again.');
  }
  const given = numbers.get(number);
  numbers.delete(number);
  return (await unlockIfNear('local shortcut', given)) === 'unlocked' ? 'Laptop unlocked' : 'The laptop was already unlocked';
}
const localServer = createServer({ connectionsCheckingInterval: 5000 }, async (req, res) => {
  const send = (status, text) => {
    res.writeHead(status, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff',
      connection: 'close', // so finished connections never crowd out the phone
    });
    res.end(text);
  };
  try {
    if (req.method !== 'GET') throw new Refused(405, 'Set Method to GET.');
    send(200, await local(req.url));
  } catch (e) {
    if (e instanceof Refused) return send(e.status, e.message);
    console.error(\`local: \${e.message}\`);
    send(500, 'That didn’t work. Use your password.');
  }
});
localServer.requestTimeout = localServer.headersTimeout = 10_000;
localServer.maxConnections = 40;
localServer.on('error', (e) => console.error(\`local shortcut is off: \${e.message}\`)); // the page still works
localServer.listen(LAN_PORT, '0.0.0.0', () => console.log(\`local shortcut on port \${LAN_PORT}\`));

// The way in over the USB cable. usb.py watches the iPhone and reports when it is unlocked.
// There is no Bluetooth check here: the cable shows that the iPhone is near, and usb.py has
// already made it prove with its certificate that it is the right one.
let usb = null;
function followUsb() {
  let wanted;
  try { wanted = config().usb; } catch (e) { return console.error(\`usb: \${e.message}\`); }
  const key = wanted ? \`\${wanted.id} \${wanted.certificate}\` : null;
  if (usb?.key === key || (!usb && !key)) return;
  usb?.child.kill();
  usb = null;
  if (!key) return console.log('usb: off');
  const child = spawn('python3', ['-I', usbScript, 'watch', wanted.id, wanted.certificate], { stdio: ['pipe', 'pipe', 'inherit'] });
  const current = (usb = { key, child });
  console.log('usb: on');
  child.on('error', (e) => console.error(\`usb: \${e.message}\`));
  child.on('close', () => {
    if (usb !== current) return;
    usb = null;
    console.error('usb: stopped, starting again');
    setTimeout(followUsb, 5000);
  });
  createInterface({ input: child.stdout }).on('line', async (line) => {
    if (usb !== current) return;
    try {
      const { event, text, phone } = JSON.parse(line);
      if (event === 'unlocked') {
        const start = Date.now();
        console.log(\`usb: \${await unlockScreen()} (\${Date.now() - start} ms after the iPhone)\`);
      } else console.log(\`usb: \${text ?? (event === 'locked' ? 'the iPhone was locked' : \`watching, the iPhone is \${phone}\`)}\`);
    } catch (e) {
      console.error(\`usb: \${e.message}\`);
    }
  });
}
followUsb();
// "phone-unlock usb on" and "off" work at once
watch(STATE, (_, name) => { if (!name || name === 'config.json') followUsb(); });
`;var Qn=`// Shared by server.js and cli.js: settings, stored files, Bluetooth and the lock screen.
import { execFile } from 'node:child_process';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { chmodSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, hostname } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export const PORT = Number(process.env.PHONE_UNLOCK_PORT || 8378);
export const LAN_PORT = Number(process.env.PHONE_UNLOCK_LAN_PORT || 8379);
export const STATE = process.env.PHONE_UNLOCK_STATE || join(homedir(), '.local/state/phone-unlock');

// --- stored files (readable by this user only) ---
export function load(name, fallback) {
  try {
    return JSON.parse(readFileSync(join(STATE, name), 'utf8'));
  } catch (e) {
    if (e.code === 'ENOENT') return fallback;
    throw e;
  }
}
export function save(name, value) {
  mkdirSync(STATE, { recursive: true, mode: 0o700 });
  chmodSync(STATE, 0o700);
  const tmp = join(STATE, \`.\${name}.\${process.pid}\`);
  writeFileSync(tmp, JSON.stringify(value, null, 2) + '\\n', { mode: 0o600 });
  renameSync(tmp, join(STATE, name));
}
export const remove = (name) => rmSync(join(STATE, name), { force: true });

// config.json: { origin, bluetoothAddress, minRssi, usb }. Without minRssi, being in range is
// enough. usb is { id, certificate } of the iPhone that may unlock by cable, or missing when off.
export const config = () => load('config.json', {});

// --- one-time setup links, for a passkey or for the shortcut's key ---
export const hash = (s) => createHash('sha256').update(String(s)).digest('hex');
const sameHash = (secret, saved) => typeof secret === 'string' && timingSafeEqual(Buffer.from(hash(secret)), Buffer.from(saved));
export function newSetupToken(purpose) {
  const token = randomBytes(24).toString('base64url');
  save('enroll.json', { purpose, hash: hash(token), expires: Date.now() + 15 * 60_000 });
  return token;
}
export function enrollTokenValid(token, purpose) {
  const saved = load('enroll.json', null);
  return !!saved && saved.purpose === purpose && Date.now() <= saved.expires && sameHash(token, saved.hash);
}

// --- the shortcut's key; only its hash is stored ---
export function newShortcutKey() {
  const key = randomBytes(32).toString('base64url');
  save('shortcut.json', { hash: hash(key), created: new Date().toISOString() });
  return key;
}
export function shortcutKeyValid(key) {
  const saved = load('shortcut.json', null);
  return !!saved && sameHash(key, saved.hash);
}

// --- the local shortcut's key. It has to be readable here, because the phone never sends
// it: it sends SHA-256(key + one-time number), which is worked out again on this side. ---
export const localUrl = \`http://\${hostname()}.local:\${LAN_PORT}\`;
export function newLocalKey() {
  const key = randomBytes(32).toString('base64url');
  save('local.json', { key, created: new Date().toISOString() });
  return key;
}
export function localAnswerValid(answer, number) {
  const saved = load('local.json', null);
  if (!saved || !/^[0-9a-f]{64}$/i.test(answer)) return false;
  // A space or line break between the two is an easy slip when building the shortcut
  return ['', ' ', '\\n'].map((gap) => hash(saved.key + gap + number))
    .some((right) => timingSafeEqual(Buffer.from(answer.toLowerCase()), Buffer.from(right)));
}

// --- Bluetooth: is the paired iPhone in range? ---
async function deviceProperty(address, name) {
  const path = \`/org/bluez/hci0/dev_\${address.replaceAll(':', '_')}\`;
  try {
    const { stdout } = await run('busctl', ['--json=short', 'get-property', 'org.bluez', path, 'org.bluez.Device1', name], { timeout: 2000 });
    return JSON.parse(stdout).data;
  } catch {
    return null;
  }
}

// near.py makes the phone prove itself with its pairing key, so this is a live answer.
// (BlueZ's own signal reading is no use here: it can be left over from an earlier scan.)
export async function phoneNearby() {
  const { bluetoothAddress: address, minRssi } = config();
  if (!address || (await deviceProperty(address, 'Paired')) !== true) return { near: false, reason: 'not-paired' };
  const script = fileURLToPath(new URL('near.py', import.meta.url));
  const { stdout } = await run('python3', ['-I', script, address, '8'], { timeout: 12_000 });
  const { near, rssi, ms, error } = JSON.parse(stdout);
  if (!near) return { near: false, reason: 'not-seen', ms, error };
  if (minRssi !== undefined && (rssi === null || rssi < minRssi)) return { near: false, reason: 'too-far', rssi, ms };
  return { near: true, rssi, ms };
}

// --- USB: the iPhone on the cable, see usb.py ---
export const usbScript = fileURLToPath(new URL('usb.py', import.meta.url));
export async function connectedPhone() {
  const { stdout } = await run('python3', ['-I', usbScript, 'setup'], { timeout: 20_000 });
  const phone = JSON.parse(stdout);
  if (phone.error) throw new Error(phone.error);
  return phone;
}

export async function pairedPhones() {
  const { stdout } = await run('bluetoothctl', ['devices', 'Paired'], { timeout: 5000 });
  const phones = [];
  for (const [, address, name] of stdout.matchAll(/^Device ([0-9A-F:]{17}) (.*)$/gm)) {
    if ((await deviceProperty(address, 'Icon')) === 'phone') phones.push({ address, name });
  }
  return phones;
}

// --- lock screen ---
export async function isLocked() {
  const { stdout } = await run('hyprctl', ['-j', 'locked'], { timeout: 3000 });
  return JSON.parse(stdout).locked === true;
}
export async function unlockScreen() {
  if (!(await isLocked())) return 'already-unlocked';
  const { stdout } = await run('qs', ['list', '--all', '--json'], { timeout: 3000 });
  const shell = JSON.parse(stdout).find((i) => i.shell_id === 'ambxst');
  if (!shell) throw new Error('Ambxst is not running');
  await run('qs', ['ipc', '--pid', String(shell.pid), 'call', 'lockscreen', 'unlock'], { timeout: 5000 });
  for (let i = 0; i < 20; i++) {
    if (!(await isLocked())) return 'unlocked';
    await sleep(150);
  }
  throw new Error('Ambxst accepted the unlock, but the screen is still locked');
}
`;var Zn=`#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { config, connectedPhone, load, newSetupToken, pairedPhones, phoneNearby, remove, save } from './lib.js';

const [command, arg] = process.argv.slice(2);
function showLink(path, purpose) {
  const url = \`\${config().origin}\${path}#setup=\${newSetupToken(purpose)}\`;
  spawnSync('qrencode', ['-t', 'UTF8', '-m', '2', url], { stdio: 'inherit' });
  console.log(url);
}
const commands = {
  // One-time setup links, also as a QR code. They work once, for 15 minutes.
  enroll() { showLink('/', 'passkey'); },
  // The page behind this one gives the iPhone a new shortcut key; an older key stops working.
  shortcut() {
    if (arg === 'off') { remove('shortcut.json'); return console.log('The shortcut can no longer unlock the laptop.'); }
    showLink('/shortcut', 'shortcut');
  },
  // The same for the faster shortcut that works over the shared Wi-Fi or hotspot.
  local() {
    if (arg === 'off') { remove('local.json'); return console.log('The local shortcut can no longer unlock the laptop.'); }
    showLink('/local', 'local');
  },
  // Unlock the laptop whenever this iPhone is unlocked while it is on the USB cable.
  async usb() {
    const { usb, ...rest } = config();
    if (arg === 'off') { save('config.json', rest); return console.log('The USB cable can no longer unlock the laptop.'); }
    if (arg !== 'on') return console.log(\`Unlocking over USB is \${usb ? 'on' : 'off'}. Change it with: phone-unlock usb on | off\`);
    const phone = await connectedPhone();
    if (rest.bluetoothAddress && phone.bluetoothAddress !== rest.bluetoothAddress) throw new Error('This is not the iPhone you chose for Bluetooth.');
    save('config.json', { ...rest, usb: { id: phone.id, certificate: phone.certificate } });
    console.log(\`On for \${phone.name}. While it is plugged in, unlocking it also unlocks the laptop.\`);
  },
  // Choose which paired phone has to be nearby.
  async bluetooth() {
    const phones = await pairedPhones();
    const phone = arg ? phones.find((p) => p.address === arg.toUpperCase()) : phones.length === 1 && phones[0];
    if (phone) {
      save('config.json', { ...config(), bluetoothAddress: phone.address });
      return console.log(\`Using \${phone.name} (\${phone.address})\`);
    }
    console.log(phones.length ? 'Pick one: phone-unlock bluetooth <address>' : 'No paired phone found. Pair your iPhone with this laptop first.');
    for (const p of phones) console.log(\`  \${p.address}  \${p.name}\`);
    process.exitCode = 1;
  },
  // Run the nearby check once and show the signal strength.
  async near() { console.log(await phoneNearby()); },
  // Set the weakest signal that counts as nearby, from -100 to 0. "off" accepts anything in range.
  range() {
    if (arg === 'off') {
      const { minRssi, ...rest } = config();
      save('config.json', rest);
      return console.log('Anywhere in Bluetooth range counts as nearby');
    }
    const minRssi = arg ? Number(arg) : NaN;
    if (!Number.isInteger(minRssi) || minRssi > 0 || minRssi < -100) throw new Error('Give a whole number from -100 (far) to 0 (close), or off');
    save('config.json', { ...config(), minRssi });
    console.log(\`Nearby now means a signal of \${minRssi} or stronger\`);
  },
  status() {
    const { bluetoothAddress, minRssi, origin, usb } = config();
    console.log({ origin, passkeys: load('passkeys.json', []).map((p) => p.created), bluetoothAddress, minRssi, shortcutKey: load('shortcut.json', {}).created, localKey: load('local.json', {}).created, usb: usb ? 'on' : 'off' });
  },
  // Forget every passkey, both shortcuts' keys and the USB phone, for example after losing it.
  revoke() { const { usb, ...rest } = config(); if (usb) save('config.json', rest); remove('passkeys.json'); remove('enroll.json'); remove('shortcut.json'); remove('local.json'); console.log('All passkeys and shortcut keys removed, and USB turned off. Only the password unlocks the laptop now.'); },
};
if (!Object.hasOwn(commands, command ?? '')) {
  console.log('Usage: phone-unlock enroll | shortcut [off] | local [off] | usb [on|off] | bluetooth [address] | near | range <signal|off> | status | revoke');
  process.exit(command ? 1 : 0);
}
try {
  await commands[command]();
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
`;var Xn=`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Unlock">
<link rel="apple-touch-icon" href="/icon.png">
<link rel="icon" href="/icon.png">
<title>Unlock laptop</title>
<style>
  :root { color-scheme: light dark; --bg: #f4f4f6; --fg: #17171a; --dim: #62626b; --btn: #17171a; --btn-fg: #fff; --bad: #b3261e; }
  @media (prefers-color-scheme: dark) { :root { --bg: #101013; --fg: #f3f3f5; --dim: #a0a0aa; --btn: #f3f3f5; --btn-fg: #101013; --bad: #ff8a80; } }
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100dvh; background: var(--bg); color: var(--fg); font: 17px/1.45 -apple-system, system-ui, sans-serif;
    display: flex; flex-direction: column; justify-content: flex-end; padding: 24px 24px calc(40px + env(safe-area-inset-bottom)); }
  main { width: 100%; max-width: 420px; margin: 0 auto; }
  h1 { font-size: 30px; line-height: 1.15; margin: 0 0 8px; letter-spacing: -.02em; }
  p { margin: 0 0 32px; color: var(--dim); min-height: 3em; }
  p.bad { color: var(--bad); }
  button { width: 100%; min-height: 60px; border: 0; border-radius: 16px; background: var(--btn); color: var(--btn-fg); font: inherit; font-weight: 600; font-size: 19px; }
  button:disabled { opacity: .5; }
  button:focus-visible { outline: 3px solid #4a8cff; outline-offset: 3px; }
</style>
</head>
<body>
<main>
  <h1 id="title">Unlock laptop</h1>
  <p id="text" role="status">Keep your iPhone near the laptop.</p>
  <button id="go">Unlock with Face ID</button>
</main>
<script>
const $ = (id) => document.getElementById(id);
const toBytes = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const toText = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '');
let token = new URLSearchParams(location.hash.slice(1)).get('setup');

function show(title, text, bad) {
  $('title').textContent = title;
  $('text').textContent = text;
  $('text').className = bad ? 'bad' : '';
}
async function post(path, body = {}) {
  let res;
  try {
    res = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  } catch {
    throw new Error('Can’t reach the laptop. Check that it’s awake and that Tailscale is on.');
  }
  const data = await res.json().catch(() => ({ error: 'Can’t reach the laptop right now.' }));
  if (!res.ok) throw new Error(data.error);
  return data;
}

async function register() {
  const o = await post('/api/register/options', { token });
  const c = await navigator.credentials.create({ publicKey: { ...o,
    challenge: toBytes(o.challenge), user: { ...o.user, id: toBytes(o.user.id) },
    excludeCredentials: (o.excludeCredentials || []).map((x) => ({ ...x, id: toBytes(x.id) })) } });
  await post('/api/register/verify', { token, response: { id: c.id, rawId: toText(c.rawId), type: c.type, clientExtensionResults: {},
    response: { clientDataJSON: toText(c.response.clientDataJSON), attestationObject: toText(c.response.attestationObject),
      transports: c.response.getTransports ? c.response.getTransports() : [] } } });
  token = null;
  history.replaceState(null, '', '/');
  $('go').textContent = 'Unlock with Face ID';
  show('Passkey saved', 'Now tap Share, then Add to Home Screen, so it’s one tap away.');
}

// The request for the next visit is fetched ahead of time, so Face ID needn't wait for the network.
function takeSaved() {
  try {
    const { options, expires } = JSON.parse(localStorage.getItem('next'));
    localStorage.removeItem('next');
    return Date.now() < expires ? options : null;
  } catch { return null; }
}
function saveNext(options) {
  try { localStorage.setItem('next', JSON.stringify({ options, expires: Date.now() + 6 * 24 * 3600e3 })); } catch {}
}

async function unlock() {
  const saved = takeSaved();
  // Sent either way: it also starts the laptop's Bluetooth check while Face ID is showing.
  const fresh = post('/api/unlock/options');
  if (saved) fresh.then(saveNext, () => {});
  const o = saved || await fresh;
  if (!saved) post('/api/unlock/options', { check: false }).then(saveNext, () => {});
  performance.mark('prompt');
  const c = await navigator.credentials.get({ publicKey: { ...o, challenge: toBytes(o.challenge),
    allowCredentials: (o.allowCredentials || []).map((x) => ({ ...x, id: toBytes(x.id) })) } });
  show('Unlocking…', 'Checking that your iPhone is near the laptop.');
  const { result } = await post('/api/unlock/verify', { response: { id: c.id, rawId: toText(c.rawId), type: c.type, clientExtensionResults: {},
    response: { clientDataJSON: toText(c.response.clientDataJSON), authenticatorData: toText(c.response.authenticatorData),
      signature: toText(c.response.signature), userHandle: c.response.userHandle ? toText(c.response.userHandle) : undefined } } });
  if (result === 'unlocked') show('Unlocked', 'Your laptop is open.');
  else show('Already unlocked', 'The laptop wasn’t locked.');
}

if (navigator.serviceWorker) navigator.serviceWorker.register('/sw.js').catch(() => {});

if (token) {
  $('go').textContent = 'Create passkey';
  show('Set up unlock', 'Create a passkey on this iPhone. You’ll use Face ID to unlock the laptop.');
}
let busy = false;
async function start(automatic) {
  if (busy) return;
  busy = $('go').disabled = true;
  const setup = !!token;
  try {
    await (setup ? register() : unlock());
  } catch (e) {
    const failed = setup ? 'Not set up' : 'Still locked';
    // Safari can refuse a prompt nobody tapped for. That's no error: the button still works.
    if (e.name === 'NotAllowedError' && automatic) show('Unlock laptop', 'Tap the button to use Face ID.');
    else if (e.name === 'NotAllowedError') show(failed, 'Face ID was cancelled or timed out.', true);
    else if (e.name === 'InvalidStateError') show('Already set up', 'This iPhone already has a passkey for the laptop.');
    else show(failed, e.message, true);
  }
  busy = $('go').disabled = false;
}
$('go').addEventListener('click', () => start(false));

// Ask as soon as the page opens. A Home Screen page stays open in the background, so when
// it comes back, reload it: Safari allows one prompt without a tap each time a page loads.
if (!token) {
  let wasHidden = document.hidden;
  if (!wasHidden) start(true);
  document.addEventListener('visibilitychange', () => {
    if (busy) return; // the Face ID sheet itself must not cause a reload
    if (document.hidden) wasHidden = true;
    else if (wasHidden) location.reload();
  });
}
</script>
</body>
</html>
`;var eo=`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<link rel="icon" href="/icon.png">
<title>Build the fast shortcut</title>
<style>
  :root { color-scheme: light dark; --bg: #f4f4f6; --fg: #17171a; --dim: #62626b; --line: #d9d9de; --btn: #17171a; --btn-fg: #fff; --bad: #b3261e; }
  @media (prefers-color-scheme: dark) { :root { --bg: #101013; --fg: #f3f3f5; --dim: #a0a0aa; --line: #2c2c33; --btn: #f3f3f5; --btn-fg: #101013; --bad: #ff8a80; } }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--fg); font: 17px/1.45 -apple-system, system-ui, sans-serif; padding: 32px 20px calc(40px + env(safe-area-inset-bottom)); }
  main { max-width: 460px; margin: 0 auto; }
  h1 { font-size: 28px; line-height: 1.15; margin: 0 0 8px; letter-spacing: -.02em; }
  p { margin: 0 0 20px; color: var(--dim); }
  .bad { color: var(--bad); }
  ol { margin: 0; padding: 0 0 0 26px; }
  li { padding: 14px 0 14px 4px; border-top: 1px solid var(--line); }
  li::marker { font-weight: 600; }
  button { display: block; width: 100%; min-height: 50px; margin-top: 10px; border: 0; border-radius: 13px; background: var(--btn); color: var(--btn-fg); font: inherit; font-weight: 600; }
  button:focus-visible { outline: 3px solid #4a8cff; outline-offset: 3px; }
  [hidden] { display: none; }
</style>
</head>
<body>
<main>
  <h1>Build the fast shortcut</h1>
  <p id="text" role="status">Getting your key…</p>
  <button id="get" hidden>Try again</button>
  <ol id="steps" hidden>
    <li>In <b>Shortcuts</b>, tap <b>+</b>. Add <b>Get Contents of URL</b> and paste this address. Leave its other options alone.<button data-copy="start">Copy first address</button></li>
    <li>Add <b>Authenticate</b> from the Actions app.</li>
    <li>Add <b>If</b>, using the result of Authenticate, so it continues when that is <b>true</b>. The next four steps go inside the If.</li>
    <li>Add <b>Text</b> and paste the key. Right after it, with no space, insert the variable <b>Contents of URL</b>.<button data-copy="key">Copy key</button></li>
    <li>Add <b>Generate Hash</b> for that Text, and set its type to <b>SHA256</b>.</li>
    <li>Add a second <b>Get Contents of URL</b> and paste this address. Right after the last slash, insert the variable <b>Hash</b>.<button data-copy="unlock">Copy second address</button></li>
    <li>Add <b>Show Notification</b> with the second <b>Contents of URL</b> as its text.</li>
    <li>Name it <b>Unlock laptop fast</b>. In its details, under Privacy, turn off <b>Allow Running When Locked</b>.</li>
    <li>Lock the laptop and run it. Allow the local network, connections and notifications when asked.</li>
  </ol>
</main>
<script>
const $ = (id) => document.getElementById(id);
const values = {};
// Kept for this tab only, so switching to Shortcuts and back doesn't lose the key.
const memory = { get() { try { return sessionStorage.getItem('local'); } catch { return null; } }, set(v) { try { sessionStorage.setItem('local', v); } catch {} } };

async function getKey() {
  const token = new URLSearchParams(location.hash.slice(1)).get('setup');
  $('get').hidden = true;
  try {
    if (!memory.get()) {
      const res = await fetch('/api/local/key', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token }) })
        .catch(() => { throw new Error('Can’t reach the laptop. Check that Tailscale is on.'); });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      memory.set(JSON.stringify(data));
    }
    const { key, url } = JSON.parse(memory.get());
    Object.assign(values, { key, start: url + '/start', unlock: url + '/unlock/' });
    history.replaceState(null, '', '/local');
    $('text').textContent = 'Keep this tab open until you’re done. The key unlocks your laptop, so don’t share it or the shortcut.';
    $('steps').hidden = false;
  } catch (e) {
    $('text').textContent = e.message;
    $('text').className = 'bad';
    $('get').hidden = false;
  }
}
$('get').addEventListener('click', getKey);
for (const b of document.querySelectorAll('[data-copy]')) {
  const label = b.textContent;
  b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(values[b.dataset.copy]); b.textContent = 'Copied'; }
    catch { b.textContent = 'Couldn’t copy, tap again'; }
    setTimeout(() => { b.textContent = label; }, 1500);
  });
}
getKey();
</script>
</body>
</html>
`;var se="https://laptop.example",Ct="00:00:5E:00:53:01";var oo="/home/you/.local/state/phone-unlock/",p={locked:!0,far:0.1,cable:!1,phoneLocked:!1,checking:!1,signal:null,log:[],sent:[],shell:[],busy:!1},ro=[],v=()=>ro.forEach((t)=>t()),so=(t)=>ro.push(t),et={"/":String(Xn),"/local":String(eo)},Nt=(t)=>new Promise((e)=>N.after(t,e)),Rt=(t)=>t>0.8?null:-Math.round(t*72);he.run=async(t,e)=>{let n=[t,...e].join(" ");if(t==="hyprctl")return JSON.stringify({locked:p.locked});if(n.startsWith("qs list"))return JSON.stringify([{shell_id:"ambxst",pid:812}]);if(n.includes("call lockscreen unlock"))return p.locked=!1,v(),"";if(t==="busctl")return JSON.stringify({data:e.at(-1)==="Icon"?"phone":!0});if(t==="bluetoothctl")return`Device ${Ct} iPhone
`;if(n.endsWith("usb.py setup"))return JSON.stringify(p.cable?{id:"SAMPLE-0001",certificate:"sample",bluetoothAddress:Ct,name:"iPhone",locked:p.phoneLocked}:{error:"Plug in one iPhone."});if(n.includes("near.py")){p.checking=!0,v();let o=240+Math.round(Math.random()*420);await Nt(p.far>0.8?1500:o),p.checking=!1;let r=Rt(p.far),s=r===null?null:Math.min(0,r-Math.round(Math.random()*2));return p.signal=s,v(),JSON.stringify(s===null?{near:!1,rssi:s,error:"timed out",ms:8003}:{near:!0,rssi:s,ms:o})}throw Error(`${t}: command not found`)};he.watchUsb=(t,e,n)=>{let o=(l,f={})=>n(JSON.stringify({event:l,...f})),r=!1,s=null,i=!0,a=()=>{if(!i)return;if(p.cable!==r)r=p.cable,s=null;if(r&&p.locked){let l=p.phoneLocked;if(s&&!l)o("unlocked");else if(l&&s===!1)o("locked");else if(s===null)o("watching",{phone:l?"locked":"unlocked"});s=l}else s=null;N.after(200,a)};return a(),()=>{i=!1}};he.print=(t)=>{p.shell.push({code:t}),v()};var to=(t)=>(e)=>{if(p.log.push({at:new Date().toTimeString().slice(0,8),text:String(e),bad:t}),p.log.length>60)p.log.shift();v()},Pt=()=>io("config.json")?.minRssi??-100,io=(t)=>JSON.parse(z.get(oo+t)??"null"),kr=0;async function Ne(t,e,n=!1){let o={...e,id:++kr,over:t,again:n};if(p.sent.push(o),p.sent.length>40)p.sent.shift();return v(),await Nt(t==="wifi"?40:130),o.answer=await Tt(t==="wifi"?8379:8378,{...e,headers:t==="wifi"?{}:{host:"laptop.example",origin:se,"content-type":"application/json"}}),await Nt(t==="wifi"?20:60),v(),o.answer}async function Bt(t){let e=t.trim().split(/\s+/);if(!e[0]||p.busy)return;if(p.shell.push({text:t.trim(),kind:"typed"}),t.trim()==="clear")return p.shell=[],v();if(e[0]!=="phone-unlock")return p.shell.push({text:`${e[0]}: command not found`,kind:"bad"}),v();p.busy=!0,v(),await ao(e.slice(1)),p.busy=!1,v()}var no=(t)=>{if(typeof t==="string")return t;let e=(r)=>r===void 0?"undefined":Array.isArray(r)?r.length?`[ ${r.map(e).join(", ")} ]`:"[]":typeof r==="string"?`'${r}'`:String(r),n=Object.entries(t).map(([r,s])=>`${r}: ${e(s)}`),o=`{ ${n.join(", ")} }`;return o.length<=72?o:`{
  ${n.join(`,
  `)}
}`};class Mt extends Error{}var ao=(t)=>Ze("cli.js",String(Zn),{process:{argv:["node","phone-unlock",...t],exit:()=>{throw new Mt}},console:{log:(e)=>{p.shell.push({text:no(e)}),v()},error:(e)=>{p.shell.push({text:no(e),kind:"bad"}),v()}}}).catch((e)=>{if(!(e instanceof Mt))p.shell.push({text:String(e.message),kind:"bad"})}),tt="",lo=(t)=>{tt=t},co=(t)=>io("local.json")?.key===t;async function uo(){for(let[r,s]of[["page.html",et["/"]],["local.html",et["/local"]],["shortcut.html",""],["icon.png",""],["sw.js",""]])z.set(`/app/${r}`,s);z.set(`${oo}config.json`,JSON.stringify({origin:se,bluetoothAddress:Ct,minRssi:-30,usb:{id:"SAMPLE-0001",certificate:"sample"}})),Ce["@simplewebauthn/server"]=Wn,Ce["./lib.js"]=await Ze("lib.js",String(Qn)),await Ze("server.js",String(Yn),{console:{log:to(!1),error:to(!0)}});let t=async(r,s)=>JSON.parse((await Tt(8378,{method:"POST",path:r,headers:{host:"laptop.example",origin:se,"content-type":"application/json"},body:JSON.stringify(s)})).body),e=Ce["./lib.js"].newSetupToken("passkey"),n=await t("/api/register/options",{token:e}),o=await Xe({...n,challenge:L.from(n.challenge),user:{...n.user,id:L.from(n.user.id)}},se);await t("/api/register/verify",{token:e,response:{id:o.id,rawId:o.id,type:o.type,clientExtensionResults:{},response:{clientDataJSON:L.to(o.response.clientDataJSON),attestationObject:L.to(o.response.attestationObject),transports:o.response.getTransports()}}}),tt=(await t("/api/local/key",{token:Ce["./lib.js"].newSetupToken("local")})).key,p.shell.push({text:"phone-unlock near",kind:"typed"}),await ao(["near"])}var fo=Z(ct()),It=Z(Ve()),po=Z(gt()),B=Z(dt()),_e=Z(Re()),go=Z(Y());function xr(t,e,n){let o=new Uint8Array(e*n);for(let a=0;a<o.length;a++)o[a]=t[a*4]*77+t[a*4+1]*150+t[a*4+2]*29>>8;let r=new Uint32Array((e+1)*(n+1));for(let a=0;a<n;a++)for(let l=0,f=0;l<e;l++)f+=o[a*e+l],r[(a+1)*(e+1)+l+1]=r[a*(e+1)+l+1]+f;let s=new Uint8Array(e*n),i=Math.max(8,Math.round(Math.min(e,n)/9));for(let a=0;a<n;a++)for(let l=0;l<e;l++){let f=Math.max(0,l-i),d=Math.min(e,l+i+1),b=Math.max(0,a-i),c=Math.min(n,a+i+1),h=(r[c*(e+1)+d]-r[b*(e+1)+d]-r[c*(e+1)+f]+r[b*(e+1)+f])/((d-f)*(c-b));s[a*e+l]=o[a*e+l]<h*0.92?1:0}return s}function Sr(t,e,n){let o=(i)=>{let a=(i[0]+i[1]+i[2]+i[3]+i[4])/7;return a>=1&&[1,1,3,1,1].every((l,f)=>Math.abs(i[f]-l*a)<l*a*0.62)?a:0},r=(i,a,l,f,d)=>{let b=(A)=>{let S=i+l*A,P=a+f*A;return S<0||P<0||S>=e||P>=n?-1:t[P*e+S]};if(b(0)!==1)return null;let c=[0,0,0,0,0],h=0;while(b(h)===1)c[2]++,h++;while(b(h)===0&&c[3]<d)c[3]++,h++;while(b(h)===1&&c[4]<d)c[4]++,h++;let g=h-c[4]-c[3];h=-1;while(b(h)===1)c[2]++,h--;let w=h+1;while(b(h)===0&&c[1]<d)c[1]++,h--;while(b(h)===1&&c[0]<d)c[0]++,h--;let x=o(c);return x?{middle:(w+g-1)/2,one:x}:null},s=[];for(let i=0;i<n;i++){let a=[],l=0;for(let f=1;f<=e;f++)if(f===e||t[i*e+f]!==t[i*e+f-1]){if(a.push(f-l),l=f,t[i*e+f-1]!==1||a.length<5)continue;let d=a.slice(-5),b=o(d);if(!b)continue;let c=Math.round(f-d[4]-d[3]-d[2]/2),h=r(c,i,0,1,b*4);if(!h)continue;let g=Math.round(i+h.middle),w=r(c,g,1,0,b*4);if(!w)continue;let x={x:c+w.middle+0.5,y:i+h.middle+0.5,size:(w.one+h.one)/2,seen:1},A=s.find((S)=>Math.hypot(S.x-x.x,S.y-x.y)<x.size*2.5);if(A)A.x=(A.x*A.seen+x.x)/(A.seen+1),A.y=(A.y*A.seen+x.y)/(A.seen+1),A.size=(A.size*A.seen+x.size)/(A.seen+1),A.seen++;else s.push(x)}}return s.sort((i,a)=>a.seen-i.seen).slice(0,8)}function vr(t,e){let n=new Uint8Array(e),o=!1;for(let c=0;c<e;c++){let h=0;for(let g of t)h=B.default.mul(h,B.default.exp(c))^g;if(n[c]=h,h)o=!0}if(!o)return t;let r=[1],s=[1];for(let c=0;c<e;c++){s.push(0);let h=n[c];for(let w=1;w<r.length;w++)h^=B.default.mul(r[r.length-1-w],n[c-w]);if(!h)continue;if(s.length>r.length){let w=s.map((x)=>B.default.mul(x,h));s=r.map((x)=>B.default.mul(x,B.default.exp(255-B.default.log(h)))),r=w}let g=r.length-s.length;r=r.map((w,x)=>x>=g?w^B.default.mul(s[x-g],h):w)}while(r.length&&!r[0])r.shift();let i=r.length-1;if(i*2>e)return null;let a=[],l=(c,h)=>c.reduce((g,w)=>B.default.mul(g,h)^w,0);for(let c=0;c<t.length;c++)if(!l(r,B.default.exp((255-c)%255)))a.push(c);if(a.length!==i)return null;let f=[...r].reverse(),d=Array(e).fill(0);for(let c=0;c<e;c++)for(let h=0;h<=c&&h<f.length;h++)d[c]^=B.default.mul(f[h],n[c-h]);let b=Uint8Array.from(t);for(let c of a){let h=B.default.exp((255-c)%255),g=0,w=0;for(let x=d.length-1;x>=0;x--)g=B.default.mul(g,h)^d[x];for(let x=f.length-1;x>=1;x--)w=B.default.mul(w,h)^(x&1?f[x]:0);if(!w)return null;b[t.length-1-c]^=B.default.mul(B.default.mul(B.default.exp(c),g),B.default.exp(255-B.default.log(w)))}for(let c=0;c<e;c++){let h=0;for(let g of b)h=B.default.mul(h,B.default.exp(c))^g;if(h)return null}return b}var Ar=[(t,e)=>(t+e)%2,(t)=>t%2,(t,e)=>e%3,(t,e)=>(t+e)%3,(t,e)=>(Math.floor(t/2)+Math.floor(e/3))%2,(t,e)=>t*e%2+t*e%3,(t,e)=>(t*e%2+t*e%3)%2,(t,e)=>(t*e%3+(t+e)%2)%2],ho=[_e.default.M,_e.default.L,_e.default.H,_e.default.Q];function Tr(t,e){let n=(e-17)/4,o=0;for(let m=0;m<15;m++)o|=t(m<6?m:m<8?m+1:e-15+m,8)<<m;let r={off:4,level:0,mask:0};for(let m=0;m<4;m++)for(let k=0;k<8;k++){let E=po.default.getEncodedBits(ho[m],k)^o,O=0;while(E)O+=E&1,E>>>=1;if(O<r.off)r={off:O,level:m,mask:k}}if(r.off>3)return null;let s=ho[r.level],i=Ar[r.mask],a=fo.default.getPositions(n),l=(m,k)=>m<9&&k<9||m<9&&k>=e-8||m>=e-8&&k<9||m===6||k===6||a.some(([E,O])=>Math.abs(E-m)<3&&Math.abs(O-k)<3)||n>6&&(m<6&&k>=e-11||k<6&&m>=e-11),f=go.default.getSymbolTotalCodewords(n),d=new Uint8Array(f),b=0,c=!0;for(let m=e-1;m>0;m-=2){if(m===6)m--;for(let k=0;k<e;k++){let E=c?e-1-k:k;for(let O=0;O<2;O++){if(l(E,m-O)||b>=f*8)continue;let Me=t(E,m-O)^(i(E,m-O)===0?1:0);d[b>>3]|=Me<<7-(b&7),b++}}c=!c}let h=It.default.getTotalCodewordsCount(n,s),g=It.default.getBlocksCount(n,s),w=f-h,x=Math.floor(w/g),A=w%g,S=h/g,P=0,D=Array.from({length:g},(m,k)=>new Uint8Array(x+(k>=g-A?1:0)+S));for(let m=0;m<=x;m++)for(let k of D)if(m<k.length-S)k[m]=d[P++];for(let m=0;m<S;m++)for(let k of D)k[k.length-S+m]=d[P++];let _=[];for(let m of D){let k=vr(m,S);if(!k)return null;_.push(...k.subarray(0,k.length-S))}let M=0,j=(m)=>{let k=0;for(let E=0;E<m;E++,M++)k=k*2+(_[M>>3]>>7-(M&7)&1);return k},H=n<10?0:n<27?1:2,ie=[],ae=(m)=>{for(let k of m)ie.push(k.charCodeAt(0))},fe="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";while(_.length*8-M>=4){let m=j(4);if(!m)break;if(m===1){let k=j([10,12,14][H]);while(k>0){let E=Math.min(3,k);ae(String(j([0,4,7,10][E])).padStart(E,"0")),k-=E}}else if(m===2){let k=j([9,11,13][H]);while(k>0)if(k>1){let E=j(11);ae(fe[Math.floor(E/45)]+fe[E%45]),k-=2}else ae(fe[j(6)]),k--}else if(m===4){let k=j([8,16,16][H]);for(let E=0;E<k;E++)ie.push(j(8))}else return null}return new TextDecoder().decode(Uint8Array.from(ie))}function mo(t){let{width:e,height:n}=t,o=xr(t.data,e,n),r=Sr(o,e,n);for(let s=0;s<r.length;s++)for(let i=s+1;i<r.length;i++)for(let a=i+1;a<r.length;a++){let l=[r[s],r[i],r[a]],f=Math.max(...l.map((b)=>b.size)),d=Math.min(...l.map((b)=>b.size));if(f>d*1.5)continue;for(let b=0;b<3;b++){let c=l[b],h=l[(b+1)%3],g=l[(b+2)%3],w=Math.hypot(h.x-c.x,h.y-c.y),x=Math.hypot(g.x-c.x,g.y-c.y),A=((h.x-c.x)*(g.x-c.x)+(h.y-c.y)*(g.y-c.y))/(w*x);if(Math.abs(A)>0.3||w>x*1.3||x>w*1.3)continue;if((h.x-c.x)*(g.y-c.y)-(h.y-c.y)*(g.x-c.x)<0)[h,g]=[g,h];let S=Math.atan2(h.y-c.y,h.x-c.x),P=Math.max(Math.abs(Math.cos(S)),Math.abs(Math.sin(S))),D=Math.round(((w+x)/2/(c.size+h.size+g.size)*3/P+7-17)/4);for(let _ of[D,D+1,D-1,D+2,D-2]){if(_<1||_>20)continue;let M=_*4+17,j=M-7,H=(m,k)=>{let E=(k+0.5-3.5)/j,O=(m+0.5-3.5)/j;return{x:c.x+(h.x-c.x)*E+(g.x-c.x)*O,y:c.y+(h.y-c.y)*E+(g.y-c.y)*O}},ie=(m,k)=>{let E=H(m,k),O=Math.floor(E.x),Me=Math.floor(E.y);return O<0||Me<0||O>=e||Me>=n?0:o[Me*e+O]},ae=0;for(let m=8;m<M-8;m++){if(ie(6,m)===(m%2?0:1))ae++;if(ie(m,6)===(m%2?0:1))ae++}if(ae<(M-16)*2*0.8)continue;let fe=Tr(ie,M);if(fe!==null)return{text:fe,corners:[H(-0.5,-0.5),H(-0.5,M-0.5),H(M-0.5,M-0.5),H(M-0.5,-0.5)]}}}}return null}var So=Z(At());var T={app:"unlock",sheet:null,face:null,banner:null,running:!1,found:""};var Er=(t)=>[...t].map((e)=>e.toString(16).padStart(2,"0")).join(""),nt=()=>new Promise((t)=>{let e={state:"look",done:(n)=>{if(T.face!==e)return;T.face=null,v(),t(n)}};T.face=e,v(),N.after(1150,()=>{if(T.face!==e)return;e.state="ok",v(),N.after(380,()=>e.done(!0))})}),yo=0,Cr=(t,e)=>{let n=++yo;T.banner={text:t,bad:e},v(),N.after(4200,()=>{if(n===yo)T.banner=null,v()})};async function Nr(){if(T.running)return;T.running=!0,v();let t=(await Ne("wifi",{method:"GET",path:"/start"})).body;if(await nt()){let e=Er(Qe(new TextEncoder().encode(tt+t))),n=await Ne("wifi",{method:"GET",path:`/unlock/${e}`});Cr(n.body,n.status!==200),N.did(n.status===200?"yes":"no")}else N.did("no");T.running=!1,v()}var Mr={},Rr={},bo=(t)=>({getItem:(e)=>t[e]??null,setItem:(e,n)=>{t[e]=n},removeItem:(e)=>{delete t[e]}}),Lt="",ot=!1,Ut=()=>new DOMException("The request is not allowed by the user agent or the platform in the current context.","NotAllowedError"),wo=(t,e)=>new Promise((n)=>{T.sheet={kind:t,site:e,done:(o)=>{T.sheet=null,v(),n(o)}},v()}),Pr={async get({publicKey:t}){let e=zn(t);if(!ot||!e)throw Ut();if(!await wo("get",t.rpId)||!await nt())throw N.did("no"),Ut();return Gn(e,t,se)},async create({publicKey:t}){if(!ot||!await wo("create",t.rp.id)||!await nt())throw Ut();return Xe(t,se)}},Br=async(t,{method:e="GET",body:n}={})=>{let o=await Ne("tailscale",{method:e,path:t,body:n});if(t==="/api/unlock/verify")N.did(o.status===200?"yes":"no");return{ok:o.status<300,status:o.status,json:async()=>JSON.parse(o.body)}};function Ir(t,e=""){if(Lt=e,T.app=t==="/"?"unlock":"guide",v(),qe)$t(qe)}var qe=null;function $t(t){qe=t;let e=t.shadowRoot??t.attachShadow({mode:"open"}),n=et[T.app==="guide"?"/local":"/"],[,o]=/<style>([\s\S]*?)<\/style>/.exec(n),[,r]=/<body>([\s\S]*?)<script>/.exec(n),[,s]=/<script>([\s\S]*?)<\/script>/.exec(n);e.innerHTML=`<style>${o.replaceAll(":root",":host").replace(/\bbody \{/,".body {").replace("100dvh","100%").replace(/env\([^)]*\)/g,"0px").replace("-apple-system,","-apple-system, Inter,")}:host { display: block; min-height: 100%; } button { cursor: pointer; }</style><div class="body">${r}</div>`,e.addEventListener("click",()=>{ot=!0,N.after(0,()=>{})},!0);let i={hidden:!1,getElementById:(a)=>e.getElementById(a),querySelectorAll:(a)=>e.querySelectorAll(a),addEventListener(){}};ot=!1,Function("document","location","history","localStorage","sessionStorage","navigator","fetch","performance","setTimeout",s)(i,{get hash(){return Lt},origin:se,reload(){}},{replaceState(){Lt=""}},bo(Mr),bo(Rr),{credentials:Pr,clipboard:{writeText:async(a)=>{if(co(a))lo(a)}}},Br,{mark(){}},(a,l)=>N.after(l,a))}function Ur(t){let e=t.getContext("2d",{willReadFrequently:!0}),n=0,o=0,r=N.frame((s)=>{if(!t.isConnected)return r();if(!n)n=s;let i=(s-n)/1000,{width:a,height:l}=t,f=N.still?1:1-Math.exp(-i*1.7),d=N.still?0:1,b=p.locked?void 0:p.shell.findLast((g)=>g.code)?.code;e.setTransform(1,0,0,1,0,0),e.fillStyle="#15171d",e.fillRect(0,0,a,l),e.translate(a/2+Math.sin(i*1.1)*4*d+(1-f)*60,l*0.47+Math.cos(i*1.4)*5*d+(1-f)*90),e.rotate(-0.07+Math.sin(i*0.8)*0.02*d);let c=0.62+f*0.38;e.scale(c,c);let h=e.createLinearGradient(0,-260,0,260);if(h.addColorStop(0,"#2b2f55"),h.addColorStop(0.6,"#b4647a"),h.addColorStop(1,"#1b2138"),e.fillStyle=h,e.fillRect(-420,-250,840,500),e.strokeStyle="#050507",e.lineWidth=16,e.strokeRect(-428,-258,856,516),!p.locked){e.fillStyle="#14161c",e.fillRect(-190,-215,420,430),e.strokeStyle="#4fd8d0",e.lineWidth=2,e.strokeRect(-190,-215,420,430),e.fillStyle="#5b6170";for(let g=0;g<4;g++)e.fillRect(-170,135+g*16,[180,120,210,90][g],5)}if(b){let{size:g,data:w}=So.create(b,{errorCorrectionLevel:"L"}).modules,x=212/(g+4);e.fillStyle="#e9ebf0",e.fillRect(-106,-116,212,212),e.fillStyle="#111318";for(let A=0;A<w.length;A++)if(w[A])e.fillRect(-106+(A%g+2)*x,-116+(Math.floor(A/g)+2)*x,x+0.25,x+0.25)}if(s-o>160&&i>0.5){o=s;let w=mo(e.getImageData(0,0,a,l))?.text??"";if(w!==T.found)T.found=w,v()}})}var Lr=()=>{let t=new URL(T.found);Ir(t.pathname==="/local"?"/local":"/",t.hash),T.found=""},vo=async()=>{if(!p.phoneLocked||T.face)return;if(await nt())p.phoneLocked=!1,v()},$r=()=>{if(p.phoneLocked)return void vo();T.face?.done(!1),T.sheet?.done(!1),p.phoneLocked=!0,v()},ko=()=>new Date().toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"}),Dt=()=>new Date().toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long"}),xo=(t,e,n,o)=>u("button",{class:`app ${e}`,onclick:o},u("i",null,n),u("span",null,t)),Ao=(t)=>{let{app:e,sheet:n,face:o}=T,r=p.phoneLocked,s=e==="unlock"||e==="guide";return[u("div",{class:`glass ${r?"asleep":e}${s&&!r?" paged":""}`},u("div",{class:"status"},u("b",null,r?"":ko()),u("span",null,I.bars(),I.battery())),u("div",{class:"island","aria-hidden":"true"}),u("div",{class:"web",key:"web",hidden:!s||r||null,ref:(i)=>$t(i)}),e==="home"&&!r&&u("div",{class:"springboard",key:"home"},u("button",{class:"widget",onclick:Nr,disabled:T.running||null},I.shortcut(),u("b",null,"Unlock laptop fast")),u("div",{class:"apps"},xo("Unlock","",u("img",{src:t,alt:""}),()=>{if(T.app="unlock",v(),qe)$t(qe)}),xo("Camera","cam",I.camera(),()=>{T.app="camera",T.found="",v()}))),e==="camera"&&!r&&u("div",{class:"camera",key:"camera"},u("canvas",{width:300,height:520,ref:Ur,role:"img","aria-label":"What the camera sees"}),u("div",{class:"aim","aria-hidden":"true"}),T.found&&u("button",{class:"found",onclick:Lr},u("span",null,(()=>{try{return new URL(T.found).host}catch{return T.found}})()))),r&&u("button",{class:"sleeping",key:"lock",onclick:vo,"aria-label":"Unlock the iPhone"},u("span",null,Dt()),u("b",null,ko()),I.lock()),T.banner&&!r&&u("div",{class:"banner",key:"banner",role:"status"},u("i",null,I.shortcut()),u("span",null,u("b",null,"Shortcuts"),u("span",null,T.banner.text))),n&&!r&&u("div",{class:"veil",key:"sheet"},u("div",{class:"card",role:"dialog","aria-label":n.kind==="get"?"Sign in":"Create passkey"},u("button",{class:"x","aria-label":"Cancel",onclick:()=>n.done(!1)},I.close()),u("img",{src:t,alt:""}),u("b",null,n.kind==="get"?"Sign In":"Create a passkey?"),u("p",null,n.kind==="get"?`Use your passkey for “${n.site}”?`:`A passkey for “${n.site}” will be saved on this iPhone.`),u("button",{class:"go",onclick:()=>n.done(!0)},"Continue"))),o&&u("div",{class:"veil see",key:"face"},u("div",{class:"hud",role:"status","aria-label":"Face ID"},I.face(o.state),u("span",null,"Face ID")),u("button",{class:"stop",onclick:()=>o.done(!1),disabled:o.state==="ok"||null},"Cancel")),!r&&u("button",{class:"homebar","aria-label":"Home Screen",onclick:()=>{if(n||o)return;T.app="home",v()}})),u("button",{class:"sidebutton","aria-label":r?"Wake the iPhone":"Lock the iPhone",onclick:$r})]};var J=(t)=>document.getElementById(t),Dr="icon.png",rt="",jt=N.place==="tv"?2:1,st="",To=0,Mo=()=>new Date().toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"}),jr=(t)=>{let{size:e,data:n}=No.create(t,{errorCorrectionLevel:"L"}).modules,o="";for(let r=0;r<n.length;r++)if(n[r])o+=`M${r%e+2} ${Math.floor(r/e)+2}h1v1h-1z`;return u("button",{class:"code","aria-label":"Point the iPhone’s camera at this code",onclick:()=>{p.phoneLocked=!1,T.app="camera",T.found="",v()}},u("svg",{viewBox:`0 0 ${e+4} ${e+4}`,"shape-rendering":"crispEdges","aria-hidden":"true"},u("rect",{width:e+4,height:e+4,fill:"#e9ebf0"}),u("path",{d:o,fill:"#111318"})))},Or=(t)=>t.code?jr(t.code):u("p",{class:t.kind??null},t.kind==="typed"&&u("i",null,"❯ "),t.text),Eo=(t)=>{let e=t.id==="shell"&&p.shell.slice(-2).some((n)=>n.code)&&t.querySelector(".code:last-of-type");if(t.scrollTop=t.scrollHeight,e)t.scrollTop=Math.min(t.scrollTop,e.getBoundingClientRect().top-t.getBoundingClientRect().top+t.scrollTop-5)},_r=()=>[u("div",{class:"bar"},u("span",{class:"spaces"},...[1,2].map((t)=>u("button",{"aria-label":`Workspace ${t}`,"aria-pressed":String(jt===t),onclick:()=>{jt=t,Fe()}}))),u("b",null,Mo()),u("span",{class:"right"},I.bluetooth(),I.battery(),u("button",{class:"shut","aria-label":"Lock the laptop",onclick:()=>{p.locked=!0,v()}},I.lock()))),u("div",{class:`tiles on${jt}`},u("section",{class:"win shell","aria-label":"Terminal"},u("div",{class:"text",id:"shell"},...p.shell.map(Or),u("form",{onsubmit:(t)=>{t.preventDefault();let e=rt;rt="",Bt(e)}},u("i",null,"❯ "),u("input",{"aria-label":"Command",autocomplete:"off",autocapitalize:"off",spellcheck:"false",value:rt,oninput:(t)=>{rt=t.target.value}}))),u("div",{class:"hints"},...["near","range -10","range -30","enroll","local","usb on","status","revoke"].map((t)=>u("button",{disabled:p.busy||null,onclick:()=>Bt(`phone-unlock ${t}`)},t)))),u("section",{class:"win","aria-label":"Log"},u("div",{class:"text",id:"log"},u("p",{class:"typed"},u("i",null,"❯ "),"journalctl --user -u phone-unlock -f"),...p.log.map((t)=>u("p",{class:t.bad?"bad":null},u("em",null,t.at)," ",t.text)))))],qr=()=>u("div",{class:`lock${p.locked?"":" open"}`,"aria-hidden":p.locked?null:"true"},u("b",{class:"hour"},Mo()),u("span",{class:"day"},Dt()),u("form",{class:"pass",onsubmit:(t)=>{if(t.preventDefault(),!st)return;st="",p.locked=!1,v()}},I.lock(),u("input",{type:"password",placeholder:"Password","aria-label":"Password",autocomplete:"off",tabindex:p.locked?null:-1,value:st,oninput:(t)=>{st=t.target.value}}),u("button",{"aria-label":"Unlock",tabindex:p.locked?null:-1},I.enter()))),Co=(t)=>t.replace(/[0-9a-f]{40,}/,(e)=>`${e.slice(0,10)}…${e.slice(-4)}`),Fr=({answer:t,path:e})=>{if(!t)return"…";if(t.body.startsWith("{")){let n=JSON.parse(t.body);return n.error??n.result??(n.challenge?`challenge ${n.challenge.slice(0,14)}…`:n.key?"key":"ok")}return e==="/start"&&t.status===200?`${t.body.slice(0,14)}…`:t.body},Hr=()=>u("ul",{class:"wire",id:"wire","aria-label":"Between the iPhone and the laptop",tabindex:0},...p.sent.map((t)=>u("li",{key:t.id,class:!t.answer?"going":t.answer.status<300?"ok":"no"},u("i",null,t.over==="wifi"?I.wifi():I.net()),u("code",null,`${t.method} ${Co(t.path)}`),u("span",null,Fr(t)),u("button",{"aria-label":`Send ${t.method} ${Co(t.path)} again`,title:"Send again",onclick:async()=>{let e=await Ne(t.over,{method:t.method,path:t.path,body:t.body},!0);N.did(e.status<300?"yes":"no")}},I.again())))),Kr=()=>{let t=Rt(p.far);return u("div",{class:"ruler"},u("label",{class:`reach${t===null?" out":t<Pt()?" weak":""}${p.checking?" live":""}`},I.bluetooth(),u("input",{type:"range",min:0,max:100,value:Math.round(p.far*100),"aria-label":"How far away the iPhone is","aria-valuetext":t===null?"Out of range":`Signal ${t}`,style:`--at:${p.far};--limit:${Math.min(0.97,-Pt()/72)}`,oninput:(e)=>{p.far=e.target.value/100,v()}}),u("output",null,t===null?"–":String(t).replace("-","−"))),u("button",{class:`plug${p.cable?" in":""}`,"aria-label":"USB cable","aria-pressed":String(p.cable),onclick:()=>{if(p.cable=!p.cable,p.cable)p.far=Math.min(p.far,0.1);v()}},I.cable()))};function Jr(){let t=J("stage").getBoundingClientRect(),e=J("laptop").getBoundingClientRect(),n=J("phone").getBoundingClientRect(),o=n.left>e.right-20,r=document.querySelector(".plug").getBoundingClientRect(),s=o?[e.right-t.left-8,e.bottom-t.top-9]:[r.left+r.width/2-t.left,r.bottom-t.top],i=o?[n.left+n.width/2-t.left,n.bottom-t.top]:[n.right-t.left,n.bottom-t.top-30],a=o?`M${s[0]} ${s[1]} C ${s[0]+50} ${s[1]}, ${i[0]-120} ${i[1]+34}, ${i[0]} ${i[1]+2}`:`M${s[0]} ${s[1]} C ${s[0]+6} ${s[1]+120}, ${i[0]+50} ${i[1]}, ${i[0]} ${i[1]}`;le(J("cable"),u("svg",null,u("path",{d:a,class:"under"}),u("path",{d:a})))}var Ot=!0;function Fe(){let t=J("stage");t.style.setProperty("--far",String(p.cable?0:p.far)),t.classList.toggle("locked",p.locked),t.classList.toggle("wired",p.cable),le(J("desktop"),..._r()),le(J("lock"),qr()),le(J("phone"),...Ao(Dr)),le(J("air"),Kr()),le(J("wirebox"),Hr()),J("desktop").inert=p.locked;for(let e of["shell","log"])Eo(J(e));if(p.sent.length!==To)To=p.sent.length,Eo(J("wire"));if(Ot!==p.locked){if(Ot=p.locked,!Ot)document.activeElement instanceof HTMLElement&&document.activeElement.closest("#lock")&&document.activeElement.blur()}Jr()}var _t=!1;so(()=>{if(_t)return;_t=!0,queueMicrotask(()=>{_t=!1,Fe()})});addEventListener("resize",Fe);N.every(1e4,Fe);uo().then(()=>{Fe(),N.ready()});})();
