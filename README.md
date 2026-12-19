# MovieZone website

Responsive dark-cinematic movie discovery and authorised streaming frontend.

## Included
- Responsive homepage, search, genre filters and movie details
- Supabase-backed public catalogue and source loading
- Admin dashboard for authorised movie metadata, poster and source management
- MP4, licensed embed and download source support

## Requirements
The website only supports films and media that you own, license, or are authorised to distribute. Do not add pirated streams or unauthorised download URLs.

## Setup
1. Configure the Supabase project URL and publishable key in config.js.
2. Apply the MovieZone database schema and RLS policies.
3. Create an administrator account in Supabase Auth and assign its profile role to admin using a trusted project-owner SQL session.
4. Deploy this folder as a static website (Vercel, Netlify, or GitHub Pages).

Open index.html locally or deploy the repository root. Admin dashboard: /admin.html.
