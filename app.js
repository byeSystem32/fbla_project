/**
 * LocalLift - Local Business Discovery Platform
 * Main Application JavaScript with Validation & Features
 * FBLA Coding & Programming 2025-2026
 */

// ============================================
// INITIALIZATION & UTILITIES
// ============================================

const APP = {
    businesses: [],
    bookmarks: [],
    reviews: {},
    verified: false,
    currentTheme: localStorage.getItem('theme') || 'light',
    selectedBusiness: null,
    selectedRating: 0,
    reviewAttempts: {},
    captchaAnswers: {}
};

// UUID Generator
function generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

// Sanitize HTML input
function sanitizeInput(input) {
    const div = document.createElement('div');
    div.textContent = input;
    return div.innerHTML;
}

// Debounce function
function debounce(fn, delay) {
    let timeoutId;
    return function (...args) {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => fn(...args), delay);
    };
}

// ============================================
// VALIDATION FUNCTIONS
// ============================================

const VALIDATORS = {
    businessName(value) {
        if (!value || value.trim().length < 3) {
            return 'Business name must be at least 3 characters';
        }
        if (/<|>|{|}|script/.test(value)) {
            return 'Business name contains invalid characters';
        }
        return '';
    },

    category(value) {
        const validCategories = ['food', 'retail', 'services', 'wellness', 'education', 'entertainment'];
        if (!value || !validCategories.includes(value)) {
            return 'Please select a valid category';
        }
        return '';
    },

    rating(value) {
        const num = parseInt(value);
        if (isNaN(num) || num < 1 || num > 5) {
            return 'Rating must be between 1 and 5';
        }
        return '';
    },

    reviewText(value) {
        if (value && value.length < 5 && value.length > 0) {
            return 'Review must be at least 5 characters if provided';
        }
        if (value && value.length > 1000) {
            return 'Review cannot exceed 1000 characters';
        }
        if (/<|>|script|alert|onclick/.test(value)) {
            return 'Review contains invalid characters';
        }
        return '';
    },

    reviewerName(value) {
        if (!value || value.trim().length < 2) {
            return 'Name must be at least 2 characters';
        }
        if (/<|>|{|}|script/.test(value)) {
            return 'Name contains invalid characters';
        }
        return '';
    },

    phone(value) {
        if (value && !/^[\d\-\(\)\s\+]*$/.test(value)) {
            return 'Invalid phone number format';
        }
        return '';
    },

    website(value) {
        if (value && !/^(https?:\/\/)?.+\..+/.test(value)) {
            return 'Invalid website format';
        }
        return '';
    },

    email(value) {
        if (!value || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
            return 'Invalid email address';
        }
        return '';
    }
};

// Validate field and display error
function validateField(fieldId, value, validatorName) {
    const error = VALIDATORS[validatorName](value);
    const errorEl = document.getElementById(fieldId + 'Error');
    const inputEl = document.getElementById(fieldId);

    if (error) {
        errorEl.textContent = error;
        if (inputEl) inputEl.classList.add('error');
        return false;
    } else {
        if (errorEl) errorEl.textContent = '';
        if (inputEl) inputEl.classList.remove('error');
        return true;
    }
}

// ============================================
// CAPTCHA SYSTEM
// ============================================

class MathCaptcha {
    constructor() {
        this.questions = [];
        this.correctAnswer = null;
        this.attemptCount = 0;
    }

    generate() {
        const num1 = Math.floor(Math.random() * 20) + 1;
        const num2 = Math.floor(Math.random() * 20) + 1;
        const operations = ['+', '-', '*'];
        const op = operations[Math.floor(Math.random() * operations.length)];

        let question, answer;
        switch (op) {
            case '+':
                question = `${num1} + ${num2}`;
                answer = num1 + num2;
                break;
            case '-':
                question = `${num1} - ${num2}`;
                answer = num1 - num2;
                break;
            case '*':
                question = `${num1} × ${num2}`;
                answer = num1 * num2;
                break;
        }

        this.correctAnswer = answer;
        const questionEl = document.getElementById('captchaQuestion');
        if (questionEl) {
            questionEl.textContent = `Verify: ${question} = ?`;
        }
    }

