// IndexedDB setup
let db;

async function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('LemonRMC', 1);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      db = request.result;
      resolve(db);
    };

    request.onupgradeneeded = (e) => {
      db = e.target.result;

      if (!db.objectStoreNames.contains('contacts')) {
        const contactStore = db.createObjectStore('contacts', { keyPath: 'id', autoIncrement: true });
        contactStore.createIndex('phone', 'phone', { unique: false });
      }

      if (!db.objectStoreNames.contains('orders')) {
        db.createObjectStore('orders', { keyPath: 'id', autoIncrement: true });
      }
    };
  });
}

function getStore(storeName, mode = 'readonly') {
  const tx = db.transaction(storeName, mode);
  return tx.objectStore(storeName);
}

// Cart functionality
const cart = {
  items: [],
  total: 0
};

function updateCart() {
  const cartBar = document.getElementById('cartBar');
  const cartItems = document.getElementById('cartItems');
  const cartTotal = document.getElementById('cartTotal');

  if (cart.items.length > 0) {
    cartBar.style.display = 'block';
    cartItems.textContent = `${cart.items.length} item${cart.items.length > 1 ? 's' : ''}`;
    cartTotal.textContent = `Total: Rs ${cart.total}`;
  } else {
    cartBar.style.display = 'none';
  }
}

// Add to cart buttons
document.querySelectorAll('.addToCart').forEach(btn => {
  btn.addEventListener('click', () => {
    const name = btn.getAttribute('data-name');
    const price = parseInt(btn.getAttribute('data-price'));

    cart.items.push({ name, price });
    cart.total += price;
    updateCart();

    btn.textContent = 'Added!';
    setTimeout(() => {
      btn.textContent = 'Add to Cart';
    }, 1000);
  });
});

// Save order to IndexedDB
async function saveOrder(customerName) {
  await openDB();
  const orderStore = getStore('orders', 'readwrite');
  const order = {
    customerName,
    items: cart.items,
    total: cart.total,
    createdAt: Date.now()
  };
  orderStore.add(order);

  // Clear cart after order
  cart.items = [];
  cart.total = 0;
  updateCart();
}

// Contact form
const form = document.getElementById('contactForm');
const formNote = document.getElementById('formNote');

if (form) {
  form.addEventListener('submit', async e => {
    e.preventDefault();
    await openDB();

    const formData = new FormData(form);
    const name = (formData.get('name') || '').trim();
    const phone = (formData.get('phone') || '').trim();
    const email = (formData.get('email') || '').trim();
    const subject = (formData.get('subject') || '').trim();
    const message = (formData.get('message') || '').trim();

    if (!name || !phone || !message) {
      showFormNote('Please fill Name, Phone & Message.');
      return;
    }

    const contactsStore = getStore('contacts');
    const idx = contactsStore.index('phone');
    const recentWindowMs = 2 * 60 * 1000; // 2 min
    const now = Date.now();

    const phoneQuery = idx.getAll(phone);
    phoneQuery.onsuccess = () => {
      const previous = phoneQuery.result || [];
      const hasRecent = previous.some(c => c.createdAt && now - c.createdAt < recentWindowMs);

      if (hasRecent) {
        showFormNote('You recently contacted us. Please wait a moment.');
        return;
      }

      // Save contact
      const write = getStore('contacts', 'readwrite');
      const contact = { name, phone, email, subject, message, createdAt: now };
      const addReq = write.add(contact);

      addReq.onsuccess = () => {
        showFormNote('Thanks! We will contact you shortly.', true);
        form.reset();
        if (cart.items.length) saveOrder(name);
      };
      addReq.onerror = () => showFormNote('Could not save your message. Try again.');
    };

    phoneQuery.onerror = () => showFormNote('Database check failed. Try again.');
  });
}

function showFormNote(text, success = false) {
  if (!formNote) return;
  formNote.textContent = text;
  formNote.style.color = success ? '#8fff8f' : '#ffeb3b';
  setTimeout(() => { formNote.textContent = ''; }, 4000);
}

// Mobile menu toggle
const menuToggle = document.getElementById('menuToggle');
const mobileNav = document.getElementById('mobileNav');

if (menuToggle && mobileNav) {
  menuToggle.addEventListener('click', () => {
    mobileNav.style.display = mobileNav.style.display === 'flex' ? 'none' : 'flex';
  });

  // Close mobile menu when clicking a link
  mobileNav.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      mobileNav.style.display = 'none';
    });
  });
}

// Back to top button
const backToTop = document.getElementById('backToTop');

window.addEventListener('scroll', () => {
  if (window.scrollY > 300) {
    backToTop.style.display = 'block';
  } else {
    backToTop.style.display = 'none';
  }
});

backToTop.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// Active nav link on scroll
const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('.navLinks .link, .mobileNav .link');

window.addEventListener('scroll', () => {
  let current = '';
  sections.forEach(section => {
    const sectionTop = section.offsetTop;
    const sectionHeight = section.clientHeight;
    if (scrollY >= sectionTop - 100) {
      current = section.getAttribute('id');
    }
  });

  navLinks.forEach(link => {
    link.classList.remove('activeLink');
    if (link.getAttribute('href') === `#${current}`) {
      link.classList.add('activeLink');
    }
  });
});

// Stats counter animation
const statCounts = document.querySelectorAll('.count');
let animated = false;

function animateStats() {
  if (animated) return;

  statCounts.forEach(count => {
    const target = parseInt(count.getAttribute('data-target'));
    const text = count.textContent;
    let current = 0;
    const increment = target / 50;

    const timer = setInterval(() => {
      current += increment;
      if (current >= target) {
        count.textContent = text;
        clearInterval(timer);
      } else {
        count.textContent = Math.floor(current).toLocaleString();
      }
    }, 30);
  });

  animated = true;
}

// Trigger stats animation on scroll
const statsSection = document.getElementById('stats');
if (statsSection) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateStats();
      }
    });
  }, { threshold: 0.5 });

  observer.observe(statsSection);
}

// Current year in footer
const yearSpan = document.getElementById('current-year');
if (yearSpan) {
  yearSpan.textContent = new Date().getFullYear();
}

// Initialize DB on page load
openDB();
