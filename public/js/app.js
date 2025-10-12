// Global variables
let currentUser = null;
let currentProperty = null;

// API Base URL
const API_BASE = '/api';

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    checkAuthStatus();
    loadProperties();
    setupEventListeners();
});

// Check authentication status
async function checkAuthStatus() {
    try {
        const response = await fetch(`${API_BASE}/auth/me`);
        if (response.ok) {
            const data = await response.json();
            if (data.success) {
                currentUser = data.user;
                updateUIForLoggedInUser();
            }
        }
    } catch (error) {
        console.log('User not logged in');
    }
}

// Update UI for logged in user
function updateUIForLoggedInUser() {
    if (currentUser) {
        document.getElementById('nav-auth').style.display = 'none';
        document.getElementById('nav-user').style.display = 'block';
        document.getElementById('user-name').textContent = currentUser.name;
        
        // Update dashboard link based on role
        const dashboardLink = document.getElementById('dashboard-link');
        if (currentUser.role === 'admin') {
            dashboardLink.href = 'dashboard.html#admin';
        } else if (currentUser.role === 'owner') {
            dashboardLink.href = 'dashboard.html#properties';
        } else {
            dashboardLink.href = 'dashboard.html#bookings';
        }
    }
}

// Setup event listeners
function setupEventListeners() {
    // Navigation toggle for mobile
    const navToggle = document.getElementById('nav-toggle');
    const navMenu = document.getElementById('nav-menu');
    
    if (navToggle && navMenu) {
        navToggle.addEventListener('click', () => {
            navMenu.classList.toggle('active');
        });
    }

    // Login form
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }

    // Register form
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }

    // Search functionality
    const searchLocation = document.getElementById('search-location');
    const searchPrice = document.getElementById('search-price');
    
    if (searchLocation) {
        searchLocation.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                searchProperties();
            }
        });
    }
    
    if (searchPrice) {
        searchPrice.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                searchProperties();
            }
        });
    }
}

// Handle login
async function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
        const response = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (data.success) {
            currentUser = data.user;
            updateUIForLoggedInUser();
            closeModal('loginModal');
            showNotification('Login successful!', 'success');
            
            // Redirect to dashboard
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1000);
        } else {
            showNotification(data.message, 'error');
        }
    } catch (error) {
        showNotification('Login failed. Please try again.', 'error');
    }
}

