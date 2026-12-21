
(() => {
  "use strict";

  const $ = (selector) => document.querySelector(selector);

  const SECRET_PHRASE = "OPEN THE VAULT";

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

  // --------------------------------------------------
  // INITIAL SETUP
  // --------------------------------------------------

  $("#sessionId").textContent =
    "DC-" + Math.random().toString(36).slice(2, 6).toUpperCase();

  const intro = $("#intro");
  const mission = $("#mission");

  let currentStage = 1;
  let decoded = "";
  let recoveredMessage = "";

  function updateProgress(stage) {
    currentStage = stage;

    document.querySelectorAll(".progress-step").forEach((element) => {
      const step = Number(element.dataset.step);

      element.classList.toggle("current", step === stage);
      element.classList.toggle("done", step < stage);
      element.classList.toggle("locked", step > stage);
    });

    document.querySelectorAll(".stage-panel").forEach((element) => {
      element.classList.toggle("active", element.id === "stage" + stage);
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function toast(message) {
    const element = $("#toast");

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

    initPath();
  });

  // --------------------------------------------------
  // STAGE 01: CIRCUIT HACKING
  // --------------------------------------------------

  const MAZE_SIZE = 9;

  let maze = null;
  let signal = null;

  let hackClock = null;
  let hackStarted = false;
  let hackSeconds = 60;
  let hackMoves = 0;
  let mazeFailed = false;

  function stopHackTimers() {
    clearInterval(hackClock);
    hackClock = null;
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

    while (stack.length) {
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

      if (!options.length) {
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

    if (!maze || !board) return;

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
        : "SINGLE BOARD // AWAITING INPUT";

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

    toast(message || "CIRCUIT BREACH // RESTART REQUIRED");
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

  function steerSignal(direction) {
    if (
      currentStage !== 1 ||
      mazeFailed ||
      !signal ||
      !hackStarted
    ) {
      return;
    }

    moveSignal(direction);
  }

  function moveSignal(direction) {
    if (!hackStarted || mazeFailed || !signal) return;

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
      !maze.grid[nextY][nextX]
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

  function initPath() {
    stopHackTimers();

    hackSeconds = 60;
    hackMoves = 0;

    loadMaze();

    hackStarted = false;

    $("#pathStatus").textContent =
      "READ INSTRUCTIONS // PRESS A DIRECTION TO BEGIN";
  }

  document.querySelectorAll("[data-dir]").forEach((button) => {
    button.addEventListener("click", () => {
      if (!hackStarted && !mazeFailed && currentStage === 1) {
        hackStarted = true;
        startHackClock();
      }

      steerSignal(button.dataset.dir);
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

    if (!hackStarted && !mazeFailed) {
      hackStarted = true;
      startHackClock();
    }

    steerSignal(direction);
  });

  $("#resetPath").addEventListener("click", () => {
    hackSeconds = 60;
    hackMoves = 0;

    loadMaze();

    $("#pathStatus").textContent =
      "BOARD RESET // PRESS A DIRECTION TO BEGIN";
  });

  // --------------------------------------------------
  // STAGE 02: DECRYPTION TERMINAL
  // --------------------------------------------------

  function decodeMorse(input) {
    const morseMap = {
      ".-": "A",
      "-...": "B",
      "-.-.": "C",
      "-..": "D",
      ".": "E",
      "..-.": "F",
      "--.": "G",
      "....": "H",
      "..": "I",
      ".---": "J",
      "-.-": "K",
      ".-..": "L",
      "--": "M",
      "-.": "N",
      "---": "O",
      ".--.": "P",
      "--.-": "Q",
      ".-.": "R",
      "...": "S",
      "-": "T",
      "..-": "U",
      "...-": "V",
      ".--": "W",
      "-..-": "X",
      "-.--": "Y",
      "--..": "Z",

      "-----": "0",
      ".----": "1",
      "..---": "2",
      "...--": "3",
      "....-": "4",
      ".....": "5",
      "-....": "6",
      "--...": "7",
      "---..": "8",
      "----.": "9",

      ".-.-.-": ".",
      "--..--": ",",
      "..--..": "?",
      ".----.": "'",
      "-.-.--": "!",
      "-..-.": "/",
      "-.--.": "(",
      "-.--.-": ")",
      ".-...": "&",
      "---...": ":",
      "-.-.-.": ";",
      "-...-": "=",
      ".-.-.": "+",
      "-....-": "-",
      "..--.-": "_",
      ".-..-.": "\"",
      "...-..-": "$",
      ".--.-.": "@"
    };

    const cleanInput = input.trim();

    if (!cleanInput) {
      throw Error("Enter some Morse code first.");
    }

    // A slash or two or more spaces separates words.
    const words = cleanInput.split(/\s*\/\s*|\s{2,}/);

    return words.map(word => {
      return word.trim().split(/\s+/).map(symbol => {
        if (!morseMap[symbol]) {
          throw Error("Invalid Morse symbol: " + symbol);
        }

        return morseMap[symbol];
      }).join("");
    }).join(" ");
  }

  function decodeA1(input) {
    return input.trim()
      .split(/\s*\/\s*/)
      .map(word =>
        word.trim()
          .split(/[\s,-]+/)
          .filter(Boolean)
          .map(number => {
            const value = Number(number);

            if (
              !Number.isInteger(value) ||
              value < 1 ||
              value > 26
            ) {
              throw Error("A1Z26 values must be between 1 and 26.");
            }

            return String.fromCharCode(64 + value);
          })
          .join("")
      )
      .join(" ");
  }

  function shiftText(input, amount) {
    return input.replace(/[a-z]/gi, character => {
      const base = character === character.toUpperCase()
        ? 65
        : 97;

      return String.fromCharCode(
        (character.charCodeAt(0) - base + amount + 26) % 26 + base
      );
    });
  }

  function decodeAtbash(input) {
    return input.replace(/[a-z]/gi, character => {
      const base = character === character.toUpperCase()
        ? 65
        : 97;

      return String.fromCharCode(
        25 - (character.charCodeAt(0) - base) + base
      );
    });
  }

  function decodeBinary(input) {
    return input.trim()
      .split(/\s+/)
      .map(binary => {
        if (!/^[01]{8}$/.test(binary)) {
          throw Error(
            "Binary must be entered as 8-bit groups separated by spaces."
          );
        }

        return String.fromCharCode(parseInt(binary, 2));
      })
      .join("");
  }

  function decodeAscii(input) {
    return input.trim()
      .split(/[\s,]+/)
      .map(number => {
        const value = Number(number);

        if (
          !Number.isInteger(value) ||
          value < 0 ||
          value > 65535
        ) {
          throw Error("Enter valid decimal ASCII values.");
        }

        return String.fromCharCode(value);
      })
      .join("");
  }

  function decodeHex(input) {
    const clean = input.replace(/\s+/g, "").replace(/0x/gi, "");

    if (
      clean.length % 2 !== 0 ||
      !/^[0-9a-f]+$/i.test(clean)
    ) {
      throw Error(
        "Enter hexadecimal pairs, for example 4F 50 45 4E."
      );
    }

    return clean.match(/.{2}/g)
      .map(pair => String.fromCharCode(parseInt(pair, 16)))
      .join("");
  }

  function decodeVigenere(input, key = "KEY") {
    let index = 0;

    return input.replace(/[a-z]/gi, character => {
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
    const text = input.trim();

    switch (type) {
      case "morse":
        return decodeMorse(text);

      case "a1z26":
        return decodeA1(
          text.replace(/[;,]+/g, " ")
        );

      case "binary":
        return decodeBinary(
          text.replace(/[\r\n,]+/g, " ").replace(/\s+/g, " ")
        );

      case "caesar":
        return shiftText(text, -3);

      case "atbash":
        return decodeAtbash(text);

      case "ascii":
        return decodeAscii(
          text.replace(/[,;\r\n]+/g, " ").replace(/\s+/g, " ")
        );

      case "hex":
        return decodeHex(
          text.replace(/[,;\r\n]+/g, " ")
        );

      case "vigenere":
        return decodeVigenere(text);

      default:
        throw Error("Choose a cipher.");
    }
  }

  $("#exampleBtn").addEventListener("click", () => {
    const type = $("#cipherType").value;

    $("#cipherInput").value = EXAMPLES[type] || "";
    $("#decodeError").textContent = "";
  });

  $("#cipherType").addEventListener("change", () => {
    const type = $("#cipherType").value;

    $("#cipherInput").value = EXAMPLES[type] || "";

    $("#decodeError").textContent = "";

    $("#decodedText").innerHTML =
      'AWAITING INPUT<span class="cursor">_</span>';

    $("#copyDecoded").disabled = true;
  });

  $("#decryptBtn").addEventListener("click", () => {
    $("#decodeError").textContent = "";

    try {
      const type = $("#cipherType").value;

      decoded = decode(type, $("#cipherInput").value).trim();

      $("#copyDecoded").disabled = false;

      // Display all decoded messages, including arbitrary Morse messages.
      $("#decodedText").textContent = decoded;

      // Only the required mission phrase unlocks Stage 03.
      if (decoded.toUpperCase() === SECRET_PHRASE) {
        toast("TRANSMISSION VERIFIED");

        updateProgress(3);

        initPuzzle();
      }

    } catch (error) {
      $("#decodeError").textContent = error.message;
      $("#copyDecoded").disabled = true;
    }
  });

  $("#copyDecoded").addEventListener("click", () => {
    if (!decoded) return;

    navigator.clipboard?.writeText(decoded)
      .then(() => toast("MESSAGE COPIED"))
      .catch(() => toast("COPY NOT AVAILABLE"));
  });

  // --------------------------------------------------
  // STAGE 03: TEXT FRAGMENT RECOVERY
  // --------------------------------------------------

  let pieces = [];

  const fragmentCuts = [0, 2, 5, 7, 9, 11];

  function splitRecoveredMessage(message) {
    const cuts = [
      ...fragmentCuts,
      message.length
    ];

    return fragmentCuts.map((start, index) =>
      message.slice(start, cuts[index + 1])
    );
  }

  function initPuzzle() {
    const board = $("#puzzleBoard");
    const tray = $("#pieceTray");

    board.innerHTML = "";
    tray.innerHTML = "";

    pieces = [];

    recoveredMessage = decoded.trim();

    const fragments = splitRecoveredMessage(recoveredMessage);

    board.style.gridTemplateColumns =
      "repeat(3, minmax(0, 1fr))";

    board.style.gridTemplateRows =
      "repeat(2, minmax(0, 1fr))";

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

    const shuffled = fragments
      .map((text, index) => ({
        text,
        index
      }))
      .sort(() => Math.random() - 0.5);

    shuffled.forEach(({ text, index }) => {
      const holder = document.createElement("div");

      holder.className = "text-fragment-holder";

      const tile = document.createElement("button");

      tile.type = "button";
      tile.className = "text-fragment";
      tile.textContent = text.trim();
      tile.dataset.index = String(index);

      tile.setAttribute(
        "aria-label",
        `Message fragment ${index + 1}: ${text.trim()}`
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

  function returnFragmentHome(record) {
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
    const board = $("#puzzleBoard");

    const slot = board.querySelector(
      `.text-puzzle-slot[data-index="${record.index}"]`
    );

    if (!slot || record.placed) return;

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

    if (pieces.every(piece => piece.placed)) {
      completeRecovery();
    }
  }

  function enableTextFragmentDrag(record) {
    const tile = record.el;

    let dragging = false;

    let startX = 0;
    let startY = 0;

    let originX = 0;
    let originY = 0;

    tile.addEventListener("pointerdown", event => {
      if (record.placed) return;

      event.preventDefault();

      const rect = tile.getBoundingClientRect();

      startX = event.clientX;
      startY = event.clientY;

      originX = rect.left;
      originY = rect.top;

      dragging = true;

      tile.classList.add("dragging");

      tile.style.position = "fixed";
      tile.style.left = `${rect.left}px`;
      tile.style.top = `${rect.top}px`;
      tile.style.width = `${rect.width}px`;
      tile.style.height = `${rect.height}px`;
      tile.style.margin = "0";
      tile.style.zIndex = "1000";

      document.body.appendChild(tile);

      tile.setPointerCapture(event.pointerId);
    });

    tile.addEventListener("pointermove", event => {
      if (!dragging) return;

      tile.style.left =
        `${originX + event.clientX - startX}px`;

      tile.style.top =
        `${originY + event.clientY - startY}px`;
    });

    tile.addEventListener("pointerup", event => {
      if (!dragging) return;

      dragging = false;

      const board = $("#puzzleBoard");
      const rect = board.getBoundingClientRect();

      const x = event.clientX;
      const y = event.clientY;

      const col = Math.floor(
        (x - rect.left) / (rect.width / 3)
      );

      const row = Math.floor(
        (y - rect.top) / (rect.height / 2)
      );

      const target = row * 3 + col;

      const isInsideBoard =
        x >= rect.left &&
        x <= rect.right &&
        y >= rect.top &&
        y <= rect.bottom;

      if (
        isInsideBoard &&
        col >= 0 &&
        col < 3 &&
        row >= 0 &&
        row < 2 &&
        target === record.index &&
        !record.placed
      ) {
        placeFragment(record);
      } else {
        returnFragmentHome(record);

        toast("FRAGMENT DOES NOT MATCH THAT POSITION");
      }
    });

    tile.addEventListener("pointercancel", () => {
      if (!dragging) return;

      dragging = false;

      returnFragmentHome(record);
    });
  }

  function updatePuzzleStatus() {
    const count = pieces.filter(
      piece => piece.placed
    ).length;

    $("#puzzleStatus").textContent =
      `${count} / ${pieces.length} PLACED`;
  }

  // --------------------------------------------------
  // RECOVERY MODAL AND FINAL EXTRACTION
  // --------------------------------------------------

  function completeRecovery() {
    $("#puzzleStatus").textContent =
      "MESSAGE RECONSTRUCTED";

    $("#recoveryTitle").textContent =
      "TRANSMISSION RECOVERED";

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
    };
  }

  $("#shufflePuzzle").addEventListener("click", () => {
    if (pieces.some(piece => piece.placed)) {
      toast("RESTART THE STAGE TO SHUFFLE");
      return;
    }

    initPuzzle();

    toast("FRAGMENTS SHUFFLED");
  });

})();
