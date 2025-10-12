const { sequelize } = require('../config/database-sqlite');
const User = require('./User');
const Property = require('./Property');
const Booking = require('./Booking');
const Rating = require('./Rating');

// Define associations
User.hasMany(Property, { foreignKey: 'owner_id', as: 'properties' });
Property.belongsTo(User, { foreignKey: 'owner_id', as: 'owner' });

User.hasMany(Booking, { foreignKey: 'tenant_id', as: 'bookings' });
Booking.belongsTo(User, { foreignKey: 'tenant_id', as: 'tenant' });

Property.hasMany(Booking, { foreignKey: 'property_id', as: 'bookings' });
Booking.belongsTo(Property, { foreignKey: 'property_id', as: 'property' });

Booking.hasOne(Rating, { foreignKey: 'booking_id', as: 'rating' });
Rating.belongsTo(Booking, { foreignKey: 'booking_id', as: 'booking' });

User.hasMany(Rating, { foreignKey: 'tenant_id', as: 'ratings' });
Rating.belongsTo(User, { foreignKey: 'tenant_id', as: 'tenant' });

Property.hasMany(Rating, { foreignKey: 'property_id', as: 'ratings' });
Rating.belongsTo(Property, { foreignKey: 'property_id', as: 'property' });

// Sync database
const syncDatabase = async () => {
    try {
        await sequelize.sync({ alter: true });
        console.log('Database synchronized successfully.');
    } catch (error) {
        console.error('Error synchronizing database:', error);
    }
};

module.exports = {
    sequelize,
    User,
    Property,
    Booking,
    Rating,
    syncDatabase
};
