const express = require('express');
const { body, validationResult } = require('express-validator');
const { Property, User, Rating } = require('../models');
const { requireAuth, requireRole } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');

const router = express.Router();

// Configure multer for image uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'public/uploads/');
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'property-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024 // 5MB
    },
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed'), false);
        }
    }
});

// Get all properties (public - for tenants to browse)
router.get('/', async (req, res) => {
    try {
        const { location, minPrice, maxPrice, status = 'approved' } = req.query;
        
        const whereClause = { status };
        
        if (location) {
            whereClause.location = { [require('sequelize').Op.like]: `%${location}%` };
        }
        
        if (minPrice || maxPrice) {
            whereClause.price = {};
            if (minPrice) whereClause.price[require('sequelize').Op.gte] = parseFloat(minPrice);
            if (maxPrice) whereClause.price[require('sequelize').Op.lte] = parseFloat(maxPrice);
        }

        const properties = await Property.findAll({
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
            order: [['createdAt', 'DESC']]
        });

        // Calculate average ratings
        const propertiesWithRatings = properties.map(property => {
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
            properties: propertiesWithRatings
        });
    } catch (error) {
        console.error('Get properties error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch properties'
        });
    }
});

// Get single property
router.get('/:id', async (req, res) => {
    try {
        const property = await Property.findByPk(req.params.id, {
            include: [
                {
                    model: User,
                    as: 'owner',
                    attributes: ['id', 'name', 'email']
                },
                {
                    model: Rating,
                    as: 'ratings',
                    include: [
                        {
                            model: User,
                            as: 'tenant',
                            attributes: ['name']
                        }
                    ]
                }
            ]
        });

        if (!property) {
            return res.status(404).json({
                success: false,
                message: 'Property not found'
            });
        }

        // Calculate average rating
        const ratings = property.ratings || [];
        const avgRating = ratings.length > 0 
            ? ratings.reduce((sum, rating) => sum + rating.rating, 0) / ratings.length 
            : 0;

        res.json({
            success: true,
            property: {
                ...property.toJSON(),
                averageRating: Math.round(avgRating * 10) / 10,
                totalRatings: ratings.length
            }
        });
    } catch (error) {
        console.error('Get property error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch property'
        });
    }
});

// Create property (owners only)
router.post('/', requireAuth, requireRole(['owner']), upload.single('image'), [
    body('title').trim().isLength({ min: 3 }).withMessage('Title must be at least 3 characters'),
    body('description').optional().trim(),
    body('location').trim().isLength({ min: 2 }).withMessage('Location is required'),
    body('address').trim().isLength({ min: 10 }).withMessage('Address must be at least 10 characters'),
    body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number')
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

        const { title, description, location, address, price } = req.body;
        const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

        const property = await Property.create({
            owner_id: req.session.userId,
            title,
            description,
            location,
            address,
            price: parseFloat(price),
            image_url: imageUrl,
            status: 'pending'
        });

        res.status(201).json({
            success: true,
            message: 'Property created successfully',
            property
        });
    } catch (error) {
        console.error('Create property error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create property'
        });
    }
});

// Update property (owners only)
router.put('/:id', requireAuth, requireRole(['owner']), upload.single('image'), [
    body('title').optional().trim().isLength({ min: 3 }),
    body('description').optional().trim(),
    body('location').optional().trim().isLength({ min: 2 }),
    body('address').optional().trim().isLength({ min: 10 }),
    body('price').optional().isFloat({ min: 0 })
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

        const property = await Property.findOne({
            where: {
                id: req.params.id,
                owner_id: req.session.userId
            }
        });

        if (!property) {
            return res.status(404).json({
                success: false,
                message: 'Property not found or access denied'
            });
        }

        const updateData = {};
        if (req.body.title) updateData.title = req.body.title;
        if (req.body.description !== undefined) updateData.description = req.body.description;
        if (req.body.location) updateData.location = req.body.location;
        if (req.body.address) updateData.address = req.body.address;
        if (req.body.price) updateData.price = parseFloat(req.body.price);
        if (req.file) updateData.image_url = `/uploads/${req.file.filename}`;

        await property.update(updateData);

        res.json({
            success: true,
            message: 'Property updated successfully',
            property
        });
    } catch (error) {
        console.error('Update property error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update property'
        });
    }
});

// Delete property (owners only)
router.delete('/:id', requireAuth, requireRole(['owner']), async (req, res) => {
    try {
        const property = await Property.findOne({
            where: {
                id: req.params.id,
                owner_id: req.session.userId
            }
        });

        if (!property) {
            return res.status(404).json({
                success: false,
                message: 'Property not found or access denied'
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

// Get owner's properties
router.get('/owner/my-properties', requireAuth, requireRole(['owner']), async (req, res) => {
    try {
        const properties = await Property.findAll({
            where: { owner_id: req.session.userId },
            include: [
                {
                    model: Rating,
                    as: 'ratings',
                    attributes: ['rating']
                }
            ],
            order: [['createdAt', 'DESC']]
        });

        // Calculate average ratings
        const propertiesWithRatings = properties.map(property => {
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
            properties: propertiesWithRatings
        });
    } catch (error) {
        console.error('Get owner properties error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch properties'
        });
    }
});

module.exports = router;
