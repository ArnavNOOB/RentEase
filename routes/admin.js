const express = require('express');
const { body, validationResult } = require('express-validator');
const { Property, User, Booking, Rating } = require('../models');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// All admin routes require admin role
router.use(requireAuth, requireRole(['admin']));

// Get dashboard statistics
router.get('/dashboard', async (req, res) => {
    try {
        const [
            totalUsers,
            totalProperties,
            totalBookings,
            pendingProperties,
            completedBookings,
            totalRevenue
        ] = await Promise.all([
            User.count(),
            Property.count(),
            Booking.count(),
            Property.count({ where: { status: 'pending' } }),
            Booking.count({ where: { status: 'completed' } }),
            Booking.sum('total_amount', { where: { status: 'completed' } })
        ]);

        // Get recent activities
        const recentProperties = await Property.findAll({
            include: [
                {
                    model: User,
                    as: 'owner',
                    attributes: ['name', 'email']
                }
            ],
            order: [['createdAt', 'DESC']],
            limit: 5
        });

        const recentBookings = await Booking.findAll({
            include: [
                {
                    model: Property,
                    as: 'property',
                    attributes: ['title', 'location']
                },
                {
                    model: User,
                    as: 'tenant',
                    attributes: ['name', 'email']
                }
            ],
            order: [['createdAt', 'DESC']],
            limit: 5
        });

        res.json({
            success: true,
            stats: {
                totalUsers,
                totalProperties,
                totalBookings,
                pendingProperties,
                completedBookings,
                totalRevenue: totalRevenue || 0
            },
            recentActivities: {
                properties: recentProperties,
                bookings: recentBookings
            }
        });
    } catch (error) {
        console.error('Get dashboard stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch dashboard statistics'
        });
    }
});

// Get all properties with admin controls
router.get('/properties', async (req, res) => {
    try {
        const { status, page = 1, limit = 10 } = req.query;
        const offset = (page - 1) * limit;

        const whereClause = status ? { status } : {};

        const properties = await Property.findAndCountAll({
            where: whereClause,
            include: [
                {
                    model: User,
                    as: 'owner',
                    attributes: ['id', 'name', 'email']
                },
                {
                    model: Rating,
                    as: 'ratings',
                    attributes: ['rating']
                }
            ],
            order: [['createdAt', 'DESC']],
            limit: parseInt(limit),
            offset: parseInt(offset)
        });

        // Calculate average ratings
        const propertiesWithRatings = properties.rows.map(property => {
            const ratings = property.ratings || [];
            const avgRating = ratings.length > 0 
                ? ratings.reduce((sum, rating) => sum + rating.rating, 0) / ratings.length 
                : 0;
            
            return {
                ...property.toJSON(),
                averageRating: Math.round(avgRating * 10) / 10,
                totalRatings: ratings.length
            };
        });

        res.json({
            success: true,
            properties: propertiesWithRatings,
            pagination: {
                currentPage: parseInt(page),
                totalPages: Math.ceil(properties.count / limit),
                totalProperties: properties.count,
                hasNext: offset + properties.rows.length < properties.count,
                hasPrev: page > 1
            }
        });
    } catch (error) {
        console.error('Get admin properties error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch properties'
        });
    }
});

// Update property status (approve/reject)
router.patch('/properties/:id/status', [
    body('status').isIn(['approved', 'rejected']).withMessage('Status must be approved or rejected')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: errors.array()
            });
        }

        const { status } = req.body;

        const property = await Property.findByPk(req.params.id, {
            include: [
                {
                    model: User,
                    as: 'owner',
                    attributes: ['id', 'name', 'email']
                }
            ]
        });

        if (!property) {
            return res.status(404).json({
                success: false,
                message: 'Property not found'
            });
        }

        await property.update({ status });

        res.json({
            success: true,
            message: `Property ${status} successfully`,
            property
        });
    } catch (error) {
        console.error('Update property status error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update property status'
        });
    }
});

// Delete property
router.delete('/properties/:id', async (req, res) => {
    try {
        const property = await Property.findByPk(req.params.id);

        if (!property) {
            return res.status(404).json({
                success: false,
                message: 'Property not found'
            });
        }

        await property.destroy();

        res.json({
            success: true,
            message: 'Property deleted successfully'
        });
    } catch (error) {
        console.error('Delete property error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete property'
        });
    }
});

