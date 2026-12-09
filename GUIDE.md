# 📖 OmniGrid Studio — Complete User Guide (English)

🌐 [Back to Overview (README.md)](./README.md) | [Deutsche Anleitung (ANLEITUNG.md)](./ANLEITUNG.md)

---

## 1. Launching the App (No Terminal Required)

- **macOS:** Double-click `dist/OmniGridStudio.app` (or drag it to `/Applications`).
- **Windows:** Copy the `dist/OmniGridStudio-win32-x64` folder to your streaming PC and double-click `OmniGridStudio.exe`.

> **Tip:** All settings, channels, and window positions are automatically persisted and restored on restart.

---

## 2. Connecting Platforms

### 🟣 Twitch (+ 7TV, BTTV, FFZ)
1. Enter your **Twitch channel name** (e.g., `yourchannel`) or full Twitch URL.
2. **Read-only mode:** Click **"Verbinden" (Connect)** — works immediately without any token!
3. **Sending messages & moderating on Twitch:**
   - Expand **"🔑 Chat-Antwort & Mod Token"**.
   - Click **"🔗 Token holen"** (opens `twitchtokengenerator.com`).
   - On the webpage, click **"Bot Chat Token"** *(this automatically grants `chat:read` and `chat:edit`)*.
   - Copy the **Access token** *(first row — do **not** use your `live_...` OBS Stream Key!)* into the **Chat OAuth-Token** field and click **Connect**.

### 🔴 YouTube Live
1. Enter your **YouTube @handle** (e.g., `@YourChannel`) or a channel/stream URL.
2. Keep **"Auto-detect active livestream"** selected (recommended) or click **🔍** to scan and pick a specific stream manually.
3. Click **"Start / Standby"**. As soon as your stream goes live, chat connects automatically.
   > *Note: **Reading** live chat, SuperChats, Members, and custom YouTube emotes requires **no API key**.*
