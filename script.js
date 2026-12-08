// Google Sheets configuration
// Published CSV id from File → Share → Publish to web. Replace this when the shows sheet is copied to a new Drive file.
const GOOGLE_SHEET_ID = '2PACX-1vTSie4-1pQO5_GNz8iEB9JuG_oN5vhGedGmWBpPd73ScmOQg-CtIis2HFgdzMhpfaWSDZUktzQGlo1t';
const GOOGLE_SHEET_URL = `https://docs.google.com/spreadsheets/d/e/${GOOGLE_SHEET_ID}/pub?output=csv`;
const SETLIST_SHEET_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQQYuZh0hzDnPSLHVC7KZPXehzCBjoqjLyGuTo5KJ1n9FPZah7XYFcfJ4R7WWEf7YdG7RXwVMKIYpvx/pub?gid=415367830&single=true&output=csv';
const setlistViews = new Map();

// Cloudinary configuration - photos load from folder (including subfolders) via Netlify function
const CLOUDINARY_CLOUD_NAME = 'dhvetz6qg';
const CLOUDINARY_FOLDER = 'FracturePoint_Photos'; // e.g. 'band-photos' - empty = root folder
// Use current origin for API calls (works on custom domain); fallback for local dev
const NETLIFY_SITE_URL = typeof location !== 'undefined' ? location.origin : 'https://funny-cendol-31d47d.netlify.app';

// YouTube - channel handle and URL (info@fracturepointband.com)
const YOUTUBE_CHANNEL_URL = 'https://www.youtube.com/@FracturePointOfficial';
const YOUTUBE_CHANNEL_HANDLE = 'FracturePointOfficial';
// Optional: add video IDs here if API fails - e.g. ['dQw4w9WgXcQ']
const YOUTUBE_FALLBACK_VIDEO_IDS = [];
// Optional: playlist IDs per category (or use channel videos for all)
const YOUTUBE_PLAYLISTS = { 'live-shows': '', 'the-band': '', 'behind-the-scenes': '' };
// Cloudinary subfolders per category - must match folder names in Cloudinary
const CLOUDINARY_CATEGORIES = { 'live-shows': 'Live Shows', 'the-band': 'The Band', 'behind-the-scenes': 'Behind the Scenes' };
// Categories to always show as grayed out / disabled until photos/videos are added - remove from array when ready
const MANUALLY_DISABLED_CATEGORIES = ['the-band', 'behind-the-scenes'];

// Homepage release campaign — swap these values for future singles (artwork, date, URLs, copy)
const RELEASE_CAMPAIGN = {
    enabled: true,
    title: 'Violent Eyes',
    kicker: 'Debut Single',
    urgentKicker: 'Drops Tonight',
    dateLabel: 'Coming September 17 at Midnight',
    artwork: 'images/VE CD - FRONT COVER FINAL.png',
    artworkAlt: 'Violent Eyes — Debut Single cover artwork',
    releaseDate: '2026-09-17T00:00:00-04:00',
    preReleaseText: 'Pre-Save',
    preReleaseUrl: 'https://distrokid.com/hyperfollow/fracturepoint3/violent-eyes',
    postReleaseText: 'Listen Now',
    postReleaseUrl: 'https://distrokid.com/hyperfollow/fracturepoint3/violent-eyes'
};

// Middle promo beside the Violent Eyes card. Static presave — not tied to the countdown.
const UPCOMING_RELEASE = {
    title: 'The Wolf (Goodbye)',
    dateLabel: 'Releasing January 8',
    ctaText: 'Presave Now',
    url: 'https://distrokid.com/hyperfollow/fracturepoint3/the-wolf-goodbye'
};

// Merch catalog — replace image paths with product photos and squareUrl with Square checkout links when ready
const MERCH_PRODUCTS = [
    {
        id: 'tee',
        name: 'FRACTUREPOINT TEE',
        shortDescription: 'Premium unisex Bella + Canvas classic band tee.',
        description: 'Our signature FracturePoint tee is printed on soft, durable cotton with a comfortable unisex fit. Features the official band logo on the front — perfect for shows and everyday wear.',
        price: '$30',
        image: 'merch-images/fracturepoint-tee.png',
        squareUrl: 'https://fracturepoint-band.square.site/product/tshirt-fp/XNPTFEIEFNLBKT52ZUXRWOUW?cs=true&cst=custom',
        squareEmbed: true
    },
    {
        id: 'womens-vneck',
        name: 'FracturePoint Vneck Tee',
        shortDescription: 'Premium women\'s Bella + Canvas v-neck cut.',
        description: 'Designed with a tailored women\'s fit and a soft v-neckline. Lightweight, breathable fabric with the FracturePoint logo front and center. A fan favorite for concerts and casual wear.',
        price: '$30',
        image: 'merch-images/womens-vneck.png',
        squareUrl: 'https://fracturepoint-band.square.site/product/womensvneck-fp/UEFJ5KNTSOTGMRRGD464OFHK?cs=true&cst=custom',
        squareEmbed: true
    },
    {
        id: 'hoodie',
        name: 'FracturePoint Sweatshirt',
        shortDescription: 'Premium pullover hoodie.',
        description: 'Stay warm in style with our heavyweight FracturePoint sweatshirt. Features a soft fleece interior, adjustable drawstring hood, and the band logo on the chest. Built for comfort on and off the stage.',
        price: '$50',
        image: 'merch-images/fracturepoint-hoodie.png',
        squareUrl: 'https://fracturepoint-band.square.site/product/sweatshirt-fp/JLHM3RPUOXSKNB2CLBJWKBDO?cs=true&cst=custom',
        squareEmbed: true
    }
];

// Fetch and parse Google Sheet data
async function fetchShowsData() {
    try {
        const response = await fetch(GOOGLE_SHEET_URL);
        const csvText = await response.text();
        
        // Convert CSV to array of objects
        const shows = parseCSVData(csvText);
        
        // Separate upcoming and past shows
        // Use sheet data (ticket info, etc.) until one day after the show date
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const upcomingShows = [];
        const pastShows = [];
        
        shows.forEach(show => {
            if (show.date) {
                const showDate = new Date(show.date);
                showDate.setHours(0, 0, 0, 0);
                const dayAfterShow = new Date(showDate);
                dayAfterShow.setDate(dayAfterShow.getDate() + 1);
                
                // Upcoming through end of day after show (use sheet data until then)
                if (today <= dayAfterShow) {
                    upcomingShows.push(show);
                } else {
                    pastShows.push(show);
                }
            }
        });
        
        // Sort upcoming shows by date (ascending)
        upcomingShows.sort((a, b) => new Date(a.date) - new Date(b.date));
        
        // Sort past shows by date (descending - most recent first)
        pastShows.sort((a, b) => new Date(b.date) - new Date(a.date));
        
        return { upcomingShows, pastShows };
    } catch (error) {
        console.error('Error fetching shows data:', error);
        return { upcomingShows: [], pastShows: [] };
    }
}

// Parse CSV, including quoted fields that contain commas, quotes, or line breaks.
function parseCSVRecords(csvText) {
    let text = csvText;
    if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);

    const records = [];
    let row = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        if (inQuotes) {
            if (char === '"') {
                if (text[i + 1] === '"') {
                    current += '"';
                    i++;
                } else {
                    inQuotes = false;
                }
            } else {
                current += char;
            }
        } else if (char === '"') {
            inQuotes = true;
        } else if (char === ',') {
            row.push(current);
            current = '';
        } else if (char === '\n' || char === '\r') {
            if (char === '\r' && text[i + 1] === '\n') i++;
            row.push(current);
            if (row.some(cell => cell.trim() !== '')) records.push(row);
            row = [];
            current = '';
        } else {
            current += char;
        }
    }

    if (current.length || row.length) {
        row.push(current);
        if (row.some(cell => cell.trim() !== '')) records.push(row);
    }

    return records;
}

