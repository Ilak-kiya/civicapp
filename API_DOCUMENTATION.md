# Civic Issue Reporting API Documentation

## Base URL
```
http://localhost:8000/api
```

## Authentication
All endpoints require user authentication. Include user_id in request body or as parameter.

## Endpoints

### Issues

#### GET /issues
Get all issues
```json
Response: [
  {
    "id": "string",
    "title": "string",
    "description": "string",
    "category_name": "string",
    "status": "pending|in_progress|resolved|escalated",
    "vote_count": number,
    "location_lat": number,
    "location_long": number,
    "address": "string",
    "user_name": "string",
    "created_at": "string",
    "image_base64": "string"
  }
]
```

#### GET /issues/trending
Get trending issues (most voted)
```json
Response: [Issue] // Same structure as above
```

#### GET /issues/nearby
Get nearby issues within radius
```
Query Parameters:
- lat: number (latitude)
- lng: number (longitude) 
- radius: number (km, default: 5)
```

#### POST /issues
Create new issue
```json
Request: {
  "title": "string",
  "description": "string",
  "category_id": "string",
  "image_base64": "string", // optional
  "voice_base64": "string", // optional
  "location_lat": number,
  "location_long": number,
  "address": "string", // optional
  "user_id": "string"
}
```

#### POST /issues/{id}/vote
Vote on an issue
```json
Request: {
  "user_id": "string"
}
```

### Categories

#### GET /categories
Get all categories
```json
Response: [
  {
    "id": "string",
    "name": "string",
    "description": "string",
    "icon": "string"
  }
]
```

#### POST /categories/init
Initialize default categories

### Users

#### POST /users/register
Register new user
```json
Request: {
  "name": "string",
  "email": "string",
  "password": "string"
}
```

#### POST /users/login
Login user
```json
Request: {
  "email": "string",
  "password": "string"
}

Response: {
  "user": {
    "id": "string",
    "name": "string",
    "email": "string",
    "role": "string"
  }
}
```

#### GET /users/{id}/issues
Get user's reported issues

## Status Codes
- 200: Success
- 400: Bad Request
- 401: Unauthorized
- 404: Not Found
- 500: Internal Server Error

## Error Response Format
```json
{
  "error": "string",
  "detail": "string"
}
```