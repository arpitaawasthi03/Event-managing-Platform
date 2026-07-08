import { getEventById, addRegistration } from './storage.js';
import { formatDate, formatTime, generateUUID, showToast, sanitizeHTML } from './utils.js';

// DOM Elements
const invalidEventView = document.getElementById('invalid-event-view');
const registrationFormView = document.getElementById('registration-form-view');
const hamburgerBtn = document.getElementById('hamburger-btn');
const navMenu = document.getElementById('nav-menu');
const themeToggle = document.getElementById('theme-toggle');

// Form Elements
const registrationForm = document.getElementById('registration-form');
const eventIdInput = document.getElementById('event-id-input');
const fullNameInput = document.getElementById('full-name-input');
const emailInput = document.getElementById('email-input');
const phoneInput = document.getElementById('phone-input');
const submitBtn = document.getElementById('submit-btn');

// Error fields
const fullNameError = document.getElementById('full-name-error');
const emailError = document.getElementById('email-error');
const phoneError = document.getElementById('phone-error');

// Selected Event state
let selectedEvent = null;

document.addEventListener('DOMContentLoaded', () => {
  // 1. Navigation Hamburger
  if (hamburgerBtn && navMenu) {
    hamburgerBtn.addEventListener('click', () => {
      hamburgerBtn.classList.toggle('active');
      navMenu.classList.toggle('active');
    });
  }

  // 2. Dark/Light Theme
  initTheme();

  // 3. Setup and Load Event Form
  setupRegistrationForm();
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

function setupRegistrationForm() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');

  if (!id) {
    showInvalidState();
    return;
  }

  selectedEvent = getEventById(id);

  if (!selectedEvent) {
    showInvalidState();
    return;
  }

  // Check if sold out immediately
  if (selectedEvent.attendees >= selectedEvent.maxAttendees) {
    showToast('This event is fully booked!', 'error');
    setTimeout(() => {
      window.location.href = `event.html?id=${selectedEvent.id}`;
    }, 2000);
    return;
  }

  showFormState();
  renderEventSummary();

  // Attach submit handler
  registrationForm.addEventListener('submit', handleFormSubmit);

  // Real-time inline field clearing
  fullNameInput.addEventListener('input', () => clearError(fullNameInput, fullNameError));
  emailInput.addEventListener('input', () => clearError(emailInput, emailError));
  phoneInput.addEventListener('input', () => clearError(phoneInput, phoneError));
}

function showInvalidState() {
  if (invalidEventView) invalidEventView.style.display = 'block';
  if (registrationFormView) registrationFormView.style.display = 'none';
}

function showFormState() {
  if (invalidEventView) invalidEventView.style.display = 'none';
  if (registrationFormView) registrationFormView.style.display = 'grid';
}

function renderEventSummary() {
  const summaryBanner = document.getElementById('summary-banner');
  const summaryCategory = document.getElementById('summary-category');
  const summaryTitle = document.getElementById('summary-title');
  const summaryDateTime = document.getElementById('summary-date-time');
  const summaryVenue = document.getElementById('summary-venue');
  const summarySeats = document.getElementById('summary-seats');

  if (summaryBanner) summaryBanner.style.backgroundImage = `url('${selectedEvent.image}')`;
  if (summaryCategory) summaryCategory.textContent = selectedEvent.category;
  if (summaryTitle) summaryTitle.textContent = selectedEvent.title;
  if (summaryDateTime) {
    summaryDateTime.textContent = `${formatDate(selectedEvent.date)} at ${formatTime(selectedEvent.time)}`;
  }
  if (summaryVenue) summaryVenue.textContent = selectedEvent.venue;
  
  const remaining = selectedEvent.maxAttendees - selectedEvent.attendees;
  if (summarySeats) {
    summarySeats.textContent = `${remaining} spots remaining (Capacity: ${selectedEvent.maxAttendees})`;
  }

  // Set hidden input value
  if (eventIdInput) eventIdInput.value = selectedEvent.id;
}

function handleFormSubmit(e) {
  e.preventDefault();

  const nameVal = fullNameInput.value.trim();
  const emailVal = emailInput.value.trim();
  const phoneVal = phoneInput.value.trim();

  let hasError = false;

  // 1. Full Name Validation
  if (!nameVal) {
    showError(fullNameInput, fullNameError, 'Full Name is required.');
    hasError = true;
  } else if (nameVal.length < 3) {
    showError(fullNameInput, fullNameError, 'Name must be at least 3 characters.');
    hasError = true;
  }

  // 2. Email Validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailVal) {
    showError(emailInput, emailError, 'Email address is required.');
    hasError = true;
  } else if (!emailRegex.test(emailVal)) {
    showError(emailInput, emailError, 'Please enter a valid email address.');
    hasError = true;
  }

  // 3. Phone Number Validation
  // Allow numbers, spaces, plus, hyphens, and parenthesis. Min 10 digits
  const phoneDigits = phoneVal.replace(/\D/g, '');
  if (!phoneVal) {
    showError(phoneInput, phoneError, 'Phone number is required.');
    hasError = true;
  } else if (phoneDigits.length < 10) {
    showError(phoneInput, phoneError, 'Phone number must contain at least 10 digits.');
    hasError = true;
  }

  // Abort if client-side validation errors
  if (hasError) {
    showToast('Please correct validation errors', 'error');
    return;
  }

  // 4. Double check capacity state
  // (Reload from localStorage to handle race conditions since we are in tabbed environment)
  const currentEventState = getEventById(selectedEvent.id);
  if (currentEventState.attendees >= currentEventState.maxAttendees) {
    showToast('Sorry! Event seats are sold out.', 'error');
    return;
  }

  // 5. Success Flow
  const registrationRecord = {
    id: generateUUID('reg'),
    eventId: selectedEvent.id,
    fullName: nameVal,
    email: emailVal,
    phone: phoneVal,
    registeredAt: new Date().toISOString()
  };

  // Add registration log and increment count
  addRegistration(registrationRecord);

  // Success Notification
  showToast('Registration Confirmed! Ticket secured.', 'success');

  // Disable Inputs and button loader UI
  fullNameInput.disabled = true;
  emailInput.disabled = true;
  phoneInput.disabled = true;
  submitBtn.disabled = true;
  submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing Ticket...';

  // Redirect back
  setTimeout(() => {
    window.location.href = `event.html?id=${selectedEvent.id}`;
  }, 2200);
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
