import { getEvents, isFavorite, toggleFavorite, getRecentlyViewed, getFavorites } from './storage.js';
import { filterAndSortEvents } from './filter.js';
import { formatDate, formatTime, showToast, sanitizeHTML } from './utils.js';
import { initChatbot } from './chat.js';

// Application State
const state = {
  searchQuery: '',
  selectedCategory: 'All',
  selectedDate: '',
  sortBy: 'oldest',
  showOnlyFavorites: false,
  visibleLimit: 4, // pagination default
  allFilteredEvents: []
};

// Elements
const hamburgerBtn = document.getElementById('hamburger-btn');
const navMenu = document.getElementById('nav-menu');
const themeToggle = document.getElementById('theme-toggle');
const eventGrid = document.getElementById('event-grid');
const skeletonLoader = document.getElementById('skeleton-loader');
const noEventsView = document.getElementById('no-events-view');
const loadMoreBtn = document.getElementById('load-more-btn');
const paginationWrapper = document.getElementById('pagination-wrapper');

// Filter Inputs
const searchInput = document.getElementById('search-input');
const clearSearchBtn = document.getElementById('clear-search-btn');
const dateInput = document.getElementById('date-input');
const clearDateBtn = document.getElementById('clear-date-btn');
const sortSelect = document.getElementById('sort-select');
const categoryPills = document.querySelectorAll('.category-pill');
const favoritesToggleBtn = document.getElementById('favorites-toggle-btn');
const resetFiltersBtn = document.getElementById('reset-all-filters');
const clearAllEmptyBtn = document.getElementById('clear-all-empty-btn');
const summaryTagsContainer = document.getElementById('summary-tags-container');
const filterSummaryRow = document.getElementById('filter-summary');

// Countdown intervals
let featuredCountdownInterval = null;

document.addEventListener('DOMContentLoaded', () => {
  // 1. Initialize Theme
  initTheme();

  // 2. Navigation Hamburg Menu
  if (hamburgerBtn && navMenu) {
    hamburgerBtn.addEventListener('click', () => {
      hamburgerBtn.classList.toggle('active');
      navMenu.classList.toggle('active');
    });
  }

  // Close nav on menu links click
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      hamburgerBtn.classList.remove('active');
      navMenu.classList.remove('active');
    });
  });

  // 3. Set up Filters and Actions
  initFilters();

  // 4. Initialize Featured Event
  renderFeaturedEvent();

  // 5. Load Initial Events
  updateEventsView(true); // show skeleton loader on load

  // 6. Recently Viewed List
  renderRecentlyViewed();

  // 7. Chatbot Setup
  initChatbot();

  // 8. Footer Category quick-links
  document.querySelectorAll('.footer-category-link').forEach(link => {
    link.addEventListener('click', (e) => {
      const cat = e.currentTarget.getAttribute('data-cat');
      if (cat) {
        // Find corresponding category pill and trigger click
        const pill = document.querySelector(`.category-pill[data-category="${cat}"]`);
        if (pill) pill.click();
      }
    });
  });
});

/* ==========================================================================
   Theme Handler (Dark Mode)
   ========================================================================== */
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
  if (theme === 'dark') {
    icon.className = 'fas fa-sun';
  } else {
    icon.className = 'fas fa-moon';
  }
}

/* ==========================================================================
   Featured Event Banner & Countdown
   ========================================================================== */
function renderFeaturedEvent() {
  const events = getEvents();
  if (events.length === 0) {
    const featuredContainer = document.getElementById('featured-container');
    if (featuredContainer) featuredContainer.style.display = 'none';
    return;
  }

  // Find the event with the highest attendee count (Most Popular Editor's Pick)
  // that is in the future
  const upcomingEvents = events.filter(e => new Date(e.date + 'T' + e.time) > new Date());
  const featured = upcomingEvents.length > 0 
    ? upcomingEvents.reduce((prev, current) => (prev.attendees > current.attendees) ? prev : current)
    : events[0]; // fallback to first event if all are past

  const featuredContainer = document.getElementById('featured-container');
  if (!featuredContainer) return;
  
  featuredContainer.style.display = 'block';

  // Set Details
  const imgElement = document.getElementById('featured-image');
  const catElement = document.getElementById('featured-category');
  const titleElement = document.getElementById('featured-title');
  const descElement = document.getElementById('featured-desc');
  const dateElement = document.getElementById('featured-date');
  const timeElement = document.getElementById('featured-time');
  const venueElement = document.getElementById('featured-venue');
  const detailsBtn = document.getElementById('featured-details-btn');
  const registerBtn = document.getElementById('featured-register-btn');

  if (imgElement) imgElement.style.backgroundImage = `url('${featured.image}')`;
  if (catElement) catElement.textContent = featured.category;
  if (titleElement) titleElement.textContent = featured.title;
  if (descElement) descElement.textContent = featured.description;
  if (dateElement) dateElement.textContent = formatDate(featured.date);
  if (timeElement) timeElement.textContent = formatTime(featured.time);
  if (venueElement) venueElement.textContent = featured.venue;
  
  if (detailsBtn) detailsBtn.href = `event.html?id=${featured.id}`;
  if (registerBtn) {
    if (featured.attendees >= featured.maxAttendees) {
      registerBtn.textContent = 'Sold Out';
      registerBtn.className = 'btn btn-outline';
      registerBtn.href = '#';
      registerBtn.style.pointerEvents = 'none';
    } else {
      registerBtn.textContent = 'Register Now';
      registerBtn.className = 'btn btn-gradient';
      registerBtn.href = `register.html?id=${featured.id}`;
      registerBtn.style.pointerEvents = 'auto';
    }
  }

  // Start Countdown Timer
  initFeaturedCountdown(featured.date, featured.time);
}

