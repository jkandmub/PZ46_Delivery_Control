const list = document.querySelector('#parcel-list');
const status = document.querySelector('#status');
const summary = document.querySelector('#summary');
const scenario = document.querySelector('#scenario');
const loadBtn = document.querySelector('#load-button');
const cancelBtn = document.querySelector('#cancel-button');

let controller = null;
let serial = 0;

function setStatus(msg, kind = 'info') {
  status.textContent = msg;
  status.dataset.kind = kind;
}

function renderParcels(items) {
  list.innerHTML = '';
  if (!Array.isArray(items) || items.length === 0) {
    list.innerHTML = '<div class="empty">Нет активных доставок</div>';
    summary.textContent = 'Всего доставок: 0';
    return;
  }
  summary.textContent = `Всего доставок: ${items.length}`;
  items.forEach(item => {
    const card = document.createElement('div');
    card.className = 'parcel-card';
    card.textContent = `Доставка #${item.id} | ${item.address} | ${item.status}`;
    list.appendChild(card);
  });
}

async function loadParcels() {
  const mode = scenario.value;
  serial++;
  const thisSerial = serial;

  loadBtn.disabled = true;
  cancelBtn.disabled = false;

  controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2500);

  try {
    setStatus('Загрузка...', 'info');
    const res = await fetch(`/api/parcels?mode=${mode}`, { signal: controller.signal });

    if (!res.ok) {
      setStatus(res.status === 503
        ? 'Сервер временно недоступен (503)'
        : `Ошибка: HTTP ${res.status}`, 'error');
      return;
    }

    const data = await res.json();
    const items = Array.isArray(data.items) ? data.items : [];

    // Защита от устаревшего ответа
    if (thisSerial !== serial) return;

    renderParcels(items);
    setStatus('Данные получены', 'success');
  } catch (e) {
    if (e.name === 'AbortError') {
      const msg = controller.signal.aborted
        ? 'Отменено пользователем'
        : 'Превышено время ожидания (2.5 сек)';
      setStatus(msg, 'warning');
    } else if (e instanceof SyntaxError) {
      setStatus('Неверный формат данных', 'error');
    } else {
      setStatus('Сетевая ошибка', 'error');
    }
  } finally {
    clearTimeout(timeout);
    controller = null;
    loadBtn.disabled = false;
    cancelBtn.disabled = true;
  }
}

cancelBtn.addEventListener('click', () => controller?.abort());
loadBtn.addEventListener('click', loadParcels);