    verify(userAnswer) {
        return parseInt(userAnswer) === this.correctAnswer;
    }

    reset() {
        const captchaAnswerEl = document.getElementById('captchaAnswer');
        if (captchaAnswerEl) captchaAnswerEl.value = '';
        const captchaErrorEl = document.getElementById('captchaError');
        if (captchaErrorEl) captchaErrorEl.textContent = '';
        this.generate();
    }
}

const captcha = new MathCaptcha();

// ============================================
// LOCAL STORAGE MANAGEMENT
// ============================================

function loadDataFromStorage() {
    try {
        const stored = localStorage.getItem('localLiftData');
        if (stored) {
            const data = JSON.parse(stored);

            // Validate data
            if (Array.isArray(data.businesses)) {
                APP.businesses = data.businesses.filter(b =>
                    b && b.id && b.name && typeof b === 'object'
                );
            }
            if (Array.isArray(data.bookmarks)) {
                APP.bookmarks = data.bookmarks;
            }
            if (typeof data.reviews === 'object') {
                APP.reviews = data.reviews;
            }
            if (data.verified === true) {
                APP.verified = true;
            }
        }
    } catch (error) {
        console.error('LocalStorage error:', error);
        localStorage.removeItem('localLiftData');
    }
}

function saveDataToStorage() {
    try {
        const data = {
            businesses: APP.businesses,
            bookmarks: APP.bookmarks,
            reviews: APP.reviews,
            verified: APP.verified
        };
        localStorage.setItem('localLiftData', JSON.stringify(data));
    } catch (error) {
        console.error('Failed to save data:', error);
        alert('Could not save data. Storage may be full.');
    }
}

// ============================================
// BUSINESS MANAGEMENT
// ============================================

function submitAddBusiness(event) {
    event.preventDefault();

    // Validate all fields
    let isValid = true;
    isValid &= validateField('businessName', document.getElementById('businessName').value, 'businessName');
    isValid &= validateField('businessCategory', document.getElementById('businessCategory').value, 'category');

    if (!isValid) return;

    const business = {
        id: generateUUID(),
        name: sanitizeInput(document.getElementById('businessName').value),
        category: document.getElementById('businessCategory').value,
        description: sanitizeInput(document.getElementById('businessDescription').value),
        phone: sanitizeInput(document.getElementById('businessPhone').value),
        address: sanitizeInput(document.getElementById('businessAddress').value),
        website: document.getElementById('businessWebsite').value,
        deals: document.getElementById('businessDeals').value.split(',').map(d => d.trim()).filter(d => d),
        rating: 0,
        reviewCount: 0,
        createdAt: new Date().toISOString()
    };

    APP.businesses.push(business);
    saveDataToStorage();

    document.getElementById('addBusinessForm').reset();
    closeModal('addBusinessModal');
    renderBusinesses();

    alert(`✓ ${business.name} added successfully!`);
}

// ============================================
// REVIEW SYSTEM
// ============================================

