# MovieZone administrator setup

The admin dashboard is at `/admin.html`. Public sign-up is intentionally not exposed.

## Create the first administrator

1. Open the MovieZone Supabase project: https://supabase.com/dashboard/project/dwrpribibltgevqbjjjt
2. Go to **Authentication → Users → Add user**.
3. Create the administrator with an email address you control. Use a strong unique password and email confirmation as appropriate for your Auth settings.
4. After the user is created, open **SQL Editor** and run the statement below, replacing the email and display name with the exact values you chose:

```sql
insert into public.profiles (id, display_name, role)
select id, 'MovieZone Admin', 'admin'
from auth.users
where lower(email) = lower('YOUR_ADMIN_EMAIL')
on conflict (id) do update
set display_name = excluded.display_name,
    role = 'admin';
```

5. Confirm exactly one row was affected and the profile role is `admin`.
6. Open https://moviezone-ebon.vercel.app/admin.html and sign in using that account.

Do not share the password or service-role/secret API key in chat. The browser uses only the public publishable key; database RLS policies enforce administrator permissions.

## Add content

- Add only films, posters and video sources you own, license, or are authorised to distribute.
- Use HTTPS URLs for MP4, licensed embed-player and download sources.
- Upload poster images as JPG, PNG or WebP, no larger than 5 MB.
- Publish a title only after checking its metadata and source URL.

## Deployment

The current production site is deployed from the `main` branch. The first deployment has been verified. If automatic Git deployments are not enabled in Vercel, connect the `exambookpro/MovieZone` GitHub repository from Vercel Project Settings → Git.
