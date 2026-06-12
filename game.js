// --- Constants ---
const GRID_SIZE = 3;
const CELL_PAD = 14;
const SYMBOL_ANIM_STEPS = 12;
const WIN_FLASH_STEPS = 20;
const PARTICLE_COUNT = 80;

// Colours (matched with Java Swing color tokens)
const BG_CELL = '#161a3a';
const BG_HOVER = '#1e244e';
const X_COLOR = '#00c8ff';     // neon blue
const O_COLOR = '#ff3c78';     // neon pink-red
const WIN_GLOW_X = 'rgba(0, 200, 255, 0.25)';
const WIN_GLOW_O = 'rgba(255, 60, 120, 0.25)';
const GRID_LINE = '#32376e';
const TEXT_DIM = '#7882b4';

// --- Game State ---
let board = [
    ["", "", ""],
    ["", "", ""],
    ["", "", ""]
];
let currentPlayer = "X";
let gameOver = false;
let winLine = null; // will store array of cell coordinates e.g. [[r1, c1], [r2, c2], [r3, c3]]

// Scores
let scoreX = 0;
let scoreO = 0;
let scoreDraw = 0;

// Animation State
const symbolProgress = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0]
];
let winFlashStep = 0;
let flashOn = false;
let isFlashing = false;
let activeSymbolAnims = []; // entries like {r, c, start, duration}

// Hover State
let hoverRow = -1;
let hoverCol = -1;

// Particles
let particles = [];

// Init SoundManager
const sound = new SoundManager();

// HTML Elements
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const statusText = document.getElementById('status-text');
const scoreXVal = document.getElementById('score-x');
const scoreOVal = document.getElementById('score-o');
const scoreDrawVal = document.getElementById('score-draw');

const soundBtn = document.getElementById('sound-btn');
const newGameBtn = document.getElementById('new-game-btn');
const resetScoresBtn = document.getElementById('reset-scores-btn');
const infoBtn = document.getElementById('info-btn');

const resultModal = document.getElementById('result-modal');
const resultMessage = document.getElementById('result-message');
const playAgainBtn = document.getElementById('play-again-btn');

const aboutModal = document.getElementById('about-modal');
const aboutCloseBtn = document.getElementById('about-close-btn');

// --- Helper: Resizing Canvas ---
function resizeCanvas() {
    // Determine target render size based on device pixel ratio for sharp canvas text/lines
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
}

// --- Initialize App ---
window.addEventListener('resize', resizeCanvas);
resizeCanvas();
resetBoard();
requestAnimationFrame(gameLoop);

// --- Game Logic ---
function resetBoard() {
    for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
            board[r][c] = "";
            symbolProgress[r][c] = 0;
        }
    }
}

function newGame() {
    activeSymbolAnims = [];
    particles = [];
    resetBoard();
    currentPlayer = "X";
    gameOver = false;
    winLine = null;
    winFlashStep = 0;
    flashOn = false;
    isFlashing = false;
    statusText.textContent = "Player X's Turn";
    updateStatusLabel();
}

function resetScores() {
    scoreX = scoreO = scoreDraw = 0;
    updateScoreLabels();
    newGame();
}

function handleCellClick(row, col) {
    if (gameOver || board[row][col] !== "") return;

    // Trigger audio initialization context on first click
    sound.initAudio();

    board[row][col] = currentPlayer;
    sound.playClick();
    
    // Start drawing animation for this cell
    activeSymbolAnims.push({
        r: row,
        c: col,
        progress: 0,
        step: 1 / SYMBOL_ANIM_STEPS
    });

    const win = checkWin();
    if (win) {
        winLine = win;
        gameOver = true;
        if (currentPlayer === "X") {
            scoreX++;
        } else {
            scoreO++;
        }
        statusText.textContent = `🔥 Player ${currentPlayer} Wins! 🔥`;
        updateScoreLabels();
        sound.playWin();
        startWinAnimation();
    } else if (isBoardFull()) {
        gameOver = true;
        scoreDraw++;
        statusText.textContent = "🤝 It's a Draw!";
        updateScoreLabels();
        sound.playDraw();
        setTimeout(() => showResultModal("🤝 It's a Draw!"), 900);
    } else {
        currentPlayer = currentPlayer === "X" ? "O" : "X";
        statusText.textContent = `Player ${currentPlayer}'s Turn`;
        updateStatusLabel();
    }
}