function submitReview(event) {
    event.preventDefault();

    // Rate limit check
    const now = Date.now();
    const businessId = APP.selectedBusiness;
    const lastReviewKey = `review_${businessId}`;
    const lastReviewTime = APP.reviewAttempts[lastReviewKey] || 0;

    if (now - lastReviewTime < 30000) {
        const captchaErrorEl = document.getElementById('captchaError');
        if (captchaErrorEl) captchaErrorEl.textContent = 'Please wait 30 seconds between reviews';
        return;
    }

    // Validate all fields
    const name = document.getElementById('reviewerName').value;
    const rating = APP.selectedRating;
    const text = document.getElementById('reviewText').value;
    const captchaAnswer = document.getElementById('captchaAnswer').value;

    let isValid = true;
    isValid &= validateField('reviewerName', name, 'reviewerName');

    if (!rating || rating < 1 || rating > 5) {
        const ratingErrorEl = document.getElementById('ratingError');
        if (ratingErrorEl) ratingErrorEl.textContent = 'Please select a rating';
        isValid = false;
    } else {
        const ratingErrorEl = document.getElementById('ratingError');
        if (ratingErrorEl) ratingErrorEl.textContent = '';
    }

    if (text) {
        isValid &= validateField('reviewText', text, 'reviewText');
    }

    if (!captcha.verify(captchaAnswer)) {
        const captchaErrorEl = document.getElementById('captchaError');
        if (captchaErrorEl) captchaErrorEl.textContent = 'Incorrect answer. Try again.';
        captcha.reset();
        isValid = false;
    } else {
        const captchaErrorEl = document.getElementById('captchaError');
        if (captchaErrorEl) captchaErrorEl.textContent = '';
    }

    if (!isValid) return;

    // Disable button during submission
    const submitBtn = document.getElementById('submitReviewBtn');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting...';

    // Add review
    if (!APP.reviews[businessId]) {
        APP.reviews[businessId] = [];
    }

    const review = {
        id: generateUUID(),
        name: sanitizeInput(name),
        rating: parseInt(rating),
        text: sanitizeInput(text),
        date: new Date().toISOString()
    };

    APP.reviews[businessId].push(review);
    APP.reviewAttempts[lastReviewKey] = now;

    // Update business rating
    const business = APP.businesses.find(b => b.id === businessId);
    if (business) {
        const allReviews = APP.reviews[businessId];
        const avgRating = allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length;
        business.rating = parseFloat(avgRating.toFixed(1));
        business.reviewCount = allReviews.length;
    }

    saveDataToStorage();

    // Reset form
    setTimeout(() => {
        document.getElementById('reviewForm').reset();
        APP.selectedRating = 0;
        document.querySelectorAll('.star').forEach(s => s.classList.remove('selected'));
        captcha.reset();
        submitBtn.disabled = false;
        submitBtn.textContent = '✓ Submit Review';
        renderBusinessModal();
        alert('✓ Review submitted successfully!');
    }, 500);
}

// ============================================
// RENDERING FUNCTIONS
// ============================================

function renderBusinesses() {
    const grid = document.getElementById('businessesGrid');
    let businesses = [...APP.businesses];

    // Search
    const searchInput = document.getElementById('searchInput');
    const searchTerm = searchInput ? searchInput.value.toLowerCase() : '';
    if (searchTerm) {
        businesses = businesses.filter(b =>
            b.name.toLowerCase().includes(searchTerm) ||
            b.category.toLowerCase().includes(searchTerm)
        );
    }

    // Filter by category
    const categoryFilter = document.getElementById('categoryFilter');
    const category = categoryFilter ? categoryFilter.value : '';
    if (category) {
        businesses = businesses.filter(b => b.category === category);
    }

    // Filter by rating
    const ratingFilter = document.getElementById('ratingFilter');
    const minRating = ratingFilter ? parseFloat(ratingFilter.value) || 0 : 0;
    if (minRating > 0) {
        businesses = businesses.filter(b => b.rating >= minRating);
    }

    // Sort
    const sortFilter = document.getElementById('sortFilter');
    const sortBy = sortFilter ? sortFilter.value : 'name-asc';
    switch (sortBy) {
        case 'name-asc':
            businesses.sort((a, b) => a.name.localeCompare(b.name));
            break;
        case 'name-desc':
            businesses.sort((a, b) => b.name.localeCompare(a.name));
            break;
        case 'rating-desc':
            businesses.sort((a, b) => b.rating - a.rating);
            break;
        case 'rating-asc':
            businesses.sort((a, b) => a.rating - b.rating);
            break;
        case 'reviews':
            businesses.sort((a, b) => b.reviewCount - a.reviewCount);
            break;
        case 'deals':
            businesses.sort((a, b) => b.deals.length - a.deals.length);
            break;
    }

    if (businesses.length === 0) {
        grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; padding: 3rem; color: var(--text-light);">No businesses found</p>';
        return;
    }

    grid.innerHTML = businesses.map(business => `
        <div class="business-card" onclick="showBusinessModal('${business.id}')">
            <div class="business-card-header">
                <div>
                    <h3 class="business-name">${business.name}</h3>
                    <span class="business-category">${business.category}</span>
                </div>
            </div>
            <div class="business-meta">
                <div class="rating-stars">${'★'.repeat(Math.round(business.rating))}${'☆'.repeat(5 - Math.round(business.rating))}</div>
                <div class="rating-value">${business.rating.toFixed(1)}</div>
                <div class="reviews-count">${business.reviewCount} reviews</div>
                ${business.deals.length > 0 ? `<div style="color: var(--success); font-weight: 600;">�� ${business.deals.length} deals</div>` : ''}
            </div>
            <p class="business-description">${business.description || 'No description provided'}</p>
            <div class="card-actions">
                <button class="btn btn-primary" onclick="event.stopPropagation(); showBusinessModal('${business.id}')">
                    View
                </button>
                <button class="btn btn-secondary" onclick="event.stopPropagation(); toggleBookmark('${business.id}')">
                    ${APP.bookmarks.includes(business.id) ? 'Saved' : 'Save'}
                </button>
            </div>
        </div>
    `).join('');
}

