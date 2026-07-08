import { getEventById, getEvents, isFavorite, toggleFavorite, addToRecentlyViewed } from './storage.js';
import { formatDate, formatTime, showToast, sanitizeHTML } from './utils.js';

// Page state
let currentEvent = null;
let countdownInterval = null;

// DOM Elements
const errorView = document.getElementById('error-view');
const detailsView = document.getElementById('details-view');
const hamburgerBtn = document.getElementById('hamburger-btn');
const navMenu = document.getElementById('nav-menu');
const themeToggle = document.getElementById('theme-toggle');

document.addEventListener('DOMContentLoaded', () => {
  // 1. Navbar Hamburger
  if (hamburgerBtn && navMenu) {
    hamburgerBtn.addEventListener('click', () => {
      hamburgerBtn.classList.toggle('active');
      navMenu.classList.toggle('active');
    });
  }

  // 2. Dark/Light Theme
  initTheme();

  // 3. Load Event Details
  loadDetails();
});

function initTheme() {
  const currentTheme = localStorage.getItem('ep_theme') || 'light';
  if (currentTheme === 'dark') {
    document.body.classList.add('dark-theme');
    updateThemeToggleIcon('dark');
  } else {
    document.body.classList.remove('dark-theme');
    updateThemeToggleIcon('light');
  }

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const isDark = document.body.classList.contains('dark-theme');
      if (isDark) {
        document.body.classList.remove('dark-theme');
        localStorage.setItem('ep_theme', 'light');
        updateThemeToggleIcon('light');
      } else {
        document.body.classList.add('dark-theme');
        localStorage.setItem('ep_theme', 'dark');
        updateThemeToggleIcon('dark');
      }
    });
  }
}

function updateThemeToggleIcon(theme) {
  if (!themeToggle) return;
  const icon = themeToggle.querySelector('i');
  icon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
}

function loadDetails() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');

  if (!id) {
    showError();
    return;
  }

  currentEvent = getEventById(id);

  if (!currentEvent) {
    showError();
    return;
  }

  // Record this visit in recently viewed list
  addToRecentlyViewed(id);

  // Render Details UI
  showDetails();
  renderEventDetails();
  renderRelatedEvents();
}

function showError() {
  if (errorView) errorView.style.display = 'block';
  if (detailsView) detailsView.style.display = 'none';
}

function showDetails() {
  if (errorView) errorView.style.display = 'none';
  if (detailsView) detailsView.style.display = 'block';
}

function renderEventDetails() {
  // Elements
  const heroBanner = document.getElementById('details-hero-banner');
  const catBadge = document.getElementById('details-category');
  const statusBadge = document.getElementById('details-status-badge');
  const title = document.getElementById('details-title');
  const quickDate = document.getElementById('details-quick-date');
  const quickVenue = document.getElementById('details-quick-venue');
  const desc = document.getElementById('details-description');
  const dateTime = document.getElementById('details-date-time');
  const venue = document.getElementById('details-venue');
  const seatsRemaining = document.getElementById('details-seats-remaining');
  const attendeeRatio = document.getElementById('details-attendee-ratio');
  const capacityBar = document.getElementById('details-capacity-bar');
  const registerBtn = document.getElementById('register-btn');
  const favoriteBtn = document.getElementById('favorite-btn');

  // Populate data
  if (heroBanner) heroBanner.style.backgroundImage = `url('${currentEvent.image}')`;
  if (catBadge) catBadge.textContent = currentEvent.category;
  
  const isSoldOut = currentEvent.attendees >= currentEvent.maxAttendees;
  if (statusBadge) {
    if (isSoldOut) {
      statusBadge.textContent = 'Sold Out';
      statusBadge.className = 'status-badge sold-out';
    } else {
      statusBadge.textContent = 'Upcoming';
      statusBadge.className = 'status-badge';
    }
  }

  if (title) title.textContent = currentEvent.title;
  if (quickDate) quickDate.textContent = formatDate(currentEvent.date);
  if (quickVenue) quickVenue.textContent = currentEvent.venue.split(',')[0]; // short venue name
  if (desc) desc.textContent = currentEvent.description;
  if (dateTime) dateTime.textContent = `${formatDate(currentEvent.date)} at ${formatTime(currentEvent.time)}`;
  if (venue) venue.textContent = currentEvent.venue;

  // Capacity calculations
  const remaining = Math.max(0, currentEvent.maxAttendees - currentEvent.attendees);
  const percent = Math.min(100, Math.floor((currentEvent.attendees / currentEvent.maxAttendees) * 100));

  if (seatsRemaining) seatsRemaining.textContent = isSoldOut ? 'No seats left' : `${remaining} seats remaining`;
  if (attendeeRatio) attendeeRatio.textContent = `${currentEvent.attendees}/${currentEvent.maxAttendees} filled`;
  if (capacityBar) capacityBar.style.width = `${percent}%`;

  // Ticket buttons
  if (registerBtn) {
    if (isSoldOut) {
      registerBtn.textContent = 'Sold Out';
      registerBtn.className = 'btn btn-secondary btn-full';
      registerBtn.disabled = true;
      registerBtn.style.cursor = 'not-allowed';
    } else {
      registerBtn.textContent = 'Register for Event';
      registerBtn.className = 'btn btn-primary btn-full';
      registerBtn.disabled = false;
      registerBtn.style.cursor = 'pointer';
      registerBtn.addEventListener('click', () => {
        window.location.href = `register.html?id=${currentEvent.id}`;
      });
    }
  }

  // Favorite button state
  updateFavoriteBtnState(favoriteBtn, isFavorite(currentEvent.id));
  
  if (favoriteBtn) {
    favoriteBtn.addEventListener('click', () => {
      const active = toggleFavorite(currentEvent.id);
      updateFavoriteBtnState(favoriteBtn, active);
      if (active) {
        showToast('Saved to your favorites!', 'success');
      } else {
        showToast('Removed from favorites', 'info');
      }
    });
  }

  // Countdown timer
  initCountdownTimer(currentEvent.date, currentEvent.time);

  // Social sharing Setup
  setupSharing();
}

