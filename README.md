# @zynu/worker

Background job service for the [ZynU](https://zynu.net) platform.
Handles thumbnail generation, video transcoding, and push/email notifications.

![license](https://img.shields.io/badge/license-MIT-blue)
![build](https://img.shields.io/badge/build-passing-brightgreen)

## Jobs

| Job | Description |
|---|---|
| `thumbnail` | Extract frames from uploaded video using FFmpeg |
| `transcode` | Re-encode to 360p / 480p / 720p / 1080p / 4K |
| `notification` | Send push, email, and in-app notifications |

## Requirements

- Node.js 20+
- FFmpeg (must be in PATH)

## Setup

```bash
npm install
cp .env.example .env   # add your ZYNU_API_KEY
npm run build
npm start
```

## Docker

```bash
docker-compose up -d
```

## License

MIT © [ZynU](https://zynu.net)