function parseCSVData(csvText) {
    const shows = [];
    const records = parseCSVRecords(csvText);

    if (records.length < 2) {
        console.log('Not enough rows in CSV:', records.length);
        return shows;
    }

    const headers = records[0];
    console.log('CSV Headers:', headers);

    for (let i = 1; i < records.length; i++) {
        const values = records[i];
        const show = {};

        if (i === 1) {
            console.log('First data row values:', values);
            console.log('Number of headers:', headers.length, 'Number of values:', values.length);
        }

        headers.forEach((header, index) => {
            if (values[index] === undefined) return;
            const key = header.toString().trim().toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
            if (!key) return;
            show[key] = values[index].trim();
        });

        if (show.date || show.venue) shows.push(show);
    }

    console.log('Parsed shows count:', shows.length);
    if (shows.length > 0) {
        console.log('Sample parsed show:', shows[0]);
        console.log('CSV keys for first show:', Object.keys(shows[0]));
    }

    return shows;
}

// Format date for display - full day of week, full month, day, year (no comma after weekday)
function formatDate(dateString) {
    if (!dateString) return 'TBA';
    
    try {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return dateString;
        
        const formatted = date.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        
        // Remove comma after weekday (e.g., "Wednesday, February 20, 2026" -> "Wednesday February 20, 2026")
        return formatted.replace(/^(\w+),/, '$1');
    } catch (error) {
        return dateString;
    }
}

// Ticket column
// Buy_Tickets_Option:
//   Online          → Buy Tickets (Square). URL goes in Link.
//   Link            → Link to Tickets (promoter page). URL goes in Link.
//   anything else   → shown as plain text (Doors Only, Not Available, …)
// Ticket_Notes (or Show_Notes): shown under that show's ticket line.
//   "FracturePoint" or "Yes" uses the standard credit reminder. Any other text is shown as written.
const TICKET_CREDIT_NOTE = 'Mention FracturePoint when you buy so the band gets credit.';

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function isHttpUrl(value) {
    return /^https?:\/\/\S+$/i.test(String(value || '').trim());
}

function getShowValue(show, key) {
    const direct = show[key];
    if (direct !== undefined && String(direct).trim() !== '') return String(direct).trim();
    const found = Object.keys(show).find(k =>
        k.replace(/[^a-z0-9_]/g, '') === key ||
        k.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '') === key
    );
    return found ? String(show[found] || '').trim() : '';
}

function getTicketUrl(show) {
    const namedKeys = ['link', 'ticket_url', 'ticket_link', 'url'];
    for (const key of namedKeys) {
        const value = getShowValue(show, key);
        if (isHttpUrl(value)) return value;
    }
    for (const val of Object.values(show)) {
        const value = String(val || '').trim();
        if (isHttpUrl(value)) return value;
    }
    return '';
}

function getDoorsTime(show) {
    const value = (show.doors || show.set_time || show.settime || show.time || '').toString().trim();
    return value || 'TBA';
}

function formatSheetText(value) {
    return escapeHtml(value).replace(/\r?\n/g, '<br>');
}

function getTicketNote(show) {
    const keys = ['ticket_notes', 'ticket_note', 'show_notes', 'show_note', 'buyer_note', 'credit_note', 'mention'];
    for (const key of keys) {
        const value = getShowValue(show, key);
        if (!value) continue;
        const lower = value.toLowerCase();
        if (lower === 'none' || lower === 'n/a' || lower === 'no') continue;
        if (lower === 'yes' || lower === 'y' || lower === 'true' || lower === 'fracturepoint') {
            return TICKET_CREDIT_NOTE;
        }
        return value;
    }
    return '';
}

function formatTicketNote(note) {
    return formatSheetText(note).replace(/FracturePoint/g, '<strong>FracturePoint</strong>');
}

function getBuyTicketsOption(show) {
    let rawValue = getShowValue(show, 'buy_tickets_option');
    if (rawValue) return rawValue;

    for (const val of Object.values(show)) {
        const v = String(val || '').trim().toLowerCase().replace(/\s+/g, ' ');
        if (
            v === 'door sales only' ||
            v === 'online' ||
            v === 'link' ||
            v === 'link to tickets' ||
            (v.includes('door') && v.includes('sales') && v.includes('only'))
        ) {
            return String(val || '').trim();
        }
    }
    return '';
}

function getBuyTicketsHTML(show) {
    const rawValue = getBuyTicketsOption(show);
    const normalizedValue = rawValue.toLowerCase().replace(/\s+/g, ' ');
    const note = getTicketNote(show);
    const noteHTML = note ? `<p class="ticket-note">${formatTicketNote(note)}</p>` : '';
    const isDirectSale = normalizedValue === 'online' || normalizedValue === 'buy tickets' || normalizedValue === 'square';
    const isPromoterLink = normalizedValue === 'link' || normalizedValue === 'link to tickets' || normalizedValue === 'external' || normalizedValue === 'promoter';

    let controlHTML = '';
    if (isDirectSale || isPromoterLink) {
        const ticketUrl = getTicketUrl(show);
        if (ticketUrl) {
            const label = isDirectSale ? 'Buy Tickets' : 'Link to Tickets';
            const linkClass = isDirectSale ? 'ticket-link ticket-link-square' : 'ticket-link ticket-link-external';
            controlHTML = `<a href="${escapeHtml(ticketUrl)}" target="_blank" rel="noopener noreferrer" class="${linkClass}">${label}</a>`;
        } else {
            controlHTML = `<span class="ticket-link-disabled">${escapeHtml(rawValue || (isDirectSale ? 'Online' : 'Link to Tickets'))}</span>`;
        }
    } else if (rawValue) {
        controlHTML = `<span class="ticket-link-disabled">${escapeHtml(rawValue)}</span>`;
    }

    if (!controlHTML && !noteHTML) return '';
    return `<div class="ticket-cell">${controlHTML}${noteHTML}</div>`;
}

function sheetDateKey(value) {
    const text = String(value || '').trim();
    const slash = text.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/);
    if (slash) {
        const month = parseInt(slash[1], 10);
        const day = parseInt(slash[2], 10);
        let year = parseInt(slash[3], 10);
        if (year < 100) year += 2000;
        if (month < 1 || month > 12 || day < 1 || day > 31) return '';
        return year + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0');
    }
    const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) return iso[1] + '-' + iso[2] + '-' + iso[3];
    return '';
}

function canonicalVenue(value) {
    const normalized = String(value || '')
        .toLowerCase()
        .replace(/&/g, ' and ')
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
    if (!normalized) return '';
    if (normalized === 'amh' || normalized.startsWith('amityville')) return 'amityville music hall';
    if (normalized.includes('platt')) return 'plattduetsche park';
    if (normalized.includes('delancey')) return 'the delancey';
    return normalized;
}

function isFracturePointBand(band) {
    return String(band || '').replace(/[^a-z]/gi, '').toLowerCase() === 'fracturepoint';
}

function formatSetlistLine(entry) {
    const song = entry.note ? entry.song + '*' : entry.song;
    if (!entry.band || isFracturePointBand(entry.band)) return song;
    return song + ' - ' + entry.band;
}

function formatSetlistNote(entry) {
    return '* ' + entry.song + ' — ' + entry.note;
}

