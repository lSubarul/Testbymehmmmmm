const API_BASE = '/api/menus';

async function includeHTML(elementId, filePath) {
  const target = document.getElementById(elementId);
  if (!target) return;
  const response = await fetch(filePath);
  if (!response.ok) throw new Error(`โหลด ${filePath} ไม่สำเร็จ`);
  target.innerHTML = await response.text();
}

function getCart() {
  try {
    return JSON.parse(localStorage.getItem('tsjd_cart') || '[]');
  } catch {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem('tsjd_cart', JSON.stringify(cart));
  updateCartBadge();
}

function updateCartBadge() {
  const badge = document.getElementById('cartCountBadge');
  if (!badge) return;
  const totalQty = getCart().reduce((sum, item) => sum + item.qty, 0);
  badge.textContent = totalQty;
}

function addToCart(menuItem) {
  const cart = getCart();
  const existing = cart.find((c) => c._id === menuItem._id);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({
      _id: menuItem._id,
      name: menuItem.name,
      price: menuItem.price,
      description: menuItem.description || '',
      qty: 1
    });
  }
  saveCart(cart);
}

function setActiveNav(pageName) {
  document.querySelectorAll('#navbar-slot .nav-link').forEach((link) => {
    const isActive = link.dataset.page === pageName;
    link.classList.toggle('active', isActive);
    link.classList.toggle('fw-bold', isActive);
    link.classList.toggle('border-bottom', isActive);
    link.classList.toggle('border-2', isActive);
    link.classList.toggle('border-dark', isActive);
  });
}

async function initHomePage() {
  const row = document.getElementById('popularMenusRow');
  if (!row) return;
  try {
    let res = await fetch(`${API_BASE}?popular=true`);
    let menus = await res.json();
    if (!menus.length) {
      res = await fetch(API_BASE);
      menus = (await res.json()).slice(0, 3);
    }
    if (!menus.length) {
      row.innerHTML = '<div class="col-12 text-center text-muted">ยังไม่มีเมนูในระบบ ไปที่ "จัดการเมนู" เพื่อเพิ่มเมนูแรกได้เลย</div>';
      return;
    }
    row.innerHTML = menus.slice(0, 3).map((m) => `
      <div class="col-12 col-md-4">
        <div class="card h-100 shadow-sm">
          <div class="ratio ratio-16x9 bg-light border-bottom">
            <div class="d-flex align-items-center justify-content-center text-muted small">${m.category}</div>
          </div>
          <div class="card-body d-flex flex-column justify-content-between">
            <div>
              <h3 class="h6 fw-bold mb-1">${m.name}</h3>
              <p class="text-muted small mb-2">${m.description || 'ปรุงสดใหม่ตามสั่ง'}</p>
            </div>
            <div class="d-flex align-items-center justify-content-between">
              <span class="fw-bold">${m.price} บาท</span>
              <button class="btn btn-sm btn-dark" onclick='addToCart(${JSON.stringify(m)})'>หยิบใส่ตะกร้า</button>
            </div>
          </div>
        </div>
      </div>
    `).join('');
  } catch {
    row.innerHTML = '<div class="col-12 text-center text-danger">เชื่อมต่อ API ไม่สำเร็จ</div>';
  }
}

