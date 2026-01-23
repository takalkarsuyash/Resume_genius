# Resume Genius

A full-stack AI-powered resume builder and job search application built with FastAPI (backend) and React (frontend).
https://resume-genius-live.vercel.app/ (paste this url and try once)

## Features

- **User Authentication**: Secure login/signup with JWT tokens
- **AI-Powered Resume Generation**: Generate tailored resumes using Gemini AI
- **Job Search**: Search and filter job listings
- **Resume Analyzer**: Analyze and improve existing resumes
- **Cover Letter Generator**: Create personalized cover letters
- **Modern UI**: Built with React, Tailwind CSS, and Radix UI components

## Tech Stack

### Backend

- **FastAPI**: High-performance web framework
- **MongoDB**: NoSQL database for data storage
- **Gemini AI**: For AI-powered content generation
- **JWT**: Authentication and authorization
- **Motor**: Async MongoDB driver

### Frontend

- **React 19**: Modern React with hooks
- **React Router**: Client-side routing
- **Tailwind CSS**: Utility-first CSS framework
- **Radix UI**: Accessible UI components
- **Axios**: HTTP client for API calls
- **React Hook Form**: Form handling
- **Zod**: Schema validation

## Quick Start

### Prerequisites

- Python 3.10+
- Node.js 16+
- MongoDB (local or cloud instance)
- Gemini AI API key

### Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd resume-genius
   ```

2. **Backend Setup**

   ```bash
   cd backend
   pip install -r requirements.txt
   ```

3. **Frontend Setup**

   ```bash
   cd ../frontend
   npm install
   ```

4. **Environment Variables**
   Create `.env` file in backend directory:
   ```
   GEMINI_API_KEY=your_gemini_api_key
   MONGO_URL=your_mongodb_connection_string
   JWT_SECRET_KEY=your_jwt_secret
   ```

### Running the Application

#### Option 1: Easy Start Scripts

**Windows:**

```bash
start.bat
```

**Linux/Mac:**

```bash
chmod +x start.sh
./start.sh
```

#### Option 2: Manual Start

**Terminal 1 - Backend:**

```bash
cd backend
uvicorn server:app --reload --host 0.0.0.0 --port 8000
```

**Terminal 2 - Frontend:**

```bash
cd frontend
npm start -- --disable-eslint
```

### Access the Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Documentation**: http://localhost:8000/docs

## Project Structure

```
resume-genius/
├── backend/
│   ├── auth.py              # Authentication utilities
│   ├── server.py            # FastAPI application
│   ├── requirements.txt     # Python dependencies
│   └── .env                 # Environment variables
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── contexts/        # React contexts
│   │   ├── hooks/           # Custom hooks
│   │   ├── pages/           # Page components
│   │   └── App.js           # Main app component
│   ├── package.json         # Node dependencies
│   └── craco.config.js      # Craco configuration
├── start.bat                # Windows start script
├── start.sh                 # Unix start script
└── README.md                # This file
```

## API Endpoints

### Authentication

- `POST /auth/signup` - User registration
- `POST /auth/login` - User login
- `GET /auth/me` - Get current user info

### Resume Operations

- `POST /resume/generate` - Generate AI resume
- `POST /resume/analyze` - Analyze existing resume
- `GET /resume/{id}` - Get resume by ID

### Job Search

- `GET /jobs/search` - Search jobs
- `GET /jobs/{id}` - Get job details

### Chat

- `POST /chat/message` - Send chat message

## Development

### Backend Development

```bash
cd backend
pip install -r requirements.txt
uvicorn server:app --reload
```

### Frontend Development

```bash
cd frontend
npm install
npm start
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.