// Handle register
async function handleRegister(e) {
    e.preventDefault();
    
    const name = document.getElementById('register-name').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;
    const role = document.getElementById('register-role').value;

    try {
        const response = await fetch(`${API_BASE}/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ name, email, password, role })
        });

        const data = await response.json();

        if (data.success) {
            currentUser = data.user;
            updateUIForLoggedInUser();
            closeModal('registerModal');
            showNotification('Registration successful!', 'success');
            
            // Redirect to dashboard
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1000);
        } else {
            showNotification(data.message, 'error');
        }
    } catch (error) {
        showNotification('Registration failed. Please try again.', 'error');
    }
}

// Load properties
async function loadProperties() {
    const loading = document.getElementById('loading');
    const propertiesGrid = document.getElementById('properties-grid');
    
    if (loading) loading.style.display = 'block';
    
    try {
        const response = await fetch(`${API_BASE}/properties`);
        const data = await response.json();
        
        if (data.success) {
            displayProperties(data.properties);
        } else {
            showNotification('Failed to load properties', 'error');
        }
    } catch (error) {
        showNotification('Failed to load properties', 'error');
    } finally {
        if (loading) loading.style.display = 'none';
    }
}

// Display properties
function displayProperties(properties) {
    const propertiesGrid = document.getElementById('properties-grid');
    if (!propertiesGrid) return;

    if (properties.length === 0) {
        propertiesGrid.innerHTML = '<div class="text-center"><p>No properties found.</p></div>';
        return;
    }

    propertiesGrid.innerHTML = properties.map(property => `
        <div class="property-card" onclick="showPropertyDetails(${property.id})">
            <img src="${property.image_url || '/images/placeholder-apartment.jpg'}" alt="${property.title}" class="property-image" onerror="this.src='/images/placeholder-apartment.jpg'">
            <div class="property-content">
                <h3 class="property-title">${property.title}</h3>
                <p class="property-location">
                    <i class="fas fa-map-marker-alt"></i>
                    ${property.location}
                </p>
                <div class="property-rating">
                    <div class="stars">
                        ${generateStars(property.averageRating)}
                    </div>
                    <span class="rating-text">(${property.totalRatings} reviews)</span>
                </div>
                <p class="property-description">${property.description || 'No description available.'}</p>
                <div class="property-price">₹${property.price}/month</div>
                <div class="property-actions">
                    <button class="btn btn-primary" onclick="event.stopPropagation(); showPropertyDetails(${property.id})">
                        View Details
                    </button>
                    ${currentUser && currentUser.role === 'tenant' ? `
                        <button class="btn btn-success" onclick="event.stopPropagation(); showBookingModal(${property.id})">
                            Book Now
                        </button>
                    ` : ''}
                </div>
            </div>
        </div>
    `).join('');
}

// Generate stars for rating
function generateStars(rating) {
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;
    let stars = '';
    
    for (let i = 0; i < fullStars; i++) {
        stars += '<i class="fas fa-star"></i>';
    }
    
    if (hasHalfStar) {
        stars += '<i class="fas fa-star-half-alt"></i>';
    }
    
    const emptyStars = 5 - Math.ceil(rating);
    for (let i = 0; i < emptyStars; i++) {
        stars += '<i class="far fa-star"></i>';
    }
    
    return stars;
}

// Search properties
async function searchProperties() {
    const location = document.getElementById('search-location')?.value;
    const maxPrice = document.getElementById('search-price')?.value;
    
    const params = new URLSearchParams();
    if (location) params.append('location', location);
    if (maxPrice) params.append('maxPrice', maxPrice);
    
    const loading = document.getElementById('loading');
    const propertiesGrid = document.getElementById('properties-grid');
    
    if (loading) loading.style.display = 'block';
    
    try {
        const response = await fetch(`${API_BASE}/properties?${params}`);
        const data = await response.json();
        
        if (data.success) {
            displayProperties(data.properties);
        } else {
            showNotification('Search failed', 'error');
        }
    } catch (error) {
        showNotification('Search failed', 'error');
    } finally {
        if (loading) loading.style.display = 'none';
    }
}

// Show property details
async function showPropertyDetails(propertyId) {
    try {
        const response = await fetch(`${API_BASE}/properties/${propertyId}`);
        const data = await response.json();
        
        if (data.success) {
            currentProperty = data.property;
            displayPropertyModal(data.property);
        } else {
            showNotification('Failed to load property details', 'error');
        }
    } catch (error) {
        showNotification('Failed to load property details', 'error');
    }
}

// Display property modal
function displayPropertyModal(property) {
    const modal = document.getElementById('propertyModal');
    const details = document.getElementById('property-details');
    
    if (!modal || !details) return;
    
    details.innerHTML = `
        <div class="property-details">
            <div class="property-image-large">
                <img src="${property.image_url || '/images/placeholder-apartment.jpg'}" alt="${property.title}" onerror="this.src='/images/placeholder-apartment.jpg'">
            </div>
            <div class="property-info">
                <h2>${property.title}</h2>
                <p class="property-location">
                    <i class="fas fa-map-marker-alt"></i>
                    ${property.location}
                </p>
                <p class="property-address">
                    <i class="fas fa-home"></i>
                    ${property.address}
                </p>
                <div class="property-rating">
                    <div class="stars">
                        ${generateStars(property.averageRating)}
                    </div>
                    <span class="rating-text">${property.averageRating}/5 (${property.totalRatings} reviews)</span>
                </div>
                <div class="property-price-large">₹${property.price}/month</div>
                <div class="property-description">
                    <h3>Description</h3>
                    <p>${property.description || 'No description available.'}</p>
                </div>
                <div class="property-owner">
                    <h3>Owner</h3>
                    <p>${property.owner.name}</p>
                </div>
                ${currentUser && currentUser.role === 'tenant' ? `
                    <div class="property-actions">
                        <button class="btn btn-primary btn-large" onclick="showBookingModal(${property.id})">
                            Book This Property
                        </button>
                    </div>
                ` : ''}
            </div>
        </div>
    `;
    
    showModal('propertyModal');
}

// Show booking modal
function showBookingModal(propertyId) {
    if (!currentUser || currentUser.role !== 'tenant') {
        showNotification('Please login as a tenant to book properties', 'error');
        return;
    }
    
    currentProperty = { id: propertyId };
    showModal('bookingModal');
}

// Show modals
function showModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'block';
    }
}

// Close modals
function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
    }
}

// Show login modal
function showLoginModal() {
    showModal('loginModal');
}

// Show register modal
function showRegisterModal() {
    showModal('registerModal');
}

// Logout
async function logout() {
    try {
        await fetch(`${API_BASE}/auth/logout`, {
            method: 'POST'
        });
        
        currentUser = null;
        location.reload();
    } catch (error) {
        console.error('Logout error:', error);
        location.reload();
    }
}

// Show notification
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        </div>
    `;
    
    // Add styles
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? '#27ae60' : type === 'error' ? '#e74c3c' : '#3498db'};
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 5px 15px rgba(0,0,0,0.2);
        z-index: 3000;
        animation: slideInRight 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 3000);
}

// Close modals when clicking outside
window.onclick = function(event) {
    const modals = document.querySelectorAll('.modal');
    modals.forEach(modal => {
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    });
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    
    @keyframes slideOutRight {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
    
    .notification-content {
        display: flex;
        align-items: center;
        gap: 10px;
    }
    
    .property-details {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 30px;
    }
    
    .property-image-large img {
        width: 100%;
        height: 300px;
        object-fit: cover;
        border-radius: 10px;
    }
    
    .property-info h2 {
        color: #2c3e50;
        margin-bottom: 15px;
    }
    
    .property-price-large {
        font-size: 2rem;
        font-weight: 700;
        color: #27ae60;
        margin: 20px 0;
    }
    
    .property-description h3,
    .property-owner h3 {
        color: #2c3e50;
        margin: 20px 0 10px 0;
    }
    
    .property-actions {
        margin-top: 30px;
    }
    
    .btn-large {
        padding: 15px 30px;
        font-size: 1.1rem;
    }
    
    @media (max-width: 768px) {
        .property-details {
            grid-template-columns: 1fr;
        }
    }
`;
document.head.appendChild(style);
