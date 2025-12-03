/**
 * Utils.js - Helper functions for LocalLift
 * Includes QR code generation, recommendations, map preview, and shared utilities
 */

// ============================================================================
// QR CODE GENERATOR - Simple implementation without external library
// ============================================================================

class SimpleQRGenerator {
    static generate(text) {
        // Create a data URL QR using Chart API (free, no key needed)
        // Using qr-server.com API for QR generation
        const encodedText = encodeURIComponent(text);
        const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodedText}`;
        return qrUrl;
    }

    static generateModal(businessName, businessId) {
        const shareUrl = `LocalLift: ${businessName} (ID: ${businessId})`;
        const qrUrl = this.generate(shareUrl);
        const container = document.getElementById('qrCodeContainer');

        if (!container) return;

        container.innerHTML = `
            <div class="qr-content">
                <img src="${qrUrl}" alt="QR Code for ${businessName}" class="qr-image">
                <p class="qr-text">${businessName}</p>
                <p class="qr-id">ID: ${businessId}</p>
            </div>
        `;
    }
}

// ============================================================================
// RECOMMENDATIONS ENGINE - Rule-based recommendations
// ============================================================================

class RecommendationEngine {
    static getRecommendations(selectedBusinessId, limit = 6) {
        if (!APP.selectedBusiness) return [];

        const selectedCategory = APP.selectedBusiness.category;
        const selectedRating = APP.selectedBusiness.rating || 0;

        // Filter businesses: same category, higher or similar rating, not already bookmarked
        const recommendations = APP.businesses
            .filter(b =>
                b.id !== selectedBusinessId &&
                b.category === selectedCategory &&
                b.rating >= (selectedRating - 0.5) &&
                !APP.bookmarks.includes(b.id)
            )
            .sort((a, b) => b.rating - a.rating)
            .slice(0, limit);

        // If not enough, add from other high-rated businesses
        if (recommendations.length < limit) {
            const highRated = APP.businesses
                .filter(b =>
                    b.id !== selectedBusinessId &&
                    !recommendations.find(r => r.id === b.id) &&
                    b.rating >= 4.0 &&
                    !APP.bookmarks.includes(b.id)
                )
                .sort((a, b) => b.rating - a.rating)
                .slice(0, limit - recommendations.length);

            recommendations.push(...highRated);
        }

        return recommendations;
    }

    static renderRecommendations() {
        const container = document.getElementById('recommendationsList');
        if (!container) return;

        const recommendations = this.getRecommendations(
            APP.selectedBusiness?.id,
            6
        );

        if (recommendations.length === 0) {
            container.innerHTML = '<p class="empty-state">No recommendations available right now.</p>';
            return;
        }

        const html = recommendations.map(business => `
            <div class="business-card">
                <div class="card-header" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);">
                    <h3>${sanitizeInput(business.name)}</h3>
                    <span class="category-badge">${business.category}</span>
                </div>
                <div class="card-body">
                    <p class="description">${sanitizeInput(business.description || 'No description available')}</p>
                    <div class="rating">
                        <span class="stars">${'★'.repeat(Math.floor(business.rating))}</span>
                        <span class="rating-text">${business.rating.toFixed(1)}</span>
                        <span class="review-count">(${business.reviewCount || 0} reviews)</span>
                    </div>
                </div>
                <div class="card-footer">
                    <button class="view-btn" onclick="showBusinessModal('${business.id}')">View Details</button>
                </div>
            </div>
        `).join('');

        container.innerHTML = html;
    }
}

// ============================================================================
// MAP PREVIEW - Emoji-based map display
// ============================================================================

class MapPreview {
    static generateMap(businessName, address) {
        const container = document.getElementById('mapPreview');
        if (!container) return;

        // Create a simple emoji-based map preview
        const mapEmojis = ['🏪', '🏬', '🏭', '🏢', '🏛️', '⛪', '🏗️', '🏘️'];
        const randomEmoji = mapEmojis[Math.floor(Math.random() * mapEmojis.length)];

        container.innerHTML = `
            <div class="map-placeholder">
                <div class="map-emoji">${randomEmoji}</div>
                <p class="map-info"><strong>${sanitizeInput(businessName)}</strong></p>
                <p class="map-address">${sanitizeInput(address || 'Address not provided')}</p>
                <p class="map-note">📍 Location preview (add Google Maps integration for full functionality)</p>
            </div>
        `;
    }
}

// ============================================================================
// THEME UTILITIES - Enhanced theme management
// ============================================================================

class ThemeManager {
    static themes = {
        light: {
            primary: '#6366F1',
            secondary: '#EC4899',
            success: '#10B981',
            background: '#FFFFFF',
            text: '#1F2937'
        },
        dark: {
            primary: '#818CF8',
            secondary: '#F472B6',
            success: '#34D399',
            background: '#1F2937',
            text: '#F3F4F6'
        },
        auto: {
            // Uses system preference
        }
    };

    static getCurrentTheme() {
        return localStorage.getItem('localLiftTheme') || 'auto';
    }

    static setTheme(theme) {
        localStorage.setItem('localLiftTheme', theme);

        if (theme === 'auto') {
            const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
        } else {
            document.documentElement.setAttribute('data-theme', theme);
        }

        // Update theme toggle button
        const btn = document.getElementById('themeToggle');
        if (btn) {
            const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
            btn.innerHTML = isDark ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
        }
    }

    static initTheme() {
        const theme = this.getCurrentTheme();
        this.setTheme(theme);

        // Listen for system theme changes if auto is selected
        if (theme === 'auto') {
            window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
                document.documentElement.setAttribute('data-theme', e.matches ? 'dark' : 'light');
            });
        }
    }
}

// ============================================================================
// EXPORT UTILITIES - Enhanced data export
// ============================================================================

class ExportUtilities {
    static escapeCSV(str) {
        if (!str) return '""';
        str = String(str);
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
            return '"' + str.replace(/"/g, '""') + '"';
        }
        return '"' + str + '"';
    }

    static generateCSV() {
        // Header
        let csv = 'Name,Category,Rating,Reviews,Phone,Address,Website,Deals\n';

        // Data rows
        APP.businesses.forEach(business => {
            const deals = Array.isArray(business.deals) ? business.deals.join(';') : '';
            csv += [
                this.escapeCSV(business.name),
                this.escapeCSV(business.category),
                this.escapeCSV(business.rating?.toFixed(1) || '0'),
                this.escapeCSV(business.reviewCount || 0),
                this.escapeCSV(business.phone),
                this.escapeCSV(business.address),
                this.escapeCSV(business.website),
                this.escapeCSV(deals)
            ].join(',') + '\n';
        });

        return csv;
    }

    static downloadCSV() {
        const csv = this.generateCSV();
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);

        link.setAttribute('href', url);
        link.setAttribute('download', `locallift-businesses-${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    static downloadJSON() {
        const data = {
            exportDate: new Date().toISOString(),
            version: '1.0',
            businesses: APP.businesses,
            bookmarks: APP.bookmarks,
            reviews: APP.reviews,
            totalStats: {
                totalBusinesses: APP.businesses.length,
                totalReviews: Object.values(APP.reviews).reduce((sum, arr) => sum + arr.length, 0),
                averageRating: (APP.businesses.reduce((sum, b) => sum + (b.rating || 0), 0) / APP.businesses.length).toFixed(2)
            }
        };

        const json = JSON.stringify(data, null, 2);
        const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);

        link.setAttribute('href', url);
        link.setAttribute('download', `locallift-backup-${new Date().toISOString().split('T')[0]}.json`);
        link.style.visibility = 'hidden';

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
}

