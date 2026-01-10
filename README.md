# Task 1: Simple URL Shortener

A simple URL shortener backend service built with Express.js and SQLite.

## Features

- ✅ Generate unique short codes for long URLs
- ✅ Store URL mappings in SQLite database
- ✅ Redirect short URLs to original URLs
- ✅ Track click counts
- ✅ Basic frontend interface
- ✅ API endpoints for URL management

## Installation

1. Navigate to the project directory:
```bash
cd task1-url-shortener
```

2. Install dependencies:
```bash
npm install
```

## Usage

1. Start the server:
```bash
npm start
```

   For development with auto-reload:
```bash
npm run dev
```

2. Start the server and automatically open Chrome (Windows):
```bash
npm run start:chrome
```

3. If you start the server without the Chrome script, open your browser and navigate to:
```
http://localhost:3000
```

4. Enter a long URL and click "Shorten URL"

## API Endpoints

### POST /api/shorten
Shorten a long URL.

**Request Body:**
```json
{
  "longUrl": "https://example.com/very/long/url"
}
```

**Response:**
```json
{
  "shortCode": "abc12345",
  "shortUrl": "http://localhost:3000/abc12345",
  "longUrl": "https://example.com/very/long/url"
}
```

### GET /:shortCode
Redirect to the original URL.

### GET /api/stats/:shortCode
Get statistics for a short URL.

**Response:**
```json
{
  "shortCode": "abc12345",
  "longUrl": "https://example.com/very/long/url",
  "clickCount": 5,
  "createdAt": "2024-01-01 12:00:00"
}
```

### GET /api/urls
Get all shortened URLs (for admin/testing).

## Database

The application uses SQLite database (`urls.db`) which is automatically created on first run.

## Technologies Used

- Express.js
- SQLite3
- nanoid (for generating short codes)
- valid-url (for URL validation)
- CORS

## License

ISC

