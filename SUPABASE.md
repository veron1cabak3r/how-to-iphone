# Deploying the How To iPhone backend to Supabase

The function in `supabase/functions/help` is the same logic as the local `app/server.js`, ported to run on Supabase Edge Functions. Once deployed, the SwiftUI app (and the web demo) call this URL instead of localhost.

## One time setup

1. Create a free account at supabase.com and create a new project. Note the project ref (the string in your project URL, like `abcd1234`).

2. Install the Supabase CLI:

   ```
   npm install -g supabase
   ```

3. From the project root (the `dad app` folder), log in and link to your project:

   ```
   supabase login
   supabase link --project-ref YOUR_PROJECT_REF
   ```

4. Store your Anthropic key as a secret (it stays on Supabase, never in the app):

   ```
   supabase secrets set ANTHROPIC_API_KEY=sk-ant-your-key-here
   ```

## Deploy

```
supabase functions deploy help --no-verify-jwt
```

Your endpoint will be:

```
https://YOUR_PROJECT_REF.functions.supabase.co/help
```

## Test it

```
curl -X POST https://YOUR_PROJECT_REF.functions.supabase.co/help \
  -H "content-type: application/json" \
  -d '{"question":"how do I turn on Do Not Disturb"}'
```

You should get back JSON with `summary` and `steps`.

## Point the front end at it

In `app/public/index.html`, change the fetch target from `/api/help` to your function URL. The SwiftUI app will call the same URL.

## Notes

- `--no-verify-jwt` keeps the demo simple. Before launch, add a check (an app key or Supabase Auth) so only your app can call it.
- If you see a model or web search error, the fix is usually the model name or the `web_search_20250305` tool version in `index.ts`. Both are one line.
