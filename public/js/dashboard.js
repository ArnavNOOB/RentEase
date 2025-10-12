// Dashboard functionality
let currentSection = 'overview';
let currentTab = 'admin-properties';

// Initialize dashboard
document.addEventListener('DOMContentLoaded', function() {
    checkAuthStatus();
    setupDashboardEventListeners();
    loadDashboardContent();
});

// Check authentication status for dashboard
async function checkAuthStatus() {
    try {
        const response = await fetch('/api/auth/me');
        if (response.ok) {
            const data = await response.json();
            if (data.success) {
                currentUser = data.user;
                updateDashboardUI();
                loadDashboardContent();
            } else {
                window.location.href = 'index.html';
            }
        } else {
            window.location.href = 'index.html';
        }
    } catch (error) {
        window.location.href = 'index.html';
    }
}

// Update dashboard UI based on user role
function updateDashboardUI() {
    if (!currentUser) return;
    
    // Update welcome message
    const welcomeName = document.getElementById('welcome-name');
    if (welcomeName) {
        welcomeName.textContent = currentUser.name;
    }
    
    // Show/hide menu items based on role
    const propertiesMenu = document.getElementById('properties-menu');
    const bookingsMenu = document.getElementById('bookings-menu');
    const ratingsMenu = document.getElementById('ratings-menu');
    const adminMenu = document.getElementById('admin-menu');
    
    if (currentUser.role === 'owner') {
        if (propertiesMenu) propertiesMenu.style.display = 'block';
    } else if (currentUser.role === 'tenant') {
        if (bookingsMenu) bookingsMenu.style.display = 'block';
        if (ratingsMenu) ratingsMenu.style.display = 'block';
    } else if (currentUser.role === 'admin') {
        if (adminMenu) adminMenu.style.display = 'block';
    }
}

// Setup dashboard event listeners
function setupDashboardEventListeners() {
    // Menu item clicks
    const menuItems = document.querySelectorAll('.menu-item');
    menuItems.forEach(item => {
        item.addEventListener('click', () => {
            const section = item.dataset.section;
            if (section) {
                showSection(section);
            }
        });
    });
    
    // Admin tab clicks
    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tab = btn.dataset.tab;
            if (tab) {
                showAdminTab(tab);
            }
        });
    });
    
    // Add property form
    const addPropertyForm = document.getElementById('addPropertyForm');
    if (addPropertyForm) {
        addPropertyForm.addEventListener('submit', handleAddProperty);
    }
    
    // Booking form
    const bookingForm = document.getElementById('bookingForm');
    if (bookingForm) {
        bookingForm.addEventListener('submit', handleBooking);
    }
    
    // Rating form
    const ratingForm = document.getElementById('ratingForm');
    if (ratingForm) {
        ratingForm.addEventListener('submit', handleRating);
    }
}

// Show section
function showSection(section) {
    // Hide all sections
    const sections = document.querySelectorAll('.dashboard-section');
    sections.forEach(section => section.style.display = 'none');
    
    // Remove active class from menu items
    const menuItems = document.querySelectorAll('.menu-item');
    menuItems.forEach(item => item.classList.remove('active'));
    
    // Show selected section
    const targetSection = document.getElementById(`${section}-section`);
    if (targetSection) {
        targetSection.style.display = 'block';
    }
    
    // Add active class to menu item
    const activeMenuItem = document.querySelector(`[data-section="${section}"]`);
    if (activeMenuItem) {
        activeMenuItem.classList.add('active');
    }
    
    currentSection = section;
    
    // Load section content
    loadSectionContent(section);
}

// Load section content
async function loadSectionContent(section) {
    switch (section) {
        case 'overview':
            await loadOverview();
            break;
        case 'properties':
            await loadProperties();
            break;
        case 'bookings':
            await loadBookings();
            break;
        case 'ratings':
            await loadRatings();
            break;
        case 'admin':
            await loadAdminContent();
            break;
    }
}

