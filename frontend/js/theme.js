// Theme Toggle with localStorage persistence
class ThemeManager {
    constructor() {
        this.currentTheme = localStorage.getItem('theme') || 'dark';
        this.init();
    }

    init() {
        this.applyTheme(this.currentTheme);
        this.createToggleButton();
    }

    applyTheme(theme) {
        this.currentTheme = theme;
        localStorage.setItem('theme', theme);
        
        if (theme === 'light') {
            document.documentElement.style.setProperty('--bg-dark', '#f8fafc');
            document.documentElement.style.setProperty('--bg-panel', '#ffffff');
            document.documentElement.style.setProperty('--bg-elevated', '#f1f5f9');
            document.documentElement.style.setProperty('--text-main', '#1e293b');
            document.documentElement.style.setProperty('--text-muted', '#64748b');
            document.documentElement.style.setProperty('--border-color', 'rgba(148, 163, 184, 0.2)');
            document.documentElement.style.setProperty('--glass-bg', 'rgba(255, 255, 255, 0.85)');
        } else {
            document.documentElement.style.setProperty('--bg-dark', '#070b14');
            document.documentElement.style.setProperty('--bg-panel', '#111827');
            document.documentElement.style.setProperty('--bg-elevated', '#1a2332');
            document.documentElement.style.setProperty('--text-main', '#f1f5f9');
            document.documentElement.style.setProperty('--text-muted', '#94a3b8');
            document.documentElement.style.setProperty('--border-color', 'rgba(148, 163, 184, 0.15)');
            document.documentElement.style.setProperty('--glass-bg', 'rgba(17, 24, 39, 0.75)');
        }
    }

    toggle() {
        const newTheme = this.currentTheme === 'dark' ? 'light' : 'dark';
        this.applyTheme(newTheme);
        return newTheme;
    }

    createToggleButton() {
        // Add theme toggle to sidebar if it exists
        const sidebar = document.querySelector('.sidebar');
        if (!sidebar) return;

        const toggleBtn = document.createElement('button');
        toggleBtn.className = 'theme-toggle';
        toggleBtn.innerHTML = this.currentTheme === 'dark' ? '☀️' : '🌙';
        toggleBtn.title = 'Toggle theme';
        toggleBtn.style.cssText = `
            background: rgba(59, 130, 246, 0.1);
            border: 1px solid var(--border-color);
            color: var(--text-main);
            padding: 0.5rem 1rem;
            border-radius: 8px;
            cursor: pointer;
            font-size: 1.2rem;
            margin-top: 1rem;
            transition: all 0.2s ease;
        `;
        
        toggleBtn.addEventListener('click', () => {
            const newTheme = this.toggle();
            toggleBtn.innerHTML = newTheme === 'dark' ? '☀️' : '🌙';
            if (typeof toast !== 'undefined') {
                toast.info(`Switched to ${newTheme} mode`);
            }
        });

        // Insert before logout button
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            sidebar.insertBefore(toggleBtn, logoutBtn);
        } else {
            sidebar.appendChild(toggleBtn);
        }
    }
}

// Initialize theme manager
const themeManager = new ThemeManager();
