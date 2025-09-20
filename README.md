# Gas Agency System

A comprehensive online gas cylinder booking system with separated frontend and backend architecture. This system allows users to book gas cylinders online, track their orders, and make secure payments, while providing administrators with tools to manage bookings and deliveries.

## 🚀 Features

### User Features
- **User Authentication**: Secure login and registration with email/password
- **Google Sign-In**: One-click authentication with Google accounts
- **Booking System**: Online gas cylinder booking with multiple cylinder types
- **Payment Integration**: Secure online payments via Razorpay
- **Booking History**: View and track past bookings
- **Profile Management**: Update personal information and delivery addresses
- **Responsive Design**: Works on desktop, tablet, and mobile devices

### Admin Features
- **Admin Dashboard**: Centralized management interface
- **Booking Management**: View, update, and manage all bookings
- **User Management**: Monitor and manage user accounts
- **Delivery Tracking**: Update delivery status and assign delivery personnel
- **Reporting**: Generate reports on bookings, payments, and user activity

## 🏗️ Architecture

### Frontend
- **HTML5/CSS3**: Modern markup and styling
- **JavaScript (ES2021)**: Client-side functionality
- **Responsive Design**: Mobile-first approach with media queries
- **Module Pattern**: Organized JavaScript code with separate modules

### Backend
- **Firebase**: Authentication, Firestore database, and hosting
- **Razorpay**: Payment processing integration
- **Real-time Updates**: Live data synchronization

### Project Structure
```
gas-agency-system/
├── frontend/                 # Frontend application
│   ├── css/                 # Stylesheets
│   ├── js/                  # JavaScript modules
│   └── *.html               # HTML pages
├── backend/                 # Backend configuration
│   └── config/              # Firebase configuration
├── package.json             # Project dependencies and scripts
└── README.md               # This file
```

## 🛠️ Installation

### Prerequisites
- Node.js >= 14.0.0
- npm >= 6.0.0
- Firebase account
- Razorpay account (for payment processing)

### Setup Instructions
1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/gas-agency-system.git
   ```

2. Navigate to the project directory:
   ```bash
   cd gas-agency-system
   ```

3. Install dependencies:
   ```bash
   npm install
   ```

4. Configure Firebase:
   - Create a Firebase project at [Firebase Console](https://console.firebase.google.com/)
   - Update the Firebase configuration in `backend/config/firebase-config.js`

5. Configure Razorpay (optional):
   - Sign up at [Razorpay](https://razorpay.com/)
   - Update the Razorpay keys in `frontend/js/payment-config.js`

## ▶️ Running the Application

### Development Mode
```bash
npm run dev
```
This will start a local development server at `http://localhost:3000` with live reloading.

### Building for Production
```bash
npm run build
```
This will minify CSS and JavaScript files for production deployment.

### Deployment
```bash
npm run deploy
```
Deploys the application to Firebase Hosting.

## 🧪 Testing

### Unit Tests
```bash
npm run test
```

### Watch Mode
```bash
npm run test:watch
```

### Coverage Report
```bash
npm run test:coverage
```

## 📁 Key Files and Directories

### Frontend
- `frontend/index.html`: Main landing page
- `frontend/login.html`: User login page
- `frontend/register.html`: User registration page
- `frontend/user-dashboard.html`: User dashboard with bookings
- `frontend/booking.html`: Gas cylinder booking page
- `frontend/js/main.js`: Main application logic
- `frontend/js/auth.js`: Authentication system
- `frontend/js/booking.js`: Booking functionality
- `frontend/js/razorpay-service.js`: Payment processing

### Backend
- `backend/config/firebase-config.js`: Firebase service configuration
- `backend/config/firestore.rules`: Firestore security rules

## 🔐 Security

### Authentication
- Firebase Authentication for secure user management
- Email/password and Google Sign-In options
- Session management and token validation

### Data Protection
- Firestore security rules to protect user data
- Role-based access control (user vs admin)
- Data validation on both client and server sides

### Payment Security
- Razorpay integration for secure payment processing
- PCI DSS compliance through Razorpay
- No sensitive payment data stored in the application

## 🎨 UI/UX Features

### Responsive Design
- Mobile-first approach
- Flexible grid system
- Touch-friendly controls
- Adaptive images

### User Experience
- Loading states and progress indicators
- Form validation with real-time feedback
- Success and error modals
- Intuitive navigation

## 📱 Mobile Features

- Touch gestures for navigation
- Optimized form layouts for mobile input
- Responsive tables and cards
- Mobile-friendly booking process

## 🛠️ Development Tools

### Code Quality
- ESLint for code linting
- Prettier for code formatting
- Jest for unit testing

### Build Tools
- Live-server for development
- CleanCSS for CSS minification
- UglifyJS for JavaScript minification

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support, please open an issue on the GitHub repository or contact the development team.

## 🙏 Acknowledgments

- Firebase for backend services
- Razorpay for payment processing
- Font Awesome for icons
- All contributors to the project