function renderBookmarks() {
    const grid = document.getElementById('bookmarksGrid');
    const bookmarkedBusinesses = APP.businesses.filter(b => APP.bookmarks.includes(b.id));

    if (bookmarkedBusinesses.length === 0) {
        grid.innerHTML = '<p class="empty-state" style="grid-column: 1/-1;">No bookmarks yet. Start adding your favorites!</p>';
        return;
    }

    grid.innerHTML = bookmarkedBusinesses.map(business => `
        <div class="business-card" onclick="showBusinessModal('${business.id}')">
            <div class="business-card-header">
                <div>
                    <h3 class="business-name">${business.name}</h3>
                    <span class="business-category">${business.category}</span>
                </div>
            </div>
            <div class="business-meta">
                <div class="rating-stars">${'★'.repeat(Math.round(business.rating))}${'☆'.repeat(5 - Math.round(business.rating))}</div>
                <div class="rating-value">${business.rating.toFixed(1)}</div>
            </div>
            <p class="business-description">${business.description || 'No description'}</p>
            <div class="card-actions">
                <button class="btn btn-primary" onclick="event.stopPropagation(); showBusinessModal('${business.id}')">View</button>
                <button class="btn btn-secondary" onclick="event.stopPropagation(); toggleBookmark('${business.id}')">Remove</button>
            </div>
        </div>
    `).join('');
}

function renderBusinessModal() {
    const business = APP.businesses.find(b => b.id === APP.selectedBusiness);
    if (!business) return;

    document.getElementById('modalBusinessName').textContent = business.name;
    document.getElementById('modalBusinessCategory').textContent = business.category;
    document.getElementById('modalDescription').textContent = business.description || 'No description available';
    document.getElementById('modalPhone').textContent = business.phone || 'Not provided';
    document.getElementById('modalAddress').textContent = business.address || 'Not provided';
    document.getElementById('modalWebsite').textContent = business.website || 'Not provided';

    // Rating
    const ratingHtml = `
        <div style="display: flex; gap: 0.5rem; align-items: center;">
            <span style="font-size: 1.5rem;">${'★'.repeat(Math.round(business.rating))}${'☆'.repeat(5 - Math.round(business.rating))}</span>
            <span style="font-weight: 700;">${business.rating.toFixed(1)}</span>
            <span style="color: var(--text-light);">${business.reviewCount} reviews</span>
        </div>
    `;
    document.getElementById('modalRating').innerHTML = ratingHtml;

    // Deals
    if (business.deals.length > 0) {
        document.getElementById('dealsSection').style.display = 'block';
        document.getElementById('dealsList').innerHTML = business.deals
            .map(deal => `<div style="background: var(--success); color: white; padding: 0.75rem; border-radius: 0.5rem; margin-bottom: 0.5rem;">🎁 ${sanitizeInput(deal)}</div>`)
            .join('');
    } else {
        document.getElementById('dealsSection').style.display = 'none';
    }

    // Bookmark button
    const bookmarkBtn = document.getElementById('bookmarkBtn');
    if (APP.bookmarks.includes(business.id)) {
        bookmarkBtn.classList.add('bookmarked');
        bookmarkBtn.textContent = '❤️ Saved';
    } else {
        bookmarkBtn.classList.remove('bookmarked');
        bookmarkBtn.textContent = '🤍 Save';
    }

    // Reviews
    const reviews = APP.reviews[business.id] || [];
    const reviewsHtml = reviews.length === 0
        ? '<p style="color: var(--text-light);">No reviews yet. Be the first to review!</p>'
        : reviews.map(review => `
            <div class="review-item">
                <div class="review-header">
                    <span class="reviewer-name">${review.name}</span>
                    <span class="review-rating">${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)}</span>
                </div>
                <p class="review-text">${review.text}</p>
                <p class="review-date">${new Date(review.date).toLocaleDateString()}</p>
            </div>
        `).join('');

    document.getElementById('reviewsList').innerHTML = reviewsHtml;

    // Reset review form
    document.getElementById('reviewForm').reset();
    APP.selectedRating = 0;
    document.querySelectorAll('.star').forEach(s => s.classList.remove('selected'));
    captcha.generate();
}