// Load dashboard content
async function loadDashboardContent() {
    await loadSectionContent(currentSection);
}

// Load overview
async function loadOverview() {
    try {
        let response;
        if (currentUser.role === 'admin') {
            response = await fetch('/api/admin/dashboard');
        } else {
            // For non-admin users, we'll create a simple overview
            response = await fetch('/api/properties');
        }
        
        const data = await response.json();
        
        if (data.success) {
            if (currentUser.role === 'admin') {
                displayAdminOverview(data);
            } else {
                displayUserOverview(data);
            }
        }
    } catch (error) {
        console.error('Error loading overview:', error);
    }
}

// Display admin overview
function displayAdminOverview(data) {
    const statsGrid = document.getElementById('stats-grid');
    if (!statsGrid) return;
    
    const stats = data.stats;
    statsGrid.innerHTML = `
        <div class="stat-card">
            <i class="fas fa-users"></i>
            <h3>${stats.totalUsers}</h3>
            <p>Total Users</p>
        </div>
        <div class="stat-card">
            <i class="fas fa-building"></i>
            <h3>${stats.totalProperties}</h3>
            <p>Total Properties</p>
        </div>
        <div class="stat-card">
            <i class="fas fa-calendar-check"></i>
            <h3>${stats.totalBookings}</h3>
            <p>Total Bookings</p>
        </div>
        <div class="stat-card">
            <i class="fas fa-clock"></i>
            <h3>${stats.pendingProperties}</h3>
            <p>Pending Properties</p>
        </div>
        <div class="stat-card">
            <i class="fas fa-check-circle"></i>
            <h3>${stats.completedBookings}</h3>
            <p>Completed Bookings</p>
        </div>
        <div class="stat-card">
            <i class="fas fa-rupee-sign"></i>
            <h3>₹${stats.totalRevenue}</h3>
            <p>Total Revenue</p>
        </div>
    `;
    
    // Display recent activities
    const recentActivities = document.getElementById('recent-activities');
    if (recentActivities && data.recentActivities) {
        displayRecentActivities(data.recentActivities);
    }
}

// Display user overview
function displayUserOverview(data) {
    const statsGrid = document.getElementById('stats-grid');
    if (!statsGrid) return;
    
    // Simple overview for non-admin users
    statsGrid.innerHTML = `
        <div class="stat-card">
            <i class="fas fa-building"></i>
            <h3>${data.properties ? data.properties.length : 0}</h3>
            <p>Available Properties</p>
        </div>
    `;
}

// Display recent activities
function displayRecentActivities(activities) {
    const recentActivities = document.getElementById('recent-activities');
    if (!recentActivities) return;
    
    let activitiesHtml = '';
    
    if (activities.properties && activities.properties.length > 0) {
        activities.properties.forEach(property => {
            activitiesHtml += `
                <div class="activity-item">
                    <div class="activity-icon">
                        <i class="fas fa-building"></i>
                    </div>
                    <div class="activity-content">
                        <div class="activity-title">New Property Added</div>
                        <div class="activity-description">${property.title} by ${property.owner.name}</div>
                        <div class="activity-time">${formatDate(property.created_at)}</div>
                    </div>
                </div>
            `;
        });
    }
    
    if (activities.bookings && activities.bookings.length > 0) {
        activities.bookings.forEach(booking => {
            activitiesHtml += `
                <div class="activity-item">
                    <div class="activity-icon">
                        <i class="fas fa-calendar-check"></i>
                    </div>
                    <div class="activity-content">
                        <div class="activity-title">New Booking</div>
                        <div class="activity-description">${booking.property.title} by ${booking.tenant.name}</div>
                        <div class="activity-time">${formatDate(booking.created_at)}</div>
                    </div>
                </div>
            `;
        });
    }
    
    recentActivities.innerHTML = activitiesHtml;
}

// Load properties (for owners)
async function loadProperties() {
    try {
        const response = await fetch('/api/properties/owner/my-properties');
        const data = await response.json();
        
        if (data.success) {
            displayProperties(data.properties);
        }
    } catch (error) {
        console.error('Error loading properties:', error);
    }
}

