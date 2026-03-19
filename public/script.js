const searchInput = document.getElementById('searchInput');
const resultsContainer = document.getElementById('resultsContainer');
let selectedIndex = -1;
let resultsCount = 0;

// Debounce search - reduced for faster feel
let debounceTimer;

searchInput.addEventListener('input', (e) => {
    clearTimeout(debounceTimer);
    const query = e.target.value.trim();

    if (query.length === 0) {
        resultsContainer.innerHTML = '<div class="no-results">Type to start searching...</div>';
        return;
    }

    debounceTimer = setTimeout(() => {
        performSearch(query);
    }, 150);
});

async function performSearch(query) {
    try {
        const results = await window.electronAPI.search(query);
        displayResults(results);
    } catch (err) {
        console.error('Search error:', err);
    }
}

function displayResults(results) {
    resultsCount = results.length;
    selectedIndex = resultsCount > 0 ? 0 : -1;

    if (resultsCount === 0) {
        resultsContainer.innerHTML = '<div class="no-results">No results found</div>';
        return;
    }

    resultsContainer.innerHTML = results.map((result, index) => `
        <div class="result-item ${index === 0 ? 'selected' : ''} ${result.isSpecial ? 'special-result' : ''}" data-path="${result.path}" onclick="openFile('${result.path}')">
            <div class="result-icon">
                ${result.isSpecial ? getSpecialIcon() : getFileIcon(result.isDirectory, result.name)}
            </div>
            <div class="result-info">
                <div class="result-name">${result.name}</div>
                <div class="result-path">${result.path}</div>
            </div>
        </div>
    `).join('');
}

function getSpecialIcon() {
    return `<svg viewBox="0 0 24 24" width="24" height="24" fill="#0084ff"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-4 7h-2v2h2v2h-2v2h-2v-2H9v-2h2v-2H9V8h2V6h2v2h2v2z"/></svg>`;
}

function getFileIcon(isDirectory, filename) {
    if (isDirectory) {
        return `<svg viewBox="0 0 24 24" width="24" height="24" fill="#ffcc33"><path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"/></svg>`;
    }
    const parts = filename.split('.');
    const ext = parts.length > 1 ? parts.pop().toLowerCase() : '';
    let color = '#a0a0a0';
    if (['jpg', 'jpeg', 'png', 'svg', 'gif'].includes(ext)) color = '#ff4d4d';
    if (['pdf', 'doc', 'docx'].includes(ext)) color = '#4d94ff';
    if (['mp3', 'wav', 'flac'].includes(ext)) color = '#ff944d';
    if (['mp4', 'mkv', 'avi'].includes(ext)) color = '#9e4dff';

    return `<svg viewBox="0 0 24 24" width="24" height="24" fill="${color}"><path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg>`;
}

async function openFile(path) {
    if (path === 'Calculation') return;
    try {
        await window.electronAPI.open(path);
        window.electronAPI.close();
    } catch (err) {
        console.error('Open error:', err);
    }
}

// Keyboard navigation
window.addEventListener('keydown', (e) => {
    if (resultsCount === 0) return;

    if (e.key === 'ArrowDown') {
        e.preventDefault();
        changeSelection(1);
    } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        changeSelection(-1);
    } else if (e.key === 'Enter') {
        const selected = document.querySelector('.result-item.selected');
        if (selected) {
            openFile(selected.dataset.path);
        }
    } else if (e.key === 'Escape') {
        window.electronAPI.close();
        searchInput.value = '';
        resultsContainer.innerHTML = '<div class="no-results">Type to start searching...</div>';
        resultsCount = 0;
        selectedIndex = -1;
    }
});

function changeSelection(direction) {
    const items = document.querySelectorAll('.result-item');
    if (items.length === 0) return;

    items[selectedIndex].classList.remove('selected');

    selectedIndex += direction;
    if (selectedIndex < 0) selectedIndex = resultsCount - 1;
    if (selectedIndex >= resultsCount) selectedIndex = 0;

    items[selectedIndex].classList.add('selected');
    items[selectedIndex].scrollIntoView({ block: 'nearest' });
}
