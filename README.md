# 🎬 CineSync

> Watch movies together with your friends in real time.

CineSync is a real-time watch-party web application that allows multiple users to join a shared room, watch a movie together, chat with each other, and communicate using voice chat.

The host controls the main movie timeline while members can play, pause, and enter fullscreen without being able to seek through the movie.

---

## 📋 Table of Contents

- [About The Project](#-about-the-project)
- [Features](#-features)
- [Architecture](#-architecture)
- [Technology Stack](#-technology-stack)
- [Project Structure](#-project-structure)
- [Requirements](#-requirements)
- [Running CineSync Locally](#-running-cinesync-locally)
- [AWS Deployment](#-aws-deployment)
- [AWS Architecture](#-aws-architecture)
- [Environment Variables](#-environment-variables)
- [Security Recommendations](#-security-recommendations)
- [Testing Checklist](#-testing-checklist)
- [Troubleshooting](#-troubleshooting)
- [Future Improvements](#-future-improvements)
- [Scaling CineSync](#-scaling-cinesync)
- [Deployment Checklist](#-deployment-checklist)
- [License](#-license)

---

## 🎬 About The Project

CineSync is designed to provide a synchronized movie-watching experience for friends.

Users can:

- Create or join watch rooms
- Watch movies together
- Synchronize playback in real time
- Chat through text
- Communicate through voice chat
- See other participants in the room
- Use fullscreen playback
- Allow the host to control the movie timeline

The application uses Socket.IO for real-time communication and WebRTC for voice communication. Movie files are stored separately in Amazon S3 when deployed in production.

---

## ✨ Features

### 🎥 Synchronized Movie Playback

The movie playback is synchronized between all users in a room.

**Host can:**
- Play / Pause
- Seek, skip forward, reverse
- Change the movie timeline
- Use fullscreen
- Control the movie for the room

**Members can:**
- Play / Pause
- Use fullscreen
- Adjust their local volume

**Members cannot:**
- Seek or drag the progress bar
- Skip forward / reverse
- Change the movie timeline

### 💬 Real-Time Text Chat

Users in the same room can communicate using the built-in text chat. Messages are transmitted through Socket.IO.

### 🎙️ Voice Chat

CineSync supports real-time voice communication using WebRTC. Socket.IO is used as the signaling channel for establishing WebRTC connections. The actual voice communication occurs directly between browsers whenever possible.

### 👥 Participants

Users can see the participants currently associated with the room. The host is visually identified separately from regular members.

### 🏠 Watch Rooms

Each room has a unique room code.

```text
CINESYNC
   |
   └── Room: ABC123
```

Users with the room code can join the corresponding watch room.

---

## 🏗️ Architecture

The production architecture uses:

```text
INTERNET
   |
   v
+----------------+
|     Domain     |
|  cinesync.com  |
+-------+--------+
        |
        v
+----------------+
|      EC2       |
|     Ubuntu     |
+-------+--------+
        |
   +----+----+----------+
   |         |           |
   v         v           v
Nginx     Node.js      MySQL
          Socket.IO
   |
   v
  PHP
   |
   v
+-------------+
|      S3     |
| Movie Files |
+-------------+
```

The browser communicates with:

```text
EC2
 |
 +-- PHP application
 +-- Socket.IO
 +-- MySQL
 +-- S3 movie storage
```

---

## 🧰 Technology Stack

**Frontend**
- HTML, CSS, JavaScript
- HTML5 Video API

**Backend**
- PHP
- MySQL
- Node.js
- Socket.IO

**Real-Time Communication**
- Socket.IO
- WebRTC

**Cloud**
- Amazon EC2
- Amazon S3
- AWS IAM

**Web Server**
- Nginx or Apache

**Operating System**
- Ubuntu Server

---

## 📁 Project Structure

```text
CineSync/
│
├── index.php
├── login.php
├── register.php
├── dashboard.php
├── room.php
│
├── backend/
│   ├── config/
│   │   ├── database.php
│   │   └── session.php
│   └── ...
│
├── frontend/
│   ├── css/
│   │   ├── room.css
│   │   └── ...
│   └── js/
│       └── room.js
│
├── server/
│   └── server.js
│
├── package.json
├── package-lock.json
├── .gitignore
└── README.md
```

---

## 📋 Requirements

Before installing CineSync locally, make sure the following are installed:

- Git
- PHP 8.x or compatible version
- MySQL 8.x or compatible version
- Node.js
- npm
- A modern web browser
- Socket.IO
- A local PHP server such as Apache

For production:

- AWS account
- EC2 instance
- S3 bucket
- IAM role
- Domain name
- HTTPS certificate

---

## 💻 Running CineSync Locally

### Clone The Repository

```bash
git clone https://github.com/YOUR_USERNAME/CineSync.git
cd CineSync
```

If your repository uses a different name:

```bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git
cd YOUR_REPOSITORY
```

### Install Dependencies

Install the Node.js dependencies:

```bash
npm install
```

This installs the dependencies required by the Socket.IO server.

### Configure MySQL

Start MySQL, then create the database and app user:

```sql
CREATE DATABASE cinesync;

CREATE USER 'cinesync_app'@'localhost'
IDENTIFIED BY 'YOUR_STRONG_PASSWORD';

GRANT ALL PRIVILEGES
ON cinesync.*
TO 'cinesync_app'@'localhost';

FLUSH PRIVILEGES;
```

### Import The Database

If the repository contains a SQL dump:

```text
database/
└── cinesync.sql
```

Import it using:

```bash
mysql -u cinesync_app -p cinesync < database/cinesync.sql
```

Enter the MySQL password when prompted.

### Configure CineSync

Update the database configuration, e.g.:

```php
$host = 'localhost';
$dbname = 'cinesync';
$username = 'cinesync_app';
$password = 'YOUR_STRONG_PASSWORD';
```

> ⚠️ Do not commit passwords or secrets to Git.

### Start The Application

Start the Socket.IO server:

```bash
node server/server.js
```

You should see:

```text
CineSync realtime server running on port 3000
```

The Socket.IO server will now be available on `http://localhost:3000`.

### Start PHP

If you want to use PHP's built-in development server:

```bash
php -S localhost:8000
```

Then open `http://localhost:8000`.

If you are using XAMPP/WAMP/MAMP, place the CineSync project inside the appropriate web directory and start Apache and MySQL.

---

## ☁️ AWS Deployment

The recommended production architecture:

```text
EC2
├── PHP
├── Node.js
├── Socket.IO
├── Nginx
└── MySQL

S3
└── Movie files
```

The movie files should not be stored directly on EC2.

---

## 🏗️ AWS Architecture

```text
USERS
  |
  | HTTPS
  v
+------------------+
|      DOMAIN      |
|   cinesync.com   |
+--------+---------+
         |
         v
+------------------+
|        EC2       |
|       Ubuntu     |
+--------+---------+
         |
   +-----+-----+-----+
   |           |      |
   v           v      v
 Nginx      Node.js  MySQL
           Socket.IO
   |
   v
  PHP
   |
   v
+----------+
|    S3    |
|  Movies  |
+----------+
```

### Create An EC2 Instance

1. Open the AWS Console → **EC2** → **Launch Instance**
2. Recommended OS: **Ubuntu Server LTS**
3. For initial testing, a small instance type can be used
4. Configure inbound access for **SSH**, **HTTP**, **HTTPS**
5. Do not expose MySQL publicly

### 🔐 EC2 Security Group

Recommended inbound rules:

| Type  | Port | Source      |
|-------|------|-------------|
| SSH   | 22   | Your IP     |
| HTTP  | 80   | 0.0.0.0/0   |
| HTTPS | 443  | 0.0.0.0/0   |

Avoid exposing port `3306` to the public internet. Socket.IO can also remain internal behind Nginx.

### 🔑 Connect To EC2

Download your EC2 `.pem` key.

```bash
chmod 400 cinesync-key.pem
ssh -i cinesync-key.pem ubuntu@YOUR_EC2_PUBLIC_IP
```

Example:

```bash
ssh -i cinesync-key.pem ubuntu@12.34.56.78
```

### 🔄 Update Ubuntu

```bash
sudo apt update
sudo apt upgrade -y
```

### 📦 Install Git

```bash
sudo apt install git -y
git --version
```

### 🐘 Install PHP

```bash
sudo apt install php php-mysql php-cli php-curl php-mbstring php-xml php-zip -y
php -v
```

### 🌐 Install Nginx

```bash
sudo apt install nginx -y
sudo systemctl status nginx
sudo systemctl enable nginx
sudo systemctl start nginx
```

### 🟢 Install Node.js

Install Node.js using the recommended installation method for your Ubuntu version, then verify:

```bash
node -v
npm -v
```

### 🗄️ Install MySQL On EC2

```bash
sudo apt install mysql-server -y
sudo systemctl start mysql
sudo systemctl enable mysql
sudo systemctl status mysql
```

### 🔐 Configure MySQL (on EC2)

```bash
sudo mysql
```

```sql
CREATE DATABASE cinesync;

CREATE USER 'cinesync_app'@'localhost'
IDENTIFIED BY 'YOUR_STRONG_PASSWORD';

GRANT ALL PRIVILEGES
ON cinesync.*
TO 'cinesync_app'@'localhost';

FLUSH PRIVILEGES;
EXIT;
```

### 📥 Clone CineSync On EC2

```bash
cd /var/www
sudo git clone https://github.com/YOUR_USERNAME/CineSync.git
sudo chown -R $USER:$USER /var/www/CineSync
cd /var/www/CineSync
```

### 📦 Install Node Dependencies

```bash
npm install
```

### 🧪 Test Socket.IO

```bash
node server/server.js
```

You should see:

```text
CineSync realtime server running on port 3000
```

Stop it with `CTRL + C`.

### ⚙️ Configure PHP

Update the production database configuration:

```php
$host = '127.0.0.1';
$dbname = 'cinesync';
$username = 'cinesync_app';
$password = 'YOUR_STRONG_PASSWORD';
```

> ⚠️ Never commit this password to Git.

### 🔌 Configure Socket.IO

During local development you may have:

```javascript
const socket = io("http://localhost:3000");
```

For production, when Socket.IO is behind Nginx, use:

```javascript
const socket = io();
```

This allows the browser to connect to the same domain (e.g. `https://cinesync.com` will automatically use the appropriate Socket.IO endpoint).

### 🪣 Configure S3

AWS Console → **S3** → **Create Bucket**

Example bucket name: `cinesync-movies`

Keep the bucket private. Do not disable **S3 Block Public Access** just to make the movies playable.

**Recommended S3 structure:**

```text
cinesync-movies/
│
├── movies/
│   ├── movie-001.mp4
│   ├── movie-002.mp4
│   └── movie-003.mp4
│
├── posters/
│   ├── movie-001.jpg
│   └── movie-002.jpg
│
└── subtitles/
    ├── movie-001.vtt
    └── movie-002.vtt
```

### 🔐 Configure IAM

Create an IAM role for EC2, e.g. `CineSyncEC2Role`, and attach it to the EC2 instance.

The role should provide only the permissions CineSync requires, for example:

```text
s3:GetObject
s3:PutObject
s3:DeleteObject
s3:ListBucket
```

Restrict these permissions to the CineSync S3 bucket.

Do not put AWS access keys directly inside PHP files, JavaScript files, Node.js files, or the Git repository. The EC2 instance role should provide AWS permissions instead.

### 🔗 Configure CineSync For S3

Instead of storing the actual movie file on EC2, store the S3 object key in MySQL.

Example object key: `movies/interstellar.mp4`

Your movie table can contain:

| Column      | Example                          |
|-------------|-----------------------------------|
| id          | 1                                 |
| title       | Interstellar                     |
| description | A science fiction movie.         |
| s3_key      | movies/interstellar.mp4          |

### 🎥 Movie Streaming

The recommended production flow:

```text
Browser → PHP → MySQL (get S3 object key)
                  |
                  v
        PHP / AWS SDK → Generate temporary URL
                  |
                  v
             Browser → S3 → Movie
```

The S3 bucket remains private; the browser receives temporary access to the movie object.

### 📤 Uploading Movies

Recommended upload architecture:

```text
Admin Browser → Request upload
      |
      v
CineSync Backend → Generate upload permission
      |
      v
Admin Browser → Upload movie → S3
```

For large movie files, direct browser-to-S3 uploads are preferable to sending the entire movie through EC2. After the upload completes, CineSync stores the S3 object key in MySQL (e.g. `movies/movie-001.mp4`).

### 🌐 Configure Nginx

```bash
sudo nano /etc/nginx/sites-available/cinesync
```

Example configuration:

```nginx
server {
    listen 80;

    server_name cinesync.com www.cinesync.com;

    root /var/www/CineSync;
    index index.php index.html;

    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location ~ \.php$ {
        include snippets/fastcgi-php.conf;
        fastcgi_pass unix:/run/php/php-fpm.sock;
    }

    location /socket.io/ {
        proxy_pass http://127.0.0.1:3000;

        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";

        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

> ⚠️ The exact PHP-FPM socket path depends on the PHP version installed on the server. Check `/run/php/` and use the socket that actually exists.

Enable the site:

```bash
sudo ln -s /etc/nginx/sites-available/cinesync /etc/nginx/sites-enabled/cinesync
sudo nginx -t
sudo systemctl reload nginx
```

### 🌍 Configure Your Domain

Point your domain's DNS `A` record to the EC2 public IP:

```text
cinesync.com → YOUR_EC2_PUBLIC_IP
```

Configure a record for `www.cinesync.com` as well, if needed.

### 🔒 Configure HTTPS

Production CineSync should use HTTPS (`https://cinesync.com`). Do not run the production application entirely over HTTP — this matters especially for:

- Login sessions
- WebSocket connections
- Microphone access
- WebRTC
- Secure movie access

A certificate can be configured using an appropriate certificate authority and your Nginx configuration.

### ⚙️ Run CineSync In Production

Do not manually run `node server/server.js` and leave the SSH terminal open — if the SSH session closes, your Node.js server may stop. Use a process manager such as PM2.

```bash
sudo npm install -g pm2

cd /var/www/CineSync
pm2 start server/server.js --name cinesync-socket

pm2 status
pm2 logs cinesync-socket

pm2 save
pm2 startup
# follow the command printed by PM2, then:
pm2 save
```

### 🔄 Production Request Flow

```text
Browser → Nginx → PHP → MySQL

Socket.IO:
Browser → /socket.io → Nginx → Node.js → Socket.IO

Movie streaming:
Browser → Private S3 → Movie
```

### 🎬 Movie Synchronization

Socket.IO is responsible for synchronization — it does **not** transfer the movie itself.

```text
HOST → PLAY at 532 seconds
   |
   v
Socket.IO
   |
   +---------------+
   |               |
   v               v
Member 1         Member 2
   |
   v
moviePlayer.play()
```

The movie itself comes from S3:

- **S3** = Movie data
- **Socket.IO** = Playback synchronization

### 🎙️ Voice Chat Architecture

Voice chat uses WebRTC. Socket.IO is used for signaling:

```text
Browser A → WebRTC signaling → Socket.IO → Browser B
```

After the connection is established, the voice stream can travel directly between browsers.

---

## 🔐 Environment Variables

Production configuration should preferably use environment variables:

```env
APP_ENV=production

DB_HOST=127.0.0.1
DB_NAME=cinesync
DB_USER=cinesync_app
DB_PASSWORD=YOUR_DATABASE_PASSWORD

AWS_REGION=YOUR_AWS_REGION
S3_BUCKET=cinesync-movies
```

Do not commit `.env` to Git — add it to `.gitignore`.

### 🚫 Never Commit Secrets

Never commit:

- `.env`
- Database passwords
- AWS secret keys
- Private keys
- EC2 `.pem` files
- API keys
- Session secrets

Example `.gitignore`:

```gitignore
.env
.env.*
*.pem
node_modules/
vendor/
logs/
```

---

## 🔒 Security Recommendations

**EC2**
- Keep SSH restricted to your own IP when possible
- Do not expose MySQL publicly
- Do not expose unnecessary ports

**MySQL**
- Do not use the MySQL root account from the application
- Use `cinesync_app` with only the required database permissions

**S3**
- Keep movie files private
- Keep S3 Block Public Access enabled
- Use temporary access URLs for private movies

**AWS IAM**
- Use an EC2 IAM role
- Avoid storing AWS credentials in source code
- Grant only the permissions required by CineSync

**Application**
- Validate all user input
- Use prepared SQL statements
- Escape HTML output
- Protect authentication sessions
- Never trust timestamps or user IDs sent by the browser

---

## 🧪 Testing Checklist

**Authentication**
- [ ] Registration works
- [ ] Login works
- [ ] Logout works
- [ ] Unauthorized pages redirect correctly

**Rooms**
- [ ] Room creation works
- [ ] Room joining works
- [ ] Room codes work
- [ ] Participants appear correctly

**Video**
- [ ] Movie loads from S3
- [ ] Host can play
- [ ] Host can pause
- [ ] Host can seek
- [ ] Members receive playback changes
- [ ] Members cannot seek
- [ ] Member fullscreen works
- [ ] Multiple users remain synchronized

**Chat**
- [ ] Messages send
- [ ] Messages appear for all users
- [ ] Message length is limited

**Voice**
- [ ] Microphone permission works
- [ ] Users can join voice
- [ ] Users can leave voice
- [ ] Mute/unmute works
- [ ] Multiple users can communicate

**Production**
- [ ] HTTPS works
- [ ] Socket.IO works through HTTPS
- [ ] S3 access works
- [ ] MySQL works
- [ ] Node.js starts automatically
- [ ] EC2 survives reboot
- [ ] Domain resolves correctly

---

## 🛠️ Troubleshooting

### Socket.IO Does Not Connect

```bash
pm2 status
pm2 logs cinesync-socket
sudo nginx -t
sudo systemctl status nginx
```

Make sure the frontend uses:

```javascript
const socket = io();
```

instead of:

```javascript
const socket = io("http://localhost:3000");
```

### Website Does Not Load

```bash
sudo systemctl status nginx
sudo nginx -t
php -v
```

### MySQL Connection Error

```bash
sudo systemctl status mysql
mysql -u cinesync_app -p cinesync
```

Make sure the database credentials in CineSync match the MySQL user.

### S3 Access Denied

Check that:
- EC2 has the correct IAM role
- The IAM role has the required S3 permissions
- The bucket name is correct
- The S3 object key is correct
- The bucket is in the expected AWS region

### Movie Does Not Play

Check the chain:

```text
S3 object exists
   → Correct object key
   → Temporary URL generated
   → Browser receives URL
   → Browser can access object
```

Also verify that the movie format and browser support are compatible.

---

## 📈 Future Improvements

- Admin dashboard
- Movie upload dashboard
- Direct browser-to-S3 uploads
- Movie posters
- Movie library / search
- User profiles
- Room passwords / private rooms
- Room expiration
- Persistent chat history
- Watch history
- Subtitles
- Multiple audio tracks
- Adaptive video streaming (HLS/DASH)
- CloudFront CDN
- Redis for scaling Socket.IO
- Separate database server (AWS RDS)
- Automated deployments / CI/CD
- Monitoring
- Automatic backups

---

## 🚀 Scaling CineSync

The initial production architecture is:

```text
EC2
├── PHP
├── Node.js
├── Socket.IO
└── MySQL

S3
└── Movies
```

For a larger application, this can eventually become:

```text
                CloudFront
                    |
                    v
                S3 Movies


                    ALB
                     |
        +------------+------------+
        |                         |
      EC2 #1                    EC2 #2
        |                         |
    PHP + Node               PHP + Node
        |                         |
        +------------+------------+
                     |
                   Redis
                     |
                    RDS
```

At that stage, MySQL can be moved from EC2 to **Amazon RDS**, and movie delivery can be accelerated through **Amazon CloudFront**. This is not required for the initial CineSync deployment.

---

## 🧹 Deployment Checklist

- [ ] Create AWS account
- [ ] Create S3 bucket
- [ ] Keep S3 private
- [ ] Create EC2 instance
- [ ] Configure security group
- [ ] Create IAM role
- [ ] Attach IAM role to EC2
- [ ] SSH into EC2
- [ ] Update Ubuntu
- [ ] Install Git
- [ ] Install PHP
- [ ] Install PHP extensions
- [ ] Install Node.js
- [ ] Install npm
- [ ] Install MySQL
- [ ] Create CineSync database
- [ ] Create CineSync MySQL user
- [ ] Clone Git repository
- [ ] Run `npm install`
- [ ] Configure database
- [ ] Configure S3
- [ ] Configure AWS IAM access
- [ ] Configure Nginx
- [ ] Configure Socket.IO reverse proxy
- [ ] Configure domain
- [ ] Configure HTTPS
- [ ] Start Socket.IO with PM2
- [ ] Test website
- [ ] Test authentication
- [ ] Test rooms
- [ ] Test chat
- [ ] Test voice
- [ ] Test movie playback
- [ ] Test S3 movie streaming
- [ ] Test host synchronization
- [ ] Test member controls
- [ ] Test EC2 reboot
- [ ] Verify PM2 starts automatically

---

## 📜 License

This project is licensed under the terms specified by the project owner.

---

<div align="center">

**❤️ CineSync**

Built to make watching movies with friends feel like you're all sitting in the same room.

🎬 Watch together. 💬 Chat together. 🎙️ Talk together. 🍿 Enjoy together.

</div>
