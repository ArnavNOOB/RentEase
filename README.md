# RentEase - Room Rental Platform

A comprehensive web application for room rental management with support for tenants, property owners, and administrators.

## 🚀 Features

### For Tenants
- Browse and search available properties by location and price
- Book rooms for specific dates
- Rate and review properties after completed stays
- View booking history and manage reservations

### For Property Owners
- Create and manage property listings
- Upload property images and details
- Set pricing and availability
- View booking requests and manage reservations
- Track property performance and ratings

### For Administrators
- Approve or reject property listings
- Manage users and their roles
- Monitor all bookings and transactions
- View system statistics and analytics
- Moderate ratings and reviews

## 🛠️ Technology Stack

- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **Backend**: Node.js, Express.js
- **Database**: MySQL with Sequelize ORM
- **Authentication**: Session-based with bcrypt password hashing
- **File Upload**: Multer for image handling
- **Validation**: Express-validator for input validation

## 📋 Prerequisites

Before running this application, make sure you have the following installed:

- **Node.js** (v14 or higher)
- **MySQL** (v8.0 or higher)
- **npm** (comes with Node.js)

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
cd RentEase
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Database Setup

#### Option A: Using MySQL (Recommended)

1. Create a MySQL database:
```sql
CREATE DATABASE rentease_db;
```

2. Update the database configuration in `env.example` and rename it to `.env`:
```bash
cp env.example .env
```

3. Edit `.env` file with your database credentials:
```env
DB_HOST=localhost
DB_USER=your_mysql_username
DB_PASSWORD=your_mysql_password
DB_NAME=rentease_db
DB_PORT=3306

SESSION_SECRET=your_session_secret_key_here
PORT=3000
NODE_ENV=development

UPLOAD_PATH=./public/uploads
MAX_FILE_SIZE=5242880
```

#### Option B: Using the provided SQL schema

1. Import the database schema:
```bash
mysql -u your_username -p rentease_db < database/schema.sql
```

### 4. Create Upload Directory

```bash
mkdir -p public/uploads
```

### 5. Seed Sample Data (Optional)

```bash
npm run seed
```

This will create sample users, properties, bookings, and ratings for testing.

### 6. Start the Application

```bash
# Development mode with auto-restart
npm run dev

# Or production mode
npm start
```

The application will be available at `http://localhost:3000`

## 👥 Sample Accounts

After running the seed script, you can use these accounts to test the application:

### Tenants
- **Email**: arjun@example.com | **Password**: password123 (Arjun Sharma)
- **Email**: priya@example.com | **Password**: password123 (Priya Patel)

### Property Owners
- **Email**: rajesh@example.com | **Password**: password123 (Rajesh Kumar)
- **Email**: sunita@example.com | **Password**: password123 (Sunita Singh)

### Administrator
- **Email**: admin@example.com | **Password**: password123 (Admin Kumar)

## 📁 Project Structure

```
RentEase/
├── config/
│   └── database.js          # Database configuration
├── database/
│   └── schema.sql           # Database schema
├── middleware/
│   └── auth.js              # Authentication middleware
├── models/
│   ├── User.js              # User model
│   ├── Property.js          # Property model
│   ├── Booking.js           # Booking model
│   ├── Rating.js            # Rating model
│   └── index.js             # Model associations
├── routes/
│   ├── auth.js              # Authentication routes
│   ├── properties.js        # Property management routes
│   ├── bookings.js         # Booking routes
│   ├── ratings.js          # Rating routes
│   └── admin.js            # Admin panel routes
├── scripts/
│   └── seed.js             # Database seeding script
├── public/
│   ├── css/
│   │   ├── style.css       # Main styles
│   │   └── dashboard.css   # Dashboard styles
│   ├── js/
│   │   ├── app.js           # Main application logic
│   │   └── dashboard.js    # Dashboard functionality
│   ├── uploads/            # File upload directory
│   ├── index.html          # Home page
│   └── dashboard.html      # Dashboard page
├── package.json
├── server.js               # Main server file
└── README.md
```

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user

### Properties
- `GET /api/properties` - Get all approved properties
- `GET /api/properties/:id` - Get property by ID
- `POST /api/properties` - Create property (owners only)
- `PUT /api/properties/:id` - Update property (owners only)
- `DELETE /api/properties/:id` - Delete property (owners only)
- `GET /api/properties/owner/my-properties` - Get owner's properties

