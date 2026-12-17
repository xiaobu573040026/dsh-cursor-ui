// 29-keys -- 面板快捷键 hook（独立模块，避免 23-settings 超 250 行）

function usePanelShortcuts(open, update) {
  useEffect(() => {
    if (!open) return undefined;
    const onShortcut = event => {
      const key = event.detail && event.detail.key;
      if (key === '/') { const el = document.querySelector('.dcui-search-input'); if (el) el.focus(); return; }
      const schemes = ['balance','mist','ink','candy','zen'];
      const idx = parseInt(key, 10) - 1;
      if (idx >= 0 && idx < schemes.length) window.dispatchEvent(new CustomEvent('dcui:preset', { detail: { key: schemes[idx] } }));
    };
    window.addEventListener('dcui:shortcut', onShortcut);
    return () => window.removeEventListener('dcui:shortcut', onShortcut);
  }, [open, update]);
}