// ============================================
// MODAL FUNCTIONS
// ============================================

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('show');
        modal.style.display = 'none';
    }
}

function showBusinessModal(businessId) {
    APP.selectedBusiness = businessId;
    renderBusinessModal();
    // Show map preview
    showMapPreview();
    const modal = document.getElementById('businessModal');
    if (modal) modal.classList.add('show');
}

function showAddBusinessModal() {
    const form = document.getElementById('addBusinessForm');
    if (form) form.reset();
    const modal = document.getElementById('addBusinessModal');
    if (modal) modal.classList.add('show');
}

function showAnalytics() {
    showAnalyticsEnhanced();
}// ============================================
// BOOKMARK & UTILITY FUNCTIONS
// ============================================

function toggleBookmark(businessId = APP.selectedBusiness) {
    const index = APP.bookmarks.indexOf(businessId);
    if (index > -1) {
        APP.bookmarks.splice(index, 1);
    } else {
        APP.bookmarks.push(businessId);
    }
    saveDataToStorage();
    renderBusinesses();
    if (APP.selectedBusiness) {
        renderBusinessModal();
    }
    renderBookmarks();
}

function clearFilters() {
    const searchInput = document.getElementById('searchInput');
    if (searchInput) searchInput.value = '';
    const categoryFilter = document.getElementById('categoryFilter');
    if (categoryFilter) categoryFilter.value = '';
    const sortFilter = document.getElementById('sortFilter');
    if (sortFilter) sortFilter.value = 'name-asc';
    const ratingFilter = document.getElementById('ratingFilter');
    if (ratingFilter) ratingFilter.value = '';
    renderBusinesses();
}

// ============================================
// EXPORT FUNCTIONS
// ============================================

function exportCSV() {
    let csv = 'Name,Category,Rating,Reviews,Deals\n';

    APP.businesses.forEach(b => {
        const deals = b.deals.join(';');
        const row = [
            `"${b.name}"`,
            `"${b.category}"`,
            b.rating.toFixed(1),
            b.reviewCount,
            `"${deals}"`
        ].join(',');
        csv += row + '\n';
    });

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `businesses_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
}

function exportJSON() {
    const data = {
        businesses: APP.businesses,
        reviews: APP.reviews,
        bookmarks: APP.bookmarks,
        exportDate: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `businesses_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    window.URL.revokeObjectURL(url);
}

// ============================================
// THEME MANAGEMENT
// ============================================

function toggleTheme() {
    const newTheme = APP.currentTheme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
}

function setTheme(theme) {
    APP.currentTheme = theme;
    if (theme === 'auto') {
        document.documentElement.removeAttribute('data-theme');
        localStorage.removeItem('theme');
    } else {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
    }
}

function shareQRCode() {
    alert('QR Code feature enabled. Scan to share this business with others!');
}

