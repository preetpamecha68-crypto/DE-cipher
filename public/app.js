(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const FINAL_CODE = "NOVA-28";
  const SECRET_PHRASE = "OPEN THE VAULT";
  const EXAMPLES = {
    morse: "--- .--. . -. / - .... . / ...- .- ..- .-.. -",
    a1z26: "15 16 5 14 / 20 8 5 / 22 1 21 12 20",
    binary: "01001111 01010000 01000101 01001110",
    caesar: "RSHQ WKH YDXOW",
    atbash: "LKV GSV EZFOG",
    ascii: "79 80 69 78 32 84 72 69 32 86 65 85 76 84",
    hex: "4F 50 45 4E 20 54 48 45 20 56 41 55 4C 54",
    vigenere: "YTCX XFO ZYEPR"
  };
  $("#sessionId").textContent = "DC-" + Math.random().toString(36).slice(2,6).toUpperCase();

  const intro = $("#intro"), mission = $("#mission");
  $("#startBtn").addEventListener("click", () => { intro.classList.remove("active"); mission.classList.add("active"); window.scrollTo(0,0); initPath(); });
  let currentStage = 1;
  function updateProgress(n) {
    currentStage = n;
    document.querySelectorAll(".progress-step").forEach(el => {
      const step = Number(el.dataset.step);
      el.classList.toggle("current", step === n);
      el.classList.toggle("done", step < n);
      el.classList.toggle("locked", step > n);
    });
    document.querySelectorAll(".stage-panel").forEach(el => el.classList.toggle("active", el.id === "stage"+n));
    window.scrollTo({top:0,behavior:"smooth"});
  }
  function success(message, next) {
    $("#successText").textContent = message;
    $("#successOverlay").classList.add("show");
    $("#continueBtn").onclick = () => { $("#successOverlay").classList.remove("show"); updateProgress(next); if(next===3) initPuzzle(); };
  }
  function toast(msg) { const t=$("#toast"); t.textContent=msg; t.classList.add("show"); setTimeout(()=>t.classList.remove("show"),1800); }

  // Stage 01: blind navigation. The route is deliberately hidden from the player.
  const route = [[0,0],[1,0],[2,0],[3,0],[3,1],[2,1],[1,1],[0,1],[0,2],[1,2],[2,2],[3,2],[4,2],[4,1],[5,1],[6,1],[6,2],[5,2],[5,3],[4,3],[3,3],[2,3],[1,3],[0,3],[0,4],[1,4],[2,4],[3,4],[4,4],[5,4],[6,4]];
  let pathIndex=0, moves=0, pathTimer=null, pathClock=null, pathStarted=false, pathTime=60, nextMoveAt=0;
  function renderPath() {
    const board=$("#pathBoard"); board.innerHTML="";
    for(let y=0;y<5;y++) for(let x=0;x<7;x++) {
      const cell=document.createElement("div"); cell.className="path-cell";
      const idx=route.findIndex(p=>p[0]===x&&p[1]===y);
      // Never reveal the route: only the entry, exit, current signal and visited cells are visible.
      if(idx>=0&&idx<pathIndex) cell.classList.add("visited");
      if(x===0&&y===0){cell.classList.add("start");cell.textContent="IN";}
      if(x===6&&y===4){cell.classList.add("end");cell.textContent="OUT";}
      if(idx===pathIndex) cell.classList.add("current");
      board.appendChild(cell);
    }
    $("#moveCount").textContent=String(moves).padStart(2,"0");
    $("#pathStatus").textContent=pathStarted?`SIGNAL ACTIVE // ${String(pathTime).padStart(2,"0")}s`:"SIGNAL STANDBY";
  }
  function stopPathClocks(){clearTimeout(pathTimer);clearInterval(pathClock);pathTimer=null;pathClock=null;}
  function initPath(){
    stopPathClocks();pathIndex=0;moves=0;pathStarted=true;pathTime=60;nextMoveAt=0;renderPath();
    pathClock=setInterval(()=>{if(currentStage!==1)return;pathTime=Math.max(0,pathTime-1);renderPath();if(pathTime<=0){stopPathClocks();pathStarted=false;toast("SIGNAL LOST // RESTART THE ENTRY PROTOCOL");}},1000);
  }
  function movePath(dir) {
    if(currentStage!==1||!pathStarted||pathIndex>=route.length-1)return;
    const now=Date.now();
    if(now<nextMoveAt)return;
    const a=route[pathIndex],b=route[pathIndex+1],dx=b[0]-a[0],dy=b[1]-a[1];
    const expected=dx===1?"right":dx===-1?"left":dy===1?"down":"up";
    if(dir!==expected){toast("SIGNAL ERROR // INPUT REJECTED");return;}
    pathIndex++;moves++;nextMoveAt=now+1600;renderPath();
    if(pathIndex===route.length-1){stopPathClocks();pathStarted=false;success("Entry route established. Decryption terminal unlocked.",2);}
  }
  document.querySelectorAll("[data-dir]").forEach(b=>b.addEventListener("click",()=>movePath(b.dataset.dir)));
  document.addEventListener("keydown",e=>{const map={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right"};if(map[e.key]&&currentStage===1){e.preventDefault();movePath(map[e.key]);}});
  $("#resetPath").addEventListener("click",initPath);

  // Stage 02: decoder implementations.
  function decodeMorse(s) {
    const map={".-":"A","-...":"B","-.-.":"C","-..":"D",".":"E","..-.":"F","--.":"G","....":"H","..":"I",".---":"J","-.-":"K",".-..":"L","--":"M","-.":"N","---":"O",".--.":"P","--.-":"Q",".-.":"R","...":"S","-":"T","..-":"U","...-":"V",".--":"W","-..-":"X","-.--":"Y","--..":"Z","-----":"0",".----":"1","..---":"2","...--":"3","....-":"4",".....":"5","-....":"6","--...":"7","---..":"8","----.":"9"};
    return s.trim().split(/\s*\/\s*/).map(word=>word.trim().split(/\s+/).map(c=>{if(!map[c])throw Error("Unknown Morse symbol: "+c);return map[c];}).join("")).join(" ");
  }
  function decodeA1(s){return s.trim().split(/\s*\/\s*/).map(w=>w.trim().split(/[\s,-]+/).filter(Boolean).map(n=>{let v=Number(n);if(v<1||v>26||!Number.isInteger(v))throw Error("A1Z26 values must be between 1 and 26.");return String.fromCharCode(64+v)}).join("")).join(" ");}
  function shift(s,n){return s.replace(/[a-z]/gi,c=>String.fromCharCode((c<="Z"?65:97)+(c.charCodeAt(0)-(c<="Z"?65:97)+n+26)%26));}
  function decodeAtbash(s){return s.replace(/[a-z]/gi,c=>String.fromCharCode((c<="Z"?90:122)-(c.charCodeAt(0)-(c<="Z"?65:97))));}
  function decodeBinary(s){return s.trim().split(/\s+/).map(b=>{if(!/^[01]{8}$/.test(b))throw Error("Binary must be entered as 8-bit groups separated by spaces.");return String.fromCharCode(parseInt(b,2));}).join("");}
  function decodeAscii(s){return s.trim().split(/[\s,]+/).map(n=>{let v=Number(n);if(!Number.isInteger(v)||v<0||v>65535)throw Error("Enter valid decimal ASCII values.");return String.fromCharCode(v)}).join("");}
  function decodeHex(s){let clean=s.replace(/\s+/g,"");if(clean.length%2||!/^[0-9a-f]+$/i.test(clean))throw Error("Enter hexadecimal pairs, for example 4F 50 45 4E.");return clean.match(/.{2}/g).map(h=>String.fromCharCode(parseInt(h,16))).join("");}
  function decodeVigenere(s,key="KEY"){let j=0;return s.replace(/[a-z]/gi,c=>{let base=c<="Z"?65:97;let k=key[j++%key.length].toUpperCase().charCodeAt(0)-65;return String.fromCharCode((c.charCodeAt(0)-base-k+26)%26+base);});}
  function decode(type,s){switch(type){case"morse":return decodeMorse(s);case"a1z26":return decodeA1(s);case"binary":return decodeBinary(s);case"caesar":return shift(s,-3);case"atbash":return decodeAtbash(s);case"ascii":return decodeAscii(s);case"hex":return decodeHex(s);case"vigenere":return decodeVigenere(s);default:throw Error("Choose a cipher.");}}
  $("#exampleBtn").onclick=()=>{$("#cipherInput").value=EXAMPLES[$("#cipherType").value];$("#decodeError").textContent="";};
  $("#cipherType").onchange=()=>{$("#cipherInput").value=EXAMPLES[$("#cipherType").value];$("#decodedText").innerHTML='AWAITING INPUT<span class="cursor">_</span>';$("#copyDecoded").disabled=true;};
  let decoded="";
  $("#decryptBtn").onclick=()=>{
    $("#decodeError").textContent="";
    try{
      decoded=decode($("#cipherType").value,$("#cipherInput").value).trim();
      $("#decodedText").textContent=decoded||"NO OUTPUT";
      $("#copyDecoded").disabled=!decoded;
      if(decoded.toUpperCase()===SECRET_PHRASE){success("Transmission decoded successfully. Fragment recovery unlocked.",3);}
      else $("#decodeError").textContent="MESSAGE DECODED. The phrase does not match this transmission. Check the cipher and input.";
    }catch(err){$("#decodeError").textContent=err.message;}
  };
  $("#copyDecoded").onclick=()=>{if(decoded)navigator.clipboard?.writeText(decoded).then(()=>toast("MESSAGE COPIED")).catch(()=>toast("COPY NOT AVAILABLE"));};

  // Stage 03: six true interlocking SVG jigsaw pieces with draggable snapping.
  const COLS=3,ROWS=2, W=300,H=200,CW=100,CH=100;
  const puzzleSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200"><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#173d27"/><stop offset="1" stop-color="#07120b"/></linearGradient></defs><rect width="300" height="200" fill="url(#bg)"/><path d="M0 150 L72 70 119 116 164 38 224 98 300 15 V200 H0Z" fill="#2f9c59" opacity=".72"/><path d="M0 165 L85 105 130 140 188 83 242 130 300 82" fill="none" stroke="#a4ffc0" stroke-width="3" opacity=".8"/><circle cx="224" cy="55" r="24" fill="#c2ffd0" opacity=".8"/><circle cx="224" cy="55" r="14" fill="#173b24"/><path d="M22 34h70l18 18H22z" fill="#b7f9c8" opacity=".9"/><path d="M22 62h112M22 72h78M22 82h94" stroke="#a4ffc0" stroke-width="3" opacity=".65"/><g fill="none" stroke="#d6ffe0" stroke-width="2" opacity=".9"><rect x="24" y="112" width="44" height="34"/><path d="M32 137l10-12 8 7 9-13"/><circle cx="82" cy="129" r="17"/><path d="M82 119v20m-10-10h20"/></g><path d="M270 160h14m-7-7v14" stroke="#d6ffe0" stroke-width="2"/></svg>`;
  const imgUrl="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(puzzleSvg);
  let pieces=[];
  function edgePath(startX,startY,endX,endY,bulge,orientation){
    const dx=endX-startX,dy=endY-startY;
    if(!bulge)return `L ${endX} ${endY} `;
    if(orientation==="h"){
      const sign=bulge;
      return `L ${startX+dx*.34} ${startY} C ${startX+dx*.40} ${startY} ${startX+dx*.39} ${startY-sign*24} ${startX+dx*.5} ${startY-sign*24} C ${startX+dx*.61} ${startY-sign*24} ${startX+dx*.60} ${startY} ${startX+dx*.66} ${startY} L ${endX} ${endY} `;
    }
    const sign=bulge;
    return `L ${startX} ${startY+dy*.34} C ${startX} ${startY+dy*.40} ${startX+sign*24} ${startY+dy*.39} ${startX+sign*24} ${startY+dy*.5} C ${startX+sign*24} ${startY+dy*.61} ${startX} ${startY+dy*.60} ${startX} ${startY+dy*.66} L ${endX} ${endY} `;
  }
  function piecePath(c,r){
    const top=(r===0?0:((c+r)%2?1:-1));
    const right=(c===COLS-1?0:((c+r)%2?1:-1));
    const bottom=(r===ROWS-1?0:((c+r+1)%2?1:-1));
    const left=(c===0?0:-rightFor(c-1,r));
    function rightFor(cc,rr){return ((cc+rr)%2?1:-1);}
    // For each internal edge, neighbouring piece uses the inverse bulge.
    const t=r===0?0: -(((c+(r-1))%2)?1:-1);
    const l=c===0?0: -(((c-1+r)%2)?1:-1);
    let d="M 0 0 ";
    d+=edgePath(0,0,CW,0,t,"h");
    d+=edgePath(CW,0,CW,CH,right,"v");
    d+=edgePath(CW,CH,0,CH,bottom,"h");
    d+=edgePath(0,CH,0,0,left,"v");
    return d+"Z";
  }
  function makePiece(i,container){
    const c=i%COLS,r=Math.floor(i/COLS);
    const path=piecePath(c,r);
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox","-28 -28 156 156");svg.setAttribute("preserveAspectRatio","none");
    const defs=document.createElementNS(svg.namespaceURI,"defs");
    const clip=document.createElementNS(svg.namespaceURI,"clipPath");clip.id="clipPiece"+i;
    const cp=document.createElementNS(svg.namespaceURI,"path");cp.setAttribute("d",path);clip.appendChild(cp);defs.appendChild(clip);svg.appendChild(defs);
    const image=document.createElementNS(svg.namespaceURI,"image");
    image.setAttribute("href",imgUrl);image.setAttribute("x",String(-c*CW));image.setAttribute("y",String(-r*CH));image.setAttribute("width","300");image.setAttribute("height","200");image.setAttribute("preserveAspectRatio","none");image.setAttribute("clip-path",`url(#clipPiece${i})`);svg.appendChild(image);
    const outline=document.createElementNS(svg.namespaceURI,"path");outline.setAttribute("d",path);outline.setAttribute("fill","none");outline.setAttribute("stroke","#9af8b2");outline.setAttribute("stroke-width","1.8");outline.setAttribute("vector-effect","non-scaling-stroke");svg.appendChild(outline);
    const el=document.createElement("div");el.className="puzzle-piece";el.dataset.index=i;el.appendChild(svg);
    return el;
  }
  function initPuzzle(){
    const board=$("#puzzleBoard"),tray=$("#pieceTray");board.innerHTML="";tray.innerHTML="";pieces=[];
    for(let i=0;i<6;i++){const slot=document.createElement("div");slot.className="puzzle-slot";slot.dataset.num=String(i+1).padStart(2,"0");board.appendChild(slot);}
    const order=[...Array(6).keys()].sort(()=>Math.random()-.5);
    order.forEach(i=>{
      const holder=document.createElement("div");holder.className="tray-piece";const piece=makePiece(i,holder);holder.appendChild(piece);tray.appendChild(holder);pieces.push({i,el:piece,placed:false});
      enableDrag(piece,i);
    });
    updatePuzzleStatus();
  }
  function enableDrag(el,index){
    let startX,startY,originX,originY,dragging=false;
    el.addEventListener("pointerdown",e=>{
      if(el.classList.contains("placed"))return;
      e.preventDefault();const rect=el.getBoundingClientRect();startX=e.clientX;startY=e.clientY;originX=rect.left;originY=rect.top;dragging=true;el.classList.add("dragging");el.setPointerCapture(e.pointerId);
      const move=ev=>{if(!dragging)return;el.style.position="fixed";el.style.left=(originX+ev.clientX-startX)+"px";el.style.top=(originY+ev.clientY-startY)+"px";el.style.width=rect.width+"px";el.style.height=rect.height+"px";el.style.margin=0;};
      const up=ev=>{
        if(!dragging)return;dragging=false;el.classList.remove("dragging");el.removeEventListener("pointermove",move);el.removeEventListener("pointerup",up);
        const board=$("#puzzleBoard"),br=board.getBoundingClientRect(),cellW=br.width/3,cellH=br.height/2;
        const centerX=ev.clientX,centerY=ev.clientY;
        const targetC=Math.floor((centerX-br.left)/cellW),targetR=Math.floor((centerY-br.top)/cellH);
        const target=targetR*3+targetC;
        if(target===index&&targetC>=0&&targetC<3&&targetR>=0&&targetR<2){
          const slot=board.children[index];const slotRect=slot.getBoundingClientRect();
          el.style.position="absolute";el.style.left=(targetC*100/3)+"%";el.style.top=(targetR*50)+"%";el.style.width=(100/3)+"%";el.style.height="50%";el.style.margin=0;el.classList.add("placed");
          slot.style.background="transparent";slot.style.borderColor="transparent";slot.textContent="";
          board.appendChild(el);pieces[index].placed=true;updatePuzzleStatus();
          if(pieces.every(p=>p.placed)){success("Visual record reconstructed. Final authorization code recovered: NOVA-28.",4);}
        }else{
          el.style.position="relative";el.style.left="";el.style.top="";el.style.width="100%";el.style.height="100%";el.style.margin="";el.style.transform="";const holder=$("#pieceTray").querySelectorAll(".tray-piece")[0];
          // Return the piece to its original tray cell, retaining its identity.
          const targetHolder=[...$("#pieceTray").children].find(h=>!h.querySelector(".puzzle-piece"))||el.parentElement;
          targetHolder.appendChild(el);
          toast("FRAGMENT DOES NOT MATCH THAT SLOT");
        }
      };
      el.addEventListener("pointermove",move);el.addEventListener("pointerup",up);
    });
  }
  function updatePuzzleStatus(){const count=pieces.filter(p=>p.placed).length;$("#puzzleStatus").textContent=count+" / 6 PLACED";}
  $("#shufflePuzzle").onclick=()=>{if(pieces.some(p=>p.placed)){toast("RESTART THE STAGE TO SHUFFLE");return;}initPuzzle();toast("FRAGMENTS SHUFFLED");};

  $("#verifyBtn").onclick=()=>{
    const val=$("#finalInput").value.trim().toUpperCase();
    const f=$("#finalFeedback");
    if(val===FINAL_CODE){f.className="final-feedback good";f.textContent="✓ ACCESS GRANTED // OPERATION COMPLETE";$("#verifyBtn").disabled=true;$("#verifyBtn").textContent="MISSION COMPLETED";toast("AUTHORIZATION ACCEPTED");}
    else{f.className="final-feedback bad";f.textContent="× ACCESS DENIED // INVALID AUTHORIZATION CODE";}
  };
  $("#finalInput").addEventListener("keydown",e=>{if(e.key==="Enter")$("#verifyBtn").click();});
})();