function initFeaturedCountdown(dateStr, timeStr) {
  if (featuredCountdownInterval) {
    clearInterval(featuredCountdownInterval);
  }

  const countdownTarget = new Date(`${dateStr}T${timeStr}`).getTime();

  const updateCountdown = () => {
    const now = new Date().getTime();
    const distance = countdownTarget - now;

    const daysEl = document.getElementById('days');
    const hoursEl = document.getElementById('hours');
    const minsEl = document.getElementById('minutes');
    const secsEl = document.getElementById('seconds');

    if (!daysEl || !hoursEl || !minsEl || !secsEl) return;

    if (distance < 0) {
      daysEl.textContent = '00';
      hoursEl.textContent = '00';
      minsEl.textContent = '00';
      secsEl.textContent = '00';
      clearInterval(featuredCountdownInterval);
      return;
    }

    const d = Math.floor(distance / (1000 * 60 * 60 * 24));
    const h = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const m = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
    const s = Math.floor((distance % (1000 * 60)) / 1000);

    daysEl.textContent = String(d).padStart(2, '0');
    hoursEl.textContent = String(h).padStart(2, '0');
    minsEl.textContent = String(m).padStart(2, '0');
    secsEl.textContent = String(s).padStart(2, '0');
  };

  updateCountdown();
  featuredCountdownInterval = setInterval(updateCountdown, 1000);
}

/* ==========================================================================
   Filter Event Listeners & Configuration
   ========================================================================== */
function initFilters() {
  // Search Box input
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      if (state.searchQuery.trim().length > 0) {
        clearSearchBtn.style.display = 'block';
      } else {
        clearSearchBtn.style.display = 'none';
      }
      state.visibleLimit = 4; // reset pagination on search
      updateEventsView(false); // don't show full skeleton delay on letters typed
    });
  }

  if (clearSearchBtn) {
    clearSearchBtn.addEventListener('click', () => {
      searchInput.value = '';
      state.searchQuery = '';
      clearSearchBtn.style.display = 'none';
      state.visibleLimit = 4;
      updateEventsView(true);
    });
  }

  // Date input
  if (dateInput) {
    dateInput.addEventListener('change', (e) => {
      state.selectedDate = e.target.value;
      if (state.selectedDate) {
        clearDateBtn.style.display = 'block';
      } else {
        clearDateBtn.style.display = 'none';
      }
      state.visibleLimit = 4;
      updateEventsView(true);
    });
  }

  if (clearDateBtn) {
    clearDateBtn.addEventListener('click', () => {
      dateInput.value = '';
      state.selectedDate = '';
      clearDateBtn.style.display = 'none';
      state.visibleLimit = 4;
      updateEventsView(true);
    });
  }

  // Sort select
  if (sortSelect) {
    sortSelect.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      state.visibleLimit = 4;
      updateEventsView(true);
    });
  }

  // Category Pills
  categoryPills.forEach(pill => {
    pill.addEventListener('click', (e) => {
      categoryPills.forEach(p => p.classList.remove('active'));
      e.currentTarget.classList.add('active');
      state.selectedCategory = e.currentTarget.getAttribute('data-category');
      state.visibleLimit = 4;
      updateEventsView(true);
    });
  });

  // Favorites Filter Toggle
  if (favoritesToggleBtn) {
    favoritesToggleBtn.addEventListener('click', () => {
      state.showOnlyFavorites = !state.showOnlyFavorites;
      if (state.showOnlyFavorites) {
        favoritesToggleBtn.classList.remove('btn-outline');
        favoritesToggleBtn.classList.add('btn-primary');
        favoritesToggleBtn.innerHTML = '<i class="fas fa-heart"></i> Showing Saved';
      } else {
        favoritesToggleBtn.classList.remove('btn-primary');
        favoritesToggleBtn.classList.add('btn-outline');
        favoritesToggleBtn.innerHTML = '<i class="far fa-heart"></i> Show Saved Events';
      }
      state.visibleLimit = 4;
      updateEventsView(true);
    });
  }

  // Load More Button
  if (loadMoreBtn) {
    loadMoreBtn.addEventListener('click', () => {
      state.visibleLimit += 4;
      renderEventGrid();
    });
  }

  // Clear / Reset All buttons
  if (resetFiltersBtn) {
    resetFiltersBtn.addEventListener('click', resetAllFilters);
  }
  if (clearAllEmptyBtn) {
    clearAllEmptyBtn.addEventListener('click', resetAllFilters);
  }
}