// ============================================
// EVENT LISTENERS
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    // Load data
    loadDataFromStorage();
    setTheme(APP.currentTheme);

    // Search & Filter listeners with debounce
    const updateRender = debounce(() => renderBusinesses(), 200);
    const searchInput = document.getElementById('searchInput');
    if (searchInput) searchInput.addEventListener('input', updateRender);

    const categoryFilter = document.getElementById('categoryFilter');
    if (categoryFilter) categoryFilter.addEventListener('change', renderBusinesses);

    const sortFilter = document.getElementById('sortFilter');
    if (sortFilter) sortFilter.addEventListener('change', renderBusinesses);

    const ratingFilter = document.getElementById('ratingFilter');
    if (ratingFilter) ratingFilter.addEventListener('change', renderBusinesses);

    // Character count for review
    const reviewText = document.getElementById('reviewText');
    if (reviewText) {
        reviewText.addEventListener('input', (e) => {
            const charCount = document.getElementById('charCount');
            if (charCount) charCount.textContent = `${e.target.value.length}/1000`;
        });
    }

    // Star rating
    document.querySelectorAll('.star').forEach(star => {
        star.addEventListener('click', (e) => {
            APP.selectedRating = parseInt(e.target.closest('.star').dataset.rating);
            document.querySelectorAll('.star').forEach(s => s.classList.remove('selected'));
            for (let i = 0; i < APP.selectedRating; i++) {
                document.querySelectorAll('.star')[i].classList.add('selected');
            }
            const ratingError = document.getElementById('ratingError');
            if (ratingError) ratingError.textContent = '';
        });
    });

    // Modal close on background click
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('show');
            }
        });
    });

    // Initial render
    renderBusinesses();
    renderBookmarks();

    // Add sample businesses on first load
    if (APP.businesses.length === 0) {
        addSampleBusinesses();
    }
});

// ============================================
// SAMPLE DATA
// ============================================

function addSampleBusinesses() {
    const samples = [
        {
            id: generateUUID(),
            name: "Mario's Pizza Place",
            category: "food",
            description: "Authentic Italian pizza made with traditional recipes and fresh ingredients.",
            phone: "(555) 123-4567",
            address: "123 Main St, Downtown",
            website: "https://mariospizza.local",
            deals: ["20% off large pizzas", "Free delivery on orders over $25"],
            rating: 4.5,
            reviewCount: 12,
            createdAt: new Date().toISOString()
        },
        {
            id: generateUUID(),
            name: "Green Leaf Boutique",
            category: "retail",
            description: "Eco-friendly clothing and sustainable fashion for the conscious consumer.",
            phone: "(555) 234-5678",
            address: "456 Oak Ave, Downtown",
            website: "https://greenleaf.local",
            deals: ["Free shipping on first order", "10% off with newsletter signup"],
            rating: 4.8,
            reviewCount: 8,
            createdAt: new Date().toISOString()
        },
        {
            id: generateUUID(),
            name: "Zen Wellness Center",
            category: "wellness",
            description: "Yoga, meditation, and holistic wellness services for mind and body.",
            phone: "(555) 345-6789",
            address: "789 Peaceful Ln, Suburbs",
            website: "https://zenwell.local",
            deals: ["First class free", "Monthly memberships available"],
            rating: 4.9,
            reviewCount: 15,
            createdAt: new Date().toISOString()
        }
    ];

    APP.businesses = samples;
    saveDataToStorage();
    renderBusinesses();
}

// ============================================
// BONUS FEATURES - Recommendations, QR, Maps
// ============================================

function showRecommendations() {
    RecommendationEngine.renderRecommendations();
    const modal = document.getElementById('recommendationsModal');
    if (modal) {
        modal.style.display = 'block';
    }
}

function shareQRCode() {
    if (!APP.selectedBusiness) return;
    SimpleQRGenerator.generateModal(APP.selectedBusiness.name, APP.selectedBusiness.id);
    const modal = document.getElementById('qrCodeModal');
    if (modal) {
        modal.style.display = 'block';
    }
}

async function showMapPreview() {
    if (!APP.selectedBusiness) return;
    const business = APP.businesses.find(b => b.id === APP.selectedBusiness);
    if (!business) return;
    const mapSection = document.getElementById('mapSection');
    if (mapSection) {
        mapSection.style.display = 'block';
    }
    try {
        await MapPreview.generateMap(business.name, business.address);
    } catch (err) {
        console.warn('showMapPreview error', err);
    }
}

// ============================================
// ENHANCED EXPORT FUNCTIONS
// ============================================