// Get all users
router.get('/users', async (req, res) => {
    try {
        const { role, page = 1, limit = 10 } = req.query;
        const offset = (page - 1) * limit;

        const whereClause = role ? { role } : {};

        const users = await User.findAndCountAll({
            where: whereClause,
            attributes: { exclude: ['password'] },
            order: [['createdAt', 'DESC']],
            limit: parseInt(limit),
            offset: parseInt(offset)
        });

        res.json({
            success: true,
            users: users.rows,
            pagination: {
                currentPage: parseInt(page),
                totalPages: Math.ceil(users.count / limit),
                totalUsers: users.count,
                hasNext: offset + users.rows.length < users.count,
                hasPrev: page > 1
            }
        });
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch users'
        });
    }
});

// Update user role
router.patch('/users/:id/role', [
    body('role').isIn(['tenant', 'owner', 'admin']).withMessage('Role must be tenant, owner, or admin')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: errors.array()
            });
        }

        const { role } = req.body;

        const user = await User.findByPk(req.params.id);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        await user.update({ role });

        res.json({
            success: true,
            message: 'User role updated successfully',
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        console.error('Update user role error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update user role'
        });
    }
});

// Delete user
router.delete('/users/:id', async (req, res) => {
    try {
        const user = await User.findByPk(req.params.id);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Prevent admin from deleting themselves
        if (user.id === req.session.userId) {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete your own account'
            });
        }

        await user.destroy();

        res.json({
            success: true,
            message: 'User deleted successfully'
        });
    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete user'
        });
    }
});

// Get all bookings
router.get('/bookings', async (req, res) => {
    try {
        const { status, page = 1, limit = 10 } = req.query;
        const offset = (page - 1) * limit;

        const whereClause = status ? { status } : {};

        const bookings = await Booking.findAndCountAll({
            where: whereClause,
            include: [
                {
                    model: Property,
                    as: 'property',
                    attributes: ['id', 'title', 'location']
                },
                {
                    model: User,
                    as: 'tenant',
                    attributes: ['id', 'name', 'email']
                }
            ],
            order: [['createdAt', 'DESC']],
            limit: parseInt(limit),
            offset: parseInt(offset)
        });

        res.json({
            success: true,
            bookings: bookings.rows,
            pagination: {
                currentPage: parseInt(page),
                totalPages: Math.ceil(bookings.count / limit),
                totalBookings: bookings.count,
                hasNext: offset + bookings.rows.length < bookings.count,
                hasPrev: page > 1
            }
        });
    } catch (error) {
        console.error('Get admin bookings error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch bookings'
        });
    }
});

// Get all ratings
router.get('/ratings', async (req, res) => {
    try {
        const { page = 1, limit = 10 } = req.query;
        const offset = (page - 1) * limit;

        const ratings = await Rating.findAndCountAll({
            include: [
                {
                    model: Property,
                    as: 'property',
                    attributes: ['id', 'title', 'location']
                },
                {
                    model: User,
                    as: 'tenant',
                    attributes: ['id', 'name', 'email']
                },
                {
                    model: Booking,
                    as: 'booking',
                    attributes: ['start_date', 'end_date']
                }
            ],
            order: [['createdAt', 'DESC']],
            limit: parseInt(limit),
            offset: parseInt(offset)
        });

        res.json({
            success: true,
            ratings: ratings.rows,
            pagination: {
                currentPage: parseInt(page),
                totalPages: Math.ceil(ratings.count / limit),
                totalRatings: ratings.count,
                hasNext: offset + ratings.rows.length < ratings.count,
                hasPrev: page > 1
            }
        });
    } catch (error) {
        console.error('Get admin ratings error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch ratings'
        });
    }
});

// Delete rating
router.delete('/ratings/:id', async (req, res) => {
    try {
        const rating = await Rating.findByPk(req.params.id);
        if (!rating) {
            return res.status(404).json({
                success: false,
                message: 'Rating not found'
            });
        }

        await rating.destroy();

        res.json({
            success: true,
            message: 'Rating deleted successfully'
        });
    } catch (error) {
        console.error('Delete rating error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete rating'
        });
    }
});

module.exports = router;
