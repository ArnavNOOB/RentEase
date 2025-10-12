const { User } = require('../models');

// Check if user is authenticated
const requireAuth = (req, res, next) => {
    if (req.session.userId) {
        return next();
    }
    return res.status(401).json({ 
        success: false, 
        message: 'Authentication required' 
    });
};

// Check if user has specific role
const requireRole = (roles) => {
    return async (req, res, next) => {
        try {
            if (!req.session.userId) {
                return res.status(401).json({ 
                    success: false, 
                    message: 'Authentication required' 
                });
            }

            const user = await User.findByPk(req.session.userId);
            if (!user) {
                return res.status(401).json({ 
                    success: false, 
                    message: 'User not found' 
                });
            }

            if (!roles.includes(user.role)) {
                return res.status(403).json({ 
                    success: false, 
                    message: 'Insufficient permissions' 
                });
            }

            req.user = user;
            next();
        } catch (error) {
            console.error('Auth middleware error:', error);
            res.status(500).json({ 
                success: false, 
                message: 'Authentication error' 
            });
        }
    };
};

// Get current user info
const getCurrentUser = async (req, res, next) => {
    try {
        if (req.session.userId) {
            const user = await User.findByPk(req.session.userId, {
                attributes: { exclude: ['password'] }
            });
            req.user = user;
        }
        next();
    } catch (error) {
        console.error('Get current user error:', error);
        next();
    }
};

module.exports = {
    requireAuth,
    requireRole,
    getCurrentUser
};
