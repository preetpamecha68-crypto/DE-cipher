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
  // The signal moves ONLY one cell per player input. There is no autoplay or movement timer.
  // Touching any wall resets the single board. Clear this one board to proceed.
  const mazeSizes = [9];
  let mazeLevel = 0, maze = null, signal = null, signalDirection = null;
  let hackClock = null, hackStarted = false;
  let hackSeconds = 60, hackMoves = 0, mazeFailed = false;
  function stopHackTimers() { clearInterval(hackClock); hackClock = null; }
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
    $('#pathStatus').textContent = mazeFailed ? 'CIRCUIT BREACH // RESTART' : (hackStarted ? 'SINGLE BOARD // SIGNAL ACTIVE' : 'SINGLE BOARD // AWAITING INPUT');
    $('#moveCount').textContent = String(hackMoves).padStart(2,'0');
    $('#levelCount').textContent = '01 / 01';
    $('#timeCount').textContent = `${String(hackSeconds).padStart(2,'0')} SEC`;
  }
  function loadMaze(level, newMaze=true) {
    stopHackTimers(); mazeLevel = level; mazeFailed = false; hackStarted = false; signalDirection = null;
    if (newMaze || !maze) maze = makeMaze(mazeSizes[level]);
    signal = {x:maze.start.x, y:maze.start.y, visited:new Set([`${maze.start.x},${maze.start.y}`])};
    hackStarted = true; signalDirection = null;
    renderCircuit(); startHackClock();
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
    if (currentStage!==1 || mazeFailed || !signal || !hackStarted) return;
    // One key/button press = exactly one grid step. No automatic movement.
    moveSignal(dir);
  }
  function moveSignal(dir) {
    if (!hackStarted || mazeFailed || !signal) return;
    const delta = {up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[dir];
    if (!delta) return;
    const nx = signal.x+delta[0], ny = signal.y+delta[1];
    if (ny<0 || nx<0 || ny>=maze.rows || nx>=maze.cols || !maze.grid[ny][nx]) {
      failMaze('SIGNAL HIT THE CIRCUIT // BOARD RESET REQUIRED'); return;
    }
    signalDirection=dir;
    signal.x=nx; signal.y=ny; signal.visited.add(`${nx},${ny}`); hackMoves++;
    if (nx===maze.exit.x && ny===maze.exit.y) {
      hackStarted=false;
      stopHackTimers();
      success('Circuit bypassed. Decryption terminal unlocked.',2);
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
  $('#resetPath').addEventListener('click',()=>{hackSeconds=60;hackMoves=0;mazeLevel=0;loadMaze(0);});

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

  // Stage 03: rectangular text fragments. The decrypted message itself is the puzzle.
  let pieces = [];
  let recoveredMessage = "";
  const fragmentCuts = [0, 2, 5, 7, 9, 11];
  function splitRecoveredMessage(message) {
    const cuts = [...fragmentCuts, message.length];
    return fragmentCuts.map((start, i) => message.slice(start, cuts[i + 1]));
  }
  function initPuzzle() {
    const board = $("#puzzleBoard"), tray = $("#pieceTray");
    board.innerHTML = "";
    tray.innerHTML = "";
    pieces = [];
    recoveredMessage = decoded.trim();
    const fragments = splitRecoveredMessage(recoveredMessage);
    board.style.gridTemplateColumns = "repeat(3, minmax(0, 1fr))";
    board.style.gridTemplateRows = "repeat(2, minmax(0, 1fr))";

    for (let i = 0; i < fragments.length; i++) {
      const slot = document.createElement("div");
      slot.className = "text-puzzle-slot";
      slot.dataset.index = String(i);
      slot.innerHTML = `<span class="slot-number">${String(i + 1).padStart(2, "0")}</span><span class="slot-placeholder">DROP FRAGMENT</span>`;
      board.appendChild(slot);
    }

    const shuffled = fragments.map((text, index) => ({ text, index }))
      .sort(() => Math.random() - 0.5);
    shuffled.forEach(({ text, index }) => {
      const holder = document.createElement("div");
      holder.className = "text-fragment-holder";
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "text-fragment";
      tile.textContent = text.trim();
      tile.dataset.index = String(index);
      tile.setAttribute("aria-label", `Message fragment ${index + 1}: ${text.trim()}`);
      holder.appendChild(tile);
      tray.appendChild(holder);
      const record = { index, text, el: tile, home: holder, placed: false };
      pieces.push(record);
      enableTextFragmentDrag(record);
    });
    updatePuzzleStatus();
  }

  function enableTextFragmentDrag(record) {
    const tile = record.el;
    let dragging = false, startX = 0, startY = 0, originX = 0, originY = 0;
    tile.addEventListener("pointerdown", e => {
      if (record.placed) return;
      e.preventDefault();
      const rect = tile.getBoundingClientRect();
      startX = e.clientX; startY = e.clientY;
      originX = rect.left; originY = rect.top;
      dragging = true;
      tile.classList.add("dragging");
      tile.style.position = "fixed";
      tile.style.left = `${rect.left}px`;
      tile.style.top = `${rect.top}px`;
      tile.style.width = `${rect.width}px`;
      tile.style.height = `${rect.height}px`;
      tile.style.margin = "0";
      tile.style.zIndex = "100";
      document.body.appendChild(tile);
      tile.setPointerCapture(e.pointerId);
    });
    tile.addEventListener("pointermove", e => {
      if (!dragging) return;
      tile.style.left = `${originX + e.clientX - startX}px`;
      tile.style.top = `${originY + e.clientY - startY}px`;
    });
    const returnHome = () => {
      dragging = false;
      tile.classList.remove("dragging");
      tile.style.position = "";
      tile.style.left = "";
      tile.style.top = "";
      tile.style.width = "";
      tile.style.height = "";
      tile.style.margin = "";
      tile.style.zIndex = "";
      record.home.appendChild(tile);
    };
    tile.addEventListener("pointerup", e => {
      if (!dragging) return;
      const board = $("#puzzleBoard");
      const rect = board.getBoundingClientRect();
      const x = e.clientX, y = e.clientY;
      const col = Math.floor((x - rect.left) / (rect.width / 3));
      const row = Math.floor((y - rect.top) / (rect.height / 2));
      const target = row * 3 + col;
      if (col >= 0 && col < 3 && row >= 0 && row < 2 &&
          target === record.index && !record.placed) {
        dragging = false;
        tile.classList.remove("dragging");
        const slot = board.querySelector(`.text-puzzle-slot[data-index="${record.index}"]`);
        tile.style.position = "absolute";
        tile.style.inset = "5px";
        tile.style.width = "auto";
        tile.style.height = "auto";
        tile.style.margin = "0";
        tile.style.zIndex = "2";
        tile.classList.add("placed");
        slot.classList.add("filled");
        slot.querySelector(".slot-placeholder").remove();
        slot.appendChild(tile);
        record.placed = true;
        updatePuzzleStatus();
        if (pieces.every(p => p.placed)) {
          $("#puzzleStatus").textContent = "MESSAGE RECONSTRUCTED";
          success(`RECOVERED ACCESS CODE: ${recoveredMessage}`, 4);
        }
      } else {
        returnHome();
        toast("FRAGMENT DOES NOT MATCH THAT POSITION");
      }
    });
    tile.addEventListener("pointercancel", () => {
      if (dragging) returnHome();
    });
  }

  function updatePuzzleStatus() {
    const count = pieces.filter(p => p.placed).length;
    $("#puzzleStatus").textContent = `${count} / ${pieces.length} PLACED`;
  }
  $("#shufflePuzzle").onclick = () => {
    if (pieces.some(p => p.placed)) {
      toast("RESTART THE STAGE TO SHUFFLE");
      return;
    }
    initPuzzle();
    toast("FRAGMENTS SHUFFLED");
  };

})();
