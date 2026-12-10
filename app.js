'use strict';

// Actualiza este valor con el número comercial de Olguis en formato internacional, solo dígitos.
const whatsappNumber = '';
const products = {
  diabolines: { name: 'Diabolines', size: '500 g', image: 'assets/diabolines.webp' },
  rosquitas: { name: 'Rosquitas', size: '500 g', image: 'assets/rosquitas.webp' },
};
const productIds = Object.keys(products);
const storageKey = 'olguis-pedido-v1';
const maxQuantity = 999;
const find = (selector) => document.querySelector(selector);
const cart = find('#cart');
const cartList = find('#cart-items');
const orderText = find('#order-text');
const orderStatus = find('#order-status');
const toast = find('#toast');
let toastTimer;
let savedItems;

try {
  savedItems = JSON.parse(localStorage.getItem(storageKey));
} catch {
  savedItems = {};
}

const quantities = Object.fromEntries(productIds.map((id) => {
  const quantity = savedItems?.[id];
  return [id, Number.isSafeInteger(quantity) && quantity > 0 ? Math.min(quantity, maxQuantity) : 0];
}));

function makeCartRow(id) {
  const product = products[id];
  const row = document.createElement('li');
  row.className = 'cart-row';
  row.innerHTML = `
    <img src="${product.image}" alt="" width="34" height="49">
    <div><strong>${product.name}</strong><small>${product.size} por bolsa</small></div>
    <div class="quantity">
      <button class="icon-button" type="button" data-step="-1" aria-label="Quitar una bolsa de ${product.name}">−</button>
      <output aria-label="Cantidad de ${product.name}">${quantities[id]}</output>
      <button class="icon-button" type="button" data-step="1" aria-label="Agregar una bolsa de ${product.name}">+</button>
    </div>`;
  row.dataset.product = id;
  row.querySelector('[data-step="1"]').disabled = quantities[id] === maxQuantity;
  return row;
}

function renderCart() {
  const selected = productIds.filter((id) => quantities[id] > 0);
  const count = selected.reduce((total, id) => total + quantities[id], 0);
  const opener = find('[data-open-cart]');
  find('#bag-count').textContent = count;
  opener.setAttribute('aria-label', `Mi pedido, ${count} ${count === 1 ? 'bolsa' : 'bolsas'}`);
  find('#empty-cart').hidden = count > 0;
  find('#order').hidden = count === 0;
  cartList.replaceChildren(...selected.map(makeCartRow));
  orderStatus.textContent = '';

  const lines = selected.map((id) => `• ${quantities[id]} × ${products[id].name} de ${products[id].size}`);
  orderText.value = ['¡Hola, Olguis! Quiero consultar este pedido:', '', ...lines, '', '¿Me confirman el precio, la disponibilidad y las opciones de entrega?'].join('\n');

  if (/^[1-9]\d{7,14}$/.test(whatsappNumber)) {
    find('#whatsapp-order').hidden = false;
    find('#whatsapp-link').href = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(orderText.value)}`;
  }
}

function changeQuantity(id, step) {
  const current = quantities[id];
  quantities[id] = Math.max(0, Math.min(maxQuantity, current + step));
  try {
    localStorage.setItem(storageKey, JSON.stringify(quantities));
  } catch {
    // El carrito sigue disponible durante la visita aunque el navegador bloquee el almacenamiento.
  }
  renderCart();
  return quantities[id] !== current;
}

document.querySelectorAll('[data-add]').forEach((button) => {
  button.addEventListener('click', () => {
    const id = button.dataset.add;
    const changed = changeQuantity(id, 1);
    clearTimeout(toastTimer);
    toast.textContent = changed ? `${products[id].name} se agregó a tu pedido.` : 'Llegaste al máximo de bolsas para este producto.';
    toastTimer = setTimeout(() => { toast.textContent = ''; }, 2700);
  });
});

find('[data-open-cart]').addEventListener('click', () => {
  toast.textContent = '';
  cart.showModal();
});

cart.addEventListener('click', (event) => {
  if (event.target === cart && event.clientX < cart.getBoundingClientRect().left) {
    cart.close();
  }
});

cartList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-step]');
  if (!button) return;
  const id = button.closest('[data-product]').dataset.product;
  const step = button.dataset.step;
  changeQuantity(id, Number(step));
  const row = cartList.querySelector(`[data-product="${id}"]`);
  const nextButton = row?.querySelector(`[data-step="${step}"]:enabled`)
    ?? row?.querySelector('[data-step]:enabled')
    ?? cartList.querySelector('[data-step]:enabled')
    ?? cart.querySelector('.cart-header button');
  nextButton.focus();
});

find('#copy-order').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(orderText.value);
    orderStatus.textContent = 'Pedido copiado. Pégalo en un mensaje para Olguis.';
  } catch {
    orderText.focus();
    orderText.select();
    orderStatus.textContent = 'El pedido quedó seleccionado. Usa la opción Copiar de tu dispositivo.';
  }
});

renderCart();