async function fetchSetlists() {
    try {
        const response = await fetch(SETLIST_SHEET_URL);
        const csvText = await response.text();
        const records = parseCSVRecords(csvText);
        if (records.length < 2) return new Map();

        const headers = records[0].map(function(header) {
            return header.toString().trim().toLowerCase();
        });
        const dateIndex = headers.indexOf('date');
        const venueIndex = headers.indexOf('venue');
        const bandIndex = headers.indexOf('band');
        const songIndex = headers.indexOf('song');
        const notesIndex = headers.findIndex(function(header) {
            return header.replace(/\s+/g, ' ') === 'live notes' || header.replace(/\s+/g, '_') === 'live_notes';
        });
        if (dateIndex < 0 || songIndex < 0) return new Map();

        const grouped = new Map();
        for (let i = 1; i < records.length; i++) {
            const row = records[i];
            const date = (row[dateIndex] || '').trim();
            const song = (row[songIndex] || '').trim();
            const key = sheetDateKey(date);
            if (!key || !song) continue;

            const venue = venueIndex >= 0 ? (row[venueIndex] || '').trim() : '';
            const band = bandIndex >= 0 ? (row[bandIndex] || '').trim() : '';
            const note = notesIndex >= 0 ? (row[notesIndex] || '').trim() : '';
            const groupKey = key + '|' + canonicalVenue(venue);
            if (!grouped.has(groupKey)) {
                grouped.set(groupKey, { dateKey: key, songs: [] });
            }
            grouped.get(groupKey).songs.push({ band: band, song: song, note: note });
        }
        return grouped;
    } catch (error) {
        console.error('Error fetching setlists:', error);
        return new Map();
    }
}

function matchSetlist(show, catalog) {
    const key = sheetDateKey(show.date);
    if (!key || !catalog || !catalog.size) return null;

    const exact = catalog.get(key + '|' + canonicalVenue(show.venue));
    if (exact && exact.songs.length) return exact;

    const sameDay = [];
    catalog.forEach(function(group) {
        if (group.dateKey === key) sameDay.push(group);
    });
    if (sameDay.length === 1 && sameDay[0].songs.length) return sameDay[0];
    return null;
}

function setlistButtonHTML(show, catalog) {
    const match = matchSetlist(show, catalog);
    if (!match) return '';

    const key = sheetDateKey(show.date) + '|' + canonicalVenue(show.venue);
    setlistViews.set(key, {
        dateLabel: formatDate(show.date),
        venue: (show.venue || 'TBA').toString().trim(),
        songs: match.songs
    });
    return '<button type="button" class="setlist-link" data-setlist-key="' + escapeHtml(key) + '">Setlist</button>';
}

function initSetlistModal() {
    const modal = document.getElementById('setlist-modal');
    if (!modal) return;

    const dateEl = document.getElementById('setlist-modal-date');
    const venueEl = document.getElementById('setlist-modal-venue');
    const songsEl = document.getElementById('setlist-modal-songs');
    const notesEl = document.getElementById('setlist-modal-notes');
    const paper = modal.querySelector('.setlist-paper');
    let lastFocus = null;

    function closeSetlist() {
        modal.hidden = true;
        modal.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('setlist-open');
        if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
        lastFocus = null;
    }

    function openSetlist(key, trigger) {
        const view = setlistViews.get(key);
        if (!view) return;

        lastFocus = trigger || document.activeElement;
        dateEl.textContent = view.dateLabel;
        venueEl.textContent = view.venue;
        songsEl.replaceChildren();
        view.songs.forEach(function(entry) {
            const item = document.createElement('li');
            item.textContent = formatSetlistLine(entry);
            songsEl.appendChild(item);
        });

        const noted = view.songs.filter(function(entry) { return entry.note; });
        if (notesEl) {
            notesEl.replaceChildren();
            noted.forEach(function(entry) {
                const item = document.createElement('li');
                item.textContent = formatSetlistNote(entry);
                notesEl.appendChild(item);
            });
            notesEl.hidden = noted.length === 0;
        }
        if (paper) paper.scrollTop = 0;

        modal.hidden = false;
        modal.setAttribute('aria-hidden', 'false');
        document.body.classList.add('setlist-open');
        const closeBtn = modal.querySelector('.setlist-close');
        if (closeBtn) closeBtn.focus();
    }

    document.addEventListener('click', function(e) {
        const trigger = e.target.closest('[data-setlist-key]');
        if (trigger) {
            e.preventDefault();
            openSetlist(trigger.getAttribute('data-setlist-key'), trigger);
            return;
        }
        if (e.target.closest('[data-setlist-close]')) closeSetlist();
    });

    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && modal.getAttribute('aria-hidden') === 'false') closeSetlist();
    });
}

// Render shows to the page
function renderShows(upcomingShows, pastShows, setlistCatalog) {
    const upcomingTbody = document.getElementById('upcoming-shows');
    const upcomingCards = document.getElementById('upcoming-shows-cards');
    const pastTbody = document.getElementById('past-shows');
    const pastCards = document.getElementById('past-shows-cards');
    if (!setlistCatalog) setlistCatalog = new Map();
    setlistViews.clear();
    
    // Render upcoming shows as table rows (desktop)
    if (upcomingShows.length === 0) {
        upcomingTbody.innerHTML = `
            <tr>
                <td colspan="6" class="no-shows">Check back soon for upcoming shows!</td>
            </tr>
        `;
        if (upcomingCards) {
            upcomingCards.innerHTML = `
                <div class="show-card-mobile">
                    <div class="show-venue">Check back soon for upcoming shows!</div>
                </div>
            `;
        }
    } else {
        upcomingTbody.innerHTML = upcomingShows.map(show => {
            const buyTicketsHTML = getBuyTicketsHTML(show);
            const ticketPrice = show.ticket_price || show.price || 'TBA';
            
            return `
            <tr>
                <td class="show-date">${formatDate(show.date)}</td>
                <td class="show-time">${formatSheetText(getDoorsTime(show))}</td>
                <td class="show-venue">${formatSheetText(show.venue || 'TBA')}</td>
                <td class="show-city">${formatSheetText(show.city || '')}</td>
                <td class="show-price">${formatSheetText(ticketPrice)}</td>
                <td class="show-tickets">${buyTicketsHTML}</td>
            </tr>
        `;
        }).join('');
        
        // Render upcoming shows as cards (mobile)
        if (upcomingCards) {
            upcomingCards.innerHTML = upcomingShows.map(show => {
                const buyTicketsHTML = getBuyTicketsHTML(show);
                const ticketPrice = show.ticket_price || show.price || 'TBA';
                
                return `
                <div class="show-card-mobile">
                    <div class="show-date">${formatDate(show.date)}</div>
                    <div class="show-time">Doors: ${formatSheetText(getDoorsTime(show))}</div>
                    <div class="show-venue">${formatSheetText(show.venue || 'TBA')}</div>
                    <div class="show-city">${formatSheetText(show.city || '')}</div>
                    <div class="show-price">Ticket Price: ${formatSheetText(ticketPrice)}</div>
                    <div class="show-tickets-mobile">${buyTicketsHTML}</div>
                </div>
            `;
            }).join('');
        }
    }
    
    // Render past shows as table rows (desktop) - no Buy Tickets column
    if (pastShows.length === 0) {
        pastTbody.innerHTML = `
            <tr>
                <td colspan="5" class="no-shows">No past shows to display</td>
            </tr>
        `;
        if (pastCards) {
            pastCards.innerHTML = `
                <div class="show-card-mobile">
                    <div class="show-venue">No past shows to display</div>
                </div>
            `;
        }
    } else {
        pastTbody.innerHTML = pastShows.map(show => {
            const date = (show.date || '').toString().trim();
            const doors = getDoorsTime(show);
            const venue = (show.venue || 'TBA').toString().trim();
            const city = (show.city || '').toString().trim();
            const setlistHTML = setlistButtonHTML(show, setlistCatalog);
            
            return `
            <tr>
                <td class="show-date">${formatDate(date)}</td>
                <td class="show-time">${formatSheetText(doors)}</td>
                <td class="show-venue">${formatSheetText(venue)}</td>
                <td class="show-city">${formatSheetText(city)}</td>
                <td class="show-setlist">${setlistHTML || '<span class="setlist-empty">—</span>'}</td>
            </tr>
        `;
        }).join('');
        
        // Render past shows as cards (mobile)
        if (pastCards) {
            pastCards.innerHTML = pastShows.map(show => {
                // Extract fields with fallbacks for various column name variations
                const date = show.date || show.date_ || '';
                const doors = getDoorsTime(show);
                const venue = show.venue || show.venue_ || 'TBA';
                const city = show.city || show.city_ || show.location || '';
                const setlistHTML = setlistButtonHTML(show, setlistCatalog);
                
                return `
                <div class="show-card-mobile">
                    <div class="show-date">${formatDate(date)}</div>
                    <div class="show-time">Doors: ${formatSheetText(doors)}</div>
                    <div class="show-venue">${formatSheetText(venue)}</div>
                    <div class="show-city">${formatSheetText(city)}</div>
                    ${setlistHTML ? `<div class="show-setlist">${setlistHTML}</div>` : ''}
                </div>
            `;
            }).join('');
        }
    }
}

