const deliveryForm = document.getElementById('deliveryForm');
const checkoutLink = document.getElementById('checkout');
const subtotal = document.getElementById('cartSubtotal');
const productGrid = document.getElementById('productGrid');
const mobileOrder = document.getElementById('obar');
const productButtons = [...productGrid.querySelectorAll('.add')];

function bagSize() {
  return Object.values(cart).reduce((total, quantity) => total + quantity, 0);
}

function syncBagDetails() {
  const count = bagSize();
  subtotal.hidden = count === 0;
  subtotal.textContent = `Subtotal · ₹${(count * 165).toLocaleString('en-IN')}`;
  mobileOrder.firstChild.textContent = count ? `View bag (${count})` : 'Order on WhatsApp';
  if (!count) {
    deliveryForm.hidden = true;
    checkoutLink.hidden = false;
  }

  productButtons.forEach(button => {
    const { id } = button.dataset;
    const quantity = cart[id] || 0;
    const info = button.closest('.product').querySelector('.pc-info');
    const controls = info.querySelector('.card-quantity');
    if (quantity && controls) {
      controls.querySelector('output').value = quantity;
    } else if (quantity) {
      const { name } = products[id];
      info.insertAdjacentHTML('beforeend', `<div class="card-quantity" data-id="${id}">
        <button type="button" data-delta="-1" aria-label="Remove one ${name}">−</button>
        <output aria-label="Quantity in bag">${quantity}</output>
        <button type="button" data-delta="1" aria-label="Add one ${name}">+</button>
      </div>`);
    } else if (controls) {
      const hadFocus = controls.contains(document.activeElement);
      controls.remove();
      if (hadFocus) button.focus();
    }
  });
}

document.addEventListener('bag:change', syncBagDetails);
syncBagDetails();

productGrid.addEventListener('click', event => {
  const button = event.target.closest('[data-delta]');
  if (button) changeQty(button.parentElement.dataset.id, Number(button.dataset.delta));
});

checkoutLink.addEventListener('click', event => {
  event.preventDefault();
  if (!bagSize()) {
    showToast('Add a pack to your bag first.');
    return;
  }
  checkoutLink.hidden = true;
  deliveryForm.hidden = false;
  deliveryForm.elements.name.focus();
});

deliveryForm.addEventListener('submit', event => {
  event.preventDefault();
  const count = bagSize();
  if (!count) return;
  const details = new FormData(deliveryForm);
  const lines = Object.entries(cart).map(([id, quantity]) =>
    `${products[id].name} (${products[id].size}) × ${quantity} = ₹${quantity * 165}`
  );
  const message = [
    'Hello Biteezi, I would like to place an order.',
    '',
    ...lines,
    `Estimated subtotal: ₹${count * 165}`,
    '',
    'Delivery details',
    `Name: ${details.get('name')}`,
    `Phone: ${details.get('phone')}`,
    `Address: ${details.get('address')}`,
    `City: ${details.get('city')}`,
    `State: ${details.get('state')}`,
    `PIN: ${details.get('pin')}`,
    `Notes: ${details.get('notes') || 'None'}`,
    '',
    ...(count >= PK[0] ? ['Order offer' + perkTxt(count), ''] : []),
    'Please confirm delivery and payment details.'
  ].join('\n');
  window.open('https://wa.me/919292882226?text=' + encodeURIComponent(message), '_blank', 'noopener');
});

mobileOrder.addEventListener('click', event => {
  if (!bagSize()) return;
  event.preventDefault();
  openCart();
});

document.addEventListener('keydown', event => {
  if (drawer.inert) return;
  if (event.key === 'Escape') closeCart();
  if (event.key !== 'Tab') return;
  const controls = [...drawer.querySelectorAll('a, button, input, textarea')]
    .filter(control => control.offsetWidth);
  const index = controls.indexOf(document.activeElement);
  if (index < 0 || (event.shiftKey ? index === 0 : index === controls.length - 1)) {
    event.preventDefault();
    controls[event.shiftKey ? controls.length - 1 : 0].focus();
  }
});

const packViewer = document.getElementById('packViewer');
const packLink = document.getElementById('dName');
const packScene = packViewer.querySelector('.pack-scene');
const packModel = packViewer.querySelector('.pack-model');
const front = packViewer.querySelector('.pack-front');
const back = packViewer.querySelector('.pack-back');
const sideButtons = [...packViewer.querySelectorAll('[data-side]')];
const packPhotos = {
  beetroot: [14, 10],
  'taro-mint': [17, 11],
  'robusta-tomato': [15, 13],
  'robusta-mint': [16, 12]
};
let angle = 0;
let drag;
function turnPack(nextAngle, side) {
  angle = nextAngle;
  packModel.style.setProperty('--angle', angle + 'deg');
  packModel.style.transform = `rotateY(${angle}deg)`;
  packModel.classList.toggle('spinning', side === 'auto');
  sideButtons.forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.side === side));
  });
}
const photo = number => 'images/embedded-' + number + '.jpg';
packLink.addEventListener('click', () => {
  const name = packLink.textContent;
  const [frontPhoto, backPhoto] = packPhotos[document.getElementById('dAdd').dataset.id];
  document.getElementById('packTitle').textContent = name;
  front.src = photo(frontPhoto);
  front.alt = name + ' front';
  back.src = photo(backPhoto);
  back.alt = name + ' back label';
  turnPack(0, 'front');
  packViewer.showModal();
});
packScene.addEventListener('pointerdown', event => {
  if (drag) return;
  drag = { id: event.pointerId, from: event.clientX, angle };
  packScene.setPointerCapture(event.pointerId);
  packScene.classList.add('dragging');
  turnPack(angle);
});
packScene.addEventListener('pointermove', event => {
  if (drag?.id === event.pointerId) turnPack(drag.angle + (event.clientX - drag.from) * .75);
});
function endDrag() {
  drag = undefined;
  packScene.classList.remove('dragging');
}
packScene.addEventListener('lostpointercapture', endDrag);
packViewer.addEventListener('close', () => {
  endDrag();
  turnPack(0, 'front');
});
sideButtons.forEach(button => button.addEventListener('click', () => {
  const side = button.dataset.side;
  const base = side === 'back' ? 180 : 0;
  turnPack(side === 'auto' ? angle : base + Math.round((angle - base) / 360) * 360, side);
}));
