---

# Real-Time Chat App (Node.js + Express + MongoDB + Socket.io)

This repository contains a complete backend for a real-time chat application. It supports one-to-one and group messaging, authentication, online status tracking, and real-time updates through Socket.io.

## Tech Stack

- Node.js  
- Express.js  
- MongoDB and Mongoose  
- Socket.io  
- JWT (jsonwebtoken)  
- bcryptjs  
- dotenv  
- Nodemon (development)

## Project Structure

```
chat-backend/
│
├── server.js
├── package.json
├── .env
├── .gitignore
│
├── models/
│   ├── User.js
│   ├── Conversation.js
│   └── Message.js
│
├── routes/
│   ├── auth.js
│   ├── users.js
│   ├── conversations.js
│   └── messages.js
│
├── middleware/
│   └── auth.js
│
└── socket/
    └── socketHandler.js
```

## Environment Variables (.env)

Create a `.env` file in the root directory with the following fields:

```
MONGODB_URI=mongodb://localhost:27017/chat-app
JWT_SECRET=your-secret-key
CLIENT_URL=http://localhost:3000
PORT=5000
NODE_ENV=development
```

## Installation and Setup

### 1. Clone the repository

```sh
git clone https://github.com/yourname/chat-backend.git
cd chat-backend
```

### 2. Install dependencies

```sh
npm install
```

### 3. Start MongoDB locally

```sh
mongod
```

### 4. Start the backend server

**Development mode:**

```sh
npm run dev
```

**Production mode:**

```sh
npm start
```

Server runs on:

```
http://localhost:5000
```

## Authentication Flow

- Passwords are hashed using bcrypt before storing in the database.  
- On successful login, a JWT is issued.  
- All protected endpoints require a valid Bearer token.  
- Token includes `userId` and `email`.

## API Endpoints

### Auth Routes (`/api/auth`)

#### POST /api/auth/register  
Registers a new user.

#### POST /api/auth/login  
Authenticates the user and returns a JWT.

### User Routes (`/api/users`)

Authorization header required.

#### GET /api/users  
Returns list of all users (search supported).

#### GET /api/users/me  
Returns logged-in user details.

### Conversations (`/api/conversations`)

#### GET /  
Fetches all conversations for the authenticated user.

#### POST /  
Creates a one-to-one or group conversation.

### Messages (`/api/messages`)

#### GET /:conversationId/messages  
Returns messages for a given conversation (with optional pagination).

#### POST /  
Creates and stores a new message.

## Socket.io Events

### Connection  
Server registers the connected user and marks them as online.

### Message Events  
**Client emits:**  
`send_message`  
**Server broadcasts:**  
`receive_message`

### Read Receipts  
`message_seen`

### Online Status  
`user_online`  
`user_offline`

## Main Features

- JWT-based authentication  
- Real-time messaging  
- One-to-one and group chat support  
- Message read status  
- Online/offline tracking  
- MongoDB indexing  
- Basic rate limiting  
- Clean modular architecture

## Development Commands

| Command     | Description              |
| ----------- | ------------------------ |
| npm start   | Start production server  |
| npm run dev | Start development server |
| npm install | Install dependencies     |

---