// Cloudinary photo URL helper - builds optimized image URL
function getCloudinaryUrl(publicId, width = 400, height = 400) {
    if (!CLOUDINARY_CLOUD_NAME || !publicId) return null;
    const transform = `w_${width},h_${height},c_fill`;
    return `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/image/upload/${transform}/${publicId}`;
}

// Media gallery state
let lightboxItems = [];
let lightboxIndex = 0;
let touchStartX = 0;

async function fetchWithRetry(url, retries) {
    retries = retries !== undefined ? retries : 2;
    for (var i = 0; i <= retries; i++) {
        try {
            var res = await fetch(url, { mode: 'cors' });
            return res;
        } catch (e) {
            if (i < retries) await new Promise(function(r) { setTimeout(r, 800 + i * 400); });
            else throw e;
        }
    }
}

async function fetchYouTubeVideos(category) {
    const playlistId = YOUTUBE_PLAYLISTS[category];
    const origin = typeof location !== 'undefined' ? location.origin : '';
    const netlifyBase = 'https://funny-cendol-31d47d.netlify.app';
    const bases = [];
    if (origin && origin.includes('netlify.app')) {
        bases.push(origin);
    } else {
        if (origin) bases.push(origin);
        bases.push(netlifyBase);
    }
    const path = '/api/youtube-videos?handle=' + encodeURIComponent(YOUTUBE_CHANNEL_HANDLE) +
        (playlistId ? '&playlistId=' + encodeURIComponent(playlistId) : '');
    for (const base of bases) {
        try {
            const res = await fetchWithRetry(base + path, 2);
            const data = await res.json().catch(function() { return {}; });
            if (!res.ok || data.error) continue;
            if (data.videos && data.videos.length > 0) return data.videos;
        } catch (e) { continue; }
    }
    if (YOUTUBE_FALLBACK_VIDEO_IDS.length > 0) {
        return YOUTUBE_FALLBACK_VIDEO_IDS.map(function(id) { return { id: id, title: '' }; });
    }
    return [];
}

async function fetchCloudinaryPhotos(category) {
    const subfolder = CLOUDINARY_CATEGORIES[category] || '';
    const folder = CLOUDINARY_FOLDER ? (subfolder ? CLOUDINARY_FOLDER + '/' + subfolder : CLOUDINARY_FOLDER) : subfolder;
    const foldersToTry = folder ? [folder, CLOUDINARY_FOLDER, ''] : [''];
    const bases = [
        (typeof location !== 'undefined' && location.origin) ? location.origin : '',
        'https://funny-cendol-31d47d.netlify.app'
    ].filter(Boolean);
    for (const f of foldersToTry) {
        const path = '/api/cloudinary-list' + (f ? '?folder=' + encodeURIComponent(f) : '');
        for (const base of bases) {
            try {
                const res = await fetch(base + path, { mode: 'cors' });
                const data = await res.json();
                const resources = (data.resources || []).filter((r) => ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes((r.format || '').toLowerCase()));
                if (resources.length > 0) return resources.map((r) => ({ public_id: r.public_id }));
            } catch (e) {}
        }
    }
    return [];
}

function openLightbox(items, index, isVideo) {
    lightboxItems = items;
    lightboxIndex = index;
    const lb = document.getElementById('lightbox');
    const img = document.getElementById('lightbox-img');
    const vid = document.getElementById('lightbox-video');
    const idxEl = document.getElementById('lightbox-index');
    const totalEl = document.getElementById('lightbox-total');

    const videoWrap = document.getElementById('lightbox-video-wrap');
    function show() {
        const item = lightboxItems[lightboxIndex];
        if (!item) return;
        if (isVideo) {
            img.style.display = 'none';
            videoWrap.style.display = 'block';
            vid.src = 'https://www.youtube.com/embed/' + item.id + '?rel=0&modestbranding=1';
        } else {
            videoWrap.style.display = 'none';
            vid.src = '';
            img.style.display = 'block';
            img.src = getCloudinaryUrl(item.public_id, 1920, 1920);
        }
        idxEl.textContent = lightboxIndex + 1;
        totalEl.textContent = lightboxItems.length;
        lb.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
    }
    show();
    lb._show = show;
}

function closeLightbox() {
    const lb = document.getElementById('lightbox');
    document.getElementById('lightbox-video').src = '';
    lb.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
}