### Bookings
- `POST /api/bookings` - Create booking (tenants only)
- `GET /api/bookings/my-bookings` - Get tenant's bookings
- `GET /api/bookings/property/:id` - Get property bookings (owners only)
- `PATCH /api/bookings/:id/status` - Update booking status (owners only)
- `PATCH /api/bookings/:id/complete` - Complete booking (tenants only)
- `PATCH /api/bookings/:id/cancel` - Cancel booking (tenants only)

### Ratings
- `POST /api/ratings` - Create rating (tenants only)
- `GET /api/ratings/property/:id` - Get property ratings
- `GET /api/ratings/my-ratings` - Get tenant's ratings
- `PUT /api/ratings/:id` - Update rating (tenants only)
- `DELETE /api/ratings/:id` - Delete rating (tenants only)

### Admin
- `GET /api/admin/dashboard` - Get dashboard statistics
- `GET /api/admin/properties` - Get all properties for admin
- `PATCH /api/admin/properties/:id/status` - Approve/reject property
- `DELETE /api/admin/properties/:id` - Delete property
- `GET /api/admin/users` - Get all users
- `PATCH /api/admin/users/:id/role` - Update user role
- `DELETE /api/admin/users/:id` - Delete user

## 🎨 Frontend Features

### Responsive Design
- Mobile-first approach
- Responsive navigation with hamburger menu
- Adaptive grid layouts
- Touch-friendly interface

### User Experience
- Real-time form validation
- Loading states and animations
- Toast notifications
- Modal dialogs for forms
- Image upload with preview

### Dashboard
- Role-based navigation
- Statistics cards
- Data tables with pagination
- Interactive charts and graphs
- Real-time updates

## 🔒 Security Features

- Password hashing with bcrypt
- Session-based authentication
- Input validation and sanitization
- File upload restrictions
- SQL injection prevention with Sequelize
- XSS protection

## 🚀 Deployment

### Environment Variables

Make sure to set these environment variables in production:

```env
NODE_ENV=production
DB_HOST=your_production_db_host
DB_USER=your_production_db_user
DB_PASSWORD=your_production_db_password
DB_NAME=your_production_db_name
SESSION_SECRET=your_strong_session_secret
PORT=3000
```

### Production Considerations

1. **Database**: Use a production MySQL database
2. **File Storage**: Consider using cloud storage (AWS S3, etc.)
3. **Security**: Use HTTPS in production
4. **Monitoring**: Add logging and monitoring
5. **Backup**: Set up database backups

## 🧪 Testing

### Manual Testing

1. **Registration/Login**: Test all user roles
2. **Property Management**: Create, edit, delete properties
3. **Booking Flow**: Complete booking process
4. **Rating System**: Test rating submission and display
5. **Admin Panel**: Test all admin functions

### Test Scenarios

1. **Tenant Journey**:
   - Register as tenant → Browse properties → Book room → Complete stay → Rate property

2. **Owner Journey**:
   - Register as owner → Add property → Wait for approval → Manage bookings → View ratings

3. **Admin Journey**:
   - Login as admin → Approve properties → Manage users → Monitor system

## 🐛 Troubleshooting

### Common Issues

1. **Database Connection Error**:
   - Check MySQL service is running
   - Verify database credentials
   - Ensure database exists

2. **File Upload Issues**:
   - Check upload directory permissions
   - Verify file size limits
   - Ensure proper file types

3. **Session Issues**:
   - Check session secret is set
   - Verify cookie settings
   - Clear browser cookies

### Debug Mode

Enable debug logging by setting:
```env
NODE_ENV=development
```

## 📝 License

This project is licensed under the MIT License.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📞 Support

For support and questions:
- Create an issue in the repository
- Check the documentation
- Review the code comments

## 🔮 Future Enhancements

- [ ] Real-time notifications
- [ ] Advanced search filters
- [ ] Payment integration
- [ ] Mobile app
- [ ] API documentation
- [ ] Unit tests
- [ ] Docker support
- [ ] CI/CD pipeline

---

**Happy Coding! 🎉**
