import { getEvents, getRegistrations, addEvent, updateEvent, deleteEvent } from './storage.js';
import { formatDate, formatTime, generateUUID, showToast, sanitizeHTML } from './utils.js';

// Local State
let deleteTargetId = null;
let adminSearchQuery = '';

// DOM Elements
const themeToggle = document.getElementById('theme-toggle');
const tableBody = document.getElementById('admin-table-body');
const tableSearchInput = document.getElementById('table-search-input');
const addEventBtn = document.getElementById('add-event-btn');

// Modals
const eventModal = document.getElementById('event-modal');
const modalCloseBtn = document.getElementById('modal-close-btn');
const modalCancelBtn = document.getElementById('modal-cancel-btn');
const modalSubmitBtn = document.getElementById('modal-submit-btn');
const eventForm = document.getElementById('event-form');
const modalTitle = document.getElementById('modal-title');

// Form Inputs
const editEventId = document.getElementById('edit-event-id');
const eventTitleInput = document.getElementById('event-title-input');
const eventCategorySelect = document.getElementById('event-category-select');
const eventMaxAttendees = document.getElementById('event-max-attendees');
const eventDateInput = document.getElementById('event-date-input');
const eventTimeInput = document.getElementById('event-time-input');
const eventVenueInput = document.getElementById('event-venue-input');
const eventImageInput = document.getElementById('event-image-input');
const eventDescInput = document.getElementById('event-desc-input');

// Error fields
const titleError = document.getElementById('event-title-error');
const dateError = document.getElementById('event-date-error');
const timeError = document.getElementById('event-time-error');
const venueError = document.getElementById('event-venue-error');
const maxAttendeesError = document.getElementById('event-max-attendees-error');

// Delete Modal
const confirmModal = document.getElementById('confirm-modal');
const confirmCancelBtn = document.getElementById('confirm-cancel-btn');
const confirmDeleteBtn = document.getElementById('confirm-delete-btn');

// Category Defaults Fallback Banners
const CATEGORY_DEFAULT_IMAGES = {
  Technology: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&auto=format&fit=crop&q=80",
  Workshop: "https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=800&auto=format&fit=crop&q=80",
  Music: "https://images.unsplash.com/photo-1511192336575-5a79af67a629?w=800&auto=format&fit=crop&q=80",
  Business: "https://images.unsplash.com/photo-1475721027785-f74eccf877e2?w=800&auto=format&fit=crop&q=80",
  Sports: "https://images.unsplash.com/photo-1502224562085-639556652f33?w=800&auto=format&fit=crop&q=80",
  Seminar: "https://images.unsplash.com/photo-1457369804613-52c61a468e7d?w=800&auto=format&fit=crop&q=80",
  Art: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=800&auto=format&fit=crop&q=80",
  Education: "https://images.unsplash.com/photo-1455390582262-044cdead277a?w=800&auto=format&fit=crop&q=80"
};