function initMenuPage() {
  let currentCategory = 'ทั้งหมด';
  const searchInput = document.getElementById('searchInput');
  const sortSelect = document.getElementById('sortSelect');
  const menuGrid = document.getElementById('menuGrid');

  async function fetchAndRender() {
    const params = new URLSearchParams();
    if (currentCategory !== 'ทั้งหมด') params.set('category', currentCategory);
    if (searchInput.value.trim()) params.set('search', searchInput.value.trim());

    const res = await fetch(`${API_BASE}?${params.toString()}`);
    let items = await res.json();

    if (sortSelect.value === 'priceAsc') items.sort((a, b) => a.price - b.price);
    if (sortSelect.value === 'priceDesc') items.sort((a, b) => b.price - a.price);

    if (!items.length) {
      menuGrid.innerHTML = '<div class="col-12 text-center text-muted py-4">ไม่พบเมนูที่ตรงกับเงื่อนไข</div>';
      return;
    }

    menuGrid.innerHTML = items.map((item) => `
      <div class="col-12 col-sm-6 col-lg-4">
        <div class="card h-100">
          <div class="ratio ratio-16x9 bg-light border-bottom">
            <div class="d-flex align-items-center justify-content-center text-muted small">${item.category}</div>
          </div>
          <div class="card-body d-flex flex-column justify-content-between">
            <div>
              <h3 class="h6 fw-bold mb-1">${item.name}</h3>
              <p class="text-muted small mb-2">${item.description || '-'}</p>
            </div>
            <div class="d-flex align-items-center justify-content-between pt-2 border-top">
              <span class="fw-bold">${item.price} บาท</span>
              <button class="btn btn-sm btn-dark" onclick='addToCart(${JSON.stringify(item)})'>สั่งเพิ่ม</button>
            </div>
          </div>
        </div>
      </div>
    `).join('');
  }

  document.querySelectorAll('#categoryList .list-group-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#categoryList .list-group-item').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      currentCategory = btn.dataset.category;
      fetchAndRender();
    });
  });

  searchInput.addEventListener('input', fetchAndRender);
  sortSelect.addEventListener('change', fetchAndRender);
  document.getElementById('resetFilterBtn').addEventListener('click', () => {
    searchInput.value = '';
    sortSelect.value = 'newest';
    currentCategory = 'ทั้งหมด';
    document.querySelectorAll('#categoryList .list-group-item').forEach((b) => {
      b.classList.toggle('active', b.dataset.category === 'ทั้งหมด');
    });
    fetchAndRender();
  });

  fetchAndRender();
}

