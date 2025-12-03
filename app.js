// UMU活動アプリ - PWA版（リンク方式）

class UmuApp {
    constructor() {
        this.tabs = [];
        this.currentTabId = null;
        this.editingTabId = null;
        this.passwordVisible = false;
        this.sidebarHidden = window.innerWidth <= 768;
        this.deferredPrompt = null;

        this.init();
    }

    init() {
        this.loadTabs();
        this.bindEvents();
        this.renderTabs();
        this.updateView();
        this.updateSidebarVisibility();
        this.setupInstallPrompt();
    }

    // LocalStorageからタブを読み込み
    loadTabs() {
        const saved = localStorage.getItem('umu_tabs');
        if (saved) {
            try {
                this.tabs = JSON.parse(saved);
            } catch (e) {
                console.error('Failed to load tabs:', e);
                this.tabs = [];
            }
        }
    }

    // LocalStorageにタブを保存
    saveTabs() {
        localStorage.setItem('umu_tabs', JSON.stringify(this.tabs));
    }

    // イベントバインド
    bindEvents() {
        // サイドバートグル
        document.getElementById('sidebarToggle').addEventListener('click', () => {
            this.hideSidebar();
        });

        document.getElementById('sidebarExpand').addEventListener('click', () => {
            this.showSidebar();
        });

        // タブ追加ボタン
        document.getElementById('addTabBtn').addEventListener('click', () => {
            this.openModal();
        });

        document.getElementById('addFirstTabBtn').addEventListener('click', () => {
            this.openModal();
        });

        // モーダル
        document.getElementById('modalClose').addEventListener('click', () => {
            this.closeModal();
        });

        document.getElementById('cancelBtn').addEventListener('click', () => {
            this.closeModal();
        });

        document.getElementById('modalOverlay').addEventListener('click', (e) => {
            if (e.target === e.currentTarget) {
                this.closeModal();
            }
        });

        // フォーム送信
        document.getElementById('tabForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveTab();
        });

        // 削除ボタン
        document.getElementById('deleteTabBtn').addEventListener('click', () => {
            this.deleteTab(this.editingTabId);
        });

        // 詳細画面のボタン
        document.getElementById('editCurrentTabBtn').addEventListener('click', () => {
            this.openModal(this.currentTabId);
        });

        document.getElementById('copyUserId').addEventListener('click', () => {
            this.copyToClipboard('userId');
        });

        document.getElementById('copyPassword').addEventListener('click', () => {
            this.copyToClipboard('password');
        });

        document.getElementById('togglePassword').addEventListener('click', () => {
            this.togglePasswordVisibility();
        });

        document.getElementById('openUmuBtn').addEventListener('click', () => {
            this.openUmu();
        });

        // スマホでメインコンテンツタップ時にサイドバーを閉じる
        document.getElementById('mainContent').addEventListener('click', () => {
            if (window.innerWidth <= 768 && !this.sidebarHidden) {
                this.hideSidebar();
            }
        });

        // リサイズ対応
        window.addEventListener('resize', () => {
            this.updateSidebarVisibility();
        });

        // インストールプロンプト
        document.getElementById('installDismiss').addEventListener('click', () => {
            document.getElementById('installPrompt').style.display = 'none';
            localStorage.setItem('installDismissed', 'true');
        });