function checkWin() {
    // Rows
    for (let r = 0; r < GRID_SIZE; r++) {
        if (board[r][0] !== "" && board[r][0] === board[r][1] && board[r][1] === board[r][2]) {
            return [[r, 0], [r, 1], [r, 2]];
        }
    }
    // Columns
    for (let c = 0; c < GRID_SIZE; c++) {
        if (board[0][c] !== "" && board[0][c] === board[1][c] && board[1][c] === board[2][c]) {
            return [[0, c], [1, c], [2, c]];
        }
    }
    // Diagonals
    if (board[0][0] !== "" && board[0][0] === board[1][1] && board[1][1] === board[2][2]) {
        return [[0, 0], [1, 1], [2, 2]];
    }
    if (board[0][2] !== "" && board[0][2] === board[1][1] && board[1][1] === board[2][0]) {
        return [[0, 2], [1, 1], [2, 0]];
    }
    return null;
}

function isBoardFull() {
    for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
            if (board[r][c] === "") return false;
        }
    }
    return true;
}

// --- Winning Flash & Confetti Particles ---
function startWinAnimation() {
    isFlashing = true;
    winFlashStep = 0;
    flashOn = false;
    
    let interval = setInterval(() => {
        winFlashStep++;
        flashOn = (winFlashStep % 2 === 0);
        
        if (winFlashStep >= WIN_FLASH_STEPS) {
            clearInterval(interval);
            flashOn = true;
            isFlashing = false;
            spawnParticles();
            setTimeout(() => {
                showResultModal(`🔥 Player ${currentPlayer} Wins! 🔥`);
            }, 500);
        }
    }, 60);
}

class Particle {
    constructor(cx, cy, baseColor) {
        this.x = cx + (Math.random() - 0.5) * 60;
        this.y = cy + (Math.random() - 0.5) * 60;
        
        const angle = Math.random() * Math.PI * 2;
        const speed = 2.5 + Math.random() * 5.5;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed - 3.5;
        
        this.size = 4 + Math.random() * 7;
        this.alpha = 1;
        this.gravity = 0.18;
        
        // Slightly vary color hue
        this.color = baseColor;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += this.gravity;
        this.vx *= 0.985;
        this.alpha -= 0.018;
        this.size *= 0.985;
        return this.alpha > 0 && this.size > 0.5;
    }

    draw(cContext) {
        cContext.save();
        cContext.globalAlpha = Math.max(0, this.alpha);
        cContext.fillStyle = this.color;
        cContext.beginPath();
        cContext.arc(this.x, this.y, this.size / 2, 0, Math.PI * 2);
        cContext.fill();
        cContext.restore();
    }
}

function spawnParticles() {
    const rect = canvas.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const baseColor = currentPlayer === "X" ? X_COLOR : O_COLOR;
    
    for (let i = 0; i < PARTICLE_COUNT; i++) {
        particles.push(new Particle(cx, cy, baseColor));
    }
}

// --- Labels & Scoreboard View Sync ---
function updateScoreLabels() {
    // Pop animation on score cards
    const updateCard = (element, val) => {
        element.textContent = val;
        element.classList.add('score-pop');
        setTimeout(() => element.classList.remove('score-pop'), 180);
    };
    updateCard(scoreXVal, scoreX);
    updateCard(scoreOVal, scoreO);
    updateCard(scoreDrawVal, scoreDraw);
}

function updateStatusLabel() {
    if (currentPlayer === "X") {
        statusText.style.color = X_COLOR;
    } else {
        statusText.style.color = O_COLOR;
    }
}

// --- Canvas Drawing Code ---
function gameLoop() {
    // 1. Process Animations
    activeSymbolAnims = activeSymbolAnims.filter(anim => {
        anim.progress = Math.min(1, anim.progress + anim.step);
        symbolProgress[anim.r][anim.c] = anim.progress;
        return anim.progress < 1;
    });

    particles = particles.filter(p => p.update());

    // 2. Clear & Redraw Canvas
    const rect = canvas.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    ctx.clearRect(0, 0, w, h);

    const boardSize = Math.min(w, h) - 20;
    const startX = (w - boardSize) / 2;
    const startY = (h - boardSize) / 2;
    const cellSize = boardSize / GRID_SIZE;

    // Draw Board Card Background
    drawBoardCard(ctx, startX - CELL_PAD, startY - CELL_PAD, boardSize + CELL_PAD * 2, boardSize + CELL_PAD * 2);

    // Draw Cells
    for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
            const cx = startX + c * cellSize;
            const cy = startY + r * cellSize;
            drawCell(ctx, r, c, cx, cy, cellSize);
        }
    }

    // Draw Grid Lines
    drawGridLines(ctx, startX, startY, boardSize, cellSize);

    // Draw Confetti Particles
    particles.forEach(p => p.draw(ctx));

    requestAnimationFrame(gameLoop);
}

function drawBoardCard(cContext, x, y, w, h) {
    cContext.save();
    // Shadow
    cContext.shadowColor = 'rgba(0, 0, 0, 0.5)';
    cContext.shadowBlur = 10;
    cContext.shadowOffsetX = 2;
    cContext.shadowOffsetY = 4;
    
    // Fill Gradient
    const gradient = cContext.createLinearGradient(x, y, x, y + h);
    gradient.addColorStop(0, '#161a38');
    gradient.addColorStop(1, '#10142c');
    
    cContext.fillStyle = gradient;
    cContext.beginPath();
    cContext.roundRect(x, y, w, h, 28);
    cContext.fill();
    
    // Border
    cContext.shadowColor = 'transparent'; // clear shadow
    cContext.strokeStyle = '#32376e';
    cContext.lineWidth = 1.5;
    cContext.stroke();
    cContext.restore();
}

function drawGridLines(cContext, sx, sy, boardSize, cellSize) {
    cContext.save();
    cContext.strokeStyle = GRID_LINE;
    cContext.lineWidth = 2.5;
    cContext.lineCap = 'round';

    // Vertical
    for (let i = 1; i < GRID_SIZE; i++) {
        const x = sx + i * cellSize;
        cContext.beginPath();
        cContext.moveTo(x, sy + 8);
        cContext.lineTo(x, sy + boardSize - 8);
        cContext.stroke();
    }
    // Horizontal
    for (let i = 1; i < GRID_SIZE; i++) {
        const y = sy + i * cellSize;
        cContext.beginPath();
        cContext.moveTo(sx + 8, y);
        cContext.lineTo(sx + boardSize - 8, y);
        cContext.stroke();
    }
    cContext.restore();
}

function drawCell(cContext, row, col, cx, cy, cellSize) {
    const pad = CELL_PAD;
    const x = cx + pad;
    const y = cy + pad;
    const w = cellSize - pad * 2;
    const h = cellSize - pad * 2;
    
    const isWinCell = isWinningCell(row, col);
    
    cContext.save();
    
    // Hover & Win State BG
    let cellBg = BG_CELL;
    if (isWinCell && (flashOn || !isFlashing)) {
        cellBg = blendColors(BG_CELL, currentPlayer === "X" ? WIN_GLOW_X : WIN_GLOW_O, 0.65);
    } else if (!gameOver && row === hoverRow && col === hoverCol && board[row][col] === "") {
        cellBg = BG_HOVER;
    }

    // Outer Win Glow
    if (isWinCell && (flashOn || !isFlashing)) {
        cContext.shadowColor = currentPlayer === "X" ? X_COLOR : O_COLOR;
        cContext.shadowBlur = 15;
    }

    cContext.fillStyle = cellBg;
    cContext.beginPath();
    cContext.roundRect(x, y, w, h, 18);
    cContext.fill();

    // Border
    cContext.shadowColor = 'transparent'; // clear shadow
    cContext.strokeStyle = isWinCell && (flashOn || !isFlashing)
        ? (currentPlayer === "X" ? X_COLOR : O_COLOR)
        : '#32376e';
    cContext.lineWidth = isWinCell && (flashOn || !isFlashing) ? 2.5 : 1.5;
    cContext.stroke();
    cContext.restore();

    // Render Symbol
    const progress = symbolProgress[row][col];
    if (board[row][col] !== "") {
        if (board[row][col] === "X") {
            drawX(cContext, cx, cy, cellSize, progress, isWinCell);
        } else {
            drawO(cContext, cx, cy, cellSize, progress, isWinCell);
        }
    }
}

function drawX(cContext, cx, cy, cellSize, progress, winCell) {
    const pad = cellSize / 4 + 4;
    const x1 = cx + pad;
    const y1 = cy + pad;
    const x2 = cx + cellSize - pad;
    const y2 = cy + cellSize - pad;

    const color = winCell && (flashOn || !isFlashing) ? '#ffffff' : X_COLOR;
    const alpha = winCell && (flashOn || !isFlashing) ? 1.0 : 0.9;

    cContext.save();
    cContext.lineCap = 'round';
    cContext.lineJoin = 'round';

    // Glow Effect
    cContext.shadowColor = X_COLOR;
    cContext.shadowBlur = 10;

    cContext.strokeStyle = color;
    cContext.globalAlpha = alpha;
    cContext.lineWidth = 4.5;

    const p = Math.min(1.0, progress * 2.0);
    
    // Diagonal 1
    const mx1 = x1 + (x2 - x1) * p;
    const my1 = y1 + (y2 - y1) * p;
    cContext.beginPath();
    cContext.moveTo(x1, y1);
    cContext.lineTo(mx1, my1);
    cContext.stroke();

    // Diagonal 2
    if (progress > 0.5) {
        const p2 = Math.min(1.0, (progress - 0.5) * 2.0);
        cContext.beginPath();
        cContext.moveTo(x2, y1);
        cContext.lineTo(x2 + (x1 - x2) * p2, y1 + (y2 - y1) * p2);
        cContext.stroke();
    }
    cContext.restore();
}

