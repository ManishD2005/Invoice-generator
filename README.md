# Invoice Platform

A full-stack invoice generation platform built with Node.js, Express, MongoDB, HTML, CSS, and Bootstrap. Users can register, manage their business details, and generate professional invoices for their business transactions.

## Features

- **User Authentication**: Secure registration and login system with JWT tokens
- **Apple‑style Landing**: Minimal, modern landing page with smooth micro‑animations
- **Business Management**: Store and manage business details including address, tax ID, and bank information
- **Invoice Generation**: Create, edit, and manage invoices with multiple items
- **Currency Support**: Multi-currency support with automatic conversion using Exchange Rate API
- **Invoice Status Tracking**: Track invoice status (draft, sent, paid, overdue, cancelled)
- **Paid Invoice Email Summaries**: Mark invoices as paid and automatically email a summary to your business email address
- **Responsive Design**: Modern, responsive UI built with Bootstrap 5
- **RESTful API**: Well-structured API endpoints for all operations

## Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: MongoDB with Mongoose
- **Authentication**: JWT (JSON Web Tokens), bcryptjs
- **Frontend**: HTML5, CSS3, Bootstrap 5, Vanilla JavaScript
- **External API**: Exchange Rate API for currency conversion
- **Testing**: Postman collection included

## Prerequisites

- Node.js (v14 or higher)
- MongoDB (local installation or MongoDB Atlas account)
- npm or yarn

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd invoice-platform
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   Create a `.env` file in the root directory:
   ```env
   PORT=3000
   MONGODB_URI=mongodb://localhost:27017/invoice-platform
   JWT_SECRET=your-secret-key-change-this-in-production
   EXCHANGE_RATE_API_KEY=your-api-key-here
   
   # Email Configuration
   # Invoice summary emails will be sent to the business email address set in Business Details
   SMTP_HOST=smtp.example.com
   SMTP_PORT=587
   SMTP_USER=your-smtp-user
   SMTP_PASS=your-smtp-password
   SMTP_FROM="Invoice Platform" <no-reply@example.com>
   ```
   
   **Note**: 
   - For MongoDB Atlas, use: `mongodb+srv://username:password@cluster.mongodb.net/invoice-platform`
   - Get a free Exchange Rate API key from [exchangerate-api.com](https://www.exchangerate-api.com/) (optional, works without API key but with limited features)
   - **Email Notifications**: When you mark an invoice as paid, a summary email will be automatically sent to the business email address you set in your Business Details. Make sure to configure SMTP settings to enable this feature.

4. **Start MongoDB**
   Make sure MongoDB is running on your system. If using MongoDB Atlas, skip this step.

5. **Run the application**
   ```bash
   npm start
   ```
   
   For development with auto-reload:
   ```bash
   npm run dev
   ```

6. **Access the application**
   Open your browser and navigate to:
   ```
   http://localhost:3000
   ```

   - Landing page (marketing): `/`
   - Sign in / Sign up: `/login.html`
   - Authenticated app: `/dashboard.html`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (requires authentication)

### Business Details
- `GET /api/business` - Get business details (requires authentication)
- `POST /api/business` - Create or update business details (requires authentication)
- `PUT /api/business` - Update business details (requires authentication)

### Invoices
- `GET /api/invoices` - Get all invoices (requires authentication)
- `GET /api/invoices/:id` - Get single invoice (requires authentication)
- `POST /api/invoices` - Create new invoice (requires authentication)
- `PUT /api/invoices/:id` - Update invoice (requires authentication)
- `PATCH /api/invoices/:id/status` - Update invoice status (requires authentication)
- `DELETE /api/invoices/:id` - Delete invoice (requires authentication)

## Testing with Postman

1. **Import the collection**
   - Open Postman
   - Click "Import" button
   - Select the `postman_collection.json` file from the project root

2. **Set up environment variables**
   - Create a new environment in Postman
   - Add variables:
     - `base_url`: `http://localhost:3000`
     - `token`: (leave empty, will be set after login)

3. **Test the API**
   - Start with "Register User" or "Login User"
   - Copy the token from the response
   - Set the `token` variable in Postman environment
   - Now you can test all authenticated endpoints

## Project Structure

```
invoice-platform/
├── models/              # MongoDB models
│   ├── User.js
│   ├── Business.js
│   └── Invoice.js
├── routes/              # API routes
│   ├── auth.js
│   ├── business.js
│   └── invoices.js
├── middleware/          # Custom middleware
│   └── auth.js
├── public/              # Frontend files
│   ├── index.html       # Landing page
│   ├── login.html       # Sign in / Sign up
│   ├── dashboard.html
│   ├── auth.js
│   ├── dashboard.js
│   └── styles.css
├── server.js            # Main server file
├── package.json
├── .env.example
├── postman_collection.json
└── README.md
```

## Usage

1. **Register/Login**: Create an account or login with existing credentials
2. **Set Business Details**: Navigate to "Business Details" and fill in your business information
3. **Create Invoice**: Go to "Invoices" section and click "Create Invoice"
4. **Manage Invoices**: View, edit, delete, or update status of your invoices
5. **View Invoice**: Click "View" to see a printable version of the invoice

## Currency Conversion

The platform supports currency conversion using the Exchange Rate API. Supported currencies include:
- USD (US Dollar)
- EUR (Euro)
- GBP (British Pound)
- INR (Indian Rupee)
- JPY (Japanese Yen)
- And more (based on API availability)

### Configure External API
- Add `EXCHANGE_RATE_API_KEY` in your `.env` (optional; if omitted, a public fallback endpoint is used).
- Example:
  ```env
  EXCHANGE_RATE_API_KEY=your-api-key-here
  ```

## Deployment

### Deploying to Heroku

1. Create a Heroku app
2. Set environment variables in Heroku dashboard
3. Connect MongoDB Atlas
4. Push to Heroku:
   ```bash
   git push heroku main
   ```

### Deploying to other platforms

The application can be deployed to any Node.js hosting platform:
- Vercel
- Railway
- DigitalOcean
- AWS
- Azure

Make sure to:
- Set all environment variables
- Use MongoDB Atlas for database
- Update CORS settings if needed

## GitHub Setup

1. Initialize and push the project to GitHub:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Invoice Platform with landing, auth, and invoices"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```

2. For subsequent updates:
   ```bash
   git add .
   git commit -m "Update"
   git push
   ```

## Security Features

- Password hashing with bcryptjs
- JWT token-based authentication
- Protected API routes
- Input validation
- Secure password storage

## Future Enhancements

- Email invoice sending
- PDF generation
- Payment gateway integration
- Invoice templates
- Client management
- Reports and analytics
- Multi-user support
- Invoice reminders

## License

ISC

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Support

For issues and questions, please open an issue on GitHub.

