# undating

speed dating, anywhere.

undating is a location-aware micro-dating app. you spot someone nearby who is available, send an undate request, and if they accept, you meet up for a time-boxed conversation. when the timer runs out, the undate ends. no swiping, no matching algorithms, just real introductions.

## what makes it different

- **not tinder.** no swiping, no matching, no endless profiles. you see who is nearby and available right now.
- **time-boxed.** every undate has a timer. when it ends, you part ways. no pressure, no awkward lingering.
- **location-first.** designed for bars, cafes, events. works best when people are gathered in the same place.
- **feedback-driven.** after each undate, both people rate the experience. overstaying hurts your reputation. repeated reports lead to bans.
- **follow-up optional.** the chat stays open after the undate ends, but only if both people want it.

## project structure

```
undating/
  backend/           FastAPI backend (SQLite, WebSocket, push, phone auth)
    main.py           all endpoints + undate lifecycle
    requirements.txt
    .env.example
  mobile/             Expo / React Native app
    app/              Expo Router file-based navigation
      _layout.tsx     root layout (push + location setup)
      index.tsx       auth check -> redirect
      onboarding.tsx  phone verification + profile setup
      safety.tsx      "how undating works" guide
      (tabs)/         tab navigation
        _layout.tsx
        index.tsx     discover (nearby users)
        undates.tsx   undate list (pending, active, completed)
        messages.tsx  conversation list
        profile.tsx   profile editor
      undate/[id].tsx  chat screen (WebSocket + REST)
      feedback/[id].tsx feedback screen (rating + overstaying report)
    src/
      api.ts          API client + WebSocket helper
      types.ts        shared TypeScript types
      notifications.ts push notification registration
      location.ts     location tracking (expo-location)
      theme.ts        colors, spacing, typography
      iceBreakers.ts  conversation starters (from Greenlight quiz data)
    app.json          Expo config (bundle ID, plugins, permissions)
    package.json
    tsconfig.json
```

## setup

### backend

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# (optional) set Twilio credentials for SMS verification
cp .env.example .env
# edit .env with your Twilio credentials

# run
uvicorn main:app --reload --port 8000
```

the API runs at `http://localhost:8000`. health check: `GET /api/health`.

without Twilio credentials, SMS codes are printed to the server console (dev mode).

### mobile

```bash
cd mobile
npm install

# start the Expo dev server
npx expo start
```

then scan the QR code with Expo Go (iOS/Android) or press `i` / `a` to open in a simulator.

**important:** update `API_BASE` in `mobile/src/api.ts` to point to your backend:
- iOS simulator: `http://localhost:8000/api`
- Android simulator: `http://10.0.2.2:8000/api`
- Physical device: `http://YOUR_LOCAL_IP:8000/api`

## core flows

1. **onboarding** -- phone verification (SMS code) + profile setup (name, bio, age, gender)
2. **discover** -- see nearby available users (within 500m), toggle your own availability, tap to request an undate
3. **undate request** -- push notification sent to target, they accept or decline
4. **active undate** -- timer countdown (default 30 min), real-time chat via WebSocket
5. **end** -- either person can end early, or it auto-expires when the timer hits zero
6. **feedback** -- rate the experience 1-5 stars, report if the other person overstayed
7. **follow-up** -- chat stays open after the undate ends for continued conversation

## tech stack

- **backend:** FastAPI, SQLite, WebSocket (starlette), Expo Push API, Twilio SMS
- **mobile:** Expo (React Native), expo-router, expo-notifications, expo-location, expo-secure-store
- **real-time:** WebSocket for undate chat, Expo push for notifications

## what came from greenlight

the original `app_greenlight` repo was a web-only Vite + React prototype. we kept:
- the compatibility quiz questions (now `iceBreakers.ts`) -- potential ice-breaker content
- the greenlit/redlit mutual interest concept -- evolved into the undate request flow
- the settings UI pattern (age range, gender preferences) -- will inform profile filters

everything else was built fresh for Expo + React Native + FastAPI.

## license

MIT
