# How To iPhone. Working demo

A live version of the chat interface. It runs a small local server that calls Claude with your API key, so typed questions get real, web-checked, version-aware steps. The same backend logic is what later moves into a Supabase function, with a native SwiftUI app as the front end.

## What you need

- Node.js version 18 or newer (it has built-in fetch, which this uses).
- An Anthropic API key.

## Setup

1. Open a terminal in this `app` folder.

2. Install the two dependencies:

   ```
   npm install
   ```

3. Set your Anthropic API key as an environment variable.

   On macOS or Linux:
   ```
   export ANTHROPIC_API_KEY=sk-ant-your-key-here
   ```

   On Windows PowerShell:
   ```
   $env:ANTHROPIC_API_KEY="sk-ant-your-key-here"
   ```

4. Start it:

   ```
   npm start
   ```

5. Open your browser to:

   ```
   http://localhost:3000
   ```

Type a question (for example, "how do I turn on Do Not Disturb"), optionally attach a screenshot with the photo button, and send.

## Notes

- Model defaults to `claude-sonnet-4-6`. To change it: `export MODEL=claude-opus-4-8` before `npm start`.
- The web search and reference images are best effort. Real screenshot coverage for a specific screen and app version is limited, so the most reliable visuals come from attaching your own screenshot. Text steps are always grounded by a web search for the current method.
- Your API key stays on your machine. It is read from the environment and never sent to the browser.

## How it maps to the production stack

- `server.js` (the `/api/help` logic and the Claude prompt) becomes a Supabase Edge Function.
- `public/index.html` is the reference for the native SwiftUI screens.
- GitHub holds both.