// Display properties
function displayProperties(properties) {
    const propertiesList = document.getElementById('properties-list');
    if (!propertiesList) return;
    
    if (properties.length === 0) {
        propertiesList.innerHTML = '<div class="text-center"><p>No properties found. <a href="#" onclick="showAddPropertyModal()">Add your first property</a></p></div>';
        return;
    }
    
    propertiesList.innerHTML = properties.map(property => `
        <div class="property-item">
            <img src="${property.image_url || '/images/placeholder.jpg'}" alt="${property.title}" class="property-item-image">
            <div class="property-item-content">
                <div class="property-item-header">
                    <div>
                        <h3 class="property-item-title">${property.title}</h3>
                        <p class="property-item-location">
                            <i class="fas fa-map-marker-alt"></i>
                            ${property.location}
                        </p>
                    </div>
                    <div class="property-item-price">₹${property.price}/month</div>
                </div>
                <div class="property-item-status status-${property.status}">
                    ${property.status.charAt(0).toUpperCase() + property.status.slice(1)}
                </div>
                <div class="property-item-actions">
                    <button class="btn btn-primary" onclick="editProperty(${property.id})">Edit</button>
                    <button class="btn btn-danger" onclick="deleteProperty(${property.id})">Delete</button>
                </div>
            </div>
        </div>
    `).join('');
}

// Load bookings (for tenants)
async function loadBookings() {
    try {
        const response = await fetch('/api/bookings/my-bookings');
        const data = await response.json();
        
        if (data.success) {
            displayBookings(data.bookings);
        }
    } catch (error) {
        console.error('Error loading bookings:', error);
    }
}

// Display bookings
function displayBookings(bookings) {
    const bookingsList = document.getElementById('bookings-list');
    if (!bookingsList) return;
    
    if (bookings.length === 0) {
        bookingsList.innerHTML = '<div class="text-center"><p>No bookings found.</p></div>';
        return;
    }
    
    bookingsList.innerHTML = bookings.map(booking => `
        <div class="booking-item">
            <div class="booking-header">
                <div>
                    <h3 class="booking-property">${booking.property.title}</h3>
                    <p class="booking-location">
                        <i class="fas fa-map-marker-alt"></i>
                        ${booking.property.location}
                    </p>
                </div>
                <div class="booking-status status-${booking.status}">
                    ${booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                </div>
            </div>
            <div class="booking-dates">
                <div class="booking-date">
                    <div class="booking-date-label">Check-in</div>
                    <div class="booking-date-value">${formatDate(booking.start_date)}</div>
                </div>
                <div class="booking-date">
                    <div class="booking-date-label">Check-out</div>
                    <div class="booking-date-value">${formatDate(booking.end_date)}</div>
                </div>
            </div>
            <div class="booking-amount">Total: ₹${booking.total_amount}</div>
            <div class="booking-actions">
                ${booking.status === 'pending' ? `
                    <button class="btn btn-warning" onclick="cancelBooking(${booking.id})">Cancel</button>
                ` : ''}
                ${booking.status === 'confirmed' && new Date(booking.end_date) <= new Date() ? `
                    <button class="btn btn-success" onclick="completeBooking(${booking.id})">Complete</button>
                ` : ''}
                ${booking.status === 'completed' ? `
                    <button class="btn btn-primary" onclick="showRatingModal(${booking.id})">Rate</button>
                ` : ''}
            </div>
        </div>
    `).join('');
}

// Load ratings (for tenants)
async function loadRatings() {
    try {
        const response = await fetch('/api/ratings/my-ratings');
        const data = await response.json();
        
        if (data.success) {
            displayRatings(data.ratings);
        }
    } catch (error) {
        console.error('Error loading ratings:', error);
    }
}

