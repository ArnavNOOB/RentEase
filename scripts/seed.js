const { User, Property, Booking, Rating, syncDatabase } = require('../models');
const bcrypt = require('bcryptjs');

async function seedDatabase() {
    try {
        console.log('Starting database seeding...');
        
        // Sync database first
        await syncDatabase();
        
        // Clear existing data
        await Rating.destroy({ where: {} });
        await Booking.destroy({ where: {} });
        await Property.destroy({ where: {} });
        await User.destroy({ where: {} });
        
        console.log('Cleared existing data');
        
        // Create users individually to trigger password hashing
        const user1 = await User.create({
            name: 'Arjun Sharma',
            email: 'arjun@example.com',
            password: 'password123',
            role: 'tenant'
        });
        
        const user2 = await User.create({
            name: 'Priya Patel',
            email: 'priya@example.com',
            password: 'password123',
            role: 'tenant'
        });
        
        const user3 = await User.create({
            name: 'Rajesh Kumar',
            email: 'rajesh@example.com',
            password: 'password123',
            role: 'owner'
        });
        
        const user4 = await User.create({
            name: 'Sunita Singh',
            email: 'sunita@example.com',
            password: 'password123',
            role: 'owner'
        });
        
        const user5 = await User.create({
            name: 'Admin Kumar',
            email: 'admin@example.com',
            password: 'password123',
            role: 'admin'
        });
        
        const users = [user1, user2, user3, user4, user5];
        
        console.log('Created users');
        
        // Create properties
        const properties = await Property.bulkCreate([
            {
                owner_id: users[2].id, // Rajesh Kumar
                title: 'Cozy Apartment in Connaught Place',
                description: 'Beautiful 1-bedroom apartment in the heart of Delhi. Perfect for business travelers and tourists. Close to metro station and shopping areas.',
                location: 'Connaught Place, Delhi',
                address: '123 Janpath, Connaught Place, New Delhi',
                price: 25000.00,
                image_url: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=500',
                status: 'approved'
            },
            {
                owner_id: users[2].id, // Rajesh Kumar
                title: 'Modern Studio in Bandra West',
                description: 'Stylish studio apartment with amazing sea views. Fully furnished and ready to move in. Close to Bandra Kurla Complex.',
                location: 'Bandra West, Mumbai',
                address: '456 Hill Road, Bandra West, Mumbai',
                price: 35000.00,
                image_url: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=500',
                status: 'approved'
            },
            {
                owner_id: users[3].id, // Sunita Singh
                title: 'Charming House Near IIT Delhi',
                description: 'Cozy 2-bedroom house perfect for students or young professionals. Close to IIT Delhi and public transport.',
                location: 'Hauz Khas, Delhi',
                address: '789 Aurobindo Marg, Hauz Khas, New Delhi',
                price: 20000.00,
                image_url: 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=500',
                status: 'approved'
            },
            {
                owner_id: users[3].id, // Sunita Singh
                title: 'Luxury Condo in Powai',
                description: 'High-end condo with access to swimming pool, gym, and other amenities. Perfect for extended stays. Close to Powai Lake.',
                location: 'Powai, Mumbai',
                address: '321 Hiranandani Gardens, Powai, Mumbai',
                price: 50000.00,
                image_url: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=500',
                status: 'approved'
            },
            {
                owner_id: users[2].id, // Rajesh Kumar
                title: 'Budget-Friendly Room in Paharganj',
                description: 'Simple and clean room in shared house. Great for budget-conscious travelers. Close to New Delhi Railway Station.',
                location: 'Paharganj, Delhi',
                address: '654 Main Bazaar, Paharganj, New Delhi',
                price: 8000.00,
                image_url: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=500',
                status: 'pending'
            },
            {
                owner_id: users[3].id, // Sunita Singh
                title: 'Heritage Bungalow in Civil Lines',
                description: 'Beautiful heritage bungalow with original colonial features. Unique and charming accommodation in the heart of Delhi.',
                location: 'Civil Lines, Delhi',
                address: '987 Civil Lines, New Delhi',
                price: 40000.00,
                image_url: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=500',
                status: 'approved'
            }
        ]);
        
        console.log('Created properties');
        
        // Create bookings
        const bookings = await Booking.bulkCreate([
            {
                property_id: properties[0].id,
                tenant_id: users[0].id, // John Doe
                start_date: '2024-01-15',
                end_date: '2024-01-20',
                total_amount: 600.00,
                status: 'completed'
            },
            {
                property_id: properties[1].id,
                tenant_id: users[1].id, // Jane Smith
                start_date: '2024-02-01',
                end_date: '2024-02-05',
                total_amount: 380.00,
                status: 'completed'
            },
            {
                property_id: properties[2].id,
                tenant_id: users[0].id, // John Doe
                start_date: '2024-02-10',
                end_date: '2024-02-15',
                total_amount: 400.00,
                status: 'confirmed'
            },
            {
                property_id: properties[3].id,
                tenant_id: users[1].id, // Jane Smith
                start_date: '2024-03-01',
                end_date: '2024-03-07',
                total_amount: 1200.00,
                status: 'pending'
            }
        ]);
        
        console.log('Created bookings');
        
        // Create ratings
        const ratings = await Rating.bulkCreate([
            {
                booking_id: bookings[0].id,
                tenant_id: users[0].id,
                property_id: properties[0].id,
                rating: 5,
                comment: 'Excellent location and very clean apartment. The host was very responsive and helpful. Would definitely stay again!'
            },
            {
                booking_id: bookings[1].id,
                tenant_id: users[1].id,
                property_id: properties[1].id,
                rating: 4,
                comment: 'Great studio with amazing views. The apartment was well-furnished and comfortable. Only minor issue was the noise from the street.'
            }
        ]);
        
        console.log('Created ratings');
        
        console.log('Database seeding completed successfully!');
        console.log('\nSample accounts created:');
        console.log('Tenants:');
        console.log('  - arjun@example.com / password123 (Arjun Sharma)');
        console.log('  - priya@example.com / password123 (Priya Patel)');
        console.log('Owners:');
        console.log('  - rajesh@example.com / password123 (Rajesh Kumar)');
        console.log('  - sunita@example.com / password123 (Sunita Singh)');
        console.log('Admin:');
        console.log('  - admin@example.com / password123 (Admin Kumar)');
        
    } catch (error) {
        console.error('Error seeding database:', error);
        process.exit(1);
    }
}

// Run seeding if this file is executed directly
if (require.main === module) {
    seedDatabase()
        .then(() => {
            console.log('Seeding completed');
            process.exit(0);
        })
        .catch((error) => {
            console.error('Seeding failed:', error);
            process.exit(1);
        });
}

module.exports = { seedDatabase };