function initManagePage() {
  const menuForm = document.getElementById('menuForm');
  const editIdInput = document.getElementById('editId');
  const formTitle = document.getElementById('formTitle');
  const cancelEditBtn = document.getElementById('cancelEditBtn');
  const alertBox = document.getElementById('alertBox');
  const tableBody = document.getElementById('manageTableBody');

  function showAlert(msg, type = 'success') {
    alertBox.className = `alert alert-${type}`;
    alertBox.textContent = msg;
    alertBox.classList.remove('d-none');
  }

  function resetForm() {
    menuForm.reset();
    editIdInput.value = '';
    formTitle.textContent = 'เพิ่มเมนูใหม่';
    cancelEditBtn.classList.add('d-none');
  }

  async function loadTable() {
    const res = await fetch(API_BASE);
    const items = await res.json();
    if (!items.length) {
      tableBody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">ยังไม่มีข้อมูลเมนู</td></tr>';
      return;
    }
    tableBody.innerHTML = items.map((item) => `
      <tr>
        <td class="fw-semibold">${item.name}</td>
        <td>${item.category}</td>
        <td>${item.price} ฿</td>
        <td>${item.isPopular ? 'ใช่' : '-'}</td>
        <td class="text-center text-nowrap">
          <button class="btn btn-sm btn-outline-dark me-1" onclick="startEdit('${item._id}')">แก้ไข</button>
          <button class="btn btn-sm btn-outline-danger" onclick="deleteMenu('${item._id}')">ลบ</button>
        </td>
      </tr>
    `).join('');
  }

  window.startEdit = async (id) => {
    const res = await fetch(`${API_BASE}/${id}`);
    const item = await res.json();
    editIdInput.value = item._id;
    document.getElementById('menuName').value = item.name;
    document.getElementById('menuCategory').value = item.category;
    document.getElementById('menuPrice').value = item.price;
    document.getElementById('menuDesc').value = item.description || '';
    document.getElementById('menuPopular').checked = Boolean(item.isPopular);
    formTitle.textContent = 'แก้ไขเมนู';
    cancelEditBtn.classList.remove('d-none');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  window.deleteMenu = async (id) => {
    if (!confirm('ยืนยันการลบเมนูนี้?')) return;
    const res = await fetch(`${API_BASE}/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showAlert('ลบเมนูเรียบร้อยแล้ว');
      loadTable();
    } else {
      showAlert('ลบเมนูไม่สำเร็จ', 'danger');
    }
  };

  menuForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('menuName').value.trim();
    const category = document.getElementById('menuCategory').value;
    const price = Number(document.getElementById('menuPrice').value);
    const description = document.getElementById('menuDesc').value.trim();
    const isPopular = document.getElementById('menuPopular').checked;

    if (!name || Number.isNaN(price) || price < 0) {
      showAlert('กรุณากรอกชื่อเมนูและราคา (0 ขึ้นไป) ให้ถูกต้องก่อนบันทึก', 'warning');
      return;
    }

    const id = editIdInput.value;
    const res = await fetch(id ? `${API_BASE}/${id}` : API_BASE, {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, category, price, description, isPopular })
    });

    if (res.ok) {
      showAlert(id ? 'อัปเดตเมนูสำเร็จแล้ว' : 'เพิ่มเมนูใหม่สำเร็จแล้ว');
      resetForm();
      loadTable();
    } else {
      const err = await res.json();
      showAlert(err.error || 'บันทึกข้อมูลไม่สำเร็จ', 'danger');
    }
  });

  cancelEditBtn.addEventListener('click', resetForm);
  loadTable();
}

function initCartPage() {
  const list = document.getElementById('cartItemsList');
  const subtotalText = document.getElementById('subtotalText');
  const deliveryFeeText = document.getElementById('deliveryFeeText');
  const netTotalText = document.getElementById('netTotalText');

  window.changeQty = (id, delta) => {
    const cart = getCart()
      .map((item) => (item._id === id ? { ...item, qty: item.qty + delta } : item))
      .filter((item) => item.qty > 0);
    saveCart(cart);
    render();
  };

  function render() {
    const cart = getCart();
    if (!cart.length) {
      list.innerHTML = '<div class="card"><div class="card-body text-center text-muted py-4">ยังไม่มีรายการอาหารในตะกร้า</div></div>';
      subtotalText.textContent = '0 ฿';
      deliveryFeeText.textContent = '0 ฿';
      netTotalText.textContent = '0 ฿';
      return;
    }

    list.innerHTML = cart.map((item) => `
      <div class="card">
        <div class="card-body d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div>
            <h3 class="h6 fw-bold mb-1">${item.name}</h3>
            <p class="text-muted small mb-0">${item.description || 'อาหารตามสั่ง'}</p>
          </div>
          <div class="d-flex align-items-center gap-3">
            <span class="fw-bold">${item.price * item.qty} ฿</span>
            <div class="btn-group btn-group-sm">
              <button class="btn btn-outline-dark" onclick="changeQty('${item._id}', -1)">-</button>
              <button class="btn btn-outline-dark disabled">${item.qty}</button>
              <button class="btn btn-outline-dark" onclick="changeQty('${item._id}', 1)">+</button>
            </div>
          </div>
        </div>
      </div>
    `).join('');

    const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const fee = 20;
    subtotalText.textContent = `${subtotal} ฿`;
    deliveryFeeText.textContent = `${fee} ฿`;
    netTotalText.textContent = `${subtotal + fee} ฿`;
  }

  document.getElementById('confirmOrderBtn').addEventListener('click', () => {
    const cart = getCart();
    const addr = document.getElementById('addressInput').value.trim();
    const msgBox = document.getElementById('orderSuccessMsg');
    if (!cart.length) return alert('กรุณาเลือกเมนูก่อนยืนยันคำสั่งซื้อ');
    if (!addr) return alert('กรุณากรอกที่อยู่จัดส่งก่อนยืนยันคำสั่งซื้อ');
    saveCart([]);
    render();
    msgBox.textContent = `ยืนยันคำสั่งซื้อเรียบร้อยแล้ว (จัดส่งไปที่: ${addr})`;
    msgBox.classList.remove('d-none');
  });

  render();
}

async function loadPage(pageName) {
  await includeHTML('content-slot', `pages/${pageName}.html`);
  setActiveNav(pageName);
  if (pageName === 'home') initHomePage();
  if (pageName === 'menu') initMenuPage();
  if (pageName === 'manage') initManagePage();
  if (pageName === 'cart') initCartPage();
}

document.addEventListener('DOMContentLoaded', async () => {
  await includeHTML('navbar-slot', 'components/navbar.html');
  await includeHTML('footer-slot', 'components/footer.html');
  updateCartBadge();
  await loadPage('home');
});