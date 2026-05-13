const canvas = document.getElementById('rouletteWheel');
const ctx = canvas.getContext('2d');
const spinButton = document.getElementById('spinButton');
const addButton = document.getElementById('addButton');
const itemInput = document.getElementById('itemInput');
const itemList = document.getElementById('itemList');
const clearButton = document.getElementById('clearButton');
const resultModal = document.getElementById('resultModal');
const resultValue = document.getElementById('resultValue');
const closeModal = document.getElementById('closeModal');

const clearHistoryButton = document.getElementById('clearHistoryButton');
const historyList = document.getElementById('historyList');

// Application State
let items = ["ランチ", "カフェ", "居酒屋", "焼肉", "寿司", "イタリアン"];
let history = [];
let isSpinning = false;
let currentRotation = 0;

// Colors for segments
const segmentColors = [
    '#6366f1', '#f43f5e', '#10b981', '#f59e0b', 
    '#8b5cf6', '#ec4899', '#06b6d4', '#f97316'
];

// Initialize
function init() {
    renderItemList();
    renderHistory();
    drawWheel();
    
    // Set canvas size for high DPI
    const size = 1000;
    canvas.width = size;
    canvas.height = size;
}

// Drawing Logic
function drawWheel() {
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = canvas.width / 2 - 20;
    const segmentAngle = (2 * Math.PI) / items.length;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (items.length === 0) {
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
        ctx.fillStyle = '#f1f5f9';
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.05)';
        ctx.lineWidth = 5;
        ctx.stroke();
        
        ctx.fillStyle = '#64748b';
        ctx.font = 'bold 40px Outfit';
        ctx.textAlign = 'center';
        ctx.fillText('項目を追加してください', centerX, centerY);
        return;
    }

    items.forEach((item, i) => {
        const startAngle = currentRotation + i * segmentAngle;
        const endAngle = startAngle + segmentAngle;

        // Draw segment
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, radius, startAngle, endAngle);
        ctx.closePath();
        ctx.fillStyle = segmentColors[i % segmentColors.length];
        ctx.fill();
        
        // Draw segment border
        ctx.strokeStyle = 'rgba(255,255,255,0.2)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Draw text
        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.rotate(startAngle + segmentAngle / 2);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 36px Outfit';
        ctx.shadowBlur = 4;
        ctx.shadowColor = 'rgba(0,0,0,0.5)';
        ctx.fillText(item, radius - 40, 10);
        ctx.restore();
    });

    // Draw center circle
    ctx.beginPath();
    ctx.arc(centerX, centerY, 40, 0, 2 * Math.PI);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 8;
    ctx.stroke();
}

// Spin Logic
function spin() {
    if (isSpinning || items.length < 2) return;

    isSpinning = true;
    spinButton.disabled = true;
    
    const spinDuration = 4000; // 4 seconds
    const startRotation = currentRotation;
    const extraSpins = 5 + Math.random() * 5;
    const targetRotation = startRotation + extraSpins * 2 * Math.PI;
    const startTime = performance.now();

    function animate(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / spinDuration, 1);
        
        // Easing function: cubic-out
        const easeProgress = 1 - Math.pow(1 - progress, 3);
        
        currentRotation = startRotation + (targetRotation - startRotation) * easeProgress;
        drawWheel();

        if (progress < 1) {
            requestAnimationFrame(animate);
        } else {
            finishSpin();
        }
    }

    requestAnimationFrame(animate);
}

function finishSpin() {
    isSpinning = false;
    spinButton.disabled = false;

    // Calculate result
    const segmentAngle = (2 * Math.PI) / items.length;
    // Normalize rotation to 0 - 2PI
    const normalizedRotation = (currentRotation % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
    // Pointer is at the top (-PI/2)
    const pointerPos = (3 * Math.PI / 2 - normalizedRotation + 2 * Math.PI) % (2 * Math.PI);
    const index = Math.floor(pointerPos / segmentAngle);
    
    const result = items[index];
    history.push(result);
    renderHistory();
    showResult(result);
}

// UI Handlers
function renderItemList() {
    itemList.innerHTML = '';
    items.forEach((item, index) => {
        const li = document.createElement('li');
        li.innerHTML = `
            <span>${item}</span>
            <button class="delete-btn" onclick="removeItem(${index})">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
            </button>
        `;
        itemList.appendChild(li);
    });
    drawWheel();
}

function addItem() {
    const val = itemInput.value.trim();
    if (val && items.length < 20) {
        items.push(val);
        itemInput.value = '';
        renderItemList();
    }
}

function removeItem(index) {
    items.splice(index, 1);
    renderItemList();
}

function showResult(result) {
    resultValue.innerText = result;
    resultModal.style.display = 'flex';
    
    // Confetti effect
    confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: segmentColors
    });
}

function renderHistory() {
    historyList.innerHTML = '';
    history.forEach((item, index) => {
        const li = document.createElement('li');
        li.innerText = item;
        historyList.appendChild(li);
    });
    // Scroll to bottom
    historyList.scrollTop = historyList.scrollHeight;
}

// Event Listeners
spinButton.addEventListener('click', spin);
addButton.addEventListener('click', addItem);
itemInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addItem();
});
clearButton.addEventListener('click', () => {
    items = [];
    renderItemList();
});
clearHistoryButton.addEventListener('click', () => {
    history = [];
    renderHistory();
});
closeModal.addEventListener('click', () => {
    resultModal.style.display = 'none';
});

// Click outside modal to close
window.addEventListener('click', (e) => {
    if (e.target === resultModal) {
        resultModal.style.display = 'none';
    }
});

// Initial Render
init();