// Display ratings
function displayRatings(ratings) {
    const ratingsList = document.getElementById('ratings-list');
    if (!ratingsList) return;
    
    if (ratings.length === 0) {
        ratingsList.innerHTML = '<div class="text-center"><p>No ratings found.</p></div>';
        return;
    }
    
    ratingsList.innerHTML = ratings.map(rating => `
        <div class="rating-item">
            <div class="rating-header">
                <div>
                    <h3 class="rating-property">${rating.property.title}</h3>
                    <p class="rating-location">
                        <i class="fas fa-map-marker-alt"></i>
                        ${rating.property.location}
                    </p>
                </div>
                <div class="rating-stars">
                    ${generateStars(rating.rating)}
                </div>
            </div>
            ${rating.comment ? `
                <div class="rating-comment">"${rating.comment}"</div>
            ` : ''}
            <div class="rating-date">${formatDate(rating.created_at)}</div>
            <div class="rating-actions">
                <button class="btn btn-primary" onclick="editRating(${rating.id})">Edit</button>
                <button class="btn btn-danger" onclick="deleteRating(${rating.id})">Delete</button>
            </div>
        </div>
    `).join('');
}

// Load admin content
async function loadAdminContent() {
    await loadAdminProperties();
}

// Load admin properties
async function loadAdminProperties() {
    try {
        const response = await fetch('/api/admin/properties');
        const data = await response.json();
        
        if (data.success) {
            displayAdminProperties(data.properties);
        }
    } catch (error) {
        console.error('Error loading admin properties:', error);
    }
}

// Display admin properties
function displayAdminProperties(properties) {
    const adminPropertiesList = document.getElementById('admin-properties-list');
    if (!adminPropertiesList) return;
    
    if (properties.length === 0) {
        adminPropertiesList.innerHTML = '<div class="text-center"><p>No properties found.</p></div>';
        return;
    }
    
    adminPropertiesList.innerHTML = properties.map(property => `
        <div class="admin-item">
            <div class="admin-item-header">
                <div>
                    <h3 class="admin-item-title">${property.title}</h3>
                    <p class="admin-item-meta">by ${property.owner.name} • ${property.location}</p>
                </div>
                <div class="property-status status-${property.status}">
                    ${property.status.charAt(0).toUpperCase() + property.status.slice(1)}
                </div>
            </div>
            <div class="admin-item-actions">
                ${property.status === 'pending' ? `
                    <button class="btn btn-success" onclick="approveProperty(${property.id})">Approve</button>
                    <button class="btn btn-danger" onclick="rejectProperty(${property.id})">Reject</button>
                ` : ''}
                <button class="btn btn-danger" onclick="deleteProperty(${property.id})">Delete</button>
            </div>
        </div>
    `).join('');
}

// Show admin tab
function showAdminTab(tab) {
    // Hide all tab contents
    const tabContents = document.querySelectorAll('.tab-content');
    tabContents.forEach(content => content.classList.remove('active'));
    
    // Remove active class from tab buttons
    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => btn.classList.remove('active'));
    
    // Show selected tab content
    const targetTab = document.getElementById(tab);
    if (targetTab) {
        targetTab.classList.add('active');
    }
    
    // Add active class to tab button
    const activeTabBtn = document.querySelector(`[data-tab="${tab}"]`);
    if (activeTabBtn) {
        activeTabBtn.classList.add('active');
    }
    
    currentTab = tab;
    
    // Load tab content
    loadAdminTabContent(tab);
}

// Load admin tab content
async function loadAdminTabContent(tab) {
    switch (tab) {
        case 'admin-properties':
            await loadAdminProperties();
            break;
        case 'admin-users':
            await loadAdminUsers();
            break;
        case 'admin-bookings':
            await loadAdminBookings();
            break;
        case 'admin-ratings':
            await loadAdminRatings();
            break;
    }
}

// Load admin users
async function loadAdminUsers() {
    try {
        const response = await fetch('/api/admin/users');
        const data = await response.json();
        
        if (data.success) {
            displayAdminUsers(data.users);
        }
    } catch (error) {
        console.error('Error loading admin users:', error);
    }
}