function initMediaGallery() {
    const mediaTabs = document.querySelectorAll('.media-tab');
    const subtabs = document.querySelectorAll('.subtab');
    const videoPanel = document.getElementById('video-panel');
    const photosPanel = document.getElementById('photos-panel');
    const fanMediaPanel = document.getElementById('fan-media-panel');
    const mediaGalleryArea = document.querySelector('.media-content-area');
    const mediaSubtabs = document.querySelector('.media-subtabs-desktop');
    const videoMasonry = document.getElementById('video-masonry');
    const photosMasonry = document.getElementById('photos-masonry');
    const youtubeLink = document.getElementById('youtube-link');

    let currentMedia = 'video';
    let currentCategory = 'live-shows';
    const cache = { video: {}, photos: {} };
    const categories = Object.keys(CLOUDINARY_CATEGORIES);

    function updateSubtabStates() {
        if (currentMedia === 'fan-media') return;
        const media = currentMedia;
        subtabs.forEach((tab) => {
            const cat = tab.dataset.category;
            const isManuallyDisabled = MANUALLY_DISABLED_CATEGORIES.includes(cat);
            const items = (cache[media] && cache[media][cat]) || [];
            const isEmpty = items.length === 0;
            if (isManuallyDisabled || isEmpty) {
                tab.classList.add('disabled');
                tab.setAttribute('aria-disabled', 'true');
            } else {
                tab.classList.remove('disabled');
                tab.removeAttribute('aria-disabled');
            }
        });
        const currentItems = (cache[media] && cache[media][currentCategory]) || [];
        const isCurrentManuallyDisabled = MANUALLY_DISABLED_CATEGORIES.includes(currentCategory);
        if ((currentItems.length === 0 || isCurrentManuallyDisabled)) {
            const selectableCategories = categories.filter((c) => !MANUALLY_DISABLED_CATEGORIES.includes(c));
            const firstWithContent = selectableCategories.find((c) => (cache[media] && cache[media][c] || []).length > 0);
            if (firstWithContent) {
                currentCategory = firstWithContent;
                subtabs.forEach((t) => t.classList.remove('active'));
                const activeTab = document.querySelector('.subtab[data-category="' + firstWithContent + '"]');
                if (activeTab) activeTab.classList.add('active');
                switchContent();
            }
        }
    }

    async function preloadCategoryContent() {
        const videoPromises = categories.map(function(c) {
            return fetchYouTubeVideos(c).then(function(v) {
                cache.video[c] = v;
                return v;
            }).catch(function() {
                cache.video[c] = [];
                return [];
            });
        });
        const photoPromises = categories.map(function(c) {
            return fetchCloudinaryPhotos(c).then(function(p) {
                cache.photos[c] = p;
                return p;
            }).catch(function() {
                cache.photos[c] = [];
                return [];
            });
        });
        await Promise.all(videoPromises.concat(photoPromises));
        updateSubtabStates();
    }

    async function loadVideos() {
        videoMasonry.innerHTML = '<div class="media-placeholder media-loading" style="grid-column:1/-1"><p>Loading videos...</p></div>';
        let videos = cache.video[currentCategory];
        if (videos === undefined) {
            try {
                if (YOUTUBE_CHANNEL_HANDLE) videos = await fetchYouTubeVideos(currentCategory);
            } catch (e) {}
            cache.video[currentCategory] = videos || [];
            videos = cache.video[currentCategory];
        }
        updateSubtabStates();
        if (videos.length === 0) {
            videoMasonry.innerHTML = '<div class="media-placeholder" style="grid-column:1/-1"><p>No videos loaded.</p><button type="button" class="media-retry-btn">Retry</button><p style="margin-top:0.75rem;font-size:0.9rem">Or visit our <a href="' + YOUTUBE_CHANNEL_URL + '" target="_blank" rel="noopener" style="color:var(--pewter-gold)">YouTube channel</a></p></div>';
            if (youtubeLink) { youtubeLink.style.display = 'inline-block'; youtubeLink.href = YOUTUBE_CHANNEL_URL; }
            videoMasonry.querySelector('.media-retry-btn')?.addEventListener('click', function() {
                delete cache.video[currentCategory];
                loadVideos();
            });
            return;
        }
        const thumbBase = 'https://img.youtube.com/vi/';
        videoMasonry.innerHTML = videos
            .map(
                (v, i) =>
                    '<div class="masonry-item" data-type="video" data-index="' +
                    i +
                    '"><div class="masonry-thumb"><img src="' +
                    thumbBase +
                    v.id +
                    '/mqdefault.jpg" alt="" loading="lazy"><span class="play-icon">&#9654;</span></div></div>'
            )
            .join('');
        youtubeLink.style.display = 'inline-block';
        youtubeLink.href = YOUTUBE_CHANNEL_URL;
    }

    async function loadPhotos() {
        photosMasonry.innerHTML = '<div class="media-placeholder media-loading"><p>Loading photos...</p></div>';
        let images = cache.photos[currentCategory];
        if (images === undefined) {
            try {
                if (CLOUDINARY_CLOUD_NAME) images = await fetchCloudinaryPhotos(currentCategory);
            } catch (e) {}
            cache.photos[currentCategory] = images || [];
            images = cache.photos[currentCategory];
        }
        updateSubtabStates();
        if (images.length === 0) {
            photosMasonry.innerHTML = '<div class="media-placeholder"><p>No photos in this category.</p></div>';
            return;
        }
        photosMasonry.innerHTML = images
            .map(
                (img, i) =>
                    '<div class="masonry-item" data-type="photo" data-index="' +
                    i +
                    '"><img src="' +
                    getCloudinaryUrl(img.public_id, 400, 400) +
                    '" alt="" loading="lazy"></div>'
            )
            .join('');
    }

    function switchContent() {
        const isMobile = window.matchMedia('(max-width: 768px)').matches;

        if (isMobile) {
            if (mediaSubtabs) mediaSubtabs.hidden = false;
            if (mediaGalleryArea) mediaGalleryArea.hidden = false;
            if (fanMediaPanel) fanMediaPanel.hidden = false;
            videoPanel.classList.add('active');
            photosPanel.classList.add('active');
            loadVideos();
            loadPhotos();
            return;
        }

        if (currentMedia === 'fan-media') {
            if (mediaSubtabs) mediaSubtabs.hidden = true;
            if (mediaGalleryArea) mediaGalleryArea.hidden = true;
            if (fanMediaPanel) fanMediaPanel.hidden = false;
            videoPanel.classList.remove('active');
            photosPanel.classList.remove('active');
            return;
        }

        if (mediaSubtabs) mediaSubtabs.hidden = false;
        if (mediaGalleryArea) mediaGalleryArea.hidden = false;
        if (fanMediaPanel) fanMediaPanel.hidden = true;

        if (currentMedia === 'video') {
            videoPanel.classList.add('active');
            photosPanel.classList.remove('active');
            loadVideos();
        } else if (currentMedia === 'photos') {
            photosPanel.classList.add('active');
            videoPanel.classList.remove('active');
            loadPhotos();
        }
    }

    let lastTapTarget = null;
    let lastTapTime = 0;
    let touchStartX = 0;
    let touchStartY = 0;
    let touchMoved = false;

    document.addEventListener('touchstart', (e) => {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        touchMoved = false;
    }, { passive: true });
    document.addEventListener('touchmove', (e) => {
        if (e.touches[0]) {
            const dx = e.touches[0].clientX - touchStartX;
            const dy = e.touches[0].clientY - touchStartY;
            if (Math.hypot(dx, dy) > 10) touchMoved = true;
        }
    }, { passive: true });

    function handleTap(e, target) {
        const mt = target && target.closest && target.closest('.media-tab');
        const st = target && target.closest && target.closest('.subtab');
        const mi = target && target.closest && target.closest('.masonry-item');
        const lc = target && target.closest && target.closest('.lightbox-close');
        const lp = target && target.closest && target.closest('.lightbox-prev');
        const ln = target && target.closest && target.closest('.lightbox-next');

        const key = (mt || st || mi || lc || lp || ln);
        if (key && Date.now() - lastTapTime < 500 && lastTapTarget === key) return;
        if (key) { lastTapTarget = key; lastTapTime = Date.now(); }

        if (mt) {
            e.preventDefault();
            mediaTabs.forEach((t) => t.classList.remove('active'));
            mt.classList.add('active');
            currentMedia = mt.getAttribute('data-media') || 'video';
            updateSubtabStates();
            switchContent();
        } else if (st && !st.classList.contains('disabled')) {
            e.preventDefault();
            subtabs.forEach((t) => t.classList.remove('active'));
            st.classList.add('active');
            currentCategory = st.dataset.category;
            switchContent();
        } else if (mi) {
            e.preventDefault();
            const idx = parseInt(mi.getAttribute('data-index'), 10);
            const items = mi.getAttribute('data-type') === 'video'
                ? (cache.video[currentCategory] || [])
                : (cache.photos[currentCategory] || []);
            if (items[idx]) openLightbox(items, idx, mi.getAttribute('data-type') === 'video');
        } else if (lc) {
            e.preventDefault();
            closeLightbox();
        } else if (lp) {
            e.preventDefault();
            lightboxIndex = (lightboxIndex - 1 + lightboxItems.length) % lightboxItems.length;
            document.getElementById('lightbox')._show();
        } else if (ln) {
            e.preventDefault();
            lightboxIndex = (lightboxIndex + 1) % lightboxItems.length;
            document.getElementById('lightbox')._show();
        }
    }

    document.addEventListener('click', (e) => {
        handleTap(e, e.target);
    });
    document.addEventListener('touchend', (e) => {
        if (touchMoved) return;
        const tx = e.changedTouches && e.changedTouches[0];
        const moveDist = tx ? Math.hypot(tx.clientX - touchStartX, tx.clientY - touchStartY) : 0;
        if (moveDist > 10) return;
        const target = tx
            ? document.elementFromPoint(tx.clientX, tx.clientY)
            : e.target;
        if (target) handleTap(e, target);
    }, { passive: false });

    document.getElementById('lightbox').addEventListener('click', (e) => {
        if (e.target.id === 'lightbox') closeLightbox();
    });

    document.addEventListener('keydown', (e) => {
        if (document.getElementById('lightbox').getAttribute('aria-hidden') === 'true') return;
        if (e.key === 'Escape') closeLightbox();
        if (e.key === 'ArrowLeft') document.querySelector('.lightbox-prev').click();
        if (e.key === 'ArrowRight') document.querySelector('.lightbox-next').click();
    });

    let touchStartX2 = 0;
    document.getElementById('lightbox').addEventListener('touchstart', (e) => {
        touchStartX2 = e.touches[0].clientX;
    });
    document.getElementById('lightbox').addEventListener('touchend', (e) => {
        const diff = touchStartX2 - e.changedTouches[0].clientX;
        if (Math.abs(diff) > 50) {
            if (diff > 0) document.querySelector('.lightbox-next').click();
            else document.querySelector('.lightbox-prev').click();
        }
    });

    preloadCategoryContent().then(() => switchContent()).catch(() => {
        updateSubtabStates();
        switchContent();
    });
}