document.addEventListener('DOMContentLoaded', () => {
  // Theme Handler
  initTheme();

  // Load Dashboard Numbers & Data
  updateDashboard();

  // Event Table Live Search
  if (tableSearchInput) {
    tableSearchInput.addEventListener('input', (e) => {
      adminSearchQuery = e.target.value;
      renderAdminTable();
    });
  }

  // Create Event Button
  if (addEventBtn) {
    addEventBtn.addEventListener('click', () => openCRUDModal(null));
  }

  // Modal Cancel hooks
  if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeCRUDModal);
  if (modalCancelBtn) modalCancelBtn.addEventListener('click', closeCRUDModal);
  if (eventForm) eventForm.addEventListener('submit', handleEventFormSubmit);

  // Form input clear validation hooks
  eventTitleInput.addEventListener('input', () => clearError(eventTitleInput, titleError));
  eventDateInput.addEventListener('change', () => clearError(eventDateInput, dateError));
  eventTimeInput.addEventListener('change', () => clearError(eventTimeInput, timeError));
  eventVenueInput.addEventListener('input', () => clearError(eventVenueInput, venueError));
  eventMaxAttendees.addEventListener('input', () => clearError(eventMaxAttendees, maxAttendeesError));

  // Delete modal buttons
  if (confirmCancelBtn) confirmCancelBtn.addEventListener('click', closeDeleteModal);
  if (confirmDeleteBtn) confirmDeleteBtn.addEventListener('click', handleEventDeletion);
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

/* ==========================================================================
   Dashboard Metrics
   ========================================================================== */
function updateDashboard() {
  const events = getEvents();
  const registrations = getRegistrations();

  // Metrics DOM elements
  const totalEventsEl = document.getElementById('stat-total-events');
  const totalAttendeesEl = document.getElementById('stat-total-attendees');
  const totalRegistrationsEl = document.getElementById('stat-total-registrations');
  const capacityFilledEl = document.getElementById('stat-capacity-filled');

  // Compute stats
  const totalEventsCount = events.length;
  const totalAttendeesCount = events.reduce((sum, e) => sum + Number(e.attendees || 0), 0);
  const totalRegistrationsCount = registrations.length;
  
  const totalCapacitySum = events.reduce((sum, e) => sum + Number(e.maxAttendees || 0), 0);
  const filledCapacityPercent = totalCapacitySum > 0 
    ? Math.min(100, Math.floor((totalAttendeesCount / totalCapacitySum) * 100))
    : 0;

  // Render Stats
  if (totalEventsEl) totalEventsEl.textContent = totalEventsCount;
  if (totalAttendeesEl) totalAttendeesEl.textContent = totalAttendeesCount;
  if (totalRegistrationsEl) totalRegistrationsEl.textContent = totalRegistrationsCount;
  if (capacityFilledEl) capacityFilledEl.textContent = `${filledCapacityPercent}%`;

  // Render Category Distribution progress list
  renderCategoryDistribution(events);

  // Render Event Tables
  renderAdminTable();
}

function renderCategoryDistribution(events) {
  const container = document.getElementById('category-distribution-container');
  if (!container) return;

  container.innerHTML = '';

  const categories = ['Technology', 'Workshop', 'Music', 'Business', 'Sports', 'Seminar', 'Education', 'Art'];
  const totalEvents = events.length;

  categories.forEach(cat => {
    const catEvents = events.filter(e => e.category === cat);
    const catCount = catEvents.length;
    const catPercent = totalEvents > 0 ? Math.floor((catCount / totalEvents) * 100) : 0;

    const catItem = document.createElement('div');
    catItem.className = 'category-stat-item';
    catItem.innerHTML = `
      <div class="cat-info-row">
        <span class="cat-name">${cat}</span>
        <span class="cat-count">${catCount} (${catPercent}%)</span>
      </div>
      <div class="cat-progress-bar">
        <div class="cat-progress-fill" style="width: ${catPercent}%;"></div>
      </div>
    `;
    container.appendChild(catItem);
  });
}

/* ==========================================================================
   CRUD Events Table Rendering
   ========================================================================== */
function renderAdminTable() {
  if (!tableBody) return;
  tableBody.innerHTML = '';

  const events = getEvents();
  
  // Apply table search input filter
  const filteredEvents = events.filter(e => {
    const query = adminSearchQuery.toLowerCase().trim();
    if (!query) return true;
    return (
      e.title.toLowerCase().includes(query) ||
      e.venue.toLowerCase().includes(query) ||
      e.category.toLowerCase().includes(query)
    );
  });

  if (filteredEvents.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align: center; color: var(--text-muted); padding: 40px;">
          <i class="far fa-calendar-times" style="font-size: 2rem; margin-bottom: 12px; display: block;"></i>
          No events found matching your search.
        </td>
      </tr>
    `;
    return;
  }

  filteredEvents.forEach(evt => {
    const ratioPercent = Math.min(100, Math.floor((evt.attendees / evt.maxAttendees) * 100));
    
    let labelClass = 'text-primary';
    if (ratioPercent >= 100) labelClass = 'color: var(--danger); font-weight: 700;';
    else if (ratioPercent >= 80) labelClass = 'color: var(--warning); font-weight: 600;';

    const row = document.createElement('tr');
    row.innerHTML = `
      <td>
        <div class="event-info-cell">
          <div class="event-thumbnail" style="background-image: url('${evt.image}');"></div>
          <div class="event-details-text">
            <h5>${sanitizeHTML(evt.title)}</h5>
            <p>ID: ${evt.id}</p>
          </div>
        </div>
      </td>
      <td>
        <span class="summary-tag">${evt.category}</span>
      </td>
      <td>
        <strong>${formatDate(evt.date)}</strong>
        <p style="font-size: 0.75rem; color: var(--text-muted); margin: 0;">at ${formatTime(evt.time)}</p>
      </td>
      <td>
        <div style="max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${sanitizeHTML(evt.venue)}">
          ${sanitizeHTML(evt.venue)}
        </div>
      </td>
      <td>
        <span style="${labelClass}">${evt.attendees}/${evt.maxAttendees}</span>
        <div class="capacity-progress" style="height: 4px; width: 80px; margin-top: 4px;">
          <div class="capacity-fill ${ratioPercent >= 100 ? 'danger' : ratioPercent >= 80 ? 'warning' : 'success'}" style="width: ${ratioPercent}%;"></div>
        </div>
      </td>
      <td>
        <div class="table-actions">
          <button class="btn-icon edit" data-id="${evt.id}" title="Edit event"><i class="fas fa-edit"></i></button>
          <button class="btn-icon delete" data-id="${evt.id}" title="Delete event"><i class="fas fa-trash-alt"></i></button>
        </div>
      </td>
    `;

    // Edit button click hook
    row.querySelector('.btn-icon.edit').addEventListener('click', (e) => {
      const id = e.currentTarget.getAttribute('data-id');
      openCRUDModal(id);
    });

    // Delete button click hook
    row.querySelector('.btn-icon.delete').addEventListener('click', (e) => {
      const id = e.currentTarget.getAttribute('data-id');
      openDeleteModal(id);
    });

    tableBody.appendChild(row);
  });
}

/* ==========================================================================
   Delete Modals Actions
   ========================================================================== */
function openDeleteModal(id) {
  deleteTargetId = id;
  if (confirmModal) confirmModal.classList.add('active');
}

function closeDeleteModal() {
  deleteTargetId = null;
  if (confirmModal) confirmModal.classList.remove('active');
}

function handleEventDeletion() {
  if (!deleteTargetId) return;

  deleteEvent(deleteTargetId);
  closeDeleteModal();
  updateDashboard();
  showToast('Event and all matching registration logs wiped!', 'success');
}

/* ==========================================================================
   Create & Edit Event Form Modals Actions
   ========================================================================== */
function openCRUDModal(id = null) {
  // Clear any existing errors
  clearErrors();

  if (id) {
    // EDIT MODE
    const events = getEvents();
    const event = events.find(e => e.id === id);
    if (!event) return;

    modalTitle.textContent = 'Edit Event Details';
    editEventId.value = event.id;
    eventTitleInput.value = event.title;
    eventCategorySelect.value = event.category;
    eventMaxAttendees.value = event.maxAttendees;
    eventDateInput.value = event.date;
    eventTimeInput.value = event.time;
    eventVenueInput.value = event.venue;
    eventImageInput.value = event.image.startsWith('https://') ? event.image : '';
    eventDescInput.value = event.description;

    // Set attendees count temporarily as readonly or invisible
    // attendees are updated through registration.js form confirmations only
  } else {
    // CREATE MODE
    modalTitle.textContent = 'Create New Event';
    editEventId.value = '';
    eventForm.reset();
    
    // Autofill with tomorrow's date by default
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    eventDateInput.value = tomorrow.toISOString().split('T')[0];
    eventTimeInput.value = '10:00';
    eventCategorySelect.value = 'Technology';
  }

  if (eventModal) eventModal.classList.add('active');
}

function closeCRUDModal() {
  if (eventModal) eventModal.classList.remove('active');
}

function handleEventFormSubmit(e) {
  e.preventDefault();

  const titleVal = eventTitleInput.value.trim();
  const catVal = eventCategorySelect.value;
  const maxAttVal = parseInt(eventMaxAttendees.value, 10);
  const dateVal = eventDateInput.value;
  const timeVal = eventTimeInput.value;
  const venueVal = eventVenueInput.value.trim();
  let imgVal = eventImageInput.value.trim();
  const descVal = eventDescInput.value.trim();

  let hasError = false;

  // Validate fields
  if (!titleVal) {
    showError(eventTitleInput, titleError, 'Title is required.');
    hasError = true;
  }
  if (!dateVal) {
    showError(eventDateInput, dateError, 'Date is required.');
    hasError = true;
  }
  if (!timeVal) {
    showError(eventTimeInput, timeError, 'Time is required.');
    hasError = true;
  }
  if (!venueVal) {
    showError(eventVenueInput, venueError, 'Venue is required.');
    hasError = true;
  }
  if (isNaN(maxAttVal) || maxAttVal <= 0) {
    showError(eventMaxAttendees, maxAttendeesError, 'Max Attendees must be a positive number.');
    hasError = true;
  }

  if (hasError) {
    showToast('Please correct form errors', 'error');
    return;
  }

  // Fallback default Unsplash banners depending on category chosen if empty url field
  if (!imgVal || !imgVal.startsWith('http')) {
    imgVal = CATEGORY_DEFAULT_IMAGES[catVal] || CATEGORY_DEFAULT_IMAGES.Technology;
  }

  const isEdit = !!editEventId.value;

  if (isEdit) {
    // UPDATE EVENT
    const existingEvent = getEvents().find(e => e.id === editEventId.value);
    if (!existingEvent) return;

    // Prevent reducing max capacity below current attendee counts
    if (maxAttVal < existingEvent.attendees) {
      showError(eventMaxAttendees, maxAttendeesError, `Cannot reduce capacity below currently registered attendee count (${existingEvent.attendees}).`);
      showToast('Form validation failed', 'error');
      return;
    }

    const updated = {
      ...existingEvent,
      title: titleVal,
      category: catVal,
      maxAttendees: maxAttVal,
      date: dateVal,
      time: timeVal,
      venue: venueVal,
      image: imgVal,
      description: descVal
    };

    updateEvent(updated);
    showToast('Event updated successfully!', 'success');
  } else {
    // CREATE EVENT
    const newEvt = {
      id: generateUUID('evt'),
      title: titleVal,
      category: catVal,
      maxAttendees: maxAttVal,
      date: dateVal,
      time: timeVal,
      venue: venueVal,
      image: imgVal,
      description: descVal,
      attendees: 0 // starting with 0 registrations
    };

    addEvent(newEvt);
    showToast('Event created successfully!', 'success');
  }

  closeCRUDModal();
  updateDashboard();
}

function showError(inputEl, errorEl, msg) {
  if (inputEl && errorEl) {
    inputEl.style.borderColor = 'var(--danger)';
    errorEl.textContent = msg;
  }
}

function clearError(inputEl, errorEl) {
  if (inputEl && errorEl) {
    inputEl.style.borderColor = 'var(--border-color)';
    errorEl.textContent = '';
  }
}

function clearErrors() {
  clearError(eventTitleInput, titleError);
  clearError(eventDateInput, dateError);
  clearError(eventTimeInput, timeError);
  clearError(eventVenueInput, venueError);
  clearError(eventMaxAttendees, maxAttendeesError);
}