// Display admin users
function displayAdminUsers(users) {
    const adminUsersList = document.getElementById('admin-users-list');
    if (!adminUsersList) return;
    
    if (users.length === 0) {
        adminUsersList.innerHTML = '<div class="text-center"><p>No users found.</p></div>';
        return;
    }
    
    adminUsersList.innerHTML = users.map(user => `
        <div class="admin-item">
            <div class="admin-item-header">
                <div>
                    <h3 class="admin-item-title">${user.name}</h3>
                    <p class="admin-item-meta">${user.email} • ${user.role}</p>
                </div>
                <div class="user-role role-${user.role}">
                    ${user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                </div>
            </div>
            <div class="admin-item-actions">
                <select onchange="changeUserRole(${user.id}, this.value)">
                    <option value="tenant" ${user.role === 'tenant' ? 'selected' : ''}>Tenant</option>
                    <option value="owner" ${user.role === 'owner' ? 'selected' : ''}>Owner</option>
                    <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Admin</option>
                </select>
                <button class="btn btn-danger" onclick="deleteUser(${user.id})">Delete</button>
            </div>
        </div>
    `).join('');
}

// Load admin bookings
async function loadAdminBookings() {
    try {
        const response = await fetch('/api/admin/bookings');
        const data = await response.json();
        
        if (data.success) {
            displayAdminBookings(data.bookings);
        }
    } catch (error) {
        console.error('Error loading admin bookings:', error);
    }
}

// Display admin bookings
function displayAdminBookings(bookings) {
    const adminBookingsList = document.getElementById('admin-bookings-list');
    if (!adminBookingsList) return;
    
    if (bookings.length === 0) {
        adminBookingsList.innerHTML = '<div class="text-center"><p>No bookings found.</p></div>';
        return;
    }
    
    adminBookingsList.innerHTML = bookings.map(booking => `
        <div class="admin-item">
            <div class="admin-item-header">
                <div>
                    <h3 class="admin-item-title">${booking.property.title}</h3>
                    <p class="admin-item-meta">by ${booking.tenant.name} • ${formatDate(booking.start_date)} to ${formatDate(booking.end_date)}</p>
                </div>
                <div class="booking-status status-${booking.status}">
                    ${booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                </div>
            </div>
            <div class="admin-item-actions">
                <button class="btn btn-danger" onclick="deleteBooking(${booking.id})">Delete</button>
            </div>
        </div>
    `).join('');
}

// Load admin ratings
async function loadAdminRatings() {
    try {
        const response = await fetch('/api/admin/ratings');
        const data = await response.json();
        
        if (data.success) {
            displayAdminRatings(data.ratings);
        }
    } catch (error) {
        console.error('Error loading admin ratings:', error);
    }
}

// Display admin ratings
function displayAdminRatings(ratings) {
    const adminRatingsList = document.getElementById('admin-ratings-list');
    if (!adminRatingsList) return;
    
    if (ratings.length === 0) {
        adminRatingsList.innerHTML = '<div class="text-center"><p>No ratings found.</p></div>';
        return;
    }
    
    adminRatingsList.innerHTML = ratings.map(rating => `
        <div class="admin-item">
            <div class="admin-item-header">
                <div>
                    <h3 class="admin-item-title">${rating.property.title}</h3>
                    <p class="admin-item-meta">by ${rating.tenant.name} • ${generateStars(rating.rating)}</p>
                </div>
                <div class="rating-stars">
                    ${generateStars(rating.rating)}
                </div>
            </div>
            ${rating.comment ? `
                <div class="rating-comment">"${rating.comment}"</div>
            ` : ''}
            <div class="admin-item-actions">
                <button class="btn btn-danger" onclick="deleteRating(${rating.id})">Delete</button>
            </div>
        </div>
    `).join('');
}

// Show add property modal
function showAddPropertyModal() {
    showModal('addPropertyModal');
}