function padUnit(value) {
    return String(Math.max(0, value)).padStart(2, '0');
}

function getReleaseRemaining(releaseMs, nowMs) {
    const diff = releaseMs - nowMs;
    if (diff <= 0) {
        return { state: 'released', totalMs: 0, days: 0, hours: 0, minutes: 0, seconds: 0 };
    }
    const totalSeconds = Math.floor(diff / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const state = diff < 24 * 60 * 60 * 1000 ? 'urgent' : 'countdown';
    return { state: state, totalMs: diff, days: days, hours: hours, minutes: minutes, seconds: seconds };
}

function prefersReducedMotion() {
    return typeof window !== 'undefined'
        && window.matchMedia
        && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function setCountdownValue(el, nextValue) {
    if (!el) return;
    if (el.textContent === nextValue) return;
    el.textContent = nextValue;
    if (prefersReducedMotion()) return;
    el.classList.remove('is-updating');
    void el.offsetWidth;
    el.classList.add('is-updating');
}

function initReleaseCampaign() {
    const root = document.getElementById('release-campaign');
    const campaign = RELEASE_CAMPAIGN;
    if (!root || !campaign || campaign.enabled === false) return;

    const releaseMs = Date.parse(campaign.releaseDate);
    if (Number.isNaN(releaseMs)) {
        console.error('Release campaign: invalid releaseDate', campaign.releaseDate);
        return;
    }

    const title = campaign.title || '';
    const artworkSrc = encodeURI(campaign.artwork || '');
    const artworkAlt = campaign.artworkAlt || title;
    const upcoming = UPCOMING_RELEASE || {};
    const upcomingTitle = upcoming.title || '';
    const upcomingDate = upcoming.dateLabel || '';
    const upcomingCtaText = upcoming.ctaText || 'Presave Now';
    const upcomingUrl = upcoming.url || '#';

    root.innerHTML =
        '<div class="release-campaign-layout">' +
            '<a class="release-campaign-art" id="release-campaign-art-link" href="#">' +
                '<img src="' + artworkSrc + '" alt="' + artworkAlt.replace(/"/g, '&quot;') + '">' +
            '</a>' +
            '<div class="release-campaign-panel release-campaign-upcoming">' +
                '<div class="release-campaign-body">' +
                    '<h2 class="release-campaign-title">' + upcomingTitle + '</h2>' +
                    '<p class="release-campaign-date">' + upcomingDate + '</p>' +
                    '<a class="release-campaign-cta" id="release-upcoming-cta" href="#">' + upcomingCtaText + '</a>' +
                '</div>' +
            '</div>' +
            '<div class="release-campaign-panel release-campaign-current">' +
                '<div class="release-campaign-body">' +
                    '<h2 class="release-campaign-title">' + title + '</h2>' +
                    '<p class="release-campaign-kicker" id="release-campaign-kicker"></p>' +
                    '<div class="release-campaign-countdown" id="release-campaign-countdown">' +
                        '<div class="release-unit" data-unit="days" id="release-unit-days">' +
                            '<span class="release-unit-value" id="release-days">00</span>' +
                            '<span class="release-unit-label"><span class="unit-label-full">Days</span><span class="unit-label-short">Days</span></span>' +
                        '</div>' +
                        '<div class="release-unit" data-unit="hours">' +
                            '<span class="release-unit-value" id="release-hours">00</span>' +
                            '<span class="release-unit-label"><span class="unit-label-full">Hours</span><span class="unit-label-short">Hrs</span></span>' +
                        '</div>' +
                        '<div class="release-unit" data-unit="minutes">' +
                            '<span class="release-unit-value" id="release-minutes">00</span>' +
                            '<span class="release-unit-label"><span class="unit-label-full">Minutes</span><span class="unit-label-short">Min</span></span>' +
                        '</div>' +
                        '<div class="release-unit" data-unit="seconds">' +
                            '<span class="release-unit-value" id="release-seconds">00</span>' +
                            '<span class="release-unit-label"><span class="unit-label-full">Seconds</span><span class="unit-label-short">Sec</span></span>' +
                        '</div>' +
                    '</div>' +
                    '<p class="release-campaign-date" id="release-campaign-date"></p>' +
                    '<a class="release-campaign-cta" id="release-campaign-cta" href="#">Pre-Save</a>' +
                '</div>' +
            '</div>' +
        '</div>';

    const kickerEl = document.getElementById('release-campaign-kicker');
    const dateEl = document.getElementById('release-campaign-date');
    const countdownEl = document.getElementById('release-campaign-countdown');
    const daysUnit = document.getElementById('release-unit-days');
    const daysEl = document.getElementById('release-days');
    const hoursEl = document.getElementById('release-hours');
    const minutesEl = document.getElementById('release-minutes');
    const secondsEl = document.getElementById('release-seconds');
    const ctaEl = document.getElementById('release-campaign-cta');
    const upcomingCtaEl = document.getElementById('release-upcoming-cta');
    const artLink = document.getElementById('release-campaign-art-link');
    let timerId = null;
    let lastState = '';

    function applyLink(el, url) {
        if (!el) return;
        const hasUrl = Boolean(url) && url !== '#';
        el.href = hasUrl ? url : '#';
        if (hasUrl) {
            el.target = '_blank';
            el.rel = 'noopener noreferrer';
        } else {
            el.removeAttribute('target');
            el.removeAttribute('rel');
        }
    }

    applyLink(upcomingCtaEl, upcomingUrl);

    function render(nowMs) {
        const remaining = getReleaseRemaining(releaseMs, nowMs);

        if (remaining.state !== lastState) {
            lastState = remaining.state;
            root.setAttribute('data-state', remaining.state);
        }

        if (remaining.state === 'released') {
            kickerEl.hidden = true;
            kickerEl.textContent = '';
            countdownEl.hidden = true;
            dateEl.hidden = true;
            dateEl.textContent = '';
            ctaEl.textContent = campaign.postReleaseText || 'Listen Now';
            applyLink(ctaEl, campaign.postReleaseUrl);
            applyLink(artLink, campaign.postReleaseUrl);
            if (timerId) {
                clearInterval(timerId);
                timerId = null;
            }
            return;
        }

        countdownEl.hidden = false;
        ctaEl.textContent = campaign.preReleaseText || 'Pre-Save';
        applyLink(ctaEl, campaign.preReleaseUrl);
        applyLink(artLink, campaign.preReleaseUrl);

        kickerEl.hidden = false;
        if (remaining.state === 'urgent') {
            kickerEl.textContent = campaign.urgentKicker || 'Drops Tonight';
            dateEl.hidden = true;
            dateEl.textContent = '';
            daysUnit.hidden = true;
        } else {
            kickerEl.textContent = campaign.kicker || 'Debut Single';
            dateEl.hidden = false;
            dateEl.textContent = campaign.dateLabel || '';
            daysUnit.hidden = false;
            setCountdownValue(daysEl, padUnit(remaining.days));
        }

        setCountdownValue(hoursEl, padUnit(remaining.hours));
        setCountdownValue(minutesEl, padUnit(remaining.minutes));
        setCountdownValue(secondsEl, padUnit(remaining.seconds));
    }

    root.hidden = false;
    render(Date.now());
    if (lastState !== 'released') {
        timerId = setInterval(function() {
            render(Date.now());
        }, 1000);
    }
}

function initMerch() {
    const grid = document.getElementById('merch-grid');
    const modal = document.getElementById('merch-modal');
    if (!grid || !modal) return;

    const modalImage = document.getElementById('merch-modal-image');
    const modalTitle = document.getElementById('merch-modal-title');
    const modalPrice = document.getElementById('merch-modal-price');
    const modalDescription = document.getElementById('merch-modal-description');
    const modalBuy = document.getElementById('merch-modal-buy');
    const modalSquareWrap = document.getElementById('merch-modal-square-wrap');
    const modalSquareBuy = document.getElementById('merch-modal-square-buy');
    const modalUnavailable = document.getElementById('merch-modal-unavailable');
    let activeProductId = null;

    modal.setAttribute('aria-hidden', 'true');
    modal.hidden = true;
    if (modalBuy) modalBuy.hidden = true;
    if (modalSquareWrap) modalSquareWrap.hidden = true;
    if (modalUnavailable) modalUnavailable.hidden = false;

    function trackMerchEvent(eventName, product) {
        if (typeof window.gtag !== 'function' || !product) return;
        window.gtag('event', eventName, {
            item_id: product.id,
            item_name: product.name,
            price: product.price,
            page_path: '/merch'
        });
    }

    function openProductModal(product) {
        activeProductId = product.id;
        modalImage.src = product.image;
        modalImage.alt = product.name;
        modalTitle.textContent = product.name;
        modalPrice.textContent = product.price;
        modalDescription.textContent = product.description;

        const hasSquareLink = Boolean(product.squareUrl);
        const useSquareEmbed = hasSquareLink && product.squareEmbed;

        if (modalSquareWrap) modalSquareWrap.hidden = !useSquareEmbed;
        if (modalBuy) modalBuy.hidden = !hasSquareLink || useSquareEmbed;
        if (modalUnavailable) modalUnavailable.hidden = hasSquareLink;

        if (useSquareEmbed && modalSquareBuy) {
            modalSquareBuy.href = product.squareUrl;
            modalSquareBuy.setAttribute('aria-label', 'Buy ' + product.name + ' on Square');
        } else if (hasSquareLink && modalBuy) {
            modalBuy.href = product.squareUrl;
            modalBuy.setAttribute('aria-label', 'Buy ' + product.name + ' on Square');
        } else {
            if (modalBuy) modalBuy.removeAttribute('href');
        }

        modal.setAttribute('aria-hidden', 'false');
        modal.hidden = false;
        document.body.classList.add('merch-modal-open');
        trackMerchEvent('view_item', product);
    }

    function closeProductModal() {
        modal.setAttribute('aria-hidden', 'true');
        modal.hidden = true;
        document.body.classList.remove('merch-modal-open');
        activeProductId = null;
    }

    grid.innerHTML = MERCH_PRODUCTS.map(function(product) {
        return (
            '<article class="merch-card" data-product-id="' + product.id + '">' +
                '<button type="button" class="merch-card-button" aria-label="View details for ' + product.name + '">' +
                    '<div class="merch-card-image-wrap">' +
                        '<img src="' + product.image + '" alt="' + product.name + '" class="merch-card-image" loading="lazy">' +
                    '</div>' +
                    '<div class="merch-card-info">' +
                        '<h3 class="merch-card-title">' + product.name + '</h3>' +
                        '<p class="merch-card-desc">' + product.shortDescription + '</p>' +
                        '<span class="merch-card-price">' + product.price + '</span>' +
                        '<span class="merch-card-cta">View Details</span>' +
                    '</div>' +
                '</button>' +
            '</article>'
        );
    }).join('');

    grid.addEventListener('click', function(e) {
        const card = e.target.closest('.merch-card');
        if (!card) return;
        const product = MERCH_PRODUCTS.find(function(p) { return p.id === card.getAttribute('data-product-id'); });
        if (product) openProductModal(product);
    });

    modal.querySelectorAll('[data-merch-close]').forEach(function(el) {
        el.addEventListener('click', closeProductModal);
    });

    if (modalBuy) {
        modalBuy.addEventListener('click', function() {
            const product = MERCH_PRODUCTS.find(function(p) { return p.id === activeProductId; });
            if (product && product.squareUrl) trackMerchEvent('begin_checkout', product);
        });
    }

    if (modalSquareBuy) {
        modalSquareBuy.addEventListener('click', function() {
            const product = MERCH_PRODUCTS.find(function(p) { return p.id === activeProductId; });
            if (product && product.squareUrl) trackMerchEvent('begin_checkout', product);
        });
    }

    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && modal.getAttribute('aria-hidden') === 'false') closeProductModal();
    });
}

