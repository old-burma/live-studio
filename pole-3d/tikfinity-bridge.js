/**
 * TikFinity WebSocket Bridge for Myanmar Greasy Pole 3D
 * Usage: Open index.html?live=1&demo=0&ws=ws://localhost:21213
 * Or configure TikFinity Action -> Execute JS to call window.triggerTikTokEvent(...)
 */
(function () {
  const statusEl = document.getElementById('ws-status');
  const wsUrl = window.__TIKFINITY_WS_URL__ || new URLSearchParams(window.location.search).get('ws');

  if (!wsUrl) return;

  function setStatus(msg, color) {
    if (!statusEl) return;
    statusEl.textContent = msg;
    statusEl.style.color = color || '#94a3b8';
  }

  function connect() {
    setStatus(`TikFinity WS: Connecting to ${wsUrl}...`, '#f5c542');
    let ws;
    try {
      ws = new WebSocket(wsUrl);
    } catch (err) {
      setStatus('TikFinity WS: Invalid URL', '#ff4757');
      return;
    }

    ws.onopen = () => {
      setStatus('TikFinity WS: Connected ✅', '#2ed573');
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        const evName = (msg.event || msg.type || '').toLowerCase();
        const data = msg.data || msg;
        const user = data.nickname || data.uniqueId || data.username || 'Viewer';
        const avatar = data.profilePictureUrl || '';

        if (typeof window.triggerTikTokEvent !== 'function') return;

        if (evName === 'like') {
          window.triggerTikTokEvent('like', user, avatar);
        } else if (evName === 'chat' || evName === 'comment') {
          window.triggerTikTokEvent('comment', user, avatar);
        } else if (evName === 'gift') {
          const giftName = (data.giftName || '').toLowerCase();
          const coins = Number(data.diamondCount || data.coins || 1);

          if (giftName.includes('rose') || coins === 1) {
            window.triggerTikTokEvent('rose', user, avatar);
          } else if (giftName.includes('ice cream') || giftName.includes('icecream')) {
            window.triggerTikTokEvent('oil', user, avatar);
          } else if (giftName.includes('donut') || giftName.includes('doughnut')) {
            window.triggerTikTokEvent('water', user, avatar);
          } else if (coins >= 50) {
            window.triggerTikTokEvent('rocket', user, avatar);
          } else {
            window.triggerTikTokEvent('rose', user, avatar);
          }
        }
      } catch (e) {
        // Ignore non-JSON heartbeat frames
      }
    };

    ws.onclose = () => {
      setStatus('TikFinity WS: Disconnected — Retrying in 5s...', '#ff4757');
      setTimeout(connect, 5000);
    };

    ws.onerror = () => {
      ws.close();
    };
  }

  connect();
})();
