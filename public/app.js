
(() => {
  "use strict";

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => document.querySelectorAll(selector);

  const EXAMPLES = {
    morse: "--- .--. . -. / - .... . / ...- .- ..- .-.. -",
    a1z26: "15 16 5 14 / 20 8 5 / 22 1 21 12 20",
    binary: "01001111 01010000 01000101 01001110 00100000 01010100 01001000 01000101 00100000 01010110 01000001 01010101 01001100 01010100",
    caesar: "RSHQ WKH YDXOW",
    atbash: "LKVM GSV EZFOG",
    ascii: "79 80 69 78 32 84 72 69 32 86 65 85 76 84",
    hex: "4F 50 45 4E 20 54 48 45 20 56 41 55 4C 54",
    vigenere: "YTCX XFO ZYEPR"
  };

  // ==================================================
  // INITIAL SETUP
  // ==================================================

  const intro = $("#intro");
  const mission = $("#mission");

  let currentStage = 1;
  let decoded = "";
  let recoveredMessage = "";

  $("#sessionId").textContent =
    "DC-" + Math.random().toString(36).slice(2, 6).toUpperCase();

  function updateProgress(stage) {
    currentStage = stage;

    $$(".progress-step").forEach((element) => {
      const step = Number(element.dataset.step);

      element.classList.toggle("current", step === stage);
      element.classList.toggle("done", step < stage);
      element.classList.toggle("locked", step > stage);
    });

    $$(".stage-panel").forEach((element) => {
      element.classList.toggle(
        "active",
        element.id === "stage" + stage
      );
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }

  function toast(message) {
    const element = $("#toast");

    if (!element) return;

    element.textContent = message;
    element.classList.add("show");

    clearTimeout(toast.timeout);

    toast.timeout = setTimeout(() => {
      element.classList.remove("show");
    }, 1800);
  }

  $("#startBtn").addEventListener("click", () => {
    intro.classList.remove("active");
    mission.classList.add("active");

    window.scrollTo(0, 0);

    updateProgress(1);
    initPath();
  });

  // ==================================================
  // STAGE 01: CIRCUIT HACKING
  // ==================================================

  const MAZE_SIZE = 9;

  let maze = null;
  let signal = null;

  let hackClock = null;
  let hackStarted = false;
  let hackSeconds = 60;
  let hackMoves = 0;
  let mazeFailed = false;

  function stopHackTimers() {
    if (hackClock !== null) {
      clearInterval(hackClock);
      hackClock = null;
    }
  }

  function makeMaze(size) {
    const height = size * 2 + 1;
    const width = size * 2 + 1;

    const grid = Array.from(
      { length: height },
      () => Array(width).fill(0)
    );

    const visited = new Set();
    const stack = [[0, 0]];

    visited.add("0,0");
    grid[1][1] = 1;

    while (stack.length > 0) {
      const [x, y] = stack[stack.length - 1];

      const options = [
        [x + 1, y],
        [x - 1, y],
        [x, y + 1],
        [x, y - 1]
      ].filter(([nx, ny]) =>
        nx >= 0 &&
        ny >= 0 &&
        nx < size &&
        ny < size &&
        !visited.has(`${nx},${ny}`)
      );

      if (options.length === 0) {
        stack.pop();
        continue;
      }

      const [nx, ny] =
        options[Math.floor(Math.random() * options.length)];

      visited.add(`${nx},${ny}`);
      stack.push([nx, ny]);

      grid[ny * 2 + 1][nx * 2 + 1] = 1;

      grid[
        y * 2 + 1 + (ny - y)
      ][
        x * 2 + 1 + (nx - x)
      ] = 1;
    }

    return {
      grid,
      rows: height,
      cols: width,
      start: { x: 1, y: 1 },
      exit: {
        x: width - 2,
        y: height - 2
      }
    };
  }

  function renderCircuit() {
    const board = $("#pathBoard");

    if (!board || !maze) return;

    board.innerHTML = "";

    board.style.gridTemplateColumns =
      `repeat(${maze.cols}, minmax(0, 1fr))`;

    board.style.gridTemplateRows =
      `repeat(${maze.rows}, minmax(0, 1fr))`;

    for (let y = 0; y < maze.rows; y++) {
      for (let x = 0; x < maze.cols; x++) {
        const cell = document.createElement("div");

        cell.className = maze.grid[y][x]
          ? "circuit-cell open"
          : "circuit-cell wall";

        if (x === maze.start.x && y === maze.start.y) {
          cell.classList.add("circuit-start");
          cell.textContent = "IN";
        }

        if (x === maze.exit.x && y === maze.exit.y) {
          cell.classList.add("circuit-exit");
          cell.textContent = "OUT";
        }

        if (signal && signal.x === x && signal.y === y) {
          cell.classList.add("signal-node");
        }

        if (
          signal &&
          signal.visited.has(`${x},${y}`) &&
          !(signal.x === x && signal.y === y)
        ) {
          cell.classList.add("signal-trail");
        }

        board.appendChild(cell);
      }
    }

    $("#pathStatus").textContent = mazeFailed
      ? "CIRCUIT BREACH // RESTART"
      : hackStarted
        ? "SINGLE BOARD // SIGNAL ACTIVE"
        : "PRESS A DIRECTION TO BEGIN";

    $("#moveCount").textContent =
      String(hackMoves).padStart(2, "0");

    $("#levelCount").textContent = "01 / 01";

    $("#timeCount").textContent =
      `${String(hackSeconds).padStart(2, "0")} SEC`;
  }

  function loadMaze() {
    stopHackTimers();

    mazeFailed = false;
    hackStarted = false;

    maze = makeMaze(MAZE_SIZE);

    signal = {
      x: maze.start.x,
      y: maze.start.y,
      visited: new Set([
        `${maze.start.x},${maze.start.y}`
      ])
    };

    renderCircuit();
  }

  function failMaze(message) {
    stopHackTimers();

    mazeFailed = true;
    hackStarted = false;

    renderCircuit();

    toast(message || "CIRCUIT BREACH // RESET REQUIRED");
  }

  function startHackClock() {
    stopHackTimers();

    hackClock = setInterval(() => {
      if (currentStage !== 1 || !hackStarted) return;

      hackSeconds = Math.max(0, hackSeconds - 1);

      renderCircuit();

      if (hackSeconds <= 0) {
        failMaze("TIME EXPIRED // RESTART THE HACK");
      }
    }, 1000);
  }

  function moveSignal(direction) {
    if (
      currentStage !== 1 ||
      !hackStarted ||
      mazeFailed ||
      !signal
    ) {
      return;
    }

    const directions = {
      up: [0, -1],
      down: [0, 1],
      left: [-1, 0],
      right: [1, 0]
    };

    const delta = directions[direction];

    if (!delta) return;

    const nextX = signal.x + delta[0];
    const nextY = signal.y + delta[1];

    if (
      nextX < 0 ||
      nextY < 0 ||
      nextX >= maze.cols ||
      nextY >= maze.rows ||
      maze.grid[nextY][nextX] === 0
    ) {
      failMaze("SIGNAL HIT THE CIRCUIT // BOARD RESET REQUIRED");
      return;
    }

    signal.x = nextX;
    signal.y = nextY;

    signal.visited.add(`${nextX},${nextY}`);

    hackMoves++;

    if (
      nextX === maze.exit.x &&
      nextY === maze.exit.y
    ) {
      hackStarted = false;

      stopHackTimers();

      toast("CIRCUIT BYPASSED");

      updateProgress(2);

      return;
    }

    renderCircuit();
  }

  function handleDirection(direction) {
    if (currentStage !== 1 || mazeFailed) return;

    if (!hackStarted) {
      hackStarted = true;
      startHackClock();
    }

    moveSignal(direction);
  }

  function initPath() {
    stopHackTimers();

    hackSeconds = 60;
    hackMoves = 0;

    loadMaze();

    hackStarted = false;

    $("#pathStatus").textContent =
      "READ INSTRUCTIONS // PRESS A DIRECTION TO BEGIN";
  }

  $$("[data-dir]").forEach((button) => {
    button.addEventListener("click", () => {
      handleDirection(button.dataset.dir);
    });
  });

  document.addEventListener("keydown", (event) => {
    const keyMap = {
      ArrowUp: "up",
      ArrowDown: "down",
      ArrowLeft: "left",
      ArrowRight: "right"
    };

    const direction = keyMap[event.key];

    if (!direction || currentStage !== 1) return;

    event.preventDefault();

    handleDirection(direction);
  });

  $("#resetPath").addEventListener("click", () => {
    hackSeconds = 60;
    hackMoves = 0;

    loadMaze();

    $("#pathStatus").textContent =
      "BOARD RESET // PRESS A DIRECTION TO BEGIN";
  });

  // ==================================================
  // STAGE 02: CIPHER DECODERS
  // ==================================================

  function decodeMorse(input) {
    const morseMap = {
      ".-": "A", "-...": "B", "-.-.": "C",
      "-..": "D", ".": "E", "..-.": "F",
      "--.": "G", "....": "H", "..": "I",
      ".---": "J", "-.-": "K", ".-..": "L",
      "--": "M", "-.": "N", "---": "O",
      ".--.": "P", "--.-": "Q", ".-.": "R",
      "...": "S", "-": "T", "..-": "U",
      "...-": "V", ".--": "W", "-..-": "X",
      "-.--": "Y", "--..": "Z",

      "-----": "0", ".----": "1", "..---": "2",
      "...--": "3", "....-": "4", ".....": "5",
      "-....": "6", "--...": "7", "---..": "8",
      "----.": "9",

      ".-.-.-": ".", "--..--": ",", "..--..": "?",
      ".----.": "'", "-.-.--": "!", "-..-.": "/",
      "-.--.": "(", "-.--.-": ")", ".-...": "&",
      "---...": ":", "-.-.-.": ";", "-...-": "=",
      ".-.-.": "+", "-....-": "-", "..--.-": "_",
      ".-..-.": "\"", "...-..-": "$", ".--.-.": "@"
    };

    const cleanInput = input
      .replace(/\t/g, " ")
      .replace(/\r/g, "\n")
      .trim();

    if (!cleanInput) {
      throw Error("ENTER MORSE CODE FIRST.");
    }

    const normalized = cleanInput.replace(/\n+/g, " / ");

    const words = normalized.split(/\s*\/\s*|\s{2,}/);

    return words.map((word) => {
      const symbols = word.trim().split(/\s+/).filter(Boolean);

      if (symbols.length === 0) return "";

      return symbols.map((symbol) => {
        if (!Object.prototype.hasOwnProperty.call(morseMap, symbol)) {
          throw Error("INVALID MORSE SYMBOL: " + symbol);
        }

        return morseMap[symbol];
      }).join("");
    }).filter(Boolean).join(" ");
  }

  function decodeA1(input) {
    const clean = input.trim();

    if (!clean) {
      throw Error("ENTER A1Z26 CODE FIRST.");
    }

    return clean
      .split(/\s*\/\s*/)
      .map((word) => {
        return word.trim()
          .split(/[\s,;-]+/)
          .filter(Boolean)
          .map((number) => {
            const value = Number(number);

            if (
              !Number.isInteger(value) ||
              value < 1 ||
              value > 26
            ) {
              throw Error("A1Z26 VALUES MUST BE BETWEEN 1 AND 26.");
            }

            return String.fromCharCode(64 + value);
          })
          .join("");
      })
      .join(" ");
  }

  function shiftText(input, amount) {
    return input.replace(/[a-z]/gi, (character) => {
      const base = character === character.toUpperCase()
        ? 65
        : 97;

      return String.fromCharCode(
        (character.charCodeAt(0) - base + amount + 26) % 26 + base
      );
    });
  }

  function decodeAtbash(input) {
    return input.replace(/[a-z]/gi, (character) => {
      const base = character === character.toUpperCase()
        ? 65
        : 97;

      return String.fromCharCode(
        25 - (character.charCodeAt(0) - base) + base
      );
    });
  }

  function decodeBinary(input) {
    const clean = input.trim().replace(/[,;\r\n]+/g, " ");

    if (!clean) {
      throw Error("ENTER BINARY CODE FIRST.");
    }

    return clean.split(/\s+/).map((binary) => {
      if (!/^[01]{8}$/.test(binary)) {
        throw Error(
          "BINARY MUST USE 8-BIT GROUPS SEPARATED BY SPACES."
        );
      }

      return String.fromCharCode(parseInt(binary, 2));
    }).join("");
  }

  function decodeAscii(input) {
    const clean = input.trim().replace(/[,;\r\n]+/g, " ");

    if (!clean) {
      throw Error("ENTER ASCII VALUES FIRST.");
    }

    return clean.split(/\s+/).map((number) => {
      const value = Number(number);

      if (
        !Number.isInteger(value) ||
        value < 0 ||
        value > 65535
      ) {
        throw Error("ENTER VALID DECIMAL ASCII VALUES.");
      }

      return String.fromCharCode(value);
    }).join("");
  }

  function decodeHex(input) {
    const clean = input
      .replace(/0x/gi, "")
      .replace(/[,;\r\n]+/g, " ")
      .replace(/\s+/g, "");

    if (
      !clean ||
      clean.length % 2 !== 0 ||
      !/^[0-9a-f]+$/i.test(clean)
    ) {
      throw Error(
        "ENTER VALID HEX PAIRS, FOR EXAMPLE 4F 50 45 4E."
      );
    }

    return clean.match(/.{2}/g)
      .map((pair) => String.fromCharCode(parseInt(pair, 16)))
      .join("");
  }

  function decodeVigenere(input, key = "KEY") {
    let index = 0;

    return input.replace(/[a-z]/gi, (character) => {
      const base = character === character.toUpperCase()
        ? 65
        : 97;

      const keyShift =
        key[index++ % key.length].toUpperCase().charCodeAt(0) - 65;

      return String.fromCharCode(
        (character.charCodeAt(0) - base - keyShift + 26) % 26 + base
      );
    });
  }

  function decode(type, input) {
    switch (type) {
      case "morse":
        return decodeMorse(input);

      case "a1z26":
        return decodeA1(input);

      case "binary":
        return decodeBinary(input);

      case "caesar":
        return shiftText(input.trim(), -3);

      case "atbash":
        return decodeAtbash(input.trim());

      case "ascii":
        return decodeAscii(input);

      case "hex":
        return decodeHex(input);

      case "vigenere":
        return decodeVigenere(input.trim());

      default:
        throw Error("SELECT A VALID CIPHER.");
    }
  }

  // LOAD EXAMPLE
  $("#exampleBtn").addEventListener("click", () => {
    const type = $("#cipherType").value;

    $("#cipherInput").value = EXAMPLES[type] || "";
    $("#decodeError").textContent = "";
  });

  // CHANGE CIPHER
  $("#cipherType").addEventListener("change", () => {
    const type = $("#cipherType").value;

    $("#cipherInput").value = EXAMPLES[type] || "";

    $("#decodeError").textContent = "";

    $("#decodedText").innerHTML =
      'AWAITING INPUT<span class="cursor">_</span>';

    $("#copyDecoded").disabled = true;

    decoded = "";
  });

  // DECRYPT
  // Any valid decoded message proceeds to fragment recovery.
  // The complete message is never shown at this stage.

  $("#decryptBtn").addEventListener("click", () => {
    $("#decodeError").textContent = "";

    try {
      const result = decode(
        $("#cipherType").value,
        $("#cipherInput").value
      );

      decoded = result.trim();

      $("#copyDecoded").disabled = true;

      if (!decoded) {
        throw Error("THE DECODED MESSAGE IS EMPTY. ENTER A VALID MESSAGE.");
      }

      $("#decodedText").textContent =
        "CONTENT SEALED // FRAGMENT RECOVERY REQUIRED";

      toast("TRANSMISSION DECODED");

      updateProgress(3);

      initPuzzle();

    } catch (error) {
      decoded = "";

      $("#copyDecoded").disabled = true;

      $("#decodeError").textContent = error.message;
    }
  });

  $("#copyDecoded").disabled = true;

  $("#copyDecoded").addEventListener("click", () => {
    toast("CONTENT SEALED // COMPLETE FRAGMENT RECOVERY");
  });

  // ==================================================
  // STAGE 03: DYNAMIC RECTANGULAR TEXT FRAGMENT PUZZLE
  // ==================================================

  let pieces = [];
  let activeDrag = null;
  let puzzleColumns = 3;
  let puzzleRows = 2;

  // Divide ANY decoded message into up to six fragments.
  // Short messages simply use fewer fragments.

  function splitRecoveredMessage(message) {
    const count = Math.min(6, message.length);
    const fragments = [];

    for (let i = 0; i < count; i++) {
      const start = Math.floor(i * message.length / count);
      const end = Math.floor((i + 1) * message.length / count);

      fragments.push(message.slice(start, end));
    }

    return fragments;
  }

  function shuffleArray(array) {
    const result = [...array];

    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));

      [result[i], result[j]] = [result[j], result[i]];
    }

    return result;
  }

  function initPuzzle() {
    const board = $("#puzzleBoard");
    const tray = $("#pieceTray");

    if (!board || !tray) {
      console.error("Puzzle board or fragment tray is missing from HTML.");
      return;
    }

    board.innerHTML = "";
    tray.innerHTML = "";

    pieces = [];
    activeDrag = null;

    recoveredMessage = decoded.trim();

    if (!recoveredMessage) {
      console.error("No decoded message available for puzzle.");
      return;
    }

    const fragments = splitRecoveredMessage(recoveredMessage);

    puzzleColumns = 3;
    puzzleRows = Math.ceil(fragments.length / puzzleColumns);

    board.style.gridTemplateColumns =
      `repeat(${puzzleColumns}, minmax(0, 1fr))`;

    board.style.gridTemplateRows =
      `repeat(${puzzleRows}, minmax(0, 1fr))`;

    // Create the exact number of slots required.
    fragments.forEach((fragment, index) => {
      const slot = document.createElement("div");

      slot.className = "text-puzzle-slot";
      slot.dataset.index = String(index);

      slot.innerHTML = `
        <span class="slot-number">
          ${String(index + 1).padStart(2, "0")}
        </span>
        <span class="slot-placeholder">
          DROP FRAGMENT
        </span>
      `;

      board.appendChild(slot);
    });

    const shuffled = shuffleArray(
      fragments.map((text, index) => ({
        text,
        index
      }))
    );

    shuffled.forEach(({ text, index }) => {
      const holder = document.createElement("div");

      holder.className = "text-fragment-holder";

      const tile = document.createElement("button");

      tile.type = "button";
      tile.className = "text-fragment";

      // Show the fragment, never the complete decoded message.
      tile.textContent = text.trim() || "␠";

      tile.dataset.index = String(index);

      tile.setAttribute(
        "aria-label",
        `Message fragment ${index + 1}`
      );

      holder.appendChild(tile);
      tray.appendChild(holder);

      const record = {
        index,
        text,
        el: tile,
        home: holder,
        placed: false
      };

      pieces.push(record);

      enableTextFragmentDrag(record);
    });

    updatePuzzleStatus();
  }

  function resetDraggedTile(record) {
    const tile = record.el;

    tile.classList.remove("dragging");

    tile.style.position = "";
    tile.style.left = "";
    tile.style.top = "";
    tile.style.width = "";
    tile.style.height = "";
    tile.style.margin = "";
    tile.style.zIndex = "";
    tile.style.inset = "";

    record.home.appendChild(tile);
  }

  function placeFragment(record) {
    if (record.placed) return;

    const board = $("#puzzleBoard");

    const slot = board.querySelector(
      `.text-puzzle-slot[data-index="${record.index}"]`
    );

    if (!slot) return;

    const tile = record.el;

    tile.classList.remove("dragging");
    tile.classList.add("placed");

    tile.style.position = "absolute";
    tile.style.inset = "5px";
    tile.style.width = "auto";
    tile.style.height = "auto";
    tile.style.margin = "0";
    tile.style.zIndex = "2";

    slot.classList.add("filled");

    const placeholder = slot.querySelector(".slot-placeholder");

    if (placeholder) {
      placeholder.remove();
    }

    slot.appendChild(tile);

    record.placed = true;

    updatePuzzleStatus();

    if (pieces.length > 0 && pieces.every(piece => piece.placed)) {
      completeRecovery();
    }
  }

  function enableTextFragmentDrag(record) {
    const tile = record.el;

    tile.addEventListener("pointerdown", (event) => {
      if (record.placed || currentStage !== 3 || activeDrag) {
        return;
      }

      event.preventDefault();

      const rect = tile.getBoundingClientRect();

      activeDrag = {
        record,
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        originX: rect.left,
        originY: rect.top
      };

      tile.classList.add("dragging");

      tile.style.position = "fixed";
      tile.style.left = `${rect.left}px`;
      tile.style.top = `${rect.top}px`;
      tile.style.width = `${rect.width}px`;
      tile.style.height = `${rect.height}px`;
      tile.style.margin = "0";
      tile.style.zIndex = "1000";

      document.body.appendChild(tile);
    });
  }

  document.addEventListener("pointermove", (event) => {
    if (!activeDrag) return;

    if (event.pointerId !== activeDrag.pointerId) return;

    const { record, startX, startY, originX, originY } = activeDrag;

    record.el.style.left =
      `${originX + event.clientX - startX}px`;

    record.el.style.top =
      `${originY + event.clientY - startY}px`;
  });

  document.addEventListener("pointerup", (event) => {
    if (!activeDrag) return;

    if (event.pointerId !== activeDrag.pointerId) return;

    const record = activeDrag.record;

    activeDrag = null;

    const board = $("#puzzleBoard");
    const rect = board.getBoundingClientRect();

    const x = event.clientX;
    const y = event.clientY;

    const insideBoard =
      x >= rect.left &&
      x <= rect.right &&
      y >= rect.top &&
      y <= rect.bottom;

    if (!insideBoard) {
      resetDraggedTile(record);
      return;
    }

    const col = Math.min(
      puzzleColumns - 1,
      Math.max(
        0,
        Math.floor((x - rect.left) / (rect.width / puzzleColumns))
      )
    );

    const row = Math.min(
      puzzleRows - 1,
      Math.max(
        0,
        Math.floor((y - rect.top) / (rect.height / puzzleRows))
      )
    );

    const targetIndex = row * puzzleColumns + col;

    if (
      targetIndex === record.index &&
      !record.placed
    ) {
      placeFragment(record);
    } else {
      resetDraggedTile(record);

      toast("FRAGMENT DOES NOT MATCH THAT POSITION");
    }
  });

  document.addEventListener("pointercancel", (event) => {
    if (!activeDrag) return;

    if (event.pointerId !== activeDrag.pointerId) return;

    const record = activeDrag.record;

    activeDrag = null;

    resetDraggedTile(record);
  });

  function updatePuzzleStatus() {
    const count = pieces.filter(
      piece => piece.placed
    ).length;

    $("#puzzleStatus").textContent =
      `${count} / ${pieces.length} PLACED`;
  }

  $("#shufflePuzzle").addEventListener("click", () => {
    if (currentStage !== 3) return;

    if (pieces.some(piece => piece.placed)) {
      toast("RESTART THE STAGE TO SHUFFLE");
      return;
    }

    initPuzzle();

    toast("FRAGMENTS SHUFFLED");
  });

  // ==================================================
  // RECOVERY MODAL
  // ==================================================

  function completeRecovery() {
    $("#puzzleStatus").textContent =
      "MESSAGE RECONSTRUCTED";

    $("#recoveryTitle").textContent =
      "TRANSMISSION RECOVERED";

    // The full decoded message is revealed only now.
    $("#recoveryAnswer").textContent =
      recoveredMessage;

    $("#recoveryModal").classList.add("show");

    $("#recoveryContinue").onclick = () => {
      $("#recoveryModal").classList.remove("show");

      updateProgress(4);

      $("#finalFeedback").textContent =
        "MISSION COMPLETE // ACCESS GRANTED";

      const finalState = $(".final-access-state");

      if (finalState) {
        finalState.classList.add("show");
      }

      toast("ACCESS GRANTED");
    };
  }

})();