function drawO(cContext, cx, cy, cellSize, progress, winCell) {
    const pad = cellSize / 4;
    const ox = cx + cellSize / 2;
    const oy = cy + cellSize / 2;
    const r = (cellSize - pad * 2) / 2;

    const color = winCell && (flashOn || !isFlashing) ? '#ffffff' : O_COLOR;
    const alpha = winCell && (flashOn || !isFlashing) ? 1.0 : 0.9;

    cContext.save();
    
    // Glow Effect
    cContext.shadowColor = O_COLOR;
    cContext.shadowBlur = 10;
    
    cContext.strokeStyle = color;
    cContext.globalAlpha = alpha;
    cContext.lineWidth = 4.5;
    cContext.lineCap = 'round';

    const endArc = -Math.PI / 2 + (Math.PI * 2 * progress);
    
    cContext.beginPath();
    cContext.arc(ox, oy, r, -Math.PI / 2, endArc, false);
    cContext.stroke();
    
    cContext.restore();
}

function isWinningCell(row, col) {
    if (!winLine) return false;
    return winLine.some(coord => coord[0] === row && coord[1] === col);
}

function blendColors(c1, c2, weight) {
    // Crude color blender helper for drawing glow
    if (c2.startsWith('rgba')) return c2; // If alpha override
    return c2;
}

// --- Coordinates & Interaction ---
function getCellAt(px, py) {
    const rect = canvas.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    const boardSize = Math.min(w, h) - 20;
    const startX = (w - boardSize) / 2;
    const startY = (h - boardSize) / 2;
    const cellSize = boardSize / GRID_SIZE;

    if (px < startX || px > startX + boardSize || py < startY || py > startY + boardSize) {
        return null;
    }
    
    const col = Math.floor((px - startX) / cellSize);
    const row = Math.floor((py - startY) / cellSize);
    
    if (row >= 0 && row < GRID_SIZE && col >= 0 && col < GRID_SIZE) {
        return [row, col];
    }
    return null;
}

// Mouse/Touch Interaction
canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const cell = getCellAt(x, y);
    if (cell) handleCellClick(cell[0], cell[1]);
});

canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const cell = getCellAt(x, y);
    if (cell) {
        if (hoverRow !== cell[0] || hoverCol !== cell[1]) {
            hoverRow = cell[0];
            hoverCol = cell[1];
            if (board[hoverRow][hoverCol] === "" && !gameOver) {
                sound.playHover();
            }
        }
    } else {
        hoverRow = hoverCol = -1;
    }
});

canvas.addEventListener('mouseleave', () => {
    hoverRow = hoverCol = -1;
});

// Touch Devices (mobile support)
canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const touch = e.touches[0];
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;
    
    const cell = getCellAt(x, y);
    if (cell) handleCellClick(cell[0], cell[1]);
}, { passive: false });

// --- Button Controls & Modal Events ---
soundBtn.addEventListener('click', () => {
    sound.initAudio();
    const nowOn = !sound.isSoundEnabled();
    sound.setSoundEnabled(nowOn);
    soundBtn.textContent = nowOn ? "🔊" : "🔇";
    sound.playClick();
});

newGameBtn.addEventListener('click', () => {
    sound.playClick();
    newGame();
});

resetScoresBtn.addEventListener('click', () => {
    sound.playClick();
    if (confirm("Reset all scores to zero?")) {
        resetScores();
    }
});

infoBtn.addEventListener('click', () => {
    sound.playClick();
    aboutModal.style.display = 'flex';
});

aboutCloseBtn.addEventListener('click', () => {
    sound.playClick();
    aboutModal.style.display = 'none';
});

playAgainBtn.addEventListener('click', () => {
    sound.playClick();
    resultModal.style.display = 'none';
    newGame();
});

function showResultModal(msg) {
    resultMessage.textContent = msg;
    resultModal.style.display = 'flex';
}