function resetAllFilters() {
  state.searchQuery = '';
  state.selectedCategory = 'All';
  state.selectedDate = '';
  state.sortBy = 'oldest';
  state.showOnlyFavorites = false;
  state.visibleLimit = 4;

  if (searchInput) searchInput.value = '';
  if (clearSearchBtn) clearSearchBtn.style.display = 'none';
  if (dateInput) dateInput.value = '';
  if (clearDateBtn) clearDateBtn.style.display = 'none';
  if (sortSelect) sortSelect.value = 'oldest';
  
  categoryPills.forEach(p => {
    if (p.getAttribute('data-category') === 'All') p.classList.add('active');
    else p.classList.remove('active');
  });

  if (favoritesToggleBtn) {
    favoritesToggleBtn.classList.remove('btn-primary');
    favoritesToggleBtn.classList.add('btn-outline');
    favoritesToggleBtn.innerHTML = '<i class="far fa-heart"></i> Show Saved Events';
  }

  updateEventsView(true);
}

/* ==========================================================================
   Render Logic (Grid Updates & Skeletons)
   ========================================================================== */
function updateEventsView(showSkeleton = false) {
  let events = getEvents();

  // If showing only favorites, filter first
  if (state.showOnlyFavorites) {
    const favoriteIds = getFavorites();
    events = events.filter(e => favoriteIds.includes(e.id));
  }

  // Pipeline Filter and Sort
  state.allFilteredEvents = filterAndSortEvents(events, {
    search: state.searchQuery,
    category: state.selectedCategory,
    date: state.selectedDate,
    sortBy: state.sortBy
  });

  // Render filter summaries tags
  renderFilterSummary();

  if (showSkeleton) {
    // Premium Simulated Loading State
    eventGrid.style.display = 'none';
    noEventsView.style.display = 'none';
    paginationWrapper.style.display = 'none';
    skeletonLoader.style.display = 'grid';

    setTimeout(() => {
      skeletonLoader.style.display = 'none';
      eventGrid.style.display = 'grid';
      renderEventGrid();
    }, 450);
  } else {
    renderEventGrid();
  }
}

function renderFilterSummary() {
  if (!summaryTagsContainer || !filterSummaryRow) return;

  summaryTagsContainer.innerHTML = '';
  let activeCount = 0;

  if (state.searchQuery) {
    createSummaryTag(`Search: "${state.searchQuery}"`, () => {
      searchInput.value = '';
      state.searchQuery = '';
      if (clearSearchBtn) clearSearchBtn.style.display = 'none';
      updateEventsView(true);
    });
    activeCount++;
  }

  if (state.selectedCategory !== 'All') {
    createSummaryTag(`Category: ${state.selectedCategory}`, () => {
      const pill = document.querySelector(`.category-pill[data-category="All"]`);
      if (pill) pill.click();
    });
    activeCount++;
  }

  if (state.selectedDate) {
    createSummaryTag(`Date: ${formatDate(state.selectedDate)}`, () => {
      dateInput.value = '';
      state.selectedDate = '';
      if (clearDateBtn) clearDateBtn.style.display = 'none';
      updateEventsView(true);
    });
    activeCount++;
  }

  if (state.showOnlyFavorites) {
    createSummaryTag('Saved Events Only', () => {
      if (favoritesToggleBtn) favoritesToggleBtn.click();
    });
    activeCount++;
  }

  if (activeCount > 0) {
    filterSummaryRow.style.display = 'flex';
  } else {
    filterSummaryRow.style.display = 'none';
  }
}

function createSummaryTag(text, removeCallback) {
  const tag = document.createElement('div');
  tag.className = 'summary-tag';
  tag.innerHTML = `<span>${sanitizeHTML(text)}</span>`;
  
  const removeIcon = document.createElement('i');
  removeIcon.className = 'fas fa-times';
  removeIcon.addEventListener('click', removeCallback);
  tag.appendChild(removeIcon);

  summaryTagsContainer.appendChild(tag);
}