4. **Optional — Writing to YouTube Chat & Zero-Touch Multi-Streaming (Google OAuth2):**
   - Expand **"🔑 YouTube Schreiben & Auto-Livestream (OAuth2)"** inside the YouTube card.
   - Connecting Google OAuth2 lets OmniGrid both send messages to YouTube Live Chat **and** automatically fetch your YouTube RTMP Stream Key + create/transition your YouTube Live broadcasts during **Multi-Platform Streaming** without opening YouTube Studio!
   - 👉 **For the complete click-by-click setup walkthrough (including Test Users to avoid Error 403 & Desktop App Client ID)**, jump to **[Section 22 → Step-by-Step: Enabling Google / YouTube OAuth2](#sec-22)** (or click **📖 OAuth2 Guide** right inside the YouTube OAuth box).

### 🎵 TikTok Live
1. Enter your **TikTok @username**.
2. Optionally provide a manual **Room ID** under **"🎯 Stream-Auswahl"** (otherwise auto-detected).
3. Click **"Start / Standby"**. Once live, chat messages, sub emotes, Gifts 🎁, Follows ❤️, and Likes appear in real time.
   > *Note: TikTok's Webcast interface is read-only and does not permit sending messages from third-party tools.*

---

## 3. Compact Chat Design & Emote Settings

In the **"🎨 Kompaktes Chatdesign"** sidebar section, customize everything **without CSS**:
- **Layout Mode:** *Inline / Compact* (default, maximum text width) or *Message Bubbles*.
- **Fonts & Truncation:** Independent sliders for username font size, message font size, max username length, and vertical padding.
- **Divider Lines & Background:** Toggle thin dividers and customize color, opacity, spacing, plus app & OBS background opacity.
- **Emote Providers:** Toggle **7TV**, **BTTV**, **FFZ**, **Twitch**, **YouTube**, **TikTok**, and **Animations** individually under **"🎭 Emote-Anbieter & Animationen"**.

---

## 4. OBS Integration & Standalone Window

### Option A — OBS Custom Browser Dock (Inside OBS)
1. Copy the **Dock URL** (`http://127.0.0.1:4588/dock`) from **"🎥 5. OBS-Integration"**.
2. In OBS Studio, open **View → Docks → Custom Browser Docks**.
3. Enter a dock name (e.g., `OmniGrid Studio`), paste the URL, and click **Apply**.
   *Works across all OBS scenes!*

### Option B — Standalone Full-Height Window Left of OBS
- Click **"🪟 Separates Chatfenster"** (or **"📐 Links neben OBS"**) in the top bar.
- Snaps cleanly to full screen height on the left of OBS (`📌 Pin` keeps it Always-on-Top). Position and size are saved automatically.

### Option C — OBS Stream Overlay (For Viewers)
- Add a **Browser Source** in OBS pointing to `http://127.0.0.1:4588`.
- Clicking the **📌 Pin** icon on any message displays it live in the stream overlay.

### Option D — OBS Alert-Box Overlay (Follows, Subs, Bits & Raids)
- Add a **Browser Source** in OBS pointing to `http://127.0.0.1:4588/alerts` (e.g., `600 × 220`).
- Under **"🚨 OBS Alert-Box Overlay"**, toggle which event types appear on stream (`Follow`, `Sub / Member`, `Resub`, `Sub-Gift`, `Bits / SuperChat`, `Raid`), choose animation (`Pop-In`, `Slide-Up`, `Neon-Glow`), duration (`2s`–`12s`), audio chime, and click **▶ Test-Alert**. Under **"🖼️ Custom Alert Media"**, select custom images/GIFs and sounds directly via the native **Finder / Explorer file dialog** (no manual path typing required).

---

## 5. Events, Keyword Alerts & Filters

- **Event Highlighting:** Configure *Follow, Sub, Resub, Gifted Subs, Bits/Gifts, Raid*, and *Highlighted Messages* individually under **"🌟 6. Event-Hervorhebung"**. Regular subscriber/follower messages are never falsely highlighted.
- **Keyword Alerts:** Add comma-separated keywords (e.g., `question, lobby, mic`) under **"👑 Mein Streamer-Profil → 🔍 Eigene Keyword-Alarme"**. Matches get a colored badge and optional sound ping.
- **Toolbar Filters:** Filter by platform (`TW`, `YT`, `TT`), `@Mich`, `⭐ Events`, **User Role** (`Mods & VIPs`, `Subs`), hide **🤖 Bots**, or collapse **🔁 Repeated Spam ×N**.
- **📊 Stats & Logs Drawer:** Click **"📊 Statistik & Logs"** in the top bar to toggle live session statistics (messages/min, platform split, top chatters, top emotes) and real-time connection diagnostic logs.

---

## 6. User & Message Quick Menu

**Left-click or right-click** any message to open the compact quick menu:
- **User Overview:** Avatar, platform, role badges, and Twitch account age.
- **Quick Actions:** Copy message text, copy username, reply (with Twitch thread support), pin to OBS, open profile in browser.
- **Moderation:** Local delete/mute (always available) plus direct Twitch server actions (delete, timeout `10s` / `1m` / `10m` / `1h`, 2-step ban, unban) when a valid Twitch OAuth token is present. Unsupported platform actions are clearly marked as locked (`🔒 GESPERRT`).

---

## 7. Elgato Stream Deck Setup

1. Open the **Elgato Stream Deck** app.
2. Drag **System → Website** onto any key.
3. In OmniGrid Studio under **"🎛️ Stream Deck Integration"**, click **📋 URL** next to your desired action (e.g., `Pin latest message to OBS` or your custom quick-chat generator).
4. Paste the URL into Stream Deck and **enable "GET request in background"**.
5. Use **▶ Test** inside OmniGrid Studio to verify any action immediately.

---

## 8. Peripheral Selection (2nd Keyboard, 2nd Mouse & Global Hotkeys)

Under **"⌨️ Peripherie-Auswahl (Zweitgeräte)"**, you can bind a dedicated secondary USB keyboard, numpad/macro pad, or mouse exclusively to OmniGrid Studio:
1. Click **"🔍 Scannen"** to list all connected USB keyboards and mice.
2. **2nd Keyboard (`🔌 Verbinden`):**
   - **Mode `Chat tippen + F1–F4 Makros`:** Type a chat message directly on your secondary keyboard and press `Enter` to send without alt-tabbing out of your game. `F1`–`F4` trigger Pin, Unpin, Clear Chat, and Compact Mode.
   - **Mode `Nur Makros`:** Keys `1`–`4` / `F1`–`F4` trigger the 4 quick actions immediately.
3. **2nd Mouse (`🖱️ Verbinden`):** Scroll wheel scrolls the chat feed, left-click pins the latest message to OBS, right-click unpins it.
4. **🌐 Global Hotkeys:** If your OS restricts direct WebHID access to your primary keyboard, the configurable system-wide hotkeys (`Ctrl/Cmd+Alt+P/U/C/K`) work in every game and application.

---

## 9. Music Bridge (Spotify, Apple, Amazon & Web Players), Live Audio EQ & `!song` Bot

Under **"🎵 Spotify / Apple / Amazon Music & !song"**, OmniGrid Studio reads the current track directly with **zero API key setup** (and automatic 300×300 album artwork lookup) from:
- **Desktop Apps:** **Spotify**, **Apple Music**, and **Amazon Music** (macOS & Windows).
- **Zero-Config Web Music Players:** **YouTube Music**, **SoundCloud**, **Spotify Web**, **TIDAL**, and **Deezer** directly from your browser — while strictly ignoring **Twitch**, **Kick**, and other live browser streams so stream playback never hijacks your music widget or equalizers.
- **Live Controls:** **⏮ / ⏯ / ⏭** and **📢 Announce current track in Twitch chat**.
- **Automatic `!song` / `!music` Bot:** When a viewer types `!song` or `!music` in Twitch or YouTube chat, the app automatically replies with the current artist & track *(with a 15s anti-spam cooldown)*.
- **OBS Music Widget & Real-Time Audio-Reactive Equalizers:** Add `http://127.0.0.1:4588/spotify` as an OBS Browser Source (e.g., `420 × 80`) to display a transparent Now-Playing card with album art and a dynamic player badge. Active music playback and OBS `InputVolumeMeters` (pre-fader audio) also drive **real-time audio-reactive equalizers** across overlays (e.g. **DJ Stream Suite**, **DJ Sona**, **K/DA ALL OUT Superstar Seraphine**, **True Damage Ekko**) plus a live audio meter inside the Studio UI.

---

## 10. Tablet & iPad Companion (`/tablet`)

Under **"📱 Tablet & iPad Companion"**, you will find a QR code and local Wi-Fi URL (`http://<LAN-IP>:4588/tablet`):
- Scan the QR code with your **iPad**, **Android tablet**, or **phone** on the same Wi-Fi network (no app install needed).
- Gives you a touch-friendly dashboard with live chat, quick-reply input, and Stream Deck buttons (pin, unpin, demo, Spotify controls).

### 🔒 If you see "Site cannot be reached" — 5-Minute Fix with Tailscale (Beginner Guide)
Some Wi-Fi networks (guest Wi-Fi, dorms, hotels, or routers with "AP/Client Isolation") block devices from talking to each other directly, or you may want to use your phone over **5G/LTE**. The free app **Tailscale** creates a private direct tunnel between your computer and your phone/tablet — no router settings required:

1. **Install on your PC or Mac:**
   - Download **Tailscale** for free at [tailscale.com/download](https://tailscale.com/download) and install it.
   - Open Tailscale, sign in once (e.g. with Google, Apple, or GitHub), and make sure it says **Connected**.
2. **Install on your Phone or Tablet:**
   - Download the **Tailscale** app from the Apple App Store or Google Play Store.
   - Sign in with the **exact same account** and turn the toggle **On / Connected**.
3. **Restart OmniGrid Studio:**
   - Quit and reopen OmniGrid Studio on your PC/Mac so it detects your new Tailscale address.
4. **Switch to Tailscale in OmniGrid Studio:**
   - Scroll to **"📱 Tablet & iPad Companion"** in the left sidebar.
   - Use the small dropdown above the link and select **"Tailscale / VPN (100.x.x.x)"**.
   - The QR code and URL update automatically.
5. **Scan & Connect:**
   - Scan the new QR code with your phone/tablet camera (or type `http://100....:4588/tablet` in your browser).

**Quick Checklist if it still won't load:**
- ✅ Make sure the address bar starts with **`http://`** (not `https://`!).
- ✅ **macOS:** Go to *System Settings → Privacy & Security → Local Network* and make sure **OmniGridStudio** is enabled.
- ✅ **Windows:** Allow **OmniGridStudio** through Windows Defender Firewall when prompted.
- ✅ Verify in the Tailscale app that **both** devices show as *Connected* under the same account.

---

## 11. Central Config Page (`⚙️ Config`)

All setup options you don't need to touch mid-stream live cleanly inside the full-size **⚙️ Config** modal (`96vw × 92vh`):
- **📡 Plattformen:** Twitch, YouTube (+ OAuth2 login) & TikTok settings.
- **👤 Profil & Events:** Streamer name, multi-line keyword alerts & event highlight styles.
- **🎨 Design & Emotes:** Fonts, dividers, opacity & emote providers.
- **🎥 OBS, Licht & Alerts:** OBS URLs, OBS WebSocket v5, **💡 Elgato Key Light**, **💡 Philips Hue Bridge**, **🔺 Nanoleaf**, **🌈 Govee Smart-Light & Event Scenes**, Alert-Box (`/alerts`) & TTS.
- **🤖 Bot & Auto-Mod:** Chat-Timer, Auto-Mod rules (with multi-line word blacklist) & Custom Commands.
- **📱 Tablet & Stream Deck:** QR code (Wi-Fi/Tailscale) & all Stream Deck endpoints.
- **⌨️ Peripherie & System:** 2nd mouse, 2nd keyboard, global hotkeys, RAM limits, **Full JSON Backup & Restore** (including all custom assets & installed overlay design packs) & **Rate-Limit-Free GitHub Auto-Updater**.

---

## 12. OBS Goal-Bar (`/goals`), Live-Poll (`/poll`) & TTS

- **OBS Goal-Bar:** Add `http://127.0.0.1:4588/goals` as an OBS Browser Source. Configure title, target, color, and auto-increment on Follows/Subs in the live sidebar.
- **Multistream Poll:** Add `http://127.0.0.1:4588/poll` in OBS. Viewers across Twitch, YouTube, and TikTok vote with `!vote 1`, `!vote 2`, etc. Use **👁️ Ausblenden / Einblenden** (or `/api/streamdeck/toggle-poll`) to hide/show the overlay without losing votes.
- **Text-to-Speech (TTS):** Reads alerts/events and `!tts <text>` chat messages aloud with voice selection, rate, volume, **⏭ Skip**, and **🗑 Clear**.

---

## 13. Twitch Clip, Stream-Marker & OBS WebSocket v5

- **🎬 Twitch Clip & 🚩 Marker:** Triggered from the left sidebar, `/tablet`, or Stream Deck (`/clip`, `/marker?description=Highlight`, `/clip-and-marker?description=Highlight`). *(Requires `clips:edit` and `channel:manage:broadcast` scopes in your Twitch token.)*
- **🎛️ OBS WebSocket v5:** Enable *Tools → WebSocket Server Settings* in OBS Studio (port `4455`), enter host/password under **⚙️ Config → 🎥 OBS & Alerts**, and control scenes, **💾 Replay**, **🎙️ Mic**, **🔴 Rec**, and **📡 Stream** from OmniGrid Studio, `/tablet`, or Stream Deck.

---

## 14. Custom Commands, Chat-Timer & Auto-Mod (`🤖 Bot & Auto-Mod`)

- **⚡ Custom Chat-Commands:** Define your own `!dc`, `!specs`, or `!socials` commands with per-command cooldowns (in seconds) and variables like `{user}`, `{channel}`, and `{uptime}`. Replies are posted automatically to active chats (Twitch & YouTube).
- **⏱️ Chat-Timer:** Rotates through your info messages every X minutes and posts them to active write-enabled chats (Twitch & YouTube).
- **🛡️ Auto-Mod Rules:** Filters links, caps spam (`≥75%`), symbol spam, and custom blacklist words (with optional Twitch `/delete` or `/timeout`). Mods, VIPs & Broadcaster can be exempted.
- **🔍 Chat Search & Export (`⌘/Ctrl+F` / `💾 Export`):** Search live messages by text, platform, or author and export the current chat log as `.txt` or `.json`.

---

## 15. Stream-Manager (`🎛️ Stream-Manager`)

Update your **Twitch** and **YouTube** stream metadata at once right from the sidebar:
1. Click **🎛️ Stream-Manager** in the sidebar.
2. Enter your new **Stream Title**, **Game / Category** (with live Twitch category search), and up to 10 **Tags**.
3. Click **Apply to Twitch & YouTube** — OmniGrid Studio updates both your Twitch channel (Helix API) and your active YouTube Live broadcast (YouTube Data API v3 via OAuth2).

---

## 16. Clip & Replay Studio (`🎬 Clips` — 9:16 Shorts, 8 Pro Tools & Upload)

Turn your **OBS Replay Buffer** saves or recordings into polished **16:9 clips** or vertical **9:16 Shorts / TikToks / Reels** without leaving the app (fully localized in DE & EN):
1. **Folder & FFmpeg:** Select your **OBS Recording / Replay folder** inside the Clip Studio (FFmpeg is auto-detected on macOS/Homebrew or can be configured manually).
2. **Clip Management:** Browse all `.mp4`, `.mkv`, `.mov`, and `.webm` files, **rename (`✏️`)** them inline, or move them to the trash **(`🗑️`)**.
3. **Visual Dual-Range & Multi-Marker Timeline Scrubber:** Directly on the enlarged video player, drag the **Start (`In`)** and **End (`Out`)** handles or place multiple markers on one timeline for batch exporting.
4. **8 Built-In Pro Tools:**
   - **Split-Cam Layout:** Automatically stack your facecam on top and gameplay below for vertical 9:16 Shorts.
   - **Audio Waveform & Audio Toolkit:** Inspect peaks visually, normalize volume, adjust gain, or mix audio.
   - **Text & Graphic Overlays:** Burn captions, labels, or watermarks directly into exports.
   - **Speed Control:** Slow-motion (`0.5×`) or speed-up (`1.5×–2×`) segments.
   - **Montage Builder:** Stitch multiple clips together into one highlight reel.
   - **Thumbnail Generator & Export Presets:** Capture crisp video frames as thumbnails and save reusable export settings.
5. **Export Modes:**
   - **✂️ 16:9 Trim:** Trims the selected range cleanly in landscape format.
   - **📱 9:16 Short (Blur / Crop / Split-Cam):** Renders a vertical `1080×1920` video for YouTube Shorts, TikTok & Reels.
6. **Direct Upload (`▶️ YT` / `🎵 TT`):**
   - **YouTube Upload:** Click **`▶️ YT`** next to any clip to set Title, Description & Privacy (`Public`/`Unlisted`/`Private`) and upload directly via **Google OAuth2**.
   - **TikTok Quick-Upload:** Click **`🎵 TT`** to open the TikTok upload page and reveal the file in Finder/Explorer for instant drag-and-drop.

---

## 17. Discord Live-Announcer, Go-Live & Schedule Studio (`📅 Schedule & Go-Live`)

Keep your community updated automatically before, during, and after every stream:
1. **Discord Live-Announcer (`🔗 Discord & Platforms`):**
   - Paste your Discord Webhook URL (plus an optional separate Schedule Webhook) and role mention (`everyone`, `here`, or numeric Role ID).
   - **Dual Auto-Triggers (Zero Duplicate Posts):** Enable **🚀 Auto-post when OBS stream starts** and/or **🟣 Also post when Twitch reports "live"** (works without OBS WebSocket, e.g. console/Streamlabs setups). OmniGrid guarantees **only one message per stream** even if both are active.
   - **🔄 Live Updates Every 5 Minutes:** Automatically edits the existing Discord message (without re-pinging roles!) with your current **title, game/category, live viewer count, `<t:UNIX:R>` uptime, and a fresh Twitch stream preview image**.
   - **⚫ Clean Stream-End Summary:** When your stream ends, the embed automatically switches to **"Stream ended"** showing total **stream duration** and **peak viewers** (manual update/end buttons included).
2. **X (Twitter), Bluesky, Mastodon & Instagram:**
   - **X (Twitter) API v2:** Enter your 4 OAuth 1.0a keys for direct auto-posting — or use the 1-click browser composer (`𝕏 Share on X (Browser)`).
   - **Bluesky & Mastodon:** Direct posting via App Password or Access Token.
   - **Instagram:** Use **`📸 Instagram Graphic + Quick-Post`** to generate a `1080×1350` PNG graphic for Go-Live or Schedule, copy caption + hashtags, and open Instagram — or connect the **Instagram Graph API** (Business/Creator account + optional ImgBB API key for automatic graphic upload).
3. **Schedule Ecosystem:**
   - **Twitch Schedule Sync:** Push upcoming slots directly to your Twitch channel schedule.
   - **OBS `/schedule` & `.ics` Calendar:** Use `http://127.0.0.1:4588/schedule` as an OBS Browser Source or export/share `/schedule.ics`.
   - **Chat Command:** Viewers can type `!schedule` or `!plan` in Twitch/YouTube chat anytime.

---

## 18. Live Giveaway, Soundboard & Chat-Hype Detector

- **🎁 Live Giveaway (`🎁 Giveaway`):** Set a title, chat keyword (e.g. `!join`), and Sub/VIP/Mod weight multiplier (`1×`–`3×`). Draw a weighted winner with the animated OBS overlay at `http://127.0.0.1:4588/giveaway`.
- **🔊 Integrated Soundboard (`🔊 Sounds`):** Trigger the 4 built-in sounds or add your own `.mp3`/`.wav`/`.ogg` files. Audio routes directly into OBS (`/alerts` and `/soundboard`) and can be triggered via Stream Deck API (`/api/streamdeck/sound?name=...`).
- **🔥 Chat-Hype Detector (`🔥 Hype`):**
  - Triggers automatically when incoming chat reaches either **Min. Hype Points** or **Keyword Hits** (default: `3×` keyword messages like `pog`, `clip`, `lul`, `gg` within the window — each keyword message counts 3 points).
  - **Live Hype Meter & Manual Trigger:** Watch live points, matched keywords, and cooldown inside the `🔥 Hype` modal, or click **`🔥 Trigger Hype Now`** anytime (also generates a preview clip in `▶ Demo` mode when testing offline).
  - **Automated Actions:** Creates a **Twitch Clip**, **automatically posts the clip link into Twitch/YouTube chat** (and into your local chat feed), sets a **Twitch Stream Marker**, optionally saves the **OBS Replay Buffer**, and triggers your **Govee Hype light scene**. *(Note: Twitch's official Helix API only permits creating real clips and stream markers while your channel is actively live.)*

## 19. OBS Scene & Source Editor, Transitions & VOD Protection (`🎛️ Scene Editor`)

- **Connect Directly:** Use **🔌 Connect to OBS** right in the editor header to connect or reconnect OBS WebSocket v5.
- **⚡ 1-Click Built-in App Overlays & Complete Suite Bundles (No URL Copying Needed):**
  - Pick any of the **27+ built-in OmniGrid overlays** (Chat, Alerts, Music, Scene Transition, Sponsors QR, Game-Stats/Agenda, LoL Build, LoL Minimap, LoL Ability Bar, LoL Client Frame, Just Chatting Lower Third, Viewer Q&A, TRON Tech Talk, Product Presentation, DJ Stream, Podcast, Cooking/IRL, Valorant, Goals, Poll, Giveaway, Schedule, Soundboard) and click **➕ Insert** — port, optimal resolution, initial position, and audio routing are configured automatically (reusing global OBS inputs cleanly across scenes).
  - Insert entire coordinated overlay suites (**LoL**, **Just Chatting**, **Product Presentation**, **DJ Stream**, **Podcast**, **Cooking/IRL**, **TRON**, **Valorant**) with a single click!
- **🎨 Synchronized Overlay Design Pack Selector:** Switch installed `.json` Champion Overlay Design Packs or install new `.json` packs directly from the **Scene Editor toolbar** (kept in sync with **🎮 Overlay Sets**).
- **🎬 OBS Transitions View & Theme-Aware 60fps Scene Transitions (`/scene-transition`):**
  - Switch to the **Transitions** toggle view to configure automatic theme-aware **60fps Scene Transition Stingers** between scene pairs (automatically triggered on OBS scene switches), load **custom user transition video files**, or select **native OBS transitions**.
  - OmniGrid **automatically hides all OBS overlays while a scene transition is running** for a clean broadcast cut.
- **⏫ Foreground & ⏬ Background Layer Ordering:**
  - Move any selected source forward or backward using the toolbar buttons (**`⏫ Bring to Front`**, **`🔼 Forward`**, **`🔽 Backward`**, **`⏬ Send to Back`**), the **`🔼` / `🔽` row buttons** (*`⇧ Shift` + Click jumps straight to top/bottom*), or **Drag & Drop (`⠿`)** in the source list (*top = foreground, bottom = background*).
- **✏️ Rename Sources Directly:**
  - Rename any OBS source (or nested scene) right inside the Scene Editor — either by **double-clicking the source name**, clicking the **`✏️` button** in the source list, or clicking **`✏️ Rename`** next to the selected source below the preview (`Enter` saves, `Esc` cancels).
- **💧 Per-Element Opacity (`0–100%`):**
  - Adjust the **opacity of each visual scene element** (`100%` = fully visible, `0%` = invisible) directly via the inline slider in the **source list** or below the preview using the slider, percentage input, and quick presets live in OBS (managed via a dedicated non-destructive `OmniGrid Transparenz` OBS color correction filter that cleans itself up automatically at `100%`).
- **🎚️ Audio Mixer & Automatic DMCA Music VOD Protection:** Control OBS audio levels, mute states, and audio device assignments directly in the editor, and route music off your Twitch VOD track automatically.
- **Crisp 1080p HD Preview, Canvas Controls & Native File Picker:** Drag sources directly on the `1920 × 1080` preview to move them or drag corners to resize (**🎯 Center** / **⛶ Fullscreen**). When adding or editing **Image, Video/Media, or Text File sources**, a native **Finder / Explorer file dialog** opens directly — no manual file paths ever need to be typed.

## 20. Automatic Updates (GitHub Releases & Overlay Packs)

- OmniGrid Studio checks `github.com/Lyyrrrriccs/OmniGrid-Studio/releases` on startup (and manually via **⚙️ Config → ⌨️ Peripherie & System → 🔄 Nach Updates suchen**) using a **rate-limit-free GitHub web check** (avoiding unauthenticated `api.github.com` 60/hr limits).
- When a newer version is available, the matching macOS/Windows asset is downloaded automatically and a top banner offers **🚀 Jetzt installieren & neu starten**.
- **Automatic & Manual Overlay Pack Updates:** Installed `.json` Champion Overlay Design Packs can also be checked and updated automatically or manually from local bundled assets and GitHub (`raw.githubusercontent.com`) without hitting API rate limits.
- Releases are built automatically via GitHub Actions (`.github/workflows/release.yml`) whenever a `v*` tag is pushed.

## 21. Smart Lighting: Elgato, Philips Hue, Nanoleaf & Govee (`⚙️ Config → 🎥 OBS, Lights & Alerts`)

### 💡 Elgato Key Light & Stream Lighting (100% Local LAN)
- **LAN Auto-Discovery (`Port 9123`):** Click **🔍 Discover** to automatically find Elgato Key Light / Key Light Air / Ring Light / Light Strip devices on your Wi-Fi (or enter multiple IPs comma-separated).
- **Live Controls & OBS Auto-Sync:** Adjust brightness (`3–100%`) and color temperature (`2900K–7000K`) live, with automatic power-on when your OBS stream goes live.

### 💡 Philips Hue Bridge (100% Local LAN — Zero Cloud!)
- **Offline LAN Discovery & 1-Click Pairing:** Click **🔍 Find Bridge** (discovers your Hue Bridge locally via SSDP/subnet scan without touching any cloud). Press the physical **round link button on your Hue Bridge**, then click **🔗 Pair (Bridge Button)** — your local Hue key is stored exclusively in your local `config.json`.
- **Lights, Saved Hue Scenes & Stream Events:** Check individual Hue bulbs/Play Bars/strips, control brightness & color live, and map any **saved Hue Scene**, solid color, or **Alert Flash** to *Follow, Sub, Resub, Sub-Gift, Bits, Raid, Chat-Hype, and Stream Start/End* (with automatic revert after X seconds).

### 🔺 Nanoleaf Shapes / Lines / Canvas (100% Local LAN — Port `16021`, Zero Cloud!)
- **Offline LAN Discovery & Pairing:** Click **🔍 Find Nanoleaf** (port `16021`). Hold the **Power button on your Nanoleaf controller for 5–7 seconds** (until the LEDs flash), then click **🔗 Pair (Hold Power 5–7s)**.
- **Saved Effects & Stream Events:** Automatically loads all dynamic/rhythm effects stored on your Nanoleaf and triggers them on any stream event or OBS stream start/stop.

### 🌈 Govee Smart-Light & Event Scenes
- **Personal Govee API Key:** For licensing and rate-limit reasons, each streamer requests their own free Govee API key (*Govee Home App → Profile → Settings ⚙️ → Apply for API Key* or via **🌐 Govee API-Key beantragen / Developer-Portal öffnen**). The entire integration can be toggled on/off at any time.
- **Single or Multi-Lamp Selection:** After clicking **🔄 Geräte & Szenen laden**, check **a single lamp** (**Nur 1 Lampe**) or multiple lamps (**Alle**) in the lamp checklist.
- **Event Coupling & Per-Event Single-Lamp Override:** Assign any dynamic Govee scene, DIY scene, or RGB color preset to **🏠 Default Scene**, **🟢 Stream Start**, **💙 Follow**, **💜 Sub**, **🔮 Resub**, **🎁 Sub-Gift**, **🪙 Bits/Gift**, **🚀 Raid**, **🔥 Chat-Hype**, and **⏹️ Stream Stop** — either across your checked lamps (`🎯 Gewählte Lampe(n)`) or targeted to **a specific single lamp (`💡 Nur: <Lamp>`)** per event! Automatically reverts to your default scene after X seconds.

## 22. Local Multi-Platform Streaming Relay (`📡 Multi-Stream`)

OBS only handles **rendering & encoding once (`1×`)**, while OmniGrid Studio distributes the stream locally with **0% extra GPU/CPU encoding load (`-c copy`)** simultaneously to **Twitch**, **YouTube Live**, **TikTok Live**, and **Kick / Custom RTMP**:
1. **Configure Targets & Stream Keys (incl. Zero-Touch YouTube Live Broadcast):** Open **⚙️ Config → 📡 Plattformen** (or click **⚙️ Ziele** in the *Multi-Plattform-Stream* sidebar card). Enable your target platforms (Twitch, YouTube, TikTok, Kick/Custom).
   - **YouTube Live Auto-Broadcast:** Unlike Twitch, YouTube ignores raw RTMP pushes unless an active `liveBroadcast` with *Auto-Start* is bound to your stream key. When signed in with **YouTube Google OAuth2**, OmniGrid automatically fetches your YouTube RTMP stream key, creates/binds a ready YouTube Live broadcast (`🌍 Public` / `🔗 Unlisted` / `🔒 Private`) with **Auto-Start**, and transitions it to **🔴 LIVE** without opening YouTube Studio!
2. **Zero-Touch OBS Automation:** OmniGrid automatically reads your local OBS WebSocket port & token from OBS's local config, configures `rtmp://127.0.0.1:1935/live` (`omnigrid`), and **automatically disables OBS's conflicting Enhanced Broadcasting (`EnableMultitrackVideo`) flag** so the *"No configuration URL available for current platform"* popup never occurs.
3. **1-Click Multi-Stream Start:** Click **📡 Multi-Stream Start** in the sidebar — OmniGrid Studio auto-connects to OBS if needed, configures the stream service, launches the local RTMP relay, and starts your OBS stream automatically, showing live bitrate (`kbps`), `FPS`, and active targets.

### 🔑 Step-by-Step: Enabling Google / YouTube OAuth2 for Multi-Platform Streaming

Why use your own Google OAuth2 Client ID? Google requires an expensive restricted-scope security audit for centralized apps using `youtube.force-ssl` and shares a single daily quota across all users. Creating your own free **Desktop app Client ID** (takes ~3 minutes once, **no credit card required**) gives your channel its own dedicated **10,000 free API units/day**, while keeping 100% of your credentials locally on your machine.

#### ✅ Prerequisite Check (One-Time on YouTube)
- Visit `https://studio.youtube.com` once → click **Create → Go live** in the top right.
- **Important:** If you have **never** streamed on this YouTube channel before, YouTube requires a one-time phone verification and a **24-hour activation period** before enabling live streaming on the account.

#### Step 1 — Create a Free Google Cloud Project
1. Open [https://console.cloud.google.com/](https://console.cloud.google.com/) (or click **🌐 Open Google Cloud Console** inside OmniGrid's YouTube OAuth section) and sign in with your Google account.
2. Click the **Project picker** at the top left (next to the *Google Cloud* logo) → **New Project**.
3. Name it e.g. `OmniGrid YouTube`, click **Create**, and make sure the new project is selected at the top left.

#### Step 2 — Enable "YouTube Data API v3"
1. In the left sidebar, open **APIs & Services → Library**.
2. Search for **`YouTube Data API v3`**, click it, and press the blue **Enable** button.

#### Step 3 — Configure OAuth Consent Screen & Add Yourself as a Test User (CRITICAL!)
1. In the left sidebar, open **APIs & Services → OAuth consent screen** *(or **Google Auth Platform → Overview / Branding** in the newer Google UI)*.
2. If not configured yet, click **Get Started**:
   - **App name:** `OmniGrid Studio`
   - **User support email:** select your Gmail address
   - **Audience:** select **External**
   - **Developer contact email:** enter your Gmail address → click **Create / Save**.
3. **Add your email under Test Users (prevents Error 403!):**
   - Open **Audience** in the left menu (or scroll to **Test users**).
   - Leave Publishing status set to **Testing** (you do **not** need to submit the app for Google verification!).
   - Under **Test users**, click **`+ Add users`**, enter **the exact Google email address of your YouTube account**, and click **Save**.

#### Step 4 — Create an OAuth Client ID ("Desktop app")
1. Open **APIs & Services → Credentials** (or **Google Auth Platform → Clients**).
2. Click **`+ Create Credentials` → `OAuth client ID`** *(or `+ Create Client`)*.
3. Under **Application type**, select **`Desktop app`** *(do **not** select "Web application", or Google will reject the local loopback redirect)*.
4. Name it e.g. `OmniGrid Desktop` and click **Create**.
5. In the Google dialog, simply click **`⬇️ Download JSON`** (saves `client_secret_....json` to your `Downloads` folder).

#### Step 5 — 1-Click JSON Import Inside OmniGrid Studio (Zero Copy-Paste!)
1. In OmniGrid Studio, open **⚙️ Config → 🌐 Plattformen** → **🔴 YOUTUBE LIVE** and enter your YouTube handle (e.g. `@YourChannel`).
2. Expand **"🔑 YouTube Write & Auto-Livestream (OAuth2)"**.
3. Click **"📂 Import Google 'Download JSON' File & Sign In…"** and pick your downloaded `client_secret_....json` in Finder / Explorer *(or drag & drop the `.json` file directly onto the YouTube card)*!
   - OmniGrid automatically extracts both your `Client ID` and `GOCSPX-... Client Secret` and opens the Google sign-in flow in your browser immediately:
   - In the browser window that opens, select your Google account — **and if prompted to choose between your personal profile and a YouTube Brand Account, click your YouTube channel!**
   - On the *"Google hasn't verified this app"* screen (expected for your own personal Testing project), click **Continue** *(or Advanced → Go to OmniGrid Studio)*.
   - Check the YouTube permission boxes and click **Continue / Allow**.
   - The browser confirms **✅ Connected** and OmniGrid shows your connected YouTube channel in green.

#### Step 6 — Start Multi-Platform Streaming to YouTube + Twitch
1. Scroll down in **⚙️ Config → 🌐 Plattformen** to **📡 Multi-Plattform-Streaming Relay**.
2. Check **🔴 YouTube Live Simulcast** and select your desired visibility (**🌍 Public**, **🔗 Unlisted**, or **🔒 Private**).
3. *(Optional instant test)* Click **⚡ Prepare Stream Key & Live Broadcast via YouTube OAuth** — OmniGrid immediately populates your real YouTube Stream Key and prepares an Auto-Start broadcast.
4. From now on, simply click **📡 Multi-Stream Start** in the sidebar: OmniGrid prepares your YouTube broadcast, starts OBS + the local relay, and transitions your YouTube stream to **🔴 LIVE** automatically!

#### 🛠️ Common Errors & Instant Fixes
| Error / Symptom | Cause & Solution |
| :--- | :--- |
| **`Error 403: access_denied`** in browser | Your Google email hasn't been added under **Audience → Test users (`+ Add users`)** yet (see Step 3.3). |
| **`Error 400: redirect_uri_mismatch`** | *Web application* was chosen instead of **Desktop app** in Step 4.3 → create a new Client ID of type **Desktop app**. |
| **`The user is not enabled for live streaming`** | Either the 24-hour initial YouTube Live activation (`studio.youtube.com` → *Go live*) hasn't finished yet, **or** you selected your base Gmail profile instead of your YouTube Brand Channel during login (click *Logout* → sign in again and pick the Brand Channel). |
| **No stream visible when not using OAuth2** | If using a manual stream key without OAuth2, you must enable **"Auto-start"** once inside `studio.youtube.com`. With OAuth2 connected, OmniGrid handles this automatically. |

## 23. Feedback, Feature Requests & GitHub Discussions (`💬 Feedback`)

- Click **💬 Feedback** in the top cockpit bar to submit feature ideas, questions, or bug reports directly from the app.
- **Category, Title & Description:** Automatically appends your current OmniGrid Studio version and OS/architecture.
- **Direct GraphQL API or Pre-Filled Browser Flow:** With an optional personal GitHub token, OmniGrid Studio creates the GitHub Discussion directly via the GitHub GraphQL API (`createDiscussion`); without a token, it opens the pre-filled **GitHub Discussion** or **GitHub Issue** page in your browser.

## 24. Privacy, Security & Zero-Telemetry Proof (`🔒 Datenschutz`)

- **100% Local-First / No OmniGrid Server:** All credentials, OAuth tokens, stream keys, and API keys are stored exclusively in your local `config.json` on your disk and are never transmitted to any developer server.
- **Built-In Live Source Scanner (`🔒 Datenschutz`):** Click **🔒 Datenschutz** in the top cockpit bar to:
  1. Reveal your local `config.json` directly in Finder / Explorer.
  2. Open the unobfuscated plaintext source code (`src/`) of the running app.
  3. Run a **Live Source Code Domain Audit** listing every outbound endpoint in the codebase with file name and line number.
  4. Copy the OS socket inspection command (`lsof` / `Get-NetTCPConnection`) to verify active connections directly in your terminal.

---

## 25. Game Addons, 11 Non-League Streamer Sets & 38 Champion Overlay Packs (`🎮 Overlay Sets`)

Open **🎮 Overlay Sets** in the top cockpit bar to pick a game or studio suite manually or leave **`🤖 Auto`** enabled so it switches automatically with your Twitch / Stream Manager category:
- **🔒 Write-Protected Presets & 👁️ Overlay Toggle:** Built-in preset definitions are immutable (click **↺ Reset Values** anytime to restore default stat values). Toggle **👁️ Show OBS Game Stats Overlay** (or call `/api/streamdeck/game-overlay?state=toggle`) to hide or show all Game Addon overlays in OBS instantly.

### ⚔️ League of Legends — Complete Suite & 38 Champion Overlay Packs
- **Zero-Key Local Auto-Reading (`127.0.0.1`):**
  1. **League Client (LCU):** Whenever your League of Legends Client is open and signed in, OmniGrid automatically reads your live **Solo/Duo (or Flex) Rank**, **exact current LP**, **assigned lane**, **last 6 matches with champion icons & W/L**, and **Riot ID (`Name#TAG`) + Region** locally every ~12s (or immediately on click via **`🔄 Read Rank & LP from LoL Client`**) — and auto-switches to League of Legends already in the lobby when `Auto` mode is active.
  2. **Live In-Game API (`127.0.0.1:2999`):** During a match, **Champion + Skin art, accurate Role/Lane** (Live API + LCU + Game Mode + Smite/Support item detection), **K/D/A, CS & CS/m, Level, Gold, Keystone Rune, Summoner Spells, and all 6 Items + Trinket** update live. Scoring a Triple/Quadra/Baron automatically sets a Twitch Stream Marker — scoring a **PENTAKILL** automatically triggers a **Hype Clip + Chat Link**!
- **5 OBS Overlays for In-Game & Lobby + Scene Transitions:**
  - `http://127.0.0.1:4588/game-stats` — HUD (`430×370`) with **Champion Icon (with Skin)**, **Rank Emblem Crest** + LP progress bar, K/D/A, CS/m, session W-L & **last 6 matches** (append `?addon=lol` to force LoL layout).
  - `http://127.0.0.1:4588/lol-build` — Compact horizontal Live Item Build & Elo Bar (`550×125`).
  - `http://127.0.0.1:4588/lol-map` — Anti-Ghosting Minimap Cover (`280×280`).
  - `http://127.0.0.1:4588/lol-ability-bar` — **Themed Ability Bar Frame** synchronized with your active Champion Pack (featuring real-time audio-reactive equalizers on music packs like DJ Sona, K/DA ALL OUT Superstar Seraphine & True Damage Ekko).
  - `http://127.0.0.1:4588/lol-bg` — **Animated Riot/League Client Frame (`1920×1080`)** for your Lobby / Champ Select scene: displays the animated splash art and unique per-theme particle effects of your active Champion Design Pack with 3 clean themed frames (16:9 Client Frame top-left, Webcam top-right, Live Chat bottom-right) plus **155 px bottom space** for extra overlays (Music, Goals, Sponsors). Append `?layout=clean` for a full-screen background without frames.
  - `http://127.0.0.1:4588/scene-transition` — **60fps Rendered Scene Transition Stingers** unique to your selected Champion Pack (auto-triggers on OBS scene switch and hides overlays while playing).
- **🎨 38 Champion Overlay Design Packs (100% User-Selected, Scoped to League Sets):**
  - Browse and preview all 38 packs interactively at **[lyyrrrriccs.github.io/OmniGrid-Studio/packs.html](https://lyyrrrriccs.github.io/OmniGrid-Studio/packs.html)**.
  - Import standalone `.json` packs via **📥 Import Pack (.json)** inside **🎮 Overlay Sets** or directly from the **🎛️ Scene Editor toolbar** and switch themes manually anytime — completely independent of the champion you play.
  - Features locked-60fps custom perimeter edge FX, custom alert frames (auto-hidden when inactive), custom giveaway card decks (e.g. Twisted Fate 5-card riffle), live audio-reactive EQs, and **automatic + manual pack update checks** (local + GitHub, zero API rate limits). All installed packs & custom assets are included in Settings Backup & Restore.
- **Chat Commands:** `!elo`, `!lp`, `!rank`, `!opgg`, `!ugg`, `!champ`, `!skin`, `!build`, `!items`, `!runes`, `!mh`.

### 🎬 11 Non-League Streamer & Studio Suites
Preview all 11 non-League suites interactively at **[lyyrrrriccs.github.io/OmniGrid-Studio/sets.html](https://lyyrrrriccs.github.io/OmniGrid-Studio/sets.html)**:
- **💬 Just Chatting & Talk Suite:** `/jc-lowerthird` (TV/Podcast Lower-Third Banner `920×145`), `/jc-qna` (**Viewer Q&A Spotlight** `640×220` for `!ask`/`!frage` questions), `/game-stats` (Talk-Agenda card), plus `!settopic`/`!setthema` and `!nextq` moderation commands.
- **💠 Tech Talk & GameDev — TRON Grid:** `/tron-talk` futuristic neon-grid HUD & talk overlay coupled with matching chat theme.
- **🛍️ Product Presentation — Classic Modern:** `/product-lowerthird` & `/product-card` clean editorial lower-third, chapter stepper, and spotlight spec/price card for product launches, reviews, and unboxings.
- **🎧 DJ Stream Suite — Multi-Color & Audio-EQ:** `/dj-stage` & `/dj-nowplaying` spinning vinyl deck + multi-color audio-reactive stage visualizer coupled live to your music player and OBS audio meters.
- **🎙️ Podcast & Multi-Guest Talkshow — Broadcast:** `/podcast-desk` & `/podcast-guest-bar` multi-host broadcast desk, active-speaker nameplate bar, and topic ticker.
- **🍳 Cooking & IRL / Travel Suite:** `/cooking-hud` & `/cooking-card` recipe step tracker, kitchen timer, or IRL location/weather status card.
- **🔫 Valorant — Tactical Esports Suite:** `/val-bar` (live Rank/RR bar) & `/val-map` (Anti-Snipe minimap cover).
- **🎯 Counter-Strike 2 (GSI)** (with `.cfg` export), **💀 Elden Ring / Soulsborne**, **⛏️ Minecraft**, and **🏆 Universal Game Counter**.
- **🤝 Sponsor QR & Banner Overlays (`/sponsors`):** Rotating local sponsor cards with auto-generated QR codes for any stream scene.

---

## 26. Multi-Language Support & JSON Locale Files (`🇩🇪 DE` / `🇬🇧 EN`)

- **Instant Main-Window Switcher:** Use the **`🇩🇪 DE` / `🇬🇧 EN`** dropdown on the left side of the top cockpit bar (next to **⚙️ Config**) or the native application menu (**🌐 Language**) to switch the entire UI between German and English live without reloading.
- **Extensible JSON Files (`src/locales/`):** All menus, buttons, modals, tooltips, placeholders, and dynamic labels are stored in structured JSON files (`src/locales/de.json` and `src/locales/en.json`). Adding another `<lang>.json` file into `src/locales/` automatically adds that language to the selector on startup.

---

## 27. Twitch EventSub, Shoutouts (`!so`), Stream Screens, Community Overlays & 13 Chat-Bubble Designs

- **🟣 Twitch EventSub WebSocket (100% Local):** Automatically connects directly to `wss://eventsub.wss.twitch.tv/ws` when your Twitch OAuth token is active — enabling real-time **Follows**, **Channel Points Redemptions**, **Hype Trains**, and **Raids** across chat, OBS `/alerts`, Goal-Bar, Smart Lights & TTS (live badge shown in the sidebar).
- **🎬 Shoutout Overlay (`/shoutout`) + `!so @user` + Auto-Clip on Raids:**
  - Moderators & Broadcaster can type `!so @channel` in chat (or use the sidebar **`🎬 !so`** button / Stream Deck `/api/streamdeck/shoutout?user=...`).
  - Automatically displays the streamer's avatar, last game played, channel URL, and plays a random top clip via Twitch Helix API — and triggers automatically on incoming Twitch raids!
- **⏳ Starting Soon / ☕ BRB / 🌙 Stream-Ending Screens (`/stream-screen?mode=starting|brb|ending`):**
  - High-quality animated `1920×1080` broadcast screens with subtle transparent glass text panel, live countdown timer, Now-Playing music **with album artwork**, live mini-chat, and next-stream schedule preview — controlled via sidebar (**`⏳ Start`**, **`☕ BRB`**, **`🌙 Ende`**, **`+1m`**) or Stream Deck (`/api/streamdeck/stream-screen?mode=starting&minutes=5`).
- **🎄 Universal Christmas Overlay (`/christmas-overlay`) & Design Pack:**
  - `Weihnachten — Winter Wonderland (Alle Sets)` (`addonId: "all"`) works across all 12 Overlay Sets in the Scene Editor's `🎨 Overlay-Design` selector, paired with the transparent `1920×1080` 60fps snowfall + fairy lights overlay (`/christmas-overlay`).
- **🫧 13 OBS Chat Overlay & Chat-Bubble Designs:**
  - Pick from **6 dedicated Chat-Bubble designs** (`Glassmorphism`, `Neon Cyber`, `Cozy Pastel`, `Comic / Pop`, `Minimal Clean`, `Winter Glow`) plus `Editorial Minimal`, `Club Neon`, `LoL`, `Valorant`, `TRON`, `Standard`, and `Auto` — directly in **⚙️ Config → 🎨 Design** or live in the **🎛️ Scene Editor (`🫧 Chat-Design`)**, or override per scene via `?theme=bubbles-glass`.
- **🏆 6 Community & Broadcast Overlays (all 1-click insertable in Scene Editor):**
  - **`/labels` & `/labels?layout=list`:** Stream-Labels bar (Latest Follow, Sub, Raid, Bits) & scrolling Event-List.
  - **`/emote-wall`:** Animated 7TV/BTTV/FFZ/Twitch Emote-Wall & Kappagen celebration bursts (also triggerable via sidebar **`🎉 Emotes`** or `/api/streamdeck/emote-burst`).
  - **`/webcam-frame`:** Theme-synced, live audio- & alert-reactive Webcam Frame (`?shape=rounded|rect|circle`).
  - **`/subathon`:** Subathon / Marathon Auto-Timer (`+2m` on Sub, `+30s` on Follow, `+1m` on Bits; controlled via sidebar or `/api/streamdeck/subathon`).
  - **`/hype-train`:** Live Twitch EventSub Hype-Train progress bar (`?demo=1` to preview).
  - **`/viewers` & `/socials`:** Multistream Viewer-Counter (`🟣 Twitch + 🔴 YouTube + 🎵 TikTok`) & animated Social-Rotator badge.

---

## 28. Auto-Scene-Switcher (Lobby ↔ In-Game) & Local Stream-Deck Microphone Voice Commands

- **🤖 Extensible Auto-Scene-Switcher (Scene Editor → `✨ Übergänge`):**
  - Automatically switches OBS scenes when your game transitions between **Lobby** and **In-Game** (and triggers your matching 60fps Scene Transitions automatically!).
  - Supports **League of Legends** (LCU + `:2999`), **Counter-Strike 2 (GSI)**, and **any other local game/mod** via `POST http://127.0.0.1:4588/api/game/custom` with `{ "phase": "lobby" | "ingame" }`.
  - Only switches on actual phase transitions (with configurable anti-flap delay), so manual scene switches are never overridden.
- **🎙️ 100% Local Stream-Deck Microphone Voice Commands (`/api/streamdeck/voice-listen`):**
  - Bind `http://127.0.0.1:4588/api/streamdeck/voice-listen` to an Elgato Stream Deck key (or click **`🎙️ Zuhören (5s)`** in the sidebar). Your streaming microphone listens locally for 5.5 seconds (on-device macOS `SFSpeechRecognizer` / offline Windows `System.Speech`) — so normal stream chatter can never misfire commands!
  - **Smart Fuzzy Username Matching:** Saying *"ban lyrrics"* or *"timeout max 5 minutes"* automatically fuzzy-matches against the last 180 live chatters (e.g. resolving `"lyrrics"` → **`Lyyrrrriccs`**) and executes via Twitch's official Helix Moderation API.
  - **Optional 2-Step Ban Safety (`🛡️ Bans vorab bestätigen`):** When enabled (default), detected bans wait 10 seconds for a 2nd tap on the same Stream Deck key (or UI click) before executing.
  - Also supports **`shoutout [name]`**, **`clip`**, **`marker [note]`**, **`hype`**, **`song`**, **`scene [name]`**, and your **custom `!commands`**.

---

## 29. Reactive Avatar Studio (`/avatar`)

Use the **Reactive Avatar Studio** to add a voice-reactive PNGTuber or hologram character in OBS — alongside your webcam or completely cam-free.

1. **Opening the Studio:** Click **`👻 Avatar`** in OmniGrid Studio (or load **`http://127.0.0.1:4588/avatar`** directly in OBS).
2. **6 High-Quality Built-In Presets:**
   - **👻 Ghostface:** Dark-comic cel-shaded preset with 4 expressions (*Idle, Talking, Blink, Shout*) and reactive crimson blade FX.
   - **🔴 MCP (Tron):** Animated 1982 3D conical hologram with rotating polygon facets & 5 voice equalizer bars.
   - **🔥 K/DA Akali:** Firestarter Ignition cel-shaded preset with 4 animated facial frames, speedlines & sparks.
   - **🕯️ Sabrina:** Dark-comic *Chilling Adventures of Sabrina* portrait with 4 expressions, blood-moon halo & rotating occult rune ring.
   - **🚔 Hopper:** 1980s retro-comic *Stranger Things Chief Jim Hopper* with alternating Hawkins Police blue/red strobes & Upside Down rifts.
   - **🚀 Perry Rhodan:** Retro-futuristic space-opera cel-shaded Terran commander (silver temples, high-collared fleet uniform & Cell-Activator glow clasp) with rotating orbital rings & star sparks.
3. **Custom Avatars (`🖼️ Eigene`):** Pick up to 4 transparent images (PNG/GIF/WebP/SVG) for **`Idle`**, **`Talking`**, **`Blink (Optional)`**, and **`Shout / Hype (Optional)`** — all custom frames are preloaded for zero-flicker switching.
4. **Persistent Background Microphone Engine:**
   - Pick your mic and click **`🎙️ Start Microphone`** (or preview without a mic using **`⚡ Test`**).
   - **Keep in mind:** Once started, audio level detection runs **continuously in OmniGrid Studio's main background window** — you can close the Avatar Studio window anytime and your OBS avatar will keep reacting!
   - Adjust **`Noise Gate`**, **`Laut / Hype` threshold**, **`Bounce Physics`**, **`Aura Color`**, **`Dim when silent`**, and **`Mirror`** live.
5. **Adding to OBS:** Add a **Browser Source (`500 × 500`)** pointing to **`http://127.0.0.1:4588/avatar`** (or insert it in 1 click inside the **🎛️ Scene Editor**).

---

## 30. Teleprompter & Product Video Studio (16:9 & 9:16)

The built-in **Teleprompter** runs as a standalone transparent Always-on-Top window positioned right under your webcam — ideal for YouTube videos, product reviews, Shorts/Reels, sponsor reads, and scripted intros.

1. **Window & Positioning:**
   - Open via **`📜 Teleprompter`** in the app. **`📌 Pin`** keeps it Always-on-Top over every window, while **`🎯 Webcam`** snaps it top-center right beneath your camera lens for natural eye contact.
   - **`🪞 Mirror` (`M`)** flips text horizontally for physical glass beam-splitter teleprompters.
   - **`✨ Focus` (`F`)** hides controls while reading (hover to reveal anytime).
2. **Script Toolbar & Shortcuts:**
   - Switch between script slots and click **`✍️ Edit` (`E`)** to access the script editing toolbar (cues, highlights, pause markers).
   - Playback shortcuts: **`Space`** (Start/Pause), **`R`** (Reset to top), **`↑` / `↓`** (Scroll speed), **`+` / `-`** (Font size), plus a window opacity slider.
3. **🎬 Product Video Studio (100% Local Camera Recording):**
   - Click **`🎬 Product Video`** in the teleprompter toolbar to reveal the live studio recording bar.
   - Choose **`🖥️ 16:9`** (YouTube / review) or **`📱 9:16`** (YouTube Shorts / TikTok / Reels), pick your camera and mic, and optionally dim the live background for crisp text contrast *(preview-only dimming — **never** recorded into your video!)*.
   - Click **`🔴 Record (3-2-1)`**: Camera recording and auto-scroll launch together after the countdown. Enable **`Auto-Stop`** to finish recording 2 seconds after the script ends and save the file **100% locally** to your disk.





