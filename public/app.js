(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const FINAL_CODE = "OPEN THE VAULT";
  const SECRET_PHRASE = "OPEN THE VAULT";
  const EXAMPLES = {
    morse: "--- .--. . -. / - .... . / ...- .- ..- .-.. -",
    a1z26: "15 16 5 14 / 20 8 5 / 22 1 21 12 20",
    binary: "01001111 01010000 01000101 01001110 00100000 01010100 01001000 01000101 00100000 01010110 01000001 01010101 01001100 01010100",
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

  // Stage 01: Lester-inspired VLSI Circuit Breaker.
  // A signal moves continuously through a generated circuit maze. The player steers it;
  // touching a wall resets the current board. Three boards must be cleared.
  const mazeSizes = [7, 8, 9];
  let mazeLevel = 0, maze = null, signal = null, signalDirection = null;
  let signalTimer = null, hackClock = null, hackStarted = false;
  let hackSeconds = 60, hackMoves = 0, mazeFailed = false;
  const STEP_MS = 260;
  function stopHackTimers() { clearInterval(signalTimer); clearInterval(hackClock); signalTimer = null; hackClock = null; }
  function makeMaze(size) {
    const h = size * 2 + 1, w = size * 2 + 1;
    const grid = Array.from({length:h}, () => Array(w).fill(0));
    const seen = new Set();
    const stack = [[0,0],[1,0]]; seen.add('0,0'); seen.add('1,0'); grid[1][1] = 1; grid[1][2] = 1; grid[1][3] = 1;
    while (stack.length) {
      const [x,y] = stack[stack.length-1];
      const options = [[x+1,y],[x-1,y],[x,y+1],[x,y-1]].filter(([nx,ny]) => nx>=0&&ny>=0&&nx<size&&ny<size&&!seen.has(`${nx},${ny}`));
      if (!options.length) { stack.pop(); continue; }
      const [nx,ny] = options[Math.floor(Math.random()*options.length)];
      seen.add(`${nx},${ny}`); stack.push([nx,ny]);
      grid[ny*2+1][nx*2+1] = 1;
      grid[y*2+1+(ny-y)][x*2+1+(nx-x)] = 1;
    }
    return {grid, rows:h, cols:w, start:{x:1,y:1}, exit:{x:w-2,y:h-2}};
  }
  function renderCircuit() {
    const board = $('#pathBoard'); if (!maze || !board) return;
    board.innerHTML = '';
    board.style.gridTemplateColumns = `repeat(${maze.cols}, minmax(0, 1fr))`;
    board.style.gridTemplateRows = `repeat(${maze.rows}, minmax(0, 1fr))`;
    for (let y=0; y<maze.rows; y++) for (let x=0; x<maze.cols; x++) {
      const cell = document.createElement('div'); cell.className = maze.grid[y][x] ? 'circuit-cell open' : 'circuit-cell wall';
      if (x===maze.start.x && y===maze.start.y) { cell.classList.add('circuit-start'); cell.textContent='IN'; }
      if (x===maze.exit.x && y===maze.exit.y) { cell.classList.add('circuit-exit'); cell.textContent='OUT'; }
      if (signal && signal.x===x && signal.y===y) cell.classList.add('signal-node');
      if (signal && signal.visited.has(`${x},${y}`) && !(signal.x===x&&signal.y===y)) cell.classList.add('signal-trail');
      board.appendChild(cell);
    }
    $('#pathStatus').textContent = mazeFailed ? 'CIRCUIT BREACH // RESTART' : (hackStarted ? `BOARD ${mazeLevel+1}/3 // SIGNAL ACTIVE` : `BOARD ${mazeLevel+1}/3 // AWAITING INPUT`);
    $('#moveCount').textContent = String(hackMoves).padStart(2,'0');
    $('#levelCount').textContent = `${String(mazeLevel+1).padStart(2,'0')} / 03`;
    $('#timeCount').textContent = `${String(hackSeconds).padStart(2,'0')} SEC`;
  }
  function loadMaze(level, newMaze=true) {
    stopHackTimers(); mazeLevel = level; mazeFailed = false; hackStarted = false; signalDirection = null;
    if (newMaze || !maze) maze = makeMaze(mazeSizes[level]);
    signal = {x:maze.start.x, y:maze.start.y, visited:new Set([`${maze.start.x},${maze.start.y}`])};
    hackStarted = true; signalDirection = 'right';
    renderCircuit(); startHackClock(); signalTimer = setInterval(moveSignal, STEP_MS);
  }
  function failMaze(reason) {
    stopHackTimers(); mazeFailed = true; hackStarted = false; renderCircuit();
    toast(reason || 'CIRCUIT BREACH // BOARD RESET REQUIRED');
  }
  function startHackClock() {
    if (hackClock) return;
    hackClock = setInterval(() => {
      if (currentStage !== 1 || !hackStarted) return;
      hackSeconds = Math.max(0, hackSeconds-1); renderCircuit();
      if (hackSeconds <= 0) failMaze('TIME EXPIRED // RESTART THE HACK');
    }, 1000);
  }
  function steerSignal(dir) {
    if (currentStage!==1 || mazeFailed || !signal) return;
    if (!hackStarted) return;
    // Reversing directly into the cell just traversed is not allowed.
    const opposite = {up:'down',down:'up',left:'right',right:'left'};
    if (signalDirection && opposite[signalDirection]===dir) return;
    signalDirection = dir;
  }
  function moveSignal() {
    if (!hackStarted || mazeFailed || !signalDirection) return;
    const delta = {up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[signalDirection];
    const nx = signal.x+delta[0], ny = signal.y+delta[1];
    if (ny<0 || nx<0 || ny>=maze.rows || nx>=maze.cols || !maze.grid[ny][nx]) {
      failMaze('SIGNAL HIT THE CIRCUIT // BOARD RESET REQUIRED'); return;
    }
    signal.x=nx; signal.y=ny; signal.visited.add(`${nx},${ny}`); hackMoves++;
    if (nx===maze.exit.x && ny===maze.exit.y) {
      stopHackTimers(); hackStarted=false;
      if (mazeLevel < 2) {
        toast(`BOARD ${mazeLevel+1} CLEARED // NEXT CIRCUIT LOADING`);
        setTimeout(() => { if(currentStage===1){ loadMaze(mazeLevel+1); } }, 750);
      } else {
        success('All three circuit boards bypassed. Decryption terminal unlocked.',2);
      }
      return;
    }
    renderCircuit();
  }
  function initPath() {
    stopHackTimers(); mazeLevel=0; hackSeconds=60; hackMoves=0; loadMaze(0);
  }
  document.querySelectorAll('[data-dir]').forEach(b=>b.addEventListener('click',()=>steerSignal(b.dataset.dir)));
  document.addEventListener('keydown',e=>{
    const map={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'};
    if(map[e.key] && currentStage===1){e.preventDefault();steerSignal(map[e.key]);}
  });
  $('#resetPath').addEventListener('click',()=>{if(hackSeconds<=0){hackSeconds=60;hackMoves=0;mazeLevel=0;}loadMaze(mazeLevel);});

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
      $("#copyDecoded").disabled=true;
      $("#decodedText").textContent='CONTENT SEALED // FRAGMENT RECOVERY REQUIRED';
      if(decoded.toUpperCase()===SECRET_PHRASE){success("Transmission verified. Its contents have been fragmented and locked.",3);}
      else $("#decodeError").textContent="MESSAGE DOES NOT MATCH THE REQUIRED TRANSMISSION. CHECK THE CIPHER AND INPUT.";
    }catch(err){$("#decodeError").textContent=err.message;}
  };
  $("#copyDecoded").onclick=()=>{if(decoded)navigator.clipboard?.writeText(decoded).then(()=>toast("MESSAGE COPIED")).catch(()=>toast("COPY NOT AVAILABLE"));};

  // Stage 03: the decrypted phrase itself is split across six interlocking pieces.
  const COLS=3, ROWS=2, CW=100, CH=100;
  const phraseFragments=['O','PEN','THE','VA','UL','T'];
  let pieces=[];
  function edgePath(sx,sy,ex,ey,bulge,orientation){
    if(!bulge) return `L ${ex} ${ey} `;
    if(orientation==='h') return `L ${sx+(ex-sx)*.34} ${sy} C ${sx+(ex-sx)*.40} ${sy} ${sx+(ex-sx)*.39} ${sy-bulge*22} ${sx+(ex-sx)*.5} ${sy-bulge*22} C ${sx+(ex-sx)*.61} ${sy-bulge*22} ${sx+(ex-sx)*.60} ${sy} ${sx+(ex-sx)*.66} ${sy} L ${ex} ${ey} `;
    return `L ${sx} ${sy+(ey-sy)*.34} C ${sx} ${sy+(ey-sy)*.40} ${sx+bulge*22} ${sy+(ey-sy)*.39} ${sx+bulge*22} ${sy+(ey-sy)*.5} C ${sx+bulge*22} ${sy+(ey-sy)*.61} ${sx} ${sy+(ey-sy)*.60} ${sx} ${sy+(ey-sy)*.66} L ${ex} ${ey} `;
  }
  function piecePath(c,r){
    const sign=(a,b)=>((a+b)%2===0?1:-1);
    const top=r===0?0:-sign(c,r-1), right=c===COLS-1?0:sign(c,r);
    const bottom=r===ROWS-1?0:-sign(c,r), left=c===0?0:-sign(c-1,r);
    let d='M 0 0 '; d+=edgePath(0,0,CW,0,top,'h'); d+=edgePath(CW,0,CW,CH,right,'v');
    d+=edgePath(CW,CH,0,CH,bottom,'h'); d+=edgePath(0,CH,0,0,left,'v'); return d+'Z';
  }
  function makePiece(i){
    const c=i%COLS,r=Math.floor(i/COLS), ns='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(ns,'svg'); svg.setAttribute('viewBox','0 0 100 100'); svg.setAttribute('preserveAspectRatio','xMidYMid meet'); svg.style.overflow='visible';
    const shape=document.createElementNS(ns,'path'); shape.setAttribute('d',piecePath(c,r)); shape.setAttribute('fill','#173b25'); shape.setAttribute('stroke','#9af8b2'); shape.setAttribute('stroke-width','2');
    const text=document.createElementNS(ns,'text'); text.setAttribute('x','50'); text.setAttribute('y','57'); text.setAttribute('text-anchor','middle'); text.setAttribute('dominant-baseline','middle'); text.setAttribute('fill','#caffd5'); text.setAttribute('font-family','monospace'); text.setAttribute('font-size',phraseFragments[i].length>2?'17':'27'); text.setAttribute('font-weight','700'); text.textContent=phraseFragments[i];
    svg.append(shape,text);
    const el=document.createElement('div'); el.className='puzzle-piece'; el.dataset.index=i; el.appendChild(svg); return el;
  }
  function initPuzzle(){
    const board=$('#puzzleBoard'), tray=$('#pieceTray'); board.innerHTML=''; tray.innerHTML=''; pieces=[];
    for(let i=0;i<6;i++){const slot=document.createElement('div');slot.className='puzzle-slot';slot.dataset.num=String(i+1).padStart(2,'0');board.appendChild(slot);}
    const order=[0,1,2,3,4,5].sort(()=>Math.random()-.5);
    order.forEach(i=>{
      const holder=document.createElement('div');holder.className='tray-piece';const piece=makePiece(i);holder.appendChild(piece);tray.appendChild(holder);
      const record={i,el:piece,home:holder,placed:false};pieces.push(record);enableDrag(record);
    });
    updatePuzzleStatus();
  }
  function enableDrag(record){
    const el=record.el,index=record.i; let startX=0,startY=0,originX=0,originY=0,rect=null,dragging=false;
    el.addEventListener('pointerdown',e=>{
      if(record.placed)return; e.preventDefault(); rect=el.getBoundingClientRect(); startX=e.clientX;startY=e.clientY;originX=rect.left;originY=rect.top;dragging=true;
      el.classList.add('dragging');el.style.position='fixed';el.style.left=originX+'px';el.style.top=originY+'px';el.style.width=rect.width+'px';el.style.height=rect.height+'px';el.style.margin='0';
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove',e=>{if(!dragging)return;el.style.left=(originX+e.clientX-startX)+'px';el.style.top=(originY+e.clientY-startY)+'px';});
    el.addEventListener('pointerup',e=>{
      if(!dragging)return;dragging=false;el.classList.remove('dragging');
      const board=$('#puzzleBoard'),br=board.getBoundingClientRect();
      const col=Math.floor((e.clientX-br.left)/(br.width/COLS)),row=Math.floor((e.clientY-br.top)/(br.height/ROWS));
      const target=row*COLS+col;
      if(target===index&&col>=0&&col<COLS&&row>=0&&row<ROWS&&!record.placed){
        el.style.position='absolute';el.style.left=(col*100/COLS)+'%';el.style.top=(row*100/ROWS)+'%';el.style.width=(100/COLS)+'%';el.style.height=(100/ROWS)+'%';el.style.margin='0';el.classList.add('placed');
        board.appendChild(el);record.placed=true;board.children[index].classList.add('filled');updatePuzzleStatus();
        if(pieces.every(p=>p.placed)){
          $('#puzzleStatus').textContent='MESSAGE RECONSTRUCTED';
          success('The decrypted message has been reconstructed: OPEN THE VAULT.',4);
        }
      } else {
        el.style.position='relative';el.style.left='';el.style.top='';el.style.width='100%';el.style.height='100%';el.style.margin='';record.home.appendChild(el);
        toast('FRAGMENT DOES NOT MATCH THAT POSITION');
      }
    });
    el.addEventListener('pointercancel',()=>{if(!dragging)return;dragging=false;el.classList.remove('dragging');el.style.position='relative';el.style.left='';el.style.top='';el.style.width='100%';el.style.height='100%';el.style.margin='';record.home.appendChild(el);});
  }
  function updatePuzzleStatus(){const count=pieces.filter(p=>p.placed).length;$('#puzzleStatus').textContent=count+' / 6 PLACED';}
  $('#shufflePuzzle').onclick=()=>{if(pieces.some(p=>p.placed)){toast('RESTART THE STAGE TO SHUFFLE');return;}initPuzzle();toast('FRAGMENTS SHUFFLED');};

  $("#verifyBtn").onclick=()=>{
    const val=$("#finalInput").value.trim().toUpperCase();
    const f=$("#finalFeedback");
    if(val===FINAL_CODE){f.className="final-feedback good";f.textContent="✓ ACCESS GRANTED // OPERATION COMPLETE";$("#verifyBtn").disabled=true;$("#verifyBtn").textContent="MISSION COMPLETED";toast("AUTHORIZATION ACCEPTED");}
    else{f.className="final-feedback bad";f.textContent="× ACCESS DENIED // INVALID AUTHORIZATION CODE";}
  };
  $("#finalInput").addEventListener("keydown",e=>{if(e.key==="Enter")$("#verifyBtn").click();});
})();
