# TinyImage

TinyPNG-style image compressor website with no login required.

## Features
- No login, direct use
- Drag-and-drop and batch upload (up to 20 images)
- Supports JPG/PNG/WEBP input
- Adjustable compression quality and output format
- One-click download for each compressed image
- Batch ZIP download for all compressed files

## Run

```bash
npm install
npm start
```

Open: `http://localhost:3000`

## Directory Structure

```text
tinyImage/
├─ public/                     # Frontend static files
│  ├─ index.html               # Page entry
│  ├─ app.js                   # Frontend interaction logic
│  └─ styles.css               # Page styles
├─ deploy/                     # Production deployment related configs/scripts
│  ├─ nginx.tinyimage.conf     # Nginx reverse proxy config example
│  ├─ nginx-cdn-map.example.conf
│  │                          # Nginx CDN routing example by region
│  └─ cdn-country-worker.js    # Cloudflare Worker example
├─ uploads/                    # Temporary upload directory created at runtime
├─ output/                     # Compressed images and ZIP packages
├─ data/                       # Runtime data such as compression statistics
├─ server.js                   # Node.js / Express server entry
├─ package.json                # Project dependencies and scripts
├─ package-lock.json           # Dependency lock file
├─ .gitignore                  # Git ignore rules
└─ README.md                   # Project documentation
```

Notes:
- `uploads/`, `output/`, and `data/` are runtime directories and will be auto-created when the server starts.
- Frontend assets are served from `public/`, and API/static file routing is handled by `server.js`.

## API

`POST /api/compress`
- form-data field: `images` (multiple files)
- optional: `quality` (40-95), `format` (`jpeg|png|webp`)
- response includes: `results[]` and `zipUrl`

## Deploy to Cloud Server

This project is suitable for deployment on a Linux cloud server such as Ubuntu 22.04/24.04.

### 1. Prepare the server

Install Node.js, Git, and Nginx:

```bash
sudo apt update
sudo apt install -y git nginx curl
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node -v
npm -v
```

### 2. Clone the project

```bash
cd /var/www
sudo git clone https://github.com/xxz085241-cpu/tinyImage.git
sudo chown -R $USER:$USER /var/www/tinyImage
cd /var/www/tinyImage
```

### 3. Install dependencies

```bash
npm install
```

### 4. Start the Node service

For a quick start, you can run:

```bash
npm start
```

For long-running production usage, it is recommended to use `systemd` or `pm2` to keep the process alive.

Example using `pm2`:

```bash
sudo npm install -g pm2
pm2 start server.js --name tinyimage
pm2 save
pm2 startup
```

### 5. Configure Nginx reverse proxy

This repo includes an Nginx config template:
- `deploy/nginx.tinyimage.conf`

Copy it to the server and enable it:

```bash
sudo cp deploy/nginx.tinyimage.conf /etc/nginx/sites-available/tinyimage.conf
sudo ln -s /etc/nginx/sites-available/tinyimage.conf /etc/nginx/sites-enabled/tinyimage.conf
sudo nginx -t
sudo systemctl reload nginx
```

### 6. Enable HTTPS

Install Certbot and request a certificate:

```bash
sudo apt install -y nginx certbot python3-certbot-nginx
sudo certbot --nginx -d tinyimage.com -d www.tinyimage.com
```

### 7. Update deployment

When you update the code later, deploy with:

```bash
cd /var/www/tinyImage
git pull
npm install
pm2 restart tinyimage
```

If you use `systemd` instead of `pm2`, replace the last command with:

```bash
sudo systemctl restart tinyimage
```

### 8. Optional CDN routing

If you want to route users to different CDN hosts by country or region:
- Nginx map example: `deploy/nginx-cdn-map.example.conf`
- Cloudflare Worker example: `deploy/cdn-country-worker.js`
