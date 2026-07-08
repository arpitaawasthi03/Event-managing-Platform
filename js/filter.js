/**
 * Filters and sorts an array of events based on the provided criteria.
 * 
 * @param {Array} events - The list of events.
 * @param {Object} criteria - The criteria object.
 * @param {string} criteria.search - Search query text (filters title, venue, description).
 * @param {string} criteria.category - Category to filter by ('All' or specific category name).
 * @param {string} criteria.date - Date string (YYYY-MM-DD) to filter by.
 * @param {string} criteria.sortBy - Sort ordering key ('newest', 'oldest', 'popular', 'alphabetical').
 * @returns {Array} The filtered and sorted list of events.
 */
export function filterAndSortEvents(events, { search = '', category = 'All', date = '', sortBy = 'oldest' }) {
  let filtered = [...events];

  // 1. Category Filter
  if (category && category !== 'All') {
    filtered = filtered.filter(e => e.category.toLowerCase() === category.toLowerCase());
  }

  // 2. Search Text Filter (Title, Venue, Description)
  if (search) {
    const query = search.toLowerCase().trim();
    filtered = filtered.filter(e => 
      (e.title && e.title.toLowerCase().includes(query)) ||
      (e.venue && e.venue.toLowerCase().includes(query)) ||
      (e.description && e.description.toLowerCase().includes(query))
    );
  }

  // 3. Date Filter (matches YYYY-MM-DD exactly)
  if (date) {
    filtered = filtered.filter(e => e.date === date);
  }

  // 4. Sorting
  filtered.sort((a, b) => {
    switch (sortBy) {
      case 'newest':
        // Latest date first (descending order of date)
        return new Date(b.date + 'T' + b.time) - new Date(a.date + 'T' + a.time);

      case 'oldest':
        // Closest date first (ascending order of date)
        return new Date(a.date + 'T' + a.time) - new Date(b.date + 'T' + b.time);

      case 'popular':
        // Most attendees first
        return b.attendees - a.attendees;

      case 'alphabetical':
        // A-Z sorting
        return a.title.localeCompare(b.title);

      default:
        return 0;
    }
  });

  return filtered;
}
