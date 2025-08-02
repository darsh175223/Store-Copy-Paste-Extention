document.addEventListener('DOMContentLoaded', function() {
    const addBtn = document.getElementById('addBtn');
    const modalOverlay = document.getElementById('modalOverlay');
    const cancelBtn = document.getElementById('cancelBtn');
    const saveBtn = document.getElementById('saveBtn');
    const keyInput = document.getElementById('keyInput');
    const valueInput = document.getElementById('valueInput');
    const keysContainer = document.getElementById('keysContainer');
    const toast = document.getElementById('toast');

    loadStoredData();

    addBtn.addEventListener('click', openModal);
    cancelBtn.addEventListener('click', closeModal);
    saveBtn.addEventListener('click', saveEntry);

    modalOverlay.addEventListener('click', function(e) {
        if (e.target === modalOverlay) {
            closeModal();
        }
    });

    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && modalOverlay.classList.contains('active')) {
            closeModal();
        }
        if (e.key === 'Enter' && modalOverlay.classList.contains('active')) {
            saveEntry();
        }
    });

    function openModal() {
        modalOverlay.classList.add('active');
        keyInput.value = '';
        valueInput.value = '';
        setTimeout(() => keyInput.focus(), 300);
    }

    function closeModal() {
        modalOverlay.classList.remove('active');
    }

    function saveEntry() {
        const key = keyInput.value.trim();
        const value = valueInput.value.trim();

        if (!key || !value) {
            showToast('Please fill in both fields');
            return;
        }

        chrome.storage.sync.get(['storedData'], function(result) {
            let storedData = result.storedData || {};
            if (storedData[key]) {
                showToast('Key already exists. Overwriting...');
            }
            storedData[key] = value;
            chrome.storage.sync.set({ 'storedData': storedData }, function() {
                closeModal();
                loadStoredData();
                showToast('Entry saved successfully!');
            });
        });
    }

    function loadStoredData() {
        chrome.storage.sync.get(['storedData'], function(result) {
            const storedData = result.storedData || {};
            displayKeys(storedData);
        });
    }

    function displayKeys(data) {
        keysContainer.innerHTML = '';
        const keys = Object.keys(data);
        if (keys.length === 0) {
            keysContainer.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📋</div>
                    <div class="empty-state-text">No entries yet. Click + to add one!</div>
                </div>
            `;
            return;
        }
        keys.forEach((key, index) => {
            const keyElement = createKeyElement(key, index);
            keysContainer.appendChild(keyElement);
        });
    }

    function createKeyElement(key, index) {
        const keyItem = document.createElement('div');
        keyItem.className = 'key-item';
        keyItem.style.opacity = '0';
        keyItem.style.transform = 'translateY(20px)';
        keyItem.innerHTML = `
            <div class="key-text">${escapeHtml(key)}</div>
            <div class="key-hint">Click to copy value</div>
            <button class="delete-btn" title="Delete">&times;</button>
        `;
        // copy on container click
        keyItem.addEventListener('click', function() {
            copyValueToClipboard(key);
        });
        // delete on delete button click (stop propagation to avoid copy)
        keyItem.querySelector('.delete-btn').addEventListener('click', function(e) {
            e.stopPropagation();
            deleteEntry(key);
        });
        setTimeout(() => {
            keyItem.style.transition = 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)';
            keyItem.style.opacity = '1';
            keyItem.style.transform = 'translateY(0)';
        }, index * 50);
        return keyItem;
    }

    function copyValueToClipboard(key) {
        chrome.storage.sync.get(['storedData'], function(result) {
            const storedData = result.storedData || {};
            const value = storedData[key];
            if (value) {
                navigator.clipboard.writeText(value).then(function() {
                    showToast(`Copied: ${escapeHtml(value.substring(0, 50))}${value.length > 50 ? '...' : ''}`);
                    document.querySelectorAll('.key-item').forEach(item => {
                        if (item.querySelector('.key-text').textContent === key) {
                            item.style.transform = 'scale(0.95)';
                            setTimeout(() => { item.style.transform = ''; }, 150);
                        }
                    });
                }).catch(function() {
                    showToast('Failed to copy to clipboard');
                });
            }
        });
    }

    function deleteEntry(key) {
        chrome.storage.sync.get(['storedData'], function(result) {
            let storedData = result.storedData || {};
            if (storedData[key]) {
                delete storedData[key];
                chrome.storage.sync.set({ 'storedData': storedData }, function() {
                    loadStoredData();
                    showToast('Entry deleted');
                });
            }
        });
    }

    function showToast(message) {
        toast.textContent = message;
        toast.classList.add('show');
        setTimeout(() => { toast.classList.remove('show'); }, 3000);
    }

    function escapeHtml(text) {
        const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
        return text.replace(/[&<>"']/g, m => map[m]);
    }
});