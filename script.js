// Golden Events — Navigation, Search, Gallery Lightbox/Reel Modal & WhatsApp Booking

document.addEventListener('DOMContentLoaded', () => {
  initMobileNav();
  initSiteSearch();
  initGalleryFilters();
  initGalleryModal();
  initInquiryForm();
});

function initMobileNav() {
  const menuBtn = document.querySelector('.mobile-menu-btn');
  const navLinks = document.querySelector('.nav-links');
  if (!menuBtn || !navLinks) return;

  menuBtn.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(isOpen));
  });
}

const SITE_SEARCH_INDEX = [
  { title: 'Home — Welcome to Golden Events', meta: 'Page • Vision, Mission & Founder Message', url: 'index.html' },
  { title: 'Services — Balloon & Theme Décor', meta: 'Services • Arches, Marquee Letters, Cold Pyro', url: 'services.html#services-offered' },
  { title: 'Services — Fresh Flower & Traditional Décor', meta: 'Services • Haldi, Stage Dais, 11-Plate Set (₹20,000)', url: 'services.html#packages' },
  { title: 'Services — Carved Wooden Cradle Rental', meta: 'Services • Traditional Swing & Props Available for Rent', url: 'services.html#packages' },
  { title: 'Services — Bridal Makeup & Makeup Artist', meta: 'Services • #bridalmakeup #makeupartist', url: 'services.html#services-offered' },
  { title: 'Services — Event Photography', meta: 'Services • Candid & Celebration Coverage', url: 'services.html#services-offered' },
  { title: 'Gallery — Instagram Reels Videos', meta: 'Gallery • Watch Reels & Event Highlights', url: 'gallery.html#reels-section' },
  { title: 'Gallery — Birthdays & Milestone Décor', meta: 'Gallery • 25th Birthday, Safari, Spider-Man, Marquee', url: 'gallery.html#birthdays-section' },
  { title: 'Gallery — Wedding, Haldi & Traditional Décor', meta: 'Gallery • Peacock Stage, Haldi, 11-Plate Set, Cradle', url: 'gallery.html#traditional-section' },
  { title: 'Gallery — Corporate & Office Celebrations', meta: 'Gallery • Executive & MD Celebrations', url: 'gallery.html#corporate-section' },
  { title: 'Testimonials — Review Us on Google', meta: 'Testimonials • Google Maps Reviews & Instagram Showcase', url: 'testimonials.html' },
  { title: 'Connect Us — Phone, WhatsApp, Maps & Instagram', meta: 'Contact • +91 99800 19718 • @golden._.events', url: 'connect-us.html' }
];

function initSiteSearch() {
  const toggleBtn = document.querySelector('.search-toggle-btn');
  const drawer = document.querySelector('.search-drawer');
  const closeBtn = document.querySelector('.search-close-btn');
  const input = document.querySelector('.search-input');
  const resultsBox = document.querySelector('.search-results');
  if (!toggleBtn || !drawer || !input || !resultsBox) return;

  const renderResults = (query) => {
    const q = query.trim().toLowerCase();
    if (!q) {
      resultsBox.innerHTML = '';
      return;
    }
    const matches = SITE_SEARCH_INDEX.filter(
      (item) => item.title.toLowerCase().includes(q) || item.meta.toLowerCase().includes(q)
    );
    if (matches.length === 0) {
      resultsBox.innerHTML = '<div class="search-result-item">No matching pages or services found. Try "wedding", "balloon", "reels", or "contact".</div>';
      return;
    }
    resultsBox.innerHTML = matches
      .map(
        (m) => `
          <a class="search-result-item" href="${m.url}">
            <strong>${escapeHtml(m.title)}</strong>
            <span class="search-result-meta">${escapeHtml(m.meta)}</span>
          </a>
        `
      )
      .join('');
  };

  toggleBtn.addEventListener('click', () => {
    const open = drawer.classList.toggle('open');
    if (open) {
      input.focus();
      renderResults(input.value);
    }
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      drawer.classList.remove('open');
    });
  }

  input.addEventListener('input', (e) => renderResults(e.target.value));
}

function initGalleryFilters() {
  const filterBtns = document.querySelectorAll('.filter-btn');
  const sections = document.querySelectorAll('.gallery-section-block');
  if (!filterBtns.length || !sections.length) return;

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const filter = btn.dataset.filter;

      sections.forEach((sec) => {
        const type = sec.dataset.sectionType;
        if (filter === 'all' || filter === type) {
          sec.style.display = '';
        } else {
          sec.style.display = 'none';
        }
      });
    });
  });
}

function initGalleryModal() {
  const overlay = document.getElementById('gallery-modal');
  if (!overlay) return;

  const cards = Array.from(document.querySelectorAll('.gallery-card'));
  const titleEl = overlay.querySelector('.modal-title');
  const bodyEl = overlay.querySelector('.modal-body');
  const closeBtn = overlay.querySelector('.modal-close');
  let activeIndex = 0;

  const closeModal = () => {
    overlay.classList.remove('open');
    bodyEl.innerHTML = '';
  };

  const openCard = (idx) => {
    activeIndex = (idx + cards.length) % cards.length;
    const card = cards[activeIndex];
    const title = card.dataset.title || 'Golden Events Showcase';
    const caption = card.dataset.caption || '';
    const imgSrc = card.dataset.img || '';
    const igUrl = card.dataset.igUrl || 'https://www.instagram.com/golden._.events/';
    const isReel = card.dataset.kind === 'reel';
    const reelId = card.dataset.reelId || '';

    titleEl.textContent = title;

    const embedBtnHtml = isReel && reelId
      ? `<button type="button" class="modal-btn" id="load-reel-embed-btn">Play Reel Embed</button>`
      : '';

    bodyEl.innerHTML = `
      <div id="modal-media-stage">
        <img class="modal-media-img" src="${escapeHtml(imgSrc)}" alt="${escapeHtml(title)}" />
      </div>
      <p class="modal-caption">${escapeHtml(caption)}</p>
      <div class="modal-actions">
        ${embedBtnHtml}
        <a class="modal-btn" href="${escapeHtml(igUrl)}" target="_blank" rel="noopener noreferrer">
          ${isReel ? 'Watch Reel on Instagram' : 'View Post on Instagram'}
        </a>
        <button type="button" class="modal-btn secondary" id="modal-prev-btn">Previous</button>
        <button type="button" class="modal-btn secondary" id="modal-next-btn">Next</button>
      </div>
    `;

    const embedBtn = bodyEl.querySelector('#load-reel-embed-btn');
    if (embedBtn && reelId) {
      embedBtn.addEventListener('click', () => {
        const stage = bodyEl.querySelector('#modal-media-stage');
        stage.innerHTML = `
          <iframe
            class="modal-embed-frame"
            src="https://www.instagram.com/reel/${encodeURIComponent(reelId)}/embed/"
            allowtransparency="true"
            allowfullscreen
            frameborder="0"
            scrolling="no"
            title="${escapeHtml(title)}"
          ></iframe>
        `;
        embedBtn.remove();
      });
    }

    bodyEl.querySelector('#modal-prev-btn').addEventListener('click', () => openCard(activeIndex - 1));
    bodyEl.querySelector('#modal-next-btn').addEventListener('click', () => openCard(activeIndex + 1));

    overlay.classList.add('open');
  };

  cards.forEach((card, index) => {
    card.addEventListener('click', () => openCard(index));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openCard(index);
      }
    });
  });

  closeBtn.addEventListener('click', closeModal);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (!overlay.classList.contains('open')) return;
    if (e.key === 'Escape') closeModal();
    if (e.key === 'ArrowLeft') openCard(activeIndex - 1);
    if (e.key === 'ArrowRight') openCard(activeIndex + 1);
  });
}

function initInquiryForm() {
  const form = document.getElementById('whatsapp-inquiry-form');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = form.querySelector('#inq-name').value.trim();
    const phone = form.querySelector('#inq-phone').value.trim();
    const eventType = form.querySelector('#inq-service').value;
    const eventDate = form.querySelector('#inq-date').value;
    const venue = form.querySelector('#inq-venue').value.trim();
    const notes = form.querySelector('#inq-notes').value.trim();

    const lines = [
      'Hello Golden Events!',
      name ? `Name: ${name}` : '',
      phone ? `Phone: ${phone}` : '',
      eventType ? `Service / Event: ${eventType}` : '',
      eventDate ? `Event Date: ${eventDate}` : '',
      venue ? `Location / Venue: ${venue}` : '',
      notes ? `Details: ${notes}` : ''
    ].filter(Boolean);

    const url = `https://wa.me/919980019718?text=${encodeURIComponent(lines.join('\n'))}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