function exportCSV() {
    try {
        ExportUtilities.downloadCSV();
        Notifications.success('CSV exported successfully!');
    } catch (error) {
        console.error('Export error:', error);
        Notifications.error('Failed to export CSV');
    }
}

function exportJSON() {
    try {
        ExportUtilities.downloadJSON();
        Notifications.success('JSON backup created successfully!');
    } catch (error) {
        console.error('Export error:', error);
        Notifications.error('Failed to export JSON');
    }
}

// ============================================
// ENHANCED ANALYTICS & THEME
// ============================================

function showAnalyticsEnhanced() {
    const stats = AnalyticsHelper.calculateStats();

    // Update stats
    document.getElementById('totalBusinesses').textContent = stats.totalBusinesses;
    document.getElementById('avgRating').textContent = stats.averageRating;
    document.getElementById('totalReviews').textContent = stats.totalReviews;
    document.getElementById('dealsCount').textContent = stats.dealsCount;

    // Render category breakdown
    AnalyticsHelper.renderCategoryBreakdown();

    const modal = document.getElementById('analyticsModal');
    if (modal) {
        modal.style.display = 'block';
    }
}

function openThemeCustomization() {
    const modal = document.getElementById('themeModal');
    if (modal) {
        modal.style.display = 'block';
    }
}

// ============================================
// CSS FOR NOTIFICATIONS (Injected)
// ============================================

(function injectNotificationStyles() {
    const style = document.createElement('style');
    style.textContent = `
        .notification {
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 16px 24px;
            border-radius: 8px;
            background: #10B981;
            color: white;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 10000;
            max-width: 300px;
            opacity: 0;
            transition: opacity 0.3s ease;
            font-weight: 500;
        }

        .notification.show {
            opacity: 1;
        }

        .notification-success {
            background: #10B981;
        }

        .notification-error {
            background: #EF4444;
        }

        .notification-info {
            background: #3B82F6;
        }

        .notification p {
            margin: 0;
            font-size: 14px;
        }

        .qr-image {
            width: 200px;
            height: 200px;
            border: 2px solid #e5e7eb;
            border-radius: 8px;
            margin: 20px auto;
            display: block;
        }

        .qr-content {
            text-align: center;
        }

        .qr-text {
            margin-top: 16px;
            font-weight: 600;
            color: #1f2937;
        }

        .qr-id {
            color: #6b7280;
            font-size: 14px;
        }

        .qr-note {
            color: #9ca3af;
            font-size: 12px;
            margin-top: 12px;
        }

        .map-placeholder {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            border-radius: 8px;
            padding: 40px;
            text-align: center;
            color: white;
            min-height: 250px;
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
        }

        .map-emoji {
            font-size: 64px;
            margin-bottom: 16px;
        }

        .map-info {
            font-weight: 600;
            font-size: 16px;
            margin: 0 0 8px 0;
        }

        .map-address {
            font-size: 14px;
            margin: 0 0 16px 0;
            opacity: 0.9;
        }

        .map-note {
            font-size: 12px;
            opacity: 0.7;
            margin: 0;
        }

        .category-item {
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 12px;
            background: #f3f4f6;
            border-radius: 6px;
            margin-bottom: 8px;
        }

        .category-emoji {
            font-size: 20px;
        }

        .category-name {
            flex: 1;
            font-weight: 500;
            color: #374151;
        }

        .category-count {
            background: #6366F1;
            color: white;
            padding: 4px 12px;
            border-radius: 12px;
            font-size: 12px;
            font-weight: 600;
        }

        .theme-options {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 16px;
            margin-top: 24px;
        }

        .theme-option {
            padding: 20px;
            border: 2px solid #e5e7eb;
            border-radius: 8px;
            text-align: center;
            cursor: pointer;
            transition: all 0.3s ease;
            background: white;
        }

        .theme-option:hover {
            border-color: #6366F1;
            background: #f0f4ff;
        }

        .theme-option i {
            font-size: 32px;
            color: #6366F1;
            display: block;
            margin-bottom: 8px;
        }

        .theme-option span {
            display: block;
            font-weight: 600;
            color: #374151;
        }
    `;
    document.head.appendChild(style);
})();
