# StreamX Local

This repository contains a small demo site `StreamX` with a local upload and library server.

Features
- Search anime metadata via Jikan (MyAnimeList) API
- Upload local video files (MP4, HLS, WebM, Ogg)
- Library view with Play / Download / Rename / Delete actions
- In-page HTML5 player for local videos

Quick start

1. Install dependencies:

```bash
cd "C:\Users\BEBOK\Desktop\website"
npm install
```

2. Start server:

```bash
npm start
```

3. Open the site in your browser:

http://localhost:3000

Notes
- Uploaded files are stored in the `uploads/` folder. This folder is gitignored by default.
- Do not upload copyrighted content you do not own.
- This project is provided as-is for local use only.
