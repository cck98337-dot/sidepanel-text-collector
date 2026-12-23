(() => {
  // 防止动态注入和 manifest 静态注入重复绑定监听器
  if (window.__sidePanelCollectorLoaded) return;
  window.__sidePanelCollectorLoaded = true;

  let lastSentText = '';
  let lastSentTime = 0;
  let debounceTimer = null;
  let badgeEl = null;
  let badgeTimer = null;
  let altHeldOnMouseDown = false;

  // 在页面右下角显示一个极简反馈气泡，确认已收集
  function showMiniFeedback(msg) {
    if (!document.body) return;
    if (!badgeEl) {
      badgeEl = document.createElement('div');
      Object.assign(badgeEl.style, {
        position: 'fixed',
        right: '16px',
        bottom: '16px',
        zIndex: '2147483647',
        background: 'rgba(37, 99, 235, 0.92)',
        color: '#ffffff',
        fontSize: '12px',
        fontFamily: '-apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif',
        padding: '6px 12px',
        borderRadius: '999px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.18)',
        pointerEvents: 'none',
        transition: 'opacity 0.2s ease',
        opacity: '0'
      });
      document.body.appendChild(badgeEl);
    }
    badgeEl.textContent = msg;
    badgeEl.style.opacity = '1';
    clearTimeout(badgeTimer);
    badgeTimer = setTimeout(() => {
      if (badgeEl) badgeEl.style.opacity = '0';
    }, 900);
  }

  // 判断当前焦点是否在可编辑区域内（避免打字、改文案时误收集）
  function isEditableTarget(target) {
    if (!target) return false;
    const tag = target.tagName ? target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
    if (target.isContentEditable) return true;
    return false;
  }

  function handleSelection(event) {
    if (event && isEditableTarget(event.target)) return;

    const breakBefore = Boolean((event && event.altKey) || altHeldOnMouseDown);
    altHeldOnMouseDown = false;

    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed) return;

      const text = selection.toString().trim();
      if (!text || text.length < 2) return;

      const now = Date.now();
      if (text === lastSentText && now - lastSentTime < 1200) return;

      lastSentText = text;
      lastSentTime = now;

      try {
        chrome.runtime.sendMessage(
          {
            type: 'COLLECT_SELECTION',
            text,
            url: window.location.href,
            title: document.title,
            breakBefore
          },
          (resp) => {
            if (chrome.runtime.lastError) return;
            if (resp && resp.status === 'saved') {
              showMiniFeedback(breakBefore ? '↵ 已换行收集到右侧栏' : '✓ 已收集到右侧栏');
            }
          }
        );
      } catch (_) {
        // 扩展重新加载后旧页面静默忽略
      }
    }, 150);
  }

  document.addEventListener(
    'mousedown',
    (e) => {
      altHeldOnMouseDown = Boolean(e && e.altKey);
    },
    true
  );
  document.addEventListener('mouseup', handleSelection, true);
  document.addEventListener('dblclick', handleSelection, true);
  document.addEventListener(
    'keyup',
    (e) => {
      if (e.shiftKey || e.key === 'Shift') {
        handleSelection(e);
      }
    },
    true
  );
})();
