// 01-widths -- host width keys collection and reporting

const WIDTH_KEYS = ['dsh.layout.widths', 'dsh.conversation.contentWidth'];

    function collectWidths() {
      const out = {};
      for (const key of WIDTH_KEYS) {
        try {
          const value = localStorage.getItem(key);
          if (typeof value === 'string' && value.length > 0 && value.length < 4096) out[key] = value;
        } catch (error) { /* 隐私模式 */ }
      }
      return Object.keys(out).length === 0 ? null : out;
    }

    /**
     * 宽度跨端口记忆的写入侧。宿主拖拽后 localStorage 会变，这里比对到变化就 POST。
     * 页面下次加载时 head 注入的脚本把落盘宽度写回 localStorage（先于 layout store 构造）。
     * 没有这条写入，.state/skin.json 里的 widths 永远是空的 —— R7 事实上不闭环。
     */
    let widthStamp = '';
    function syncWidths() {
      const widths = collectWidths();
      if (!widths) return;
      const stamp = JSON.stringify(widths);
      if (stamp === widthStamp) return;
      widthStamp = stamp;
      void saveSettings({ widths: widths });
    }
