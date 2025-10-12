const express = require('express');
const { body, validationResult } = require('express-validator');
const { Rating, Booking, Property, User } = require('../models');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// Create rating (tenants only - after booking completion)
router.post('/', requireAuth, requireRole(['tenant']), [
    body('booking_id').isInt().withMessage('Booking ID must be a valid integer'),
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
    body('comment').optional().trim().isLength({ max: 500 }).withMessage('Comment must be less than 500 characters')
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

        const { booking_id, rating, comment } = req.body;

        // Check if booking exists and belongs to the tenant
        const booking = await Booking.findOne({
            where: {
                id: booking_id,
                tenant_id: req.session.userId,
                status: 'completed'
            },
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
                message: 'Completed booking not found or access denied'
            });
        }

        // Check if rating already exists for this booking
        const existingRating = await Rating.findOne({
            where: { booking_id }
        });

        if (existingRating) {
            return res.status(400).json({
                success: false,
                message: 'Rating already exists for this booking'
            });
        }

        // Create rating
        const newRating = await Rating.create({
            booking_id,
            tenant_id: req.session.userId,
            property_id: booking.property_id,
            rating,
            comment: comment || null
        });

        // Include tenant details
        const ratingWithDetails = await Rating.findByPk(newRating.id, {
            include: [
                {
                    model: User,
                    as: 'tenant',
                    attributes: ['id', 'name']
                },
                {
                    model: Property,
                    as: 'property',
                    attributes: ['id', 'title']
                }
            ]
        });

        res.status(201).json({
            success: true,
            message: 'Rating submitted successfully',
            rating: ratingWithDetails
        });
    } catch (error) {
        console.error('Create rating error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to submit rating'
        });
    }
});

// Get ratings for a property
router.get('/property/:propertyId', async (req, res) => {
    try {
        const { page = 1, limit = 10 } = req.query;
        const offset = (page - 1) * limit;

        const ratings = await Rating.findAndCountAll({
            where: { property_id: req.params.propertyId },
            include: [
                {
                    model: User,
                    as: 'tenant',
                    attributes: ['id', 'name']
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

        // Calculate average rating
        const allRatings = await Rating.findAll({
            where: { property_id: req.params.propertyId },
            attributes: ['rating']
        });

        const averageRating = allRatings.length > 0 
            ? allRatings.reduce((sum, rating) => sum + rating.rating, 0) / allRatings.length 
            : 0;

        res.json({
            success: true,
            ratings: ratings.rows,
            pagination: {
                currentPage: parseInt(page),
                totalPages: Math.ceil(ratings.count / limit),
                totalRatings: ratings.count,
                hasNext: offset + ratings.rows.length < ratings.count,
                hasPrev: page > 1
            },
            averageRating: Math.round(averageRating * 10) / 10,
            totalRatings: allRatings.length
        });
    } catch (error) {
        console.error('Get property ratings error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch ratings'
        });
    }
});

// Get tenant's ratings
router.get('/my-ratings', requireAuth, requireRole(['tenant']), async (req, res) => {
    try {
        const ratings = await Rating.findAll({
            where: { tenant_id: req.session.userId },
            include: [
                {
                    model: Property,
                    as: 'property',
                    attributes: ['id', 'title', 'location']
                },
                {
                    model: Booking,
                    as: 'booking',
                    attributes: ['start_date', 'end_date', 'total_amount']
                }
            ],
            order: [['createdAt', 'DESC']]
        });

        res.json({
            success: true,
            ratings
        });
    } catch (error) {
        console.error('Get tenant ratings error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch ratings'
        });
    }
});

// Update rating (tenants only)
router.put('/:id', requireAuth, requireRole(['tenant']), [
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
    body('comment').optional().trim().isLength({ max: 500 }).withMessage('Comment must be less than 500 characters')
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

        const { rating, comment } = req.body;

        const existingRating = await Rating.findOne({
            where: {
                id: req.params.id,
                tenant_id: req.session.userId
            }
        });

        if (!existingRating) {
            return res.status(404).json({
                success: false,
                message: 'Rating not found or access denied'
            });
        }

        await existingRating.update({
            rating,
            comment: comment || null
        });

        res.json({
            success: true,
            message: 'Rating updated successfully',
            rating: existingRating
        });
    } catch (error) {
        console.error('Update rating error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update rating'
        });
    }
});

// Delete rating (tenants only)
router.delete('/:id', requireAuth, requireRole(['tenant']), async (req, res) => {
    try {
        const rating = await Rating.findOne({
            where: {
                id: req.params.id,
                tenant_id: req.session.userId
            }
        });

        if (!rating) {
            return res.status(404).json({
                success: false,
                message: 'Rating not found or access denied'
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

// Get rating statistics for a property
router.get('/property/:propertyId/stats', async (req, res) => {
    try {
        const ratings = await Rating.findAll({
            where: { property_id: req.params.propertyId },
            attributes: ['rating']
        });

        if (ratings.length === 0) {
            return res.json({
                success: true,
                stats: {
                    totalRatings: 0,
                    averageRating: 0,
                    ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
                }
            });
        }

        // Calculate average rating
        const averageRating = ratings.reduce((sum, rating) => sum + rating.rating, 0) / ratings.length;

        // Calculate rating distribution
        const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
        ratings.forEach(rating => {
            distribution[rating.rating]++;
        });

        // Convert to percentages
        const totalRatings = ratings.length;
        const ratingDistribution = {};
        for (let i = 1; i <= 5; i++) {
            ratingDistribution[i] = Math.round((distribution[i] / totalRatings) * 100);
        }

        res.json({
            success: true,
            stats: {
                totalRatings,
                averageRating: Math.round(averageRating * 10) / 10,
                ratingDistribution
            }
        });
    } catch (error) {
        console.error('Get rating stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch rating statistics'
        });
    }
});

module.exports = router;
