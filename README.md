# DECOMIND
AI-Driven Room Design and Intelligent Furniture Recommendation Framework


## AI image generation provider

The backend now defaults to `DECOMIND_AI_PROVIDER=pollinations`, using the
Pollinations Free Classic image endpoint. It requires no API key or paid
balance and generates a new room concept from the selected room type, style,
budget and colour palette. **It does not use the uploaded room photo**, so it
is text-to-image rather than true image-to-image redesign. The Classic service
is rate-limited and may be less reliable than the current authenticated API.

For photo-based image-to-image redesign, retain your existing Kaggle/ngrok
service by setting `DECOMIND_AI_PROVIDER=kaggle` and
`DECOMIND_AI_API_URL` to your running service URL.

An optional `pollinations_api` mode is included for a Pollinations model that
supports `/v1/images/edits`. It requires `POLLINATIONS_API_KEY`, a compatible
image-edit model, and sufficient paid balance. The tested
`community/rekty/rekty-schnell` model is text-only and cannot edit a room photo.

Copy `backend/.env.example` to `backend/.env` if you use dotenv, then adjust
the provider settings. Never commit or share your real `.env` file or API key.
