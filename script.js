/**
 * Premium Roulette - MVC/SOLID Refactored Version
 */

// ==========================================
// 1. Model (データとロジックの管理)
// ==========================================
class RouletteModel {
    constructor() {
        // デフォルトの項目設定
        this.items = ["ランチ", "カフェ", "居酒屋", "焼肉", "寿司", "イタリアン"];
        this.history = [];
        this.isSpinning = false;
        this.currentRotation = 0;
        
        // 状態変更通知のためのリスナー（オブザーバー・パターン）
        this.listeners = [];
    }

    /**
     * 状態変更リスナーの登録
     * @param {Function} listener 
     */
    onStateChange(listener) {
        this.listeners.push(listener);
    }

    /**
     * リスナーへの通知イベント発行
     * @param {string} event 
     * @param {*} data 
     */
    notify(event, data) {
        this.listeners.forEach(listener => listener(event, data));
    }

    /**
     * 新しい選択肢を追加する
     * @param {string} item 
     * @returns {boolean} 成功したか
     */
    addItem(item) {
        const trimmed = item.trim();
        if (trimmed && this.items.length < 20) {
            this.items.push(trimmed);
            this.notify('itemsChanged', this.items);
            return true;
        }
        return false;
    }

    /**
     * 選択肢をインデックスで削除する
     * @param {number} index 
     * @returns {boolean} 成功したか
     */
    removeItem(index) {
        if (index >= 0 && index < this.items.length) {
            this.items.splice(index, 1);
            this.notify('itemsChanged', this.items);
            return true;
        }
        return false;
    }

    /**
     * すべての項目をクリアする
     */
    clearItems() {
        this.items = [];
        this.notify('itemsChanged', this.items);
    }

    /**
     * 履歴をクリアする
     */
    clearHistory() {
        this.history = [];
        this.notify('historyChanged', this.history);
    }

    /**
     * 現在の回転角度を更新する
     * @param {number} rotation 
     */
    setRotation(rotation) {
        this.currentRotation = rotation;
        this.notify('rotationChanged', { rotation: this.currentRotation, items: this.items });
    }

    /**
     * 回転状態を設定する
     * @param {boolean} spinning 
     */
    setSpinning(spinning) {
        this.isSpinning = spinning;
        this.notify('spinningChanged', this.isSpinning);
    }

    /**
     * スピンが終了し、結果を確定させる
     * @returns {string} 当選項目
     */
    finishSpin() {
        this.isSpinning = false;
        
        // 当選結果の計算
        const segmentAngle = (2 * Math.PI) / this.items.length;
        // 角度を0〜2PIの範囲に正規化
        const normalizedRotation = (this.currentRotation % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
        // ポインターは真上（-PI/2 または 3/2 * PI）にあるため、そこから逆回転方向の位置を求める
        const pointerPos = (3 * Math.PI / 2 - normalizedRotation + 2 * Math.PI) % (2 * Math.PI);
        const index = Math.floor(pointerPos / segmentAngle);
        
        const result = this.items[index];
        this.history.push(result);
        
        this.notify('spinningChanged', this.isSpinning);
        this.notify('historyChanged', this.history);
        this.notify('spinFinished', result);
        return result;
    }
}


// ==========================================
// 2. View (画面表示とDOMイベントのバインド)
// ==========================================
class RouletteView {
    constructor() {
        // DOM要素のキャッシュ
        this.canvas = document.getElementById('rouletteWheel');
        this.ctx = this.canvas.getContext('2d');
        this.spinButton = document.getElementById('spinButton');
        this.addButton = document.getElementById('addButton');
        this.itemInput = document.getElementById('itemInput');
        this.itemList = document.getElementById('itemList');
        this.clearButton = document.getElementById('clearButton');
        this.resultModal = document.getElementById('resultModal');
        this.resultValue = document.getElementById('resultValue');
        this.closeModal = document.getElementById('closeModal');
        this.clearHistoryButton = document.getElementById('clearHistoryButton');
        this.historyList = document.getElementById('historyList');

        // セグメント用カラーパレット
        this.segmentColors = [
            '#6366f1', '#f43f5e', '#10b981', '#f59e0b', 
            '#8b5cf6', '#ec4899', '#06b6d4', '#f97316'
        ];

        // 高DPI対応のCanvasサイズ初期設定 (1000px四方)
        const size = 1000;
        this.canvas.width = size;
        this.canvas.height = size;
    }

