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
        if (cart.items.length) saveOrder(name); // Attach order if cart has items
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
