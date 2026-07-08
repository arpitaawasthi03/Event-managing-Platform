/**
 * Generates a unique event ID or registration ID.
 */
export function generateUUID(prefix = 'id') {
  return `${prefix}-${Math.random().toString(36).substr(2, 9)}-${Date.now().toString(36)}`;
}

/**
 * Sanitizes HTML input to prevent XSS.
 */
export function sanitizeHTML(str) {
  if (!str) return '';
  const temp = document.createElement('div');
  temp.textContent = str;
  return temp.innerHTML;
}

/**
 * Formats YYYY-MM-DD date string into 'Month DD, YYYY' (e.g., 'Aug 15, 2026')
 */
export function formatDate(dateStr) {
  if (!dateStr) return '';
  const options = { year: 'numeric', month: 'short', day: 'numeric' };
  // Split parts to prevent timezone offsets shifting the date
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const date = new Date(parts[0], parts[1] - 1, parts[2]);
    return date.toLocaleDateString('en-US', options);
  }
  return new Date(dateStr).toLocaleDateString('en-US', options);
}

/**
 * Formats HH:MM time string into 12-hour format with AM/PM (e.g., '09:00' -> '9:00 AM')
 */
export function formatTime(timeStr) {
  if (!timeStr) return '';
  const parts = timeStr.split(':');
  if (parts.length >= 2) {
    let hours = parseInt(parts[0], 10);
    const minutes = parts[1];
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12; // the hour '0' should be '12'
    return `${hours}:${minutes} ${ampm}`;
  }
  return timeStr;
}

/**
 * Custom Toast notification.
 * Appends a toast to the DOM and slides it in.
 * Type can be 'success', 'error', or 'info'.
 */
export function showToast(message, type = 'success') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.style.position = 'fixed';
    container.style.bottom = '24px';
    container.style.right = '24px';
    container.style.zIndex = '999999';
    container.style.display = 'flex';
    container.style.flexDirection = 'column';
    container.style.gap = '12px';
    container.style.maxWidth = '350px';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.style.background = getToastBackground(type);
  toast.style.color = '#fff';
  toast.style.padding = '14px 20px';
  toast.style.borderRadius = '12px';
  toast.style.boxShadow = '0 10px 25px rgba(0,0,0,0.15)';
  toast.style.display = 'flex';
  toast.style.alignItems = 'center';
  toast.style.gap = '10px';
  toast.style.fontFamily = "'Outfit', sans-serif";
  toast.style.fontSize = '0.95rem';
  toast.style.fontWeight = '500';
  toast.style.animation = 'toastSlideIn 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55) forwards';
  toast.style.opacity = '0';
  toast.style.transform = 'translateY(50px)';
  toast.style.borderLeft = `5px solid ${getToastBorder(type)}`;

  const icon = document.createElement('i');
  icon.className = getToastIcon(type);
  toast.appendChild(icon);

  const textNode = document.createElement('span');
  textNode.innerText = message;
  toast.appendChild(textNode);

  container.appendChild(toast);

  // Auto-remove toast
  setTimeout(() => {
    toast.style.animation = 'toastSlideOut 0.3s forwards';
    setTimeout(() => {
      toast.remove();
      if (container.children.length === 0) {
        container.remove();
      }
    }, 300);
  }, 3500);
}

function getToastBackground(type) {
  if (type === 'error') return '#eb5757';
  if (type === 'info') return '#2f80ed';
  return '#27ae60'; // success
}

function getToastBorder(type) {
  if (type === 'error') return '#c93b3b';
  if (type === 'info') return '#1b60b8';
  return '#1e8449'; // success
}

function getToastIcon(type) {
  if (type === 'error') return 'fas fa-exclamation-circle';
  if (type === 'info') return 'fas fa-info-circle';
  return 'fas fa-check-circle'; // success
}