    /**
     * Canvas上にルーレットを描画する
     * @param {number} rotation 現在の回転角度
     * @param {Array<string>} items 選択肢リスト
     */
    drawWheel(rotation, items) {
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        const radius = this.canvas.width / 2 - 20;

        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // 項目が空の場合のプレースホルダー描画
        if (items.length === 0) {
            this.ctx.beginPath();
            this.ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
            this.ctx.fillStyle = '#f1f5f9';
            this.ctx.fill();
            this.ctx.strokeStyle = 'rgba(0,0,0,0.05)';
            this.ctx.lineWidth = 5;
            this.ctx.stroke();
            
            this.ctx.fillStyle = '#64748b';
            this.ctx.font = 'bold 40px Outfit, "Noto Sans JP"';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('項目を追加してください', centerX, centerY);
            return;
        }

        const segmentAngle = (2 * Math.PI) / items.length;

        items.forEach((item, i) => {
            const startAngle = rotation + i * segmentAngle;
            const endAngle = startAngle + segmentAngle;

            // セグメントの描画
            this.ctx.beginPath();
            this.ctx.moveTo(centerX, centerY);
            this.ctx.arc(centerX, centerY, radius, startAngle, endAngle);
            this.ctx.closePath();
            this.ctx.fillStyle = this.segmentColors[i % this.segmentColors.length];
            this.ctx.fill();
            
            // セグメント間の境界線
            this.ctx.strokeStyle = 'rgba(255,255,255,0.2)';
            this.ctx.lineWidth = 2;
            this.ctx.stroke();

            // テキストの描画
            this.ctx.save();
            this.ctx.translate(centerX, centerY);
            this.ctx.rotate(startAngle + segmentAngle / 2);
            this.ctx.textAlign = 'right';
            this.ctx.fillStyle = '#fff';
            this.ctx.font = 'bold 36px Outfit, "Noto Sans JP"';
            this.ctx.shadowBlur = 4;
            this.ctx.shadowColor = 'rgba(0,0,0,0.5)';
            this.ctx.fillText(item, radius - 40, 10);
            this.ctx.restore();
        });

        // 中央の白いサークル
        this.ctx.beginPath();
        this.ctx.arc(centerX, centerY, 40, 0, 2 * Math.PI);
        this.ctx.fillStyle = '#fff';
        this.ctx.fill();
        this.ctx.strokeStyle = '#f1f5f9';
        this.ctx.lineWidth = 8;
        this.ctx.stroke();
    }

    /**
     * 項目リストUIを更新する
     * @param {Array<string>} items 
     */
    renderItemList(items) {
        this.itemList.innerHTML = '';
        items.forEach((item, index) => {
            const li = document.createElement('li');
            
            const span = document.createElement('span');
            span.textContent = item; // XSS対策としてtextContentを使用
            
            const button = document.createElement('button');
            button.className = 'delete-btn';
            button.dataset.index = index; // インデックスをデータ属性として設定
            button.innerHTML = `
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
            `;
            
            li.appendChild(span);
            li.appendChild(button);
            this.itemList.appendChild(li);
        });
    }

    /**
     * 履歴リストUIを更新する
     * @param {Array<string>} history 
     */
    renderHistory(history) {
        this.historyList.innerHTML = '';
        history.forEach((item) => {
            const li = document.createElement('li');
            li.textContent = item;
            this.historyList.appendChild(li);
        });
        // 常に最新結果（下部）にスクロール
        this.historyList.scrollTop = this.historyList.scrollHeight;
    }

    /**
     * 結果モーダルを表示し、紙吹雪を舞わせる
     * @param {string} result 当選結果
     */
    showResult(result) {
        this.resultValue.textContent = result;
        this.resultModal.style.display = 'flex';
        
        // 紙吹雪エフェクト
        confetti({
            particleCount: 150,
            spread: 70,
            origin: { y: 0.6 },
            colors: this.segmentColors
        });
    }

    /**
     * モーダルを非表示にする
     */
    hideModal() {
        this.resultModal.style.display = 'none';
    }

    /**
     * スピンボタンの有効/無効を設定する
     * @param {boolean} disabled 
     */
    setSpinButtonDisabled(disabled) {
        this.spinButton.disabled = disabled;
    }

    /**
     * 入力欄の値を取得する
     * @returns {string}
     */
    getItemInputValue() {
        return this.itemInput.value;
    }

    /**
     * 入力欄をクリアする
     */
    clearItemInput() {
        this.itemInput.value = '';
    }

    // --- イベントバインド用メソッド群 (Controllerとの接続用) ---
    
