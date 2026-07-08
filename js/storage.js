import { mockEvents } from './data.js';

const KEYS = {
  EVENTS: 'ep_events',
  REGISTRATIONS: 'ep_registrations',
  THEME: 'ep_theme',
  FAVORITES: 'ep_favorites',
  RECENTLY_VIEWED: 'ep_recently_viewed'
};

// Seed initial data if not present
export function initializeStorage() {
  if (!localStorage.getItem(KEYS.EVENTS)) {
    localStorage.setItem(KEYS.EVENTS, JSON.stringify(mockEvents));
  }
  if (!localStorage.getItem(KEYS.REGISTRATIONS)) {
    localStorage.setItem(KEYS.REGISTRATIONS, JSON.stringify([]));
  }
  if (!localStorage.getItem(KEYS.FAVORITES)) {
    localStorage.setItem(KEYS.FAVORITES, JSON.stringify([]));
  }
  if (!localStorage.getItem(KEYS.RECENTLY_VIEWED)) {
    localStorage.setItem(KEYS.RECENTLY_VIEWED, JSON.stringify([]));
  }
  if (!localStorage.getItem(KEYS.THEME)) {
    localStorage.setItem(KEYS.THEME, 'light');
  }
}

// Call immediately upon import to ensure structures exist
initializeStorage();

/* EVENTS CRUD */
export function getEvents() {
  return JSON.parse(localStorage.getItem(KEYS.EVENTS)) || [];
}

export function saveEvents(events) {
  localStorage.setItem(KEYS.EVENTS, JSON.stringify(events));
}

export function getEventById(id) {
  const events = getEvents();
  return events.find(e => e.id === id) || null;
}

export function addEvent(event) {
  const events = getEvents();
  events.push(event);
  saveEvents(events);
  return event;
}

export function updateEvent(updatedEvent) {
  let events = getEvents();
  events = events.map(e => e.id === updatedEvent.id ? { ...e, ...updatedEvent } : e);
  saveEvents(events);
  return updatedEvent;
}

export function deleteEvent(id) {
  let events = getEvents();
  events = events.filter(e => e.id !== id);
  saveEvents(events);

  // Clean registrations for deleted event
  let registrations = getRegistrations();
  registrations = registrations.filter(r => r.eventId !== id);
  localStorage.setItem(KEYS.REGISTRATIONS, JSON.stringify(registrations));

  // Clean favorites
  let favorites = getFavorites();
  favorites = favorites.filter(favId => favId !== id);
  localStorage.setItem(KEYS.FAVORITES, JSON.stringify(favorites));

  // Clean recently viewed
  let recentlyViewed = getRecentlyViewed();
  recentlyViewed = recentlyViewed.filter(rvId => rvId !== id);
  localStorage.setItem(KEYS.RECENTLY_VIEWED, JSON.stringify(recentlyViewed));
}

/* REGISTRATIONS */
export function getRegistrations() {
  return JSON.parse(localStorage.getItem(KEYS.REGISTRATIONS)) || [];
}

export function addRegistration(registration) {
  const registrations = getRegistrations();
  registrations.push(registration);
  localStorage.setItem(KEYS.REGISTRATIONS, JSON.stringify(registrations));

  // Increment attendee count on the corresponding event
  const events = getEvents();
  const eventIndex = events.findIndex(e => e.id === registration.eventId);
  if (eventIndex !== -1) {
    events[eventIndex].attendees = Number(events[eventIndex].attendees || 0) + 1;
    saveEvents(events);
  }
}

/* THEME */
export function getTheme() {
  return localStorage.getItem(KEYS.THEME) || 'light';
}

export function setTheme(theme) {
  localStorage.setItem(KEYS.THEME, theme);
}

/* FAVORITES */
export function getFavorites() {
  return JSON.parse(localStorage.getItem(KEYS.FAVORITES)) || [];
}

export function toggleFavorite(id) {
  let favorites = getFavorites();
  const index = favorites.indexOf(id);
  if (index === -1) {
    favorites.push(id);
  } else {
    favorites.splice(index, 1);
  }
  localStorage.setItem(KEYS.FAVORITES, JSON.stringify(favorites));
  return favorites.includes(id);
}

export function isFavorite(id) {
  const favorites = getFavorites();
  return favorites.includes(id);
}

/* RECENTLY VIEWED (Stores last 4 event IDs) */
export function getRecentlyViewed() {
  return JSON.parse(localStorage.getItem(KEYS.RECENTLY_VIEWED)) || [];
}

export function addToRecentlyViewed(id) {
  let list = getRecentlyViewed();
  // Remove existing instance if any
  list = list.filter(item => item !== id);
  // Add to the front
  list.unshift(id);
  // Keep only the last 4 elements
  if (list.length > 4) {
    list.pop();
  }
  localStorage.setItem(KEYS.RECENTLY_VIEWED, JSON.stringify(list));
}
