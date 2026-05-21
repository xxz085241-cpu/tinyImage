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

## API

`POST /api/compress`
- form-data field: `images` (multiple files)
- optional: `quality` (40-95), `format` (`jpeg|png|webp`)
- response includes: `results[]` and `zipUrl`

## Production Deploy (Overseas)

- Nginx HTTPS reverse proxy template:
  - `deploy/nginx.tinyimage.conf`
- CDN host auto-selection by country:
  - Nginx map example: `deploy/nginx-cdn-map.example.conf`
  - Cloudflare Worker example: `deploy/cdn-country-worker.js`

## Quick HTTPS setup (Ubuntu + Certbot)

```bash
sudo apt update
sudo apt install -y nginx certbot python3-certbot-nginx
sudo cp deploy/nginx.tinyimage.conf /etc/nginx/sites-available/tinyimage.conf
sudo ln -s /etc/nginx/sites-available/tinyimage.conf /etc/nginx/sites-enabled/tinyimage.conf
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d tinyimage.com -d www.tinyimage.com
```