// ============================================================================
// ANALYTICS UTILITIES - Enhanced analytics
// ============================================================================

class AnalyticsHelper {
    static calculateStats() {
        return {
            totalBusinesses: APP.businesses.length,
            averageRating: APP.businesses.length > 0
                ? (APP.businesses.reduce((sum, b) => sum + (b.rating || 0), 0) / APP.businesses.length).toFixed(2)
                : 0,
            totalReviews: Object.values(APP.reviews).reduce((sum, arr) => sum + arr.length, 0),
            dealsCount: APP.businesses.filter(b => b.deals && b.deals.length > 0).length,
            categoryBreakdown: this.getCategoryBreakdown()
        };
    }

    static getCategoryBreakdown() {
        const categories = {};
        APP.businesses.forEach(b => {
            categories[b.category] = (categories[b.category] || 0) + 1;
        });
        return categories;
    }

    static renderCategoryBreakdown() {
        const breakdown = this.getCategoryBreakdown();
        const container = document.getElementById('categoryBreakdown');
        if (!container) return;

        const categoryEmojis = {
            'food': '🍽️',
            'retail': '🛍️',
            'services': '🔧',
            'wellness': '💪',
            'education': '📚',
            'entertainment': '🎭'
        };

        const html = Object.entries(breakdown)
            .sort((a, b) => b[1] - a[1])
            .map(([category, count]) => `
                <div class="category-item">
                    <span class="category-emoji">${categoryEmojis[category] || '📍'}</span>
                    <span class="category-name">${category.charAt(0).toUpperCase() + category.slice(1)}</span>
                    <span class="category-count">${count}</span>
                </div>
            `).join('');

        container.innerHTML = html || '<p>No categories yet</p>';
    }
}

