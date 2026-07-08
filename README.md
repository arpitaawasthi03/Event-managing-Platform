# GatherWay | Event Listing and Registration Platform

GatherWay is a complete, production-quality, serverless Event Listing and Registration Platform built using standard web technologies (**HTML5, CSS3, and Vanilla JavaScript ES6+**). It uses `localStorage` for database persistence and implements rich visual cues, modern styling, dynamic animations, and interactive client-side operations.

## Features

### 🌟 Platform Highlights
- **Serverless Data Sync:** Loads from a curated 8-event mock database on first launch and syncs all subsequent updates to the browser's local storage.
- **Dynamic Search & Filtering:** Instant, page-refresh-free searches by title, venue, or description combined with category pills, date selectors, and sort configurations (Newest, Oldest, Popularity, A-Z).
- **Responsive Layout Grid:** A premium fluid grid that scales from 4 columns on large monitors down to 2 columns on tablets, and 1 column on mobile phones.
- **Dark Mode Toggle:** Saves color schemes in local storage and changes CSS custom variable classes instantly.
- **Featured Countdown Banners:** Interactive countdown clocks updating real-time ticks to the closest upcoming events.

### 🤖 Chatbot Assistant
- Floating bottom-right chat widget with auto-scroll messaging, bot typing loaders, timestamps, and interactive suggestions.
- Uses keyword analysis to serve customized links to relevant events:
  - Searches for `technology`/`code`/`developer` events.
  - Filters `music`/`concert` listings.
  - Lists training `workshops`/`bootcamps`.
  - Aggregates events scheduled specifically on upcoming `weekends`.

### 🎫 Event & Registration Cards
- Visual capacity meters updating from Green (safe space) to Amber (crowded) and Red (sold-out statuses) dynamically.
- Social sharing shortcuts for copy-to-clipboard, Twitter, Facebook, and LinkedIn.
- Robust user input validations for registration forms (regex controls on Email and Phone numbers) preventing duplicate registrations or overflow bookings.
- Favorite heart badges to bookmark liked items.
- "Recently Viewed" event logs displaying browser histories.

### 📊 Admin Panel Dashboard
- Dynamic CRUD operations: Add new events, edit details, and wipe events (cascades database wringer to clean matching registration logs).
- Real-time statistics counters: Total platform events, total accumulated attendees, registrations rates, and overall capacity rates.
- Categories distribution percentages chart mapping hosted topics dynamically.

---

## Folder Structure

```text
Event-Platform/
├── index.html           # Homepage
├── event.html           # Event Details Page
├── register.html        # Registration Form Page
├── admin.html           # Admin Dashboard Page
├── README.md            # User manual
├── assets/              # Icons and images
│   ├── images/
│   └── icons/
├── css/                 # Stylesheets
│   ├── style.css        # Base theme, typography, vars, transitions
│   ├── event.css        # Event cards, lists, banners, countdowns
│   ├── chat.css         # Floating assistant layout and messages
│   ├── admin.css        # Dashboard grids, sidebar, tables, modals
│   └── responsive.css   # Media queries & mobile behaviors
└── js/                  # JavaScript Modules
    ├── data.js          # Raw mock database seed
    ├── storage.js       # LocalStorage wrapper (CRUD & themes)
    ├── utils.js         # Toasts, dates, UUIDs, sanitizers
    ├── filter.js        # Filter & Sort queries
    ├── app.js           # Homepage scripts coordinator
    ├── chat.js          # Chatbot logic
    ├── eventDetails.js  # Details page operations
    ├── registration.js  # Verification & ticket submissions
    └── admin.js         # Admin dashboard operations
```

---

## Getting Started & Running Locally

Since GatherWay is built using client-side ES Modules, **browsers require a local server environment** to load script files without security blockades (CORS errors).

### Method 1: Using VS Code Live Server (Recommended)
1. Open the project folder in VS Code.
2. Install the **Live Server** extension (by Ritwick Dey).
3. Click the **Go Live** button in the status bar at the bottom-right of the window.
4. The page will launch automatically at `http://127.0.0.1:5500/index.html`.

### Method 2: Using Node.js (npx http-server)
1. Open your terminal in the project directory.
2. Start a local server instantly:
   ```bash
   npx http-server
   ```
3. Open the URL shown in your browser (typically `http://localhost:8080`).

### Method 3: Using Python
If Python is installed on your computer, run:
```bash
# Python 3
python3 -m http.server 8000
```
Then navigate to `http://localhost:8000`.

---

## Technologies Used
- **Markup:** HTML5 (Semantic tags, meta attributes)
- **Styling:** CSS3 (CSS Variables, Flexbox, CSS Grid, Backdrop Blur filters, animations, media queries)
- **Programming:** Vanilla JavaScript (ES6+ Classes, Modules, Fetch/URLSearchParams APIs, Regex Validations)
- **Icons:** Font Awesome (CDN linkage)
- **Typography:** Google Fonts (Outfit & Inter)

---

## Future Enhancements
- User authorization (Login / Signup profiles).
- Support custom image uploads using Base64 data strings.
- Email triggers with printable PDF registration tickets.
- Offline support using Service Workers.

## License
Distributed under the MIT License. See `LICENSE` for more information.