    bindAddItem(handler) {
        const onAdd = () => {
            const val = this.getItemInputValue();
            handler(val);
        };
        this.addButton.addEventListener('click', onAdd);
        this.itemInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') onAdd();
        });
    }

    bindRemoveItem(handler) {
        // イベント委譲 (Event Delegation) による動的なクリック検知
        this.itemList.addEventListener('click', (e) => {
            const deleteBtn = e.target.closest('.delete-btn');
            if (deleteBtn) {
                const index = parseInt(deleteBtn.dataset.index, 10);
                handler(index);
            }
        });
    }

    bindSpin(handler) {
        this.spinButton.addEventListener('click', () => {
            handler();
        });
    }

    bindClearItems(handler) {
        this.clearButton.addEventListener('click', () => {
            handler();
        });
    }

    bindClearHistory(handler) {
        this.clearHistoryButton.addEventListener('click', () => {
            handler();
        });
    }

    bindCloseModal(handler) {
        this.closeModal.addEventListener('click', () => {
            handler();
        });
        
        // モーダルの背景クリックで閉じる
        window.addEventListener('click', (e) => {
            if (e.target === this.resultModal) {
                handler();
            }
        });
    }
}


// ==========================================
// 3. Controller (ModelとViewの仲介・状態遷移制御)
// ==========================================
class RouletteController {
    constructor(model, view) {
        this.model = model;
        this.view = view;
        this.animationFrameId = null;
    }

    /**
     * コントローラーの初期化とイベントバインディング
     */
    init() {
        // 1. ModelのイベントをViewに紐付け (データ変更の自動反映)
        this.model.onStateChange((event, data) => {
            switch(event) {
                case 'itemsChanged':
                    this.view.renderItemList(data);
                    this.view.drawWheel(this.model.currentRotation, data);
                    break;
                case 'historyChanged':
                    this.view.renderHistory(data);
                    break;
                case 'rotationChanged':
                    this.view.drawWheel(data.rotation, data.items);
                    break;
                case 'spinningChanged':
                    this.view.setSpinButtonDisabled(data);
                    break;
                case 'spinFinished':
                    this.view.showResult(data);
                    break;
            }
        });

        // 2. ViewのイベントをControllerハンドラーに紐付け
        this.view.bindAddItem(val => this.handleAddItem(val));
        this.view.bindRemoveItem(index => this.handleRemoveItem(index));
        this.view.bindSpin(() => this.handleSpin());
        this.view.bindClearItems(() => this.handleClearItems());
        this.view.bindClearHistory(() => this.handleClearHistory());
        this.view.bindCloseModal(() => this.handleCloseModal());

        // 3. 初期状態のレンダリング
        this.view.renderItemList(this.model.items);
        this.view.renderHistory(this.model.history);
        this.view.drawWheel(this.model.currentRotation, this.model.items);
    }

    handleAddItem(val) {
        const success = this.model.addItem(val);
        if (success) {
            this.view.clearItemInput();
        }
    }

    handleRemoveItem(index) {
        this.model.removeItem(index);
    }

    handleClearItems() {
        this.model.clearItems();
    }

    handleClearHistory() {
        this.model.clearHistory();
    }

    handleCloseModal() {
        this.view.hideModal();
    }

    /**
     * スピン処理と回転アニメーション
     */
    handleSpin() {
        // 項目が2個未満の場合や既にスピン中の場合は処理しない
        if (this.model.isSpinning || this.model.items.length < 2) return;

        this.model.setSpinning(true);

        const spinDuration = 4000; // 回転時間: 4秒
        const startRotation = this.model.currentRotation;
        // 5回転〜10回転の間でランダムに回転量を設定
        const extraSpins = 5 + Math.random() * 5;
        const targetRotation = startRotation + extraSpins * 2 * Math.PI;
        const startTime = performance.now();

        const animate = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / spinDuration, 1);
            
            // イージング関数 (Cubic Out: 徐々に減速)
            const easeProgress = 1 - Math.pow(1 - progress, 3);
            
            const currentRotation = startRotation + (targetRotation - startRotation) * easeProgress;
            this.model.setRotation(currentRotation);

            if (progress < 1) {
                this.animationFrameId = requestAnimationFrame(animate);
            } else {
                this.model.finishSpin();
            }
        };

        this.animationFrameId = requestAnimationFrame(animate);
    }
}


// ==========================================
// 4. アプリケーション起動
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    const model = new RouletteModel();
    const view = new RouletteView();
    const controller = new RouletteController(model, view);
    controller.init();
});