// Handle add property
async function handleAddProperty(e) {
    e.preventDefault();
    
    const formData = new FormData();
    formData.append('title', document.getElementById('property-title').value);
    formData.append('description', document.getElementById('property-description').value);
    formData.append('location', document.getElementById('property-location').value);
    formData.append('address', document.getElementById('property-address').value);
    formData.append('price', document.getElementById('property-price').value);
    
    const imageFile = document.getElementById('property-image').files[0];
    if (imageFile) {
        formData.append('image', imageFile);
    }
    
    try {
        const response = await fetch('/api/properties', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            showNotification('Property added successfully!', 'success');
            closeModal('addPropertyModal');
            loadProperties();
        } else {
            showNotification(data.message, 'error');
        }
    } catch (error) {
        showNotification('Failed to add property', 'error');
    }
}

// Handle booking
async function handleBooking(e) {
    e.preventDefault();
    
    const startDate = document.getElementById('booking-start-date').value;
    const endDate = document.getElementById('booking-end-date').value;
    
    if (!currentProperty) {
        showNotification('Property not selected', 'error');
        return;
    }
    
    try {
        const response = await fetch('/api/bookings', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                property_id: currentProperty.id,
                start_date: startDate,
                end_date: endDate
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showNotification('Booking created successfully!', 'success');
            closeModal('bookingModal');
            loadBookings();
        } else {
            showNotification(data.message, 'error');
        }
    } catch (error) {
        showNotification('Failed to create booking', 'error');
    }
}

// Handle rating
async function handleRating(e) {
    e.preventDefault();
    
    const bookingId = document.getElementById('rating-booking-id').value;
    const rating = document.querySelector('input[name="rating"]:checked')?.value;
    const comment = document.getElementById('rating-comment').value;
    
    if (!rating) {
        showNotification('Please select a rating', 'error');
        return;
    }
    
    try {
        const response = await fetch('/api/ratings', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                booking_id: bookingId,
                rating: parseInt(rating),
                comment: comment
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showNotification('Rating submitted successfully!', 'success');
            closeModal('ratingModal');
            loadRatings();
        } else {
            showNotification(data.message, 'error');
        }
    } catch (error) {
        showNotification('Failed to submit rating', 'error');
    }
}

// Utility functions
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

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

// Action functions (placeholders for now)
function editProperty(id) {
    showNotification('Edit property functionality coming soon!', 'info');
}

function deleteProperty(id) {
    if (confirm('Are you sure you want to delete this property?')) {
        showNotification('Delete property functionality coming soon!', 'info');
    }
}

function cancelBooking(id) {
    if (confirm('Are you sure you want to cancel this booking?')) {
        showNotification('Cancel booking functionality coming soon!', 'info');
    }
}

function completeBooking(id) {
    if (confirm('Mark this booking as completed?')) {
        showNotification('Complete booking functionality coming soon!', 'info');
    }
}

function showRatingModal(bookingId) {
    document.getElementById('rating-booking-id').value = bookingId;
    showModal('ratingModal');
}

function editRating(id) {
    showNotification('Edit rating functionality coming soon!', 'info');
}

function deleteRating(id) {
    if (confirm('Are you sure you want to delete this rating?')) {
        showNotification('Delete rating functionality coming soon!', 'info');
    }
}

function approveProperty(id) {
    if (confirm('Approve this property?')) {
        showNotification('Approve property functionality coming soon!', 'info');
    }
}

function rejectProperty(id) {
    if (confirm('Reject this property?')) {
        showNotification('Reject property functionality coming soon!', 'info');
    }
}

function changeUserRole(id, role) {
    if (confirm(`Change user role to ${role}?`)) {
        showNotification('Change user role functionality coming soon!', 'info');
    }
}

function deleteUser(id) {
    if (confirm('Are you sure you want to delete this user?')) {
        showNotification('Delete user functionality coming soon!', 'info');
    }
}

function deleteBooking(id) {
    if (confirm('Are you sure you want to delete this booking?')) {
        showNotification('Delete booking functionality coming soon!', 'info');
    }
}
