# SellSmart Call

Voice-only phone-call-style assistant that tells a farmer which mandi gives the best profit after transport costs. Demo data: onion prices for Sinnar, Nashik and Lasalgaon, from the village Pimpalgaon.

## Run
    docker compose up --build
Open http://localhost:3000 in **Chrome or Edge** and allow the microphone. No keys or .env needed; speech uses the browser's built-in recognition and synthesis (te-IN, hi-IN, mr-IN).

## Try it
Give missed call, Accept, say "Telugu", then: "Naa daggara 20 quintals ullipayalu unnayi", "avunu", "Pimpalgaon". Press **D** to open the debug panel and the "Simulate price hit" button.

## Files
`public/index.html`, `public/style.css`, `public/app.js` (all logic), `Dockerfile`, `docker-compose.yml`.

No mic handy? Click **Watch a sample call** to play a scripted Telugu call.

## Voices in Telugu / Marathi
Browser voices vary by device: Edge (Windows/Mac) and Android Chrome have Telugu and Marathi voices, plain desktop Chrome often does not.
For the same voice everywhere, enable the Google Cloud **Text-to-Speech API**, copy `.env.example` to `.env`, paste the key, and run `docker compose up --build`. Without a key the app silently uses browser voices.