        document.getElementById('installBtn').addEventListener('click', () => {
            this.installApp();
        });
    }

    // PWAインストールプロンプト
    setupInstallPrompt() {
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            this.deferredPrompt = e;

            if (!localStorage.getItem('installDismissed')) {
                document.getElementById('installPrompt').style.display = 'flex';
            }
        });
    }

    async installApp() {
        if (!this.deferredPrompt) return;

        this.deferredPrompt.prompt();
        const { outcome } = await this.deferredPrompt.userChoice;

        if (outcome === 'accepted') {
            this.showToast('アプリをインストールしました', 'success');
        }

        this.deferredPrompt = null;
        document.getElementById('installPrompt').style.display = 'none';
    }

    // サイドバー表示/非表示
    showSidebar() {
        this.sidebarHidden = false;
        this.updateSidebarVisibility();
    }

    hideSidebar() {
        this.sidebarHidden = true;
        this.updateSidebarVisibility();
    }

    updateSidebarVisibility() {
        const sidebar = document.getElementById('sidebar');
        const expandBtn = document.getElementById('sidebarExpand');
        const isMobile = window.innerWidth <= 768;

        if (isMobile) {
            if (this.sidebarHidden) {
                sidebar.classList.add('hidden');
                expandBtn.style.display = 'block';
            } else {
                sidebar.classList.remove('hidden');
                expandBtn.style.display = 'none';
            }
        } else {
            sidebar.classList.remove('hidden');
            expandBtn.style.display = 'none';
        }
    }

    // タブ一覧を描画
    renderTabs() {
        const tabList = document.getElementById('tabList');
        tabList.innerHTML = '';

        this.tabs.forEach(tab => {
            const li = document.createElement('li');
            li.className = 'tab-item' + (tab.id === this.currentTabId ? ' active' : '');
            li.textContent = tab.name;
            li.addEventListener('click', () => {
                this.selectTab(tab.id);
            });
            tabList.appendChild(li);
        });
    }

    // ビューを更新
    updateView() {
        const emptyState = document.getElementById('emptyState');
        const tabDetail = document.getElementById('tabDetail');

        if (this.tabs.length === 0) {
            emptyState.style.display = 'flex';
            tabDetail.style.display = 'none';
        } else if (this.currentTabId) {
            emptyState.style.display = 'none';
            tabDetail.style.display = 'block';
            this.loadCurrentTab();
        } else {
            emptyState.style.display = 'flex';
            tabDetail.style.display = 'none';
        }
    }

    // タブを選択
    selectTab(tabId) {
        this.currentTabId = tabId;
        this.passwordVisible = false;
        this.renderTabs();
        this.updateView();

        // スマホでタブ選択後にサイドバーを閉じる
        if (window.innerWidth <= 768) {
            this.hideSidebar();
        }
    }

    // 現在のタブを読み込み
    loadCurrentTab() {
        const tab = this.tabs.find(t => t.id === this.currentTabId);
        if (!tab) return;

        document.getElementById('detailTitle').textContent = tab.name;
        document.getElementById('detailUserId').textContent = tab.userId || '-';
        document.getElementById('detailPassword').textContent = this.passwordVisible
            ? (tab.password || '-')
            : '••••••••';
        document.getElementById('togglePassword').textContent = this.passwordVisible ? '隠す' : '表示';
        document.getElementById('detailUrl').textContent = tab.url;
    }

    // パスワード表示切替
    togglePasswordVisibility() {
        this.passwordVisible = !this.passwordVisible;
        this.loadCurrentTab();
    }

    // UMUを開く
    openUmu() {
        const tab = this.tabs.find(t => t.id === this.currentTabId);
        if (!tab) return;

        window.open(tab.url, '_blank');
    }

    // モーダルを開く
    openModal(tabId = null) {
        this.editingTabId = tabId;
        const modal = document.getElementById('modalOverlay');
        const title = document.getElementById('modalTitle');
        const form = document.getElementById('tabForm');
        const deleteBtn = document.getElementById('deleteTabBtn');

        if (tabId) {
            const tab = this.tabs.find(t => t.id === tabId);
            title.textContent = 'タブを編集';
            document.getElementById('tabName').value = tab.name;
            document.getElementById('tabUrl').value = tab.url;
            document.getElementById('tabUserId').value = tab.userId || '';
            document.getElementById('tabPassword').value = tab.password || '';
            deleteBtn.style.display = 'block';
        } else {
            title.textContent = '新規タブ追加';
            form.reset();
            deleteBtn.style.display = 'none';
        }

        modal.style.display = 'flex';
    }

    // モーダルを閉じる
    closeModal() {
        document.getElementById('modalOverlay').style.display = 'none';
        this.editingTabId = null;
    }

    // タブを保存
    saveTab() {
        const name = document.getElementById('tabName').value.trim();
        const url = document.getElementById('tabUrl').value.trim();
        const userId = document.getElementById('tabUserId').value.trim();
        const password = document.getElementById('tabPassword').value;

        if (!name || !url) {
            this.showToast('タブ名とURLは必須です', 'error');
            return;
        }

        if (this.editingTabId) {
            const tab = this.tabs.find(t => t.id === this.editingTabId);
            if (tab) {
                tab.name = name;
                tab.url = url;
                tab.userId = userId;
                tab.password = password;
            }
            this.showToast('更新しました', 'success');
        } else {
            const newTab = {
                id: Date.now().toString(),
                name,
                url,
                userId,
                password
            };
            this.tabs.push(newTab);
            this.currentTabId = newTab.id;
            this.showToast('追加しました', 'success');
        }

        this.saveTabs();
        this.renderTabs();
        this.updateView();
        this.closeModal();
    }

    // タブを削除
    deleteTab(tabId) {
        if (!confirm('このタブを削除しますか？')) {
            return;
        }

        this.tabs = this.tabs.filter(t => t.id !== tabId);

        if (this.currentTabId === tabId) {
            this.currentTabId = this.tabs.length > 0 ? this.tabs[0].id : null;
        }

        this.saveTabs();
        this.renderTabs();
        this.updateView();
        this.closeModal();
        this.showToast('削除しました', 'success');
    }

    // クリップボードにコピー
    async copyToClipboard(type) {
        const tab = this.tabs.find(t => t.id === this.currentTabId);
        if (!tab) return;

        let text = '';
        let label = '';

        if (type === 'userId') {
            text = tab.userId || '';
            label = 'ID';
        } else if (type === 'password') {
            text = tab.password || '';
            label = 'パスワード';
        }

        if (!text) {
            this.showToast(`${label}が未設定です`, 'error');
            return;
        }

        try {
            await navigator.clipboard.writeText(text);
            this.showToast(`${label}をコピーしました`, 'success');
        } catch (e) {
            // フォールバック
            const textarea = document.createElement('textarea');
            textarea.value = text;
            textarea.style.position = 'fixed';
            textarea.style.opacity = '0';
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand('copy');
            document.body.removeChild(textarea);
            this.showToast(`${label}をコピーしました`, 'success');
        }
    }

    // トースト通知
    showToast(message, type = '') {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.className = 'toast show ' + type;

        setTimeout(() => {
            toast.className = 'toast';
        }, 2500);
    }
}

// Service Worker登録
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js')
            .then(reg => console.log('SW registered'))
            .catch(err => console.log('SW failed:', err));
    });
}

// アプリ初期化
document.addEventListener('DOMContentLoaded', () => {
    window.app = new UmuApp();
});
