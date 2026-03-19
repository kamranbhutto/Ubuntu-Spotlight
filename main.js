const { app, BrowserWindow, globalShortcut, ipcMain, screen } = require('electron');
const path = require('path');
const { exec } = require('child_process');

let mainWindow;

function createWindow() {
    const { width, height } = screen.getPrimaryDisplay().workAreaSize;

    mainWindow = new BrowserWindow({
        width: 700,
        height: 500,
        show: false,
        frame: false,
        transparent: true,
        alwaysOnTop: true,
        skipTaskbar: true,
        resizable: false,
        movable: true,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    mainWindow.loadFile(path.join(__dirname, 'public/index.html'));

    // Center the window at the top part of the screen
    mainWindow.setPosition(Math.floor((width - 700) / 2), Math.floor(height * 0.15));

    mainWindow.on('blur', () => {
        mainWindow.hide();
    });
}

const toggleWindow = () => {
    if (mainWindow.isVisible()) {
        mainWindow.hide();
    } else {
        mainWindow.show();
        mainWindow.focus();
    }
};

app.whenReady().then(() => {
    createWindow();

    // Register Alt+Space as global shortcut
    const ret = globalShortcut.register('Alt+Space', () => {
        toggleWindow();
    });

    if (!ret) {
        console.log('Registration failed');
    }

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});

// IPC Handlers
ipcMain.handle('search-files', async (event, query) => {
    if (!query) return [];

    // Special Search: Math evaluation
    if (/^[\d+\-*/().\s^%]+$/.test(query) && /[\d]/.test(query)) {
        try {
            // Using a safe evaluation for simple math
            const result = eval(query.replace(/\^/g, '**'));
            if (typeof result === 'number' && !isNaN(result)) {
                return [{
                    name: `Result: ${result}`,
                    path: 'Calculation',
                    isDirectory: false,
                    isSpecial: true
                }];
            }
        } catch (e) {
            // Not a valid math expression, continue to file search
        }
    }

    return new Promise((resolve) => {
        // Optimized tracker3 search: search only in relevant user directories for speed
        // and use a better fallback.
        const homeDir = app.getPath('home');
        const searchCommand = `tracker3 search --limit 20 --disable-color "${query}" 2>/dev/null || \
            find "${homeDir}" -maxdepth 2 -iname "*${query}*" -not -path '*/.*' 2>/dev/null | head -n 20`;

        exec(searchCommand, (error, stdout) => {
            if (error && !stdout) {
                return resolve([]);
            }

            const results = stdout.split('\n')
                .filter(line => line.trim().startsWith('file://'))
                .map(line => {
                    const url = line.trim();
                    let filePath = url.replace('file://', '');
                    try {
                        filePath = decodeURIComponent(filePath);
                    } catch (e) { }

                    return {
                        name: path.basename(filePath),
                        path: filePath,
                        isDirectory: !path.extname(filePath) && !filePath.includes('.')
                    };
                });
            resolve(results);
        });
    });
});

ipcMain.handle('open-file', async (event, filePath) => {
    return new Promise((resolve) => {
        exec(`xdg-open "${filePath}"`, (error) => {
            resolve({ success: !error });
        });
    });
});

ipcMain.on('close-window', () => {
    mainWindow.hide();
});
