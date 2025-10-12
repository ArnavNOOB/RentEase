const express = require('express');
const { body, validationResult } = require('express-validator');
const { Booking, Property, User } = require('../models');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// Create booking (tenants only)
router.post('/', requireAuth, requireRole(['tenant']), [
    body('property_id').isInt().withMessage('Property ID must be a valid integer'),
    body('start_date').isISO8601().withMessage('Start date must be a valid date'),
    body('end_date').isISO8601().withMessage('End date must be a valid date')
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

        const { property_id, start_date, end_date } = req.body;

        // Check if property exists and is approved
        const property = await Property.findByPk(property_id);
        if (!property) {
            return res.status(404).json({
                success: false,
                message: 'Property not found'
            });
        }

        if (property.status !== 'approved') {
            return res.status(400).json({
                success: false,
                message: 'Property is not available for booking'
            });
        }

        // Validate dates
        const startDate = new Date(start_date);
        const endDate = new Date(end_date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (startDate < today) {
            return res.status(400).json({
                success: false,
                message: 'Start date cannot be in the past'
            });
        }

        if (endDate <= startDate) {
            return res.status(400).json({
                success: false,
                message: 'End date must be after start date'
            });
        }

        // Check for overlapping bookings
        const existingBooking = await Booking.findOne({
            where: {
                property_id,
                status: ['pending', 'confirmed'],
                [require('sequelize').Op.or]: [
                    {
                        start_date: {
                            [require('sequelize').Op.between]: [startDate, endDate]
                        }
                    },
                    {
                        end_date: {
                            [require('sequelize').Op.between]: [startDate, endDate]
                        }
                    },
                    {
                        [require('sequelize').Op.and]: [
                            { start_date: { [require('sequelize').Op.lte]: startDate } },
                            { end_date: { [require('sequelize').Op.gte]: endDate } }
                        ]
                    }
                ]
            }
        });

        if (existingBooking) {
            return res.status(400).json({
                success: false,
                message: 'Property is already booked for the selected dates'
            });
        }

        // Calculate total amount
        const daysDiff = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));
        const totalAmount = property.price * daysDiff;

        // Create booking
        const booking = await Booking.create({
            property_id,
            tenant_id: req.session.userId,
            start_date: startDate,
            end_date: endDate,
            total_amount: totalAmount,
            status: 'pending'
        });

        // Include property and tenant details
        const bookingWithDetails = await Booking.findByPk(booking.id, {
            include: [
                {
                    model: Property,
                    as: 'property',
                    include: [
                        {
                            model: User,
                            as: 'owner',
                            attributes: ['id', 'name', 'email']
                        }
                    ]
                },
                {
                    model: User,
                    as: 'tenant',
                    attributes: ['id', 'name', 'email']
                }
            ]
        });

        res.status(201).json({
            success: true,
            message: 'Booking created successfully',
            booking: bookingWithDetails
        });
    } catch (error) {
        console.error('Create booking error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create booking'
        });
    }
});

// Get tenant's bookings
router.get('/my-bookings', requireAuth, requireRole(['tenant']), async (req, res) => {
    try {
        const bookings = await Booking.findAll({
            where: { tenant_id: req.session.userId },
            include: [
                {
                    model: Property,
                    as: 'property',
                    include: [
                        {
                            model: User,
                            as: 'owner',
                            attributes: ['id', 'name', 'email']
                        }
                    ]
                }
            ],
            order: [['createdAt', 'DESC']]
        });

        res.json({
            success: true,
            bookings
        });
    } catch (error) {
        console.error('Get bookings error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch bookings'
        });
    }
});

// Get property bookings (owners only)
router.get('/property/:propertyId', requireAuth, requireRole(['owner']), async (req, res) => {
    try {
        // Check if property belongs to the owner
        const property = await Property.findOne({
            where: {
                id: req.params.propertyId,
                owner_id: req.session.userId
            }
        });

        if (!property) {
            return res.status(404).json({
                success: false,
                message: 'Property not found or access denied'
            });
        }

        const bookings = await Booking.findAll({
            where: { property_id: req.params.propertyId },
            include: [
                {
                    model: User,
                    as: 'tenant',
                    attributes: ['id', 'name', 'email']
                }
            ],
            order: [['createdAt', 'DESC']]
        });

        res.json({
            success: true,
            bookings
        });
    } catch (error) {
        console.error('Get property bookings error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch bookings'
        });
    }
});

// Update booking status (owners only)
router.patch('/:id/status', requireAuth, requireRole(['owner']), [
    body('status').isIn(['confirmed', 'cancelled']).withMessage('Status must be confirmed or cancelled')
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

        const booking = await Booking.findByPk(req.params.id, {
            include: [
                {
                    model: Property,
                    as: 'property'
                }
            ]
        });

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'Booking not found'
            });
        }

        // Check if property belongs to the owner
        if (booking.property.owner_id !== req.session.userId) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        await booking.update({ status });

        res.json({
            success: true,
            message: `Booking ${status} successfully`,
            booking
        });
    } catch (error) {
        console.error('Update booking status error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update booking status'
        });
    }
});

// Complete booking (tenants only - after stay ends)
router.patch('/:id/complete', requireAuth, requireRole(['tenant']), async (req, res) => {
    try {
        const booking = await Booking.findOne({
            where: {
                id: req.params.id,
                tenant_id: req.session.userId,
                status: 'confirmed'
            }
        });

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'Booking not found or access denied'
            });
        }

        // Check if booking has ended
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const endDate = new Date(booking.end_date);

        if (endDate > today) {
            return res.status(400).json({
                success: false,
                message: 'Booking cannot be completed before the end date'
            });
        }

        await booking.update({ status: 'completed' });

        res.json({
            success: true,
            message: 'Booking completed successfully',
            booking
        });
    } catch (error) {
        console.error('Complete booking error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to complete booking'
        });
    }
});

// Cancel booking (tenants only)
router.patch('/:id/cancel', requireAuth, requireRole(['tenant']), async (req, res) => {
    try {
        const booking = await Booking.findOne({
            where: {
                id: req.params.id,
                tenant_id: req.session.userId,
                status: ['pending', 'confirmed']
            }
        });

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'Booking not found or access denied'
            });
        }

        await booking.update({ status: 'cancelled' });

        res.json({
            success: true,
            message: 'Booking cancelled successfully',
            booking
        });
    } catch (error) {
        console.error('Cancel booking error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to cancel booking'
        });
    }
});

// Get single booking
router.get('/:id', requireAuth, async (req, res) => {
    try {
        const booking = await Booking.findByPk(req.params.id, {
            include: [
                {
                    model: Property,
                    as: 'property',
                    include: [
                        {
                            model: User,
                            as: 'owner',
                            attributes: ['id', 'name', 'email']
                        }
                    ]
                },
                {
                    model: User,
                    as: 'tenant',
                    attributes: ['id', 'name', 'email']
                }
            ]
        });

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'Booking not found'
            });
        }

        // Check access permissions
        const user = await User.findByPk(req.session.userId);
        if (user.role === 'tenant' && booking.tenant_id !== req.session.userId) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        if (user.role === 'owner' && booking.property.owner_id !== req.session.userId) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        res.json({
            success: true,
            booking
        });
    } catch (error) {
        console.error('Get booking error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch booking'
        });
    }
});

module.exports = router;
