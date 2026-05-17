const ICONS = {
    logo: '<svg viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="8" fill="url(#lg)"/><path d="M6 22h20M8 18h16M10 14h12" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="11" cy="22" r="2" fill="#fff"/><circle cx="21" cy="22" r="2" fill="#fff"/><defs><linearGradient id="lg" x1="0" y1="0" x2="32" y2="32"><stop stop-color="#3b82f6"/><stop offset="1" stop-color="#8b5cf6"/></linearGradient></defs></svg>',
    dashboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>',
    camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 8h4l2-2h4l2 2h4v10H4V8z"/><circle cx="12" cy="13" r="3"/></svg>',
    upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 16V4m0 0l-4 4m4-4l4 4"/><path d="M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2"/></svg>',
    logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/></svg>',
    scan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg>',
    hazard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3L2 21h20L12 3z"/><path d="M12 10v4M12 17h.01"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6L9 17l-5-5"/></svg>',
};

function icon(name) {
    return ICONS[name] || '';
}

function renderAppSidebar(activePage) {
    const pages = [
        { id: 'dashboard', href: 'dashboard.html', label: 'Overview', ic: 'dashboard' },
        { id: 'camera', href: 'camera.html', label: 'Live Camera', ic: 'camera' },
        { id: 'upload', href: 'upload.html', label: 'Upload Image', ic: 'upload' },
    ];

    let nav = '';
    for (let i = 0; i < pages.length; i++) {
        const p = pages[i];
        const cls = activePage === p.id ? 'nav-item active' : 'nav-item';
        nav += '<a href="' + p.href + '" class="' + cls + '">';
        nav += '<span class="nav-icon">' + icon(p.ic) + '</span><span>' + p.label + '</span></a>';
    }

    return (
        '<aside class="sidebar">' +
        '<div class="sidebar-logo"><span class="logo-mark">' + icon('logo') + '</span>' +
        '<span class="text-gradient">RoadGuard AI</span></div>' +
        '<nav class="sidebar-nav">' + nav + '</nav>' +
        '<div class="sidebar-legend">' +
        '<p class="sidebar-gallery-title">What we detect</p>' +
        '<div class="legend-item"><span class="legend-dot pothole"></span> Pothole</div>' +
        '<div class="legend-item"><span class="legend-dot crack"></span> Crack</div>' +
        '<div class="legend-item"><span class="legend-dot bump"></span> Speed bump</div>' +
        '</div>' +
        '<a href="#" id="logoutBtn" class="nav-item nav-logout">' +
        '<span class="nav-icon">' + icon('logout') + '</span><span>Logout</span></a>' +
        '</aside>'
    );
}
