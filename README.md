# 🎸 Bandmate

### Find Your Rhythm. Find Your Band.

**Bandmate** is the ultimate platform for musicians to connect, collaborate, and create. Think "Tinder for Musicians" 

![Bandmate Banner](https://images.unsplash.com/photo-1511379938547-c1f69419868d?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80)

---

## 🔥 Features

### 🎵 Discover & Match

Swipe through profiles of local musicians. Filter by instrument, genre, and skill level to find the perfect addition to your jam session.


### 💬 Real-Time Chat & Audio

Connect instantly with matched users. Send text messages or **record and share audio clips** directly in the chat to share riffs, beats, or vocal ideas on the fly.

### 👤 Rich Profiles

Showcase your musical identity. Upload a profile picture, list your instruments (from Guitar to Saxophone), sets your genres, and let the bio speak for your style.


---

## 🛠️ Tech Stack

Built with a modern, robust stack designed for performance and scalability:

- **Frontend**: React (Vite), TailwindCSS
- **Backend**: Node.js, Express
- **Database**: SQLite (Dev) / MariaDB (Prod)
- **Real-time**: Socket.io
- **Maps**: Leaflet / React-Leaflet

---

## 🚀 Getting Started

### Prerequisites

- Node.js (v16+)
- npm or yarn

### Installation

1.  **Clone the repo**

    ```bash
    git clone https://github.com/MetalAwe/bandmate
    cd bandmate
    ```

2.  **Install Dependencies**

    ```bash
    # Install client dependencies
    cd client
    npm install

    # Install server dependencies
    cd ../server
    npm install
    ```

3.  **Configure the server**

    Create `server/.env` with your MariaDB connection and a secret for signing login tokens. The server won't start without `JWT_SECRET`.

    ```env
    PORT=3000
    DB_HOST=localhost
    DB_USER=root
    DB_PASSWORD=
    DB_NAME=bandmate
    JWT_SECRET=replace_with_a_long_random_string
    ```

    Generate a secret with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.

4.  **Set up the database**

    With MariaDB running, create the tables (first time only), then bring an existing database up to date. Both are safe to run again.

    ```bash
    cd server
    node setup_db.js
    node migrate.js
    ```

5.  **Run the App**

    ```bash
    # Terminal 1: Application Server
    cd server
    node index.js

    # Terminal 2: Frontend Client
    cd client
    npm run dev
    ```

6.  **Jam!**
    Open `http://localhost:5173` in your browser.