function updateFavoriteBtnState(btn, isActive) {
  if (!btn) return;
  const icon = btn.querySelector('i');
  if (isActive) {
    btn.innerHTML = '<i class="fas fa-heart"></i> Saved to favorites';
    btn.className = 'btn btn-outline btn-full active';
    btn.style.color = 'var(--secondary)';
  } else {
    btn.innerHTML = '<i class="far fa-heart"></i> Save to favorites';
    btn.className = 'btn btn-outline btn-full';
    btn.style.color = 'var(--text-primary)';
  }
}

function initCountdownTimer(dateStr, timeStr) {
  if (countdownInterval) {
    clearInterval(countdownInterval);
  }

  const targetDate = new Date(`${dateStr}T${timeStr}`).getTime();

  const update = () => {
    const now = new Date().getTime();
    const diff = targetDate - now;

    const daysEl = document.querySelector('#details-countdown #days');
    const hoursEl = document.querySelector('#details-countdown #hours');
    const minsEl = document.querySelector('#details-countdown #minutes');
    const secsEl = document.querySelector('#details-countdown #seconds');

    if (!daysEl || !hoursEl || !minsEl || !secsEl) return;

    if (diff < 0) {
      daysEl.textContent = '00';
      hoursEl.textContent = '00';
      minsEl.textContent = '00';
      secsEl.textContent = '00';
      clearInterval(countdownInterval);
      return;
    }

    const d = Math.floor(diff / (1000 * 60 * 60 * 24));
    const h = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const s = Math.floor((diff % (1000 * 60)) / 1000);

    daysEl.textContent = String(d).padStart(2, '0');
    hoursEl.textContent = String(h).padStart(2, '0');
    minsEl.textContent = String(m).padStart(2, '0');
    secsEl.textContent = String(s).padStart(2, '0');
  };

  update();
  countdownInterval = setInterval(update, 1000);
}

function setupSharing() {
  const currentUrl = encodeURIComponent(window.location.href);
  const text = encodeURIComponent(`Check out this event: ${currentEvent.title} on GatherWay!`);

  const shareCopy = document.getElementById('share-copy-btn');
  const shareTwitter = document.getElementById('share-twitter');
  const shareFacebook = document.getElementById('share-facebook');
  const shareLinkedin = document.getElementById('share-linkedin');

  if (shareCopy) {
    shareCopy.addEventListener('click', () => {
      navigator.clipboard.writeText(window.location.href).then(() => {
        showToast('Event link copied to clipboard!', 'success');
      }).catch(() => {
        showToast('Failed to copy link', 'error');
      });
    });
  }

  if (shareTwitter) shareTwitter.href = `https://twitter.com/intent/tweet?url=${currentUrl}&text=${text}`;
  if (shareFacebook) shareFacebook.href = `https://www.facebook.com/sharer/sharer.php?u=${currentUrl}`;
  if (shareLinkedin) shareLinkedin.href = `https://www.linkedin.com/sharing/share-offsite/?url=${currentUrl}`;
}

/* ==========================================================================
   Related Events Recommendation
   ========================================================================== */
function renderRelatedEvents() {
  const relatedGrid = document.getElementById('related-events-grid');
  const section = document.querySelector('.related-events-section');
  if (!relatedGrid || !section) return;

  const events = getEvents();

  // Find events in the same category, excluding the current event
  const related = events
    .filter(e => e.category === currentEvent.category && e.id !== currentEvent.id)
    .slice(0, 3); // limit to 3 related events

  if (related.length === 0) {
    section.style.display = 'none'; // hide related section if empty
    return;
  }

  section.style.display = 'block';
  relatedGrid.innerHTML = '';

  related.forEach(evt => {
    const isFav = isFavorite(evt.id);
    const capacityPercent = Math.min(100, Math.floor((evt.attendees / evt.maxAttendees) * 100));

    let progressColorClass = 'success';
    if (capacityPercent >= 80) progressColorClass = 'danger';
    else if (capacityPercent >= 50) progressColorClass = 'warning';

    const card = document.createElement('article');
    card.className = 'event-card';
    card.innerHTML = `
      <div class="card-image-wrapper">
        <img class="card-img" src="${evt.image}" alt="${sanitizeHTML(evt.title)}" onerror="this.src='https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=800&auto=format&fit=crop&q=80'">
        <span class="card-category-badge">${evt.category}</span>
      </div>
      <div class="card-content">
        <span class="card-date"><i class="far fa-calendar-alt"></i> ${formatDate(evt.date)} at ${formatTime(evt.time)}</span>
        <h4 class="card-title">${sanitizeHTML(evt.title)}</h4>
        <ul class="card-meta-list">
          <li><i class="fas fa-map-marker-alt"></i> <span>${sanitizeHTML(evt.venue)}</span></li>
        </ul>
        <div class="card-capacity-box">
          <div class="capacity-text-row">
            <span>Capacity</span>
            <span>${evt.attendees}/${evt.maxAttendees} registered</span>
          </div>
          <div class="capacity-progress">
            <div class="capacity-fill ${progressColorClass}" style="width: ${capacityPercent}%;"></div>
          </div>
        </div>
        <div class="card-actions">
          <a href="event.html?id=${evt.id}" class="btn btn-outline btn-full">Details</a>
        </div>
      </div>
    `;

    relatedGrid.appendChild(card);
  });
}