// ============================================================================
// NOTIFICATION UTILITIES - User feedback
// ============================================================================

class Notifications {
    static show(message, type = 'info', duration = 3000) {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <p>${sanitizeInput(message)}</p>
        `;

        document.body.appendChild(notification);

        // Trigger animation
        setTimeout(() => {
            notification.classList.add('show');
        }, 10);

        // Remove after duration
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, duration);
    }

    static success(message) {
        this.show(message, 'success');
    }

    static error(message) {
        this.show(message, 'error', 4000);
    }

    static info(message) {
        this.show(message, 'info');
    }
}

// ============================================================================
// VALIDATION UTILITIES - Additional validators
// ============================================================================

class ValidationUtils {
    static validateEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    }

    static validatePhone(phone) {
        // Accepts various phone formats
        const re = /^[\d\s()+-]+$/;
        return re.test(phone) && phone.replace(/\D/g, '').length >= 10;
    }

    static validateURL(url) {
        try {
            new URL(url);
            return true;
        } catch {
            return false;
        }
    }

    static sanitizeName(name) {
        return name
            .trim()
            .replace(/[<>{}]/g, '')
            .replace(/script/gi, '');
    }
}

// ============================================================================
// PERFORMANCE UTILITIES - Optimization helpers
// ============================================================================

class PerformanceUtils {
    static measureTime(label, fn) {
        const start = performance.now();
        const result = fn();
        const end = performance.now();
        console.log(`${label}: ${(end - start).toFixed(2)}ms`);
        return result;
    }

    static debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    static throttle(func, limit) {
        let inThrottle;
        return function (...args) {
            if (!inThrottle) {
                func.apply(this, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }
}

// ============================================================================
// DATA UTILITIES - Data manipulation helpers
// ============================================================================

class DataUtils {
    static deepClone(obj) {
        return JSON.parse(JSON.stringify(obj));
    }

    static groupBy(array, key) {
        return array.reduce((result, item) => {
            const group = item[key];
            if (!result[group]) result[group] = [];
            result[group].push(item);
            return result;
        }, {});
    }

    static sortBy(array, key, ascending = true) {
        return [...array].sort((a, b) => {
            if (ascending) return a[key] > b[key] ? 1 : -1;
            return a[key] < b[key] ? 1 : -1;
        });
    }

    static filterBy(array, key, value) {
        return array.filter(item => item[key] === value);
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    ThemeManager.initTheme();
});
