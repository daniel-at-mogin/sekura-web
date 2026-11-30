# Supabase: admin setup

The admin area (`/admin/*`) is protected in two layers:

1. **Database (the real protection).** Row Level Security on `public.news` and storage policies on the `news` bucket only allow writes when `public.is_admin()` returns true. `is_admin()` checks whether the signed-in user is listed in `public.admin_users`.
2. **React route guards (UX only).** These send logged-out users to `/admin/auth`.

Public sign-up is turned off, so every admin account is created by hand.

## Create an admin (local)

1. Start Supabase with `supabase start` and open Studio at http://127.0.0.1:54323.
2. Go to **Authentication → Users → Add user → Create new user**, enter an email and password, and tick **Auto Confirm User**.
3. In the **SQL Editor**, run:

   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users where email = 'admin@example.com';
   ```

4. Log in at http://localhost:5173/admin/auth.

## Create an admin (hosted project)

Follow the same steps in the Supabase Dashboard. Also go to **Authentication → Sign In / Providers → Email** and turn off **Allow new users to sign up**. `config.toml` only controls the local stack.

## Remove admin access

```sql
delete from public.admin_users
where user_id = (select id from auth.users where email = 'admin@example.com');
```

The database blocks that user's writes immediately. The app signs them out on their next page load.

## Useful commands

| Command | What it does |
|---|---|
| `supabase migration up` | Apply new migrations and keep existing local data |
| `supabase db reset` | Rebuild the local database from migrations. **Deletes all local data, including users.** |
| `supabase test db` | Run the database tests in `supabase/tests/database` |