// Navigation functionality
document.addEventListener('DOMContentLoaded', function() {
    const navLinks = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('.page-section');
    const VALID_PAGES = ['shows', 'video', 'press', 'merch'];
    let loadEpkPdf = null;
    let lastTrackedPage = null;

    function getUrlForPage(page) {
        const onIndexHtml = /index\.html$/i.test(location.pathname);
        const isFile = location.protocol === 'file:';

        if (page === 'shows') {
            if (onIndexHtml || isFile) {
                return location.pathname.replace(/[?#].*$/, '');
            }
            return '/';
        }
        if (onIndexHtml || isFile) {
            return location.pathname.replace(/[?#].*$/, '') + '?page=' + page;
        }
        return '/?page=' + page;
    }

    function safeReplaceUrl(url) {
        try {
            history.replaceState(null, '', url);
        } catch (err) {
            // file:// and some embedded browsers reject absolute path updates
        }
    }

    function getPagePathForTracking(page) {
        if (page === 'merch') return '/merch';
        return getUrlForPage(page);
    }

    function isMerchPath() {
        return /\/merch\/?$/.test(location.pathname || '');
    }

    function trackVirtualPageview(page) {
        // GA4 SPA tracking: send a virtual page_view on section changes.
        // This keeps your navigation as-is; it just improves analytics attribution.
        if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
        if (page === lastTrackedPage) return;
        lastTrackedPage = page;

        const titles = {
            shows: 'Upcoming Shows',
            video: 'Video & Photos',
            press: 'Press & EPK',
            merch: 'Merch'
        };

        const pageTitle = 'FracturePoint - ' + (titles[page] || 'FracturePoint');
        const pagePath = getPagePathForTracking(page);
        const pageLocation = location.origin + pagePath;

        window.gtag('event', 'page_view', {
            page_title: pageTitle,
            page_location: pageLocation,
            page_path: pagePath
        });
    }

    function showSection(targetPage, updateUrlMode) {
        const page = VALID_PAGES.includes(targetPage) ? targetPage : 'shows';

        navLinks.forEach(l => {
            l.classList.toggle('active', l.getAttribute('data-page') === page);
        });
        sections.forEach(section => {
            section.classList.toggle('active', section.id === page);
        });

        if (page === 'merch') {
            window.scrollTo(0, 0);
        }

        if (page === 'press' && typeof loadEpkPdf === 'function') loadEpkPdf();

        // Keep the homepage clean (/) unless user explicitly deep-linked or clicked a nav item.
        // updateUrlMode:
        // - 'query': always write shareable URL for the page
        // - 'hash': always write #page
        // - 'none': do not change URL
        // - undefined: only write when necessary
        if (updateUrlMode === 'none') {
            trackVirtualPageview(page);
            return;
        }
        if (updateUrlMode === 'hash') {
            safeReplaceUrl(location.pathname + location.search + '#' + page);
            trackVirtualPageview(page);
            return;
        }
        if (updateUrlMode === 'query') {
            safeReplaceUrl(getUrlForPage(page));
            trackVirtualPageview(page);
            return;
        }
        // default behavior: if we're on a deep link already, keep it; otherwise don't add ?page=shows.
        const hasQuery = /[?&]page=(shows|video|press|merch)/.test(location.search || '');
        const hasHash = /^#(shows|video|press|merch)$/.test(location.hash || '');
        if (!hasQuery && !hasHash && !isMerchPath() && page === 'shows') {
            trackVirtualPageview(page);
            return;
        }
        safeReplaceUrl(getUrlForPage(page));
        trackVirtualPageview(page);
    }

    function getPageFromUrl() {
        if (isMerchPath()) return 'merch';
        var m = location.search.match(/[?&]page=(shows|video|press|merch)/);
        if (m) return m[1];
        var h = (location.hash || '').replace(/^#/, '');
        return VALID_PAGES.includes(h) ? h : 'shows';
    }

    function syncFromUrl() {
        const page = getPageFromUrl();
        const hasQuery = /[?&]page=(shows|video|press|merch)/.test(location.search || '');
        const hasHash = /^#(shows|video|press|merch)$/.test(location.hash || '');
        // If the user came in with #press/#video keep the hash; if they came with ?page= keep the query.
        if (hasHash) showSection(page, 'hash');
        else if (hasQuery || isMerchPath()) showSection(page, 'query');
        else showSection(page, 'none');
    }

    function scrollToSetlists() {
        showSection('shows', 'query');
        const target = document.getElementById('past-shows-heading');
        if (!target) return;
        requestAnimationFrame(function() {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    }

    // Wire navigation first so tab clicks always work
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            if (this.getAttribute('data-scroll') === 'past-shows-heading') {
                scrollToSetlists();
                return;
            }
            const page = this.getAttribute('data-page');
            if (!page) return;
            showSection(page, 'query');
        });
    });

    window.addEventListener('hashchange', syncFromUrl);
    window.addEventListener('popstate', syncFromUrl);

    // Process URL (query params survive redirects; hash often does not)
    syncFromUrl();

    try {
        initReleaseCampaign();
    } catch (err) {
        console.error('Release campaign init error:', err);
    }

    try {
        initMerch();
    } catch (err) {
        console.error('Merch init error:', err);
    }

    try {
        initSetlistModal();
    } catch (err) {
        console.error('Setlist modal init error:', err);
    }

    // Load shows data
    Promise.all([fetchShowsData(), fetchSetlists()]).then(function(results) {
        renderShows(results[0].upcomingShows, results[0].pastShows, results[1]);
    });

    // Load media gallery (videos + photos with tabs)
    try {
        initMediaGallery();
    } catch (err) {
        console.error('Media gallery init error:', err);
    }

    // EPK PDF viewer
    loadEpkPdf = initEpkPdfViewer();

    // If we landed on press, trigger PDF load now
    if (getPageFromUrl() === 'press') loadEpkPdf();
});

function initEpkPdfViewer() {
    const EPK_PDF_URL = 'epk/FracturePoint_EPK.pdf?v=20260928b';
    const DEFAULT_SCALE = 0.8575;
    const MIN_SCALE = 0.5;
    const MAX_SCALE = 3;
    const ZOOM_STEP = 0.25;

    const canvas = document.getElementById('epk-pdf-canvas');
    const pageInfo = document.getElementById('epk-page-info');
    const prevBtn = document.getElementById('epk-prev');
    const nextBtn = document.getElementById('epk-next');
    const zoomOutBtn = document.getElementById('epk-zoom-out');
    const zoomInBtn = document.getElementById('epk-zoom-in');

    const fallbackIframe = document.getElementById('epk-pdf-fallback');
    const canvasWrap = canvas?.closest('.epk-pdf-canvas-wrap');
    const navEl = document.querySelector('.epk-pdf-nav');

    function showFallback() {
        if (fallbackIframe) fallbackIframe.style.display = 'block';
        if (canvas) canvas.style.display = 'none';
        if (navEl) navEl.style.display = 'none';
    }

    function showCustomViewer() {
        if (fallbackIframe) fallbackIframe.style.display = 'none';
        if (canvas) canvas.style.display = 'none';
        if (navEl) navEl.style.display = '';
    }

    if (!canvas || typeof pdfjsLib === 'undefined') {
        showFallback();
        return function() {};
    }

    if (!prevBtn || !nextBtn || !zoomOutBtn || !zoomInBtn || !pageInfo) {
        showFallback();
        return function() {};
    }

    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

    let pdfDoc = null;
    let currentPage = 1;
    let scale = DEFAULT_SCALE;
    let totalPages = 0;
    let renderToken = 0;
    let pageCanvases = [];

    function updateButtons() {
        prevBtn.disabled = currentPage <= 1;
        nextBtn.disabled = currentPage >= totalPages;
        zoomOutBtn.disabled = scale <= MIN_SCALE;
        zoomInBtn.disabled = scale >= MAX_SCALE;
    }

    function updatePageInfo() {
        pageInfo.textContent = totalPages ? currentPage + ' / ' + totalPages : '— / —';
    }

    function scrollToPage(pageNumber) {
        const target = pageCanvases[pageNumber - 1];
        if (!target || !canvasWrap) return;
        const top = target.getBoundingClientRect().top - canvasWrap.getBoundingClientRect().top + canvasWrap.scrollTop;
        canvasWrap.scrollTo({ top: Math.max(0, top - 8), behavior: 'smooth' });
    }

    function syncCurrentPageFromScroll() {
        if (!canvasWrap || !pageCanvases.length) return;
        const wrapTop = canvasWrap.getBoundingClientRect().top;
        let best = 1;
        let bestDist = Infinity;
        pageCanvases.forEach((pageCanvas, index) => {
            const dist = Math.abs(pageCanvas.getBoundingClientRect().top - wrapTop);
            if (dist < bestDist) {
                bestDist = dist;
                best = index + 1;
            }
        });
        if (best !== currentPage) {
            currentPage = best;
            updateButtons();
            updatePageInfo();
        }
    }

    async function renderAllPages() {
        if (!pdfDoc || !canvasWrap) return;
        const token = ++renderToken;
        pageCanvases.forEach((pageCanvas) => pageCanvas.remove());
        pageCanvases = [];

        for (let pageNumber = 1; pageNumber <= totalPages; pageNumber++) {
            if (token !== renderToken) return;
            const page = await pdfDoc.getPage(pageNumber);
            if (token !== renderToken) return;

            const viewport = page.getViewport({ scale: scale });
            const pageCanvas = document.createElement('canvas');
            pageCanvas.className = 'epk-pdf-page-canvas';
            pageCanvas.width = viewport.width;
            pageCanvas.height = viewport.height;
            pageCanvas.setAttribute('aria-label', 'Press kit page ' + pageNumber);
            canvasWrap.insertBefore(pageCanvas, fallbackIframe);
            pageCanvases.push(pageCanvas);

            try {
                await page.render({
                    canvasContext: pageCanvas.getContext('2d'),
                    viewport: viewport
                }).promise;
            } catch (e) {
                if (e?.name !== 'RenderingCancelledException') throw e;
            }
        }

        if (token !== renderToken) return;
        updateButtons();
        updatePageInfo();
    }

    async function loadPdf() {
        if (pdfDoc) return; /* already loaded */
        try {
            const loadingTask = pdfjsLib.getDocument(EPK_PDF_URL);
            pdfDoc = await loadingTask.promise;
            totalPages = pdfDoc.numPages;
            currentPage = 1;
            scale = DEFAULT_SCALE;
            showCustomViewer();
            await renderAllPages();
        } catch (err) {
            console.error('EPK PDF load error:', err);
            showFallback();
        }
    }

    if (canvasWrap) {
        canvasWrap.addEventListener('scroll', syncCurrentPageFromScroll, { passive: true });
    }

    prevBtn.addEventListener('click', () => {
        if (currentPage > 1) scrollToPage(currentPage - 1);
    });

    nextBtn.addEventListener('click', () => {
        if (currentPage < totalPages) scrollToPage(currentPage + 1);
    });

    zoomOutBtn.addEventListener('click', async () => {
        if (scale > MIN_SCALE) {
            scale = Math.max(MIN_SCALE, scale - ZOOM_STEP);
            await renderAllPages();
        }
    });

    zoomInBtn.addEventListener('click', async () => {
        if (scale < MAX_SCALE) {
            scale = Math.min(MAX_SCALE, scale + ZOOM_STEP);
            await renderAllPages();
        }
    });

    return loadPdf;
}