function renderEventGrid() {
  eventGrid.innerHTML = '';

  const totalFilteredCount = state.allFilteredEvents.length;

  if (totalFilteredCount === 0) {
    noEventsView.style.display = 'flex';
    eventGrid.style.display = 'none';
    paginationWrapper.style.display = 'none';
    return;
  }

  noEventsView.style.display = 'none';
  eventGrid.style.display = 'grid';

  // Limit rendering count for pagination
  const visibleEvents = state.allFilteredEvents.slice(0, state.visibleLimit);

  visibleEvents.forEach(evt => {
    const isFav = isFavorite(evt.id);
    const remainingSeats = Math.max(0, evt.maxAttendees - evt.attendees);
    const capacityPercent = Math.min(100, Math.floor((evt.attendees / evt.maxAttendees) * 100));
    
    // Seat count class colors
    let progressColorClass = 'success';
    if (capacityPercent >= 80) progressColorClass = 'danger';
    else if (capacityPercent >= 50) progressColorClass = 'warning';

    const card = document.createElement('article');
    card.className = 'event-card';
    card.innerHTML = `
      <div class="card-image-wrapper">
        <img class="card-img" src="${evt.image}" alt="${sanitizeHTML(evt.title)}" onerror="this.src='https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=800&auto=format&fit=crop&q=80'">
        <span class="card-category-badge">${evt.category}</span>
        <button class="card-favorite-btn ${isFav ? 'active' : ''}" data-id="${evt.id}" aria-label="Save Event">
          <i class="${isFav ? 'fas' : 'far'} fa-heart"></i>
        </button>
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
          <a href="event.html?id=${evt.id}" class="btn btn-outline">Details</a>
          ${
            evt.attendees >= evt.maxAttendees
              ? `<button class="btn btn-secondary" disabled style="cursor: not-allowed; opacity: 0.6;">Sold Out</button>`
              : `<a href="register.html?id=${evt.id}" class="btn btn-primary">Register</a>`
          }
        </div>
      </div>
    `;

    // Hook up Favorites heart button
    const favBtn = card.querySelector('.card-favorite-btn');
    favBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const id = e.currentTarget.getAttribute('data-id');
      const active = toggleFavorite(id);
      
      const icon = e.currentTarget.querySelector('i');
      if (active) {
        e.currentTarget.classList.add('active');
        icon.className = 'fas fa-heart';
        showToast('Event saved to favorites!', 'success');
      } else {
        e.currentTarget.classList.remove('active');
        icon.className = 'far fa-heart';
        showToast('Removed from favorites', 'info');
      }
    });

    eventGrid.appendChild(card);
  });

  // Handle Load More Button visibility
  if (totalFilteredCount > state.visibleLimit) {
    paginationWrapper.style.display = 'flex';
  } else {
    paginationWrapper.style.display = 'none';
  }
}

/* ==========================================================================
   Recently Viewed Component
   ========================================================================== */
function renderRecentlyViewed() {
  const container = document.getElementById('recently-viewed-container');
  const grid = document.getElementById('recently-viewed-grid');
  if (!container || !grid) return;

  const recentlyViewedIds = getRecentlyViewed();
  const allEvents = getEvents();

  // Map IDs back to full event details
  const viewedEvents = recentlyViewedIds
    .map(id => allEvents.find(e => e.id === id))
    .filter(Boolean); // clear deleted events

  if (viewedEvents.length === 0) {
    container.style.display = 'none';
    return;
  }

  container.style.display = 'block';
  grid.innerHTML = '';

  viewedEvents.forEach(evt => {
    const card = document.createElement('article');
    card.className = 'event-card';
    card.style.height = 'auto';
    card.innerHTML = `
      <div class="card-image-wrapper" style="height: 140px;">
        <img class="card-img" src="${evt.image}" alt="${sanitizeHTML(evt.title)}" onerror="this.src='https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=800&auto=format&fit=crop&q=80'">
        <span class="card-category-badge">${evt.category}</span>
      </div>
      <div class="card-content" style="padding: 16px;">
        <span class="card-date" style="font-size: 0.75rem;"><i class="far fa-calendar-alt"></i> ${formatDate(evt.date)}</span>
        <h4 class="card-title" style="font-size: 1rem; height: auto; -webkit-line-clamp: 1; margin-bottom: 12px;">${sanitizeHTML(evt.title)}</h4>
        <a href="event.html?id=${evt.id}" class="btn btn-outline btn-sm btn-full">View Details</a>
      </div>
    `;
    grid.appendChild(card);
  });
}
