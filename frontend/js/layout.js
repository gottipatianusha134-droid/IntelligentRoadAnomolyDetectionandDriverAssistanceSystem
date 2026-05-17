function initPageLayout(activePage) {
    const slot = document.getElementById('sidebar-slot');
    if (slot && typeof renderAppSidebar === 'function') {
        slot.innerHTML = renderAppSidebar(activePage);
    }
    if (typeof initLogout === 'function') initLogout();
}
