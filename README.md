<div align="center">

# ⚡ OmniGrid Studio

**Cross-Platform Multistream Chat Aggregator for Twitch, YouTube Live & TikTok Live**  
*Built for Windows & macOS — with 7TV/BTTV/FFZ Animated Emotes, OBS Custom Browser Dock, Event Highlighting, Quick Moderation & Elgato Stream Deck Integration.*

[![Platform](https://img.shields.io/badge/Platform-Windows%20%7C%20macOS-blue?style=flat-square)](#installation--quick-start)
[![Privacy](https://img.shields.io/badge/Privacy-100%25%20Local--First%20%7C%20Zero%20Telemetry-10b981?style=flat-square)](./PRIVACY.md)
[![Electron](https://img.shields.io/badge/Electron-33.x-47848F?style=flat-square&logo=electron)](#build-standalone-apps)
[![OBS](https://img.shields.io/badge/OBS-Custom%20Dock%20%26%20Overlay-302E31?style=flat-square&logo=obsstudio)](#obs-integration)
[![Stream Deck](https://img.shields.io/badge/Elgato-Stream%20Deck%20API-000000?style=flat-square)](#stream-deck-integration)

🌐 **Language:** **English** | [Deutsch (README.de.md)](./README.de.md)  
📖 **Step-by-Step User Guides:** [English Guide (GUIDE.md)](./GUIDE.md) | [Deutsche Anleitung (ANLEITUNG.md)](./ANLEITUNG.md) | [🔒 Privacy & Zero-Telemetry Proof (PRIVACY.md)](./PRIVACY.md)  
🎨 **Interactive Web Showcases:** [Main Page](https://lyyrrrriccs.github.io/OmniGrid-Studio/) | [🎬 Streamer Sets (11 Suites)](https://lyyrrrriccs.github.io/OmniGrid-Studio/sets.html) | [🎨 Champion Overlay Packs (46 Packs + Live Preview)](https://lyyrrrriccs.github.io/OmniGrid-Studio/packs.html)

</div>

---

## 💡 Why OmniGrid Studio? (Comparison & All-in-One Scope)

Normally, multistreamers have to stitch together **4–6 separate tools and paid cloud subscriptions**:
- **Restream / Streamlabs / StreamElements** for chat & alerts (cloud-locked, monthly paywalls, no local 9:16 FFmpeg editor, no WebHID 2nd-keyboard control, no LAN tablet cockpit).
- **Streamer.bot / Mix It Up** for OBS automation & soundboards (Windows-only, steep setup, no built-in Twitch+YouTube+TikTok chat feed with 7TV/BTTV/FFZ emotes or video editing).
- **Eklipse.gg / OpusClip / CapCut** for vertical 9:16 Shorts (cloud uploads, watermarks/limits, disconnected from OBS Replay Buffer & live chat).
- **Pingcord / MEE6 / Buffer** for Go-Live announcements & stream schedules (separate bots/services, no built-in 1080×1350 graphic generator or multi-platform sync).

**OmniGrid Studio brings all of this together in one 100% local desktop suite (macOS & Windows, zero subscriptions):**
- **Unified Live Cockpit (🇩🇪 DE / 🇬🇧 EN):** Twitch, YouTube Live & TikTok Live chat + moderation + 7TV/BTTV/FFZ emotes + **live JSON language switcher (`🇩🇪 DE` / `🇬🇧 EN`)** + **Chat-Hype Detector** (keyword-hit & spike detection, auto Twitch clips posted to chat, stream markers & OBS replays).
- **Broadcast, Overlay Sets, Champion Packs, Avatars & Overlay Engine:** OBS WebSocket v5 control + **40+ built-in local OBS overlays** (incl. **13 Chat & Chat-Bubble Designs**, **Reactive Microphone Avatar (`/avatar`)**, **Stream-Labels & Event-List**, **Emote-Wall / Kappagen**, **Audio- & Alert-Reactive Webcam Frame**, **Subathon Auto-Timer**, **Hype-Train Bar**, **Multistream Viewer-Counter**, **Social-Rotator**, **Shoutout Auto-Clip Overlay**, **Animated Glass Starting/BRB/Ending Screens** & **Universal Christmas Overlay**) + **12 complete Streamer & Game Sets** + **46 Overlay Design Packs** (45 LoL Champion Packs + Universal Christmas Winter Wonderland) + **60fps Scene Transitions (`/scene-transition`)** + **Teleprompter & 16:9/9:16 Product Video Studio** + **Extensible Auto-Scene-Switcher (Lobby ↔ In-Game)** + **Twitch EventSub WebSocket** (Real Follows, Channel Points & Hype Train) + **100% Local Stream-Deck Microphone Voice Commands** + **DMCA Music VOD Protection** + **Sponsor QR Overlays**.
- **Post-Production & Growth in One Place:** Built-in **FFmpeg Clip & 9:16 Shorts Studio** with **8 Pro Tools** (split-cam, waveform, audio toolkit, overlays, speed, montage, thumbnails, presets, multi-marker batch export & direct YouTube/TikTok upload) + **Discord Live-Announcer & Schedule Studio** (live-updating Discord embeds with stream-end summary, X API v2, Instagram Graph API + PNG generator, Bluesky, Mastodon, Twitch Schedule, `.ics` calendar).

---

## ✨ Features

| Category | Highlights |
|---|---|
| **Local Multi-Platform Streaming Relay (`📡 Multi-Stream`)** | **OBS renders & encodes only once (`1×`)** to `rtmp://127.0.0.1:1935/live/omnigrid` (with 1-click **OBS Auto-Config** via WebSocket v5 & automatic Enhanced Broadcasting conflict fix) while OmniGrid Studio's built-in **FFmpeg Tee-Muxer (`-c copy`, 0% extra GPU/CPU encoding load)** distributes your stream simultaneously to **Twitch**, **YouTube Live** (with zero-touch OAuth2 Auto-Broadcast), **TikTok Live**, and **Kick / Custom RTMP** (`onfail=ignore` fault isolation + live bitrate/FPS telemetry). |
| **Multi-Platform Chat, EventSub & 13 Chat-Bubble Designs** | Simultaneous **Twitch** (IRC WebSocket + **100% Local EventSub WebSocket** for real Follows, Channel Points, Hype Train & Raids + Helix Clip/Marker/Mod), **YouTube Live** (no API key for reading, auto stream discovery, plus optional Google OAuth2 PKCE for sending chat), and **TikTok Live** (Webcast). Includes **13 OBS Chat Overlay Designs** (6 dedicated **Chat-Bubble** styles: Glassmorphism, Neon Cyber, Cozy Pastel, Comic/Pop, Minimal Clean & Winter Glow + per-scene `?theme=` override). |
| **Animated Emotes** | **7TV** (global & channel), **BTTV**, and **FFZ** (global & channel) plus native **Twitch**, **YouTube**, and **TikTok** emotes — animated WebP/GIF support, individual provider toggles, and zero line-height inflation. |
| **Clean Cockpit, Stream-Manager & Help** | Slim live-control sidebar (Music, Live-Poll, TTS, Twitch Clip & Marker, OBS WebSocket v5, **Stream-Manager** for updating Twitch & YouTube Title, Game/Category & Tags simultaneously) paired with a tabbed **Central Config (`⚙️ Config`)** and an integrated **Help Window (`📖 Anleitung`)**. |
| **Clip & Replay Studio (`🎬 Clips` + 8 Pro Tools)** | Built-in **FFmpeg** video workflow for **OBS Replay Buffer** & recordings: visual **Dual-Range & Multi-Marker Timeline Scrubber**, lossless **16:9 Trim**, vertical **9:16 Shorts/TikTok/Reels** export (blur background, center crop, or **Split-Cam facecam layout**), **Audio Waveform**, **Audio Toolkit**, **Text/Graphic Overlays**, **Speed Control**, **Montage Builder**, **Thumbnail Generator**, **Export Presets**, rename/trash management, **direct YouTube Upload** (OAuth2), and **TikTok Quick-Upload**. |
| **Discord Live-Announcer, Social & Schedule Studio (`📅 Schedule & Go-Live`)** | **Discord Live-Announcer** (posts once per stream via OBS start **or** Twitch Live detection, **live-updates every 5 min** with title/game/viewers/preview without re-pinging, and switches to *"Stream ended"* with duration & peak viewers on stop), **X (Twitter) API v2**, **Instagram Graph API** + **1080×1350 PNG Generator**, **Bluesky**, **Mastodon**, **Twitch Schedule Sync**, **OBS `/schedule` Overlay**, **`.ics` Calendar Feed**, and `!schedule` chat command. |
| **Streamer Sets & Game Addons (`🎮 Overlay Sets`)** | Write-protected presets with auto-switch by game & OBS overlay on/off toggle: **⚔️ League of Legends Complete Suite** (local **LCU** Rank/LP/Riot-ID + live `127.0.0.1:2999` Ingame API, 5 themed overlays `/game-stats`, `/lol-build`, `/lol-map`, `/lol-ability-bar`, `/lol-bg`, `!elo`/`!opgg`/`!build`/`!mh` & auto-Pentakill Hype Clip), **💬 Just Chatting & Talk**, **💠 TRON Tech Talk & GameDev**, **🛍️ Classic-Modern Product Presentation**, **🎧 Audio-Reactive DJ Stream**, **🎙️ Broadcast Podcast & Multi-Guest Talkshow**, **🍳 Cooking & IRL/Travel**, **🔫 Valorant Esports** (`/val-bar`, `/val-map`), **🎯 CS2 GSI**, **💀 Soulsborne**, **⛏️ Minecraft** & **🏆 Universal**. |
| **45 Champion Overlay Packs & 60fps Scene Transitions** | **45 standalone `.json` Champion Overlay Design Packs** (strictly scoped to League sets; incl. **Pool Party Gangplank**, **Pandemonium Kindred** with custom Wolf UI, **Coven Mel**, updated **K/DA Firestarter Ignition Akali** hoverboard stage & **Winterblessed Senna** animated Ultimate transition) + **Universal Christmas Pack (46 total)** with locked-60fps custom perimeter edge FX, themed **Ability Bar** & **Client Frames**, live music-coupled equalizers, **60fps rendered Scene Transition Stingers (`/scene-transition`)** that auto-trigger on OBS scene switches & auto-hide overlays while running, support for custom transition files & native OBS transitions, **synchronized Scene Editor toolbar selector**, and **rate-limit-free automatic/manual pack updates** (local + GitHub). |
| **Reactive Avatar Studio (`👻 Avatar`, `/avatar`)** | Voice-reactive PNGTuber & hologram avatars on `http://127.0.0.1:4588/avatar` with **6 high-quality built-in presets** (**Ghostface Dark-Comic**, **MCP Tron 1982 3D Hologram**, **K/DA Firestarter Ignition Akali**, **Chilling Adventures of Sabrina**, **Stranger Things Chief Jim Hopper**, **Perry Rhodan Sci-Fi Commander**) plus **4 custom PNG/GIF/WebP/SVG slots** (*Idle, Talking, Blink, Shout*). Powered by a **persistent background microphone engine** in the main window — keeps reacting in OBS even after closing the Avatar Studio window — with Noise Gate, Shout threshold, Spring-Bounce physics, Aura color, dim-when-silent & mirror toggle. |
| **Teleprompter & Product Video Studio (`📜 Teleprompter`)** | Separate Always-on-Top teleprompter window (`📌 Pin`) with multi-slot scripts, rich **`✍️ Bearbeiten` (`E`) script toolbar**, smooth auto-scroll (`Space`, `R`, `↑`/`↓`, `+`/`-`), opacity slider, horizontal **`🪞 Mirror` (`M`)** for beam-splitter rigs, **`🎯 Webcam`** eye-line snap, **`✨ Focus` (`F`)**, and built-in **`🎬 Product Video` Studio** (`🔴 3-2-1` synced recording in **`🖥️ 16:9` / `📱 9:16`**, camera/mic selector, live level meter, non-recorded dim slider & optional auto-stop 2s after script end). |
| **Giveaway, Soundboard, Sponsors & Hype Detector** | **Live-Giveaway (`🎁 Giveaway`)** with `!join` chat entry, Sub/VIP multipliers & animated OBS wheel/card-riffle overlay (`/giveaway`), **Soundboard (`🔊 Sounds`)** routed into OBS (`/alerts` & `/soundboard`) + Stream Deck API, **Sponsor QR & Banner Overlays (`/sponsors`)**, and **Chat-Hype Detector (`🔥 Hype`)** with live Hype-Meter, keyword-hit trigger, manual trigger, **automatic Twitch Clip creation + auto-post to chat**, stream markers & OBS replays. |
| **OBS Scene Editor, Auto-Scene-Switcher, Transitions & Smart Lighting** | Interactive **OBS Scene & Source Editor (`🎛️ Scene Editor`, 1080p HD)** with **1-click App Overlays (40+) & all 12 Complete Set Bundles**, **side-by-side Overlay-Set → Overlay-Design filter** (LoL Packs, DJ Color Schemes, Cooking/IRL Modes, Universal Christmas Pack), **live Chat-Design selector**, **extensible Auto-Scene-Switcher (Lobby ↔ In-Game)** for LoL, CS2 GSI & Custom Webhooks, **OBS Transitions View**, **Per-Source Opacity**, **DMCA Music VOD Protection**, and **100% local LAN studio lighting** (Elgato, Philips Hue, Nanoleaf & Govee). |
| **Zero-Config Music Players, Live Audio EQ & `!song` Bot** | Zero-config local bridge for **Spotify**, **Apple Music**, **Amazon Music**, and browser music players (**YouTube Music**, **SoundCloud**, **Spotify Web**, **TIDAL**, **Deezer**) on macOS & Windows — strictly ignoring Twitch/Kick live streams. Includes automatic album artwork lookup, `!song` / `!music` chat bot, transparent **OBS Music Widget (`/spotify`)**, and **real-time OBS `InputVolumeMeters` audio-reactive equalizers** across overlays + live audio meter in the Studio UI. |
| **Multi-Language JSON UI (`🇩🇪 DE` / `🇬🇧 EN`), Auto-Updater & Backup** | Instant **live language switcher (`🇩🇪 DE` / `🇬🇧 EN`)** backed by extensible JSON files (`src/locales/*.json`), **rate-limit-free GitHub Releases Auto-Updater** with 1-click install, **full JSON Settings Backup & Restore** (including all custom assets & installed design packs), and **💬 Feedback** modal for **GitHub Discussions** & Issues directly from the app. |
| **Custom Commands, Timer, Auto-Mod & TTS** | **Custom Chat-Commands** (`!dc`, `!specs`, etc. with `{user}`/`{channel}`/`{uptime}` variables & cooldown), rotating **Chat-Timer** info messages, **Auto-Mod** rules (block links, caps/symbol spam, word blacklist with Twitch auto-delete/timeout), and **Text-to-Speech (TTS)** queue for alerts and `!tts`. |
| **Event Highlighting & Keyword Alerts** | Distinct styling (`bar`, `banner`, `outline`, color & intensity) for **Follows**, **Subs**, **Resubs**, **Gifted Subs**, **Bits/SuperChats/Gifts**, **Raids**, and **Highlighted Messages**, plus custom **Keyword Alerts** with sound ping. |
| **Quick User & Message Menu** | Click or right-click any message for user overview (avatar, roles, Twitch account age), copy text/username, reply, open profile, delete, timeout (`10s`, `1m`, `10m`, `1h`), 2-step ban, and unban with strict platform permission checks. |
| **Stream Deck, Tablet Companion & Local Mic Voice Commands** | Built-in local REST API (`http://127.0.0.1:4588/api/streamdeck/*`), **Tablet & iPad Companion** (`http://<LAN-IP>:4588/tablet` or Tailscale VPN via QR code), and **100% local Stream-Deck Push-to-Talk Microphone Voice Commands** (`/api/streamdeck/voice-listen`, on-device macOS `SFSpeechRecognizer` / Windows `System.Speech`) with **Smart Fuzzy Username Matching** (e.g. *"ban lyrrics"* → `Lyyrrrriccs`, optional 2-step ban confirmation, timeout, shoutout, clip, marker, OBS scenes & custom commands). |
| **Peripherals & Global Hotkeys** | Dedicated **2nd Keyboard / Macro Pad & 2nd Mouse** support via **WebHID** (type/send chat or scroll feed without alt-tabbing out of games) + system-wide **Global Hotkeys**. |
| **Chat Search, Export & Diagnostics** | Live **Chat Search (`⌘/Ctrl+F`)** with platform & author filter, **Chat-Log Export (`💾 Export`)** as `.txt` or `.json`, 60fps `requestAnimationFrame` batch rendering, configurable DOM/RAM limits, **Live Statistics & Logs**, bot filter, and spam collapsing (`×N`). |

---

## 🚀 Installation & Quick Start

### Option 1: Standalone Desktop App (No Terminal Needed)
- **macOS:** Double-click `dist/OmniGridStudio.app` (or drag it into `/Applications`).
- **Windows:** Copy `dist/OmniGridStudio-win32-x64` to your PC and double-click `OmniGridStudio.exe`.

### Option 2: Run from Source
```bash
git clone <YOUR_REPO_URL>
cd omni-stream-chat
npm install
npm start       # Launch the desktop app
npm run demo    # Launch with simulated multistream chat (Twitch + YouTube + TikTok + 7TV)
```

---

## 🛠️ Build Standalone Apps

```bash
npm run build:mac   # Creates dist/OmniGridStudio.app
npm run build:win   # Creates dist/OmniGridStudio-win32-x64/OmniGridStudio.exe
```

---

## 🎥 OBS & Companion Integration

| Target | URL | Purpose |
|---|---|---|
| **OBS Custom Browser Dock** | `http://127.0.0.1:4588/dock` | Interactive, scene-independent chat dock inside OBS (`View → Docks → Custom Browser Docks`) |
| **OBS Stream Overlay (13 Chat & Bubble Designs)** | `http://127.0.0.1:4588` | Transparent Browser Source with **13 themes (incl. 6 Chat-Bubble designs)**, live pinned messages & per-scene `?theme=bubbles-glass` override |
| **OBS Community & Broadcast Overlays** | `.../labels` • `.../emote-wall` • `.../webcam-frame` • `.../subathon` • `.../hype-train` • `.../viewers` • `.../socials` | Stream-Labels & Event-List (`?layout=list`), 7TV/BTTV/FFZ Emote-Wall / Kappagen, Audio-/Alert-Reactive Webcam Frame, Subathon Auto-Timer, EventSub Hype-Train Bar, Multistream Viewer-Counter & Social-Rotator |
| **OBS Shoutout, Stream Screens & Christmas Overlay** | `.../shoutout` • `.../stream-screen` • `.../christmas-overlay` | `!so @user` & Raid Auto-Clip Shoutout, Starting Soon / BRB / Ending Screens (`?mode=starting\|brb\|ending`) & Universal 60fps Snowfall + Fairy Lights Christmas Overlay |
| **OBS Alert-Box Overlay** | `http://127.0.0.1:4588/alerts` | Transparent queued alert box (Follow, Sub, Resub, Sub-Gift, Bits/SuperChat, Raid) with custom GIF/audio, chime & pack theming |
| **OBS Goal-Bar** | `http://127.0.0.1:4588/goals` | Transparent Follower/Sub progress bar with auto-increment on live events |
| **OBS Multistream Poll** | `http://127.0.0.1:4588/poll` | Live cross-platform chat voting (`!vote 1..N`) with show/hide toggle |
| **OBS Music Widget** | `http://127.0.0.1:4588/spotify` | Transparent Now-Playing card (Spotify, Apple Music, Amazon Music, YouTube Music, SoundCloud, Spotify Web, TIDAL, Deezer) with album cover |
| **OBS Reactive Avatar Overlay** | `http://127.0.0.1:4588/avatar` | Transparent `500×500` voice-reactive avatar (Ghostface, MCP Tron, K/DA Akali, Sabrina, Hopper, Perry Rhodan & 4-slot custom PNG/GIFs with persistent background mic detection) |
| **OBS Scene Transition Stinger** | `http://127.0.0.1:4588/scene-transition` | Theme-aware 60fps Scene Transition stinger (auto-triggers on OBS scene switches, auto-hides overlays while running, supports custom files) |
| **OBS Game-Stats / Talk-Agenda** | `http://127.0.0.1:4588/game-stats` | Dynamic Game Stats card (LoL HUD with Rank & LP bar, Just Chatting Agenda, CS2, Valorant, Souls…) |
| **OBS LoL Suite Overlays** | `.../lol-build` • `.../lol-map` • `.../lol-ability-bar` • `.../lol-bg` | Live 6-Item Build & Elo Bar, Anti-Ghosting Minimap Cover (`280×280`), Themed Ability Bar Frame (with live audio EQ on music packs) & `1920×1080` Animated Client Frame (`?layout=clean` for background only) |
| **OBS Just Chatting & TRON Overlays** | `.../jc-lowerthird` • `.../jc-qna` • `.../tron-talk` | Broadcast Lower-Third (`920×145`), Viewer Q&A Spotlight (`!ask`) & TRON Grid Tech Talk / GameDev HUD |
| **OBS Studio Streamer Sets** | `.../product-lowerthird` • `.../product-card` • `.../dj-stage` • `.../dj-nowplaying` • `.../podcast-desk` • `.../podcast-guest-bar` • `.../cooking-hud` • `.../cooking-card` | Dedicated broadcast overlays for **Product Presentations**, **Multi-Color Audio-Reactive DJ Streams**, **Multi-Guest Podcasts** & **Cooking / IRL Travel** |
| **OBS Valorant Esports Overlays** | `.../val-bar` • `.../val-map` | Live Valorant Rank/RR Bar & Anti-Snipe Minimap Cover |
| **OBS Giveaway / Schedule / Soundboard / Sponsors** | `.../giveaway` • `.../schedule` • `.../soundboard` • `.../sponsors` | Live Giveaway prize wheel (incl. themed card riffle), stream schedule, OBS audio player & Sponsor QR carousel *(all insertable with 1 click in Scene Editor without URLs!)* |
| **Tablet & iPad Companion** | `http://<LAN-IP>:4588/tablet` | Touch-optimized chat, quick-reply, clips, OBS & stream control dashboard (WLAN + Tailscale QR switcher) |

---

## 🎛️ Stream Deck Integration

In the **Elgato Stream Deck** app, add **System → Website**, paste one of the local URLs below (available as 1-click copy buttons inside **⚙️ Config → 📱 Tablet & Stream Deck**), and enable **"GET request in background"**:

| Action | Endpoint |
|---|---|
| Pin latest message to OBS | `http://127.0.0.1:4588/api/streamdeck/pin-last` |
| Unpin message from OBS | `http://127.0.0.1:4588/api/streamdeck/unpin` |
| Toggle Poll visibility | `http://127.0.0.1:4588/api/streamdeck/toggle-poll` |
| Create Twitch Clip / Marker / Combo | `.../clip` • `.../marker?description=Highlight` • `.../clip-and-marker?description=Highlight` |
| OBS Replay / Mic Mute / Record / Stream / Scene | `.../obs-replay` • `.../obs-mic` • `.../obs-record` • `.../obs-stream` • `.../obs-scene?name=Scene` |
| Clear chat feed & OBS | `http://127.0.0.1:4588/api/streamdeck/clear-chat` |
| Trigger OBS test alert | `http://127.0.0.1:4588/api/streamdeck/test-alert?type=sub` |
| Send quick chat message | `http://127.0.0.1:4588/api/streamdeck/send?text=GG!` |
| Toggle compact mode / sound / Always-on-Top | `.../toggle-compact` • `.../toggle-sound` • `.../toggle-always-on-top` |
| Reconnect all platforms | `http://127.0.0.1:4588/api/streamdeck/reconnect?platform=all` |
| Spotify: Next / Prev / Play-Pause / Announce | `.../spotify-next` • `.../spotify-prev` • `.../spotify-playpause` • `.../spotify-announce` |
| Voice Commands / Shoutout / Subathon / Emote Burst | `.../voice-listen` • `.../shoutout?user=Name` • `.../subathon?action=add&seconds=120` • `.../emote-burst` |
| Game Addons: Switch / Stat +1 / Toggle Overlay / LoL Map | `.../game-addon?id=lol` • `.../game-stat?key=deaths&delta=1` • `.../game-overlay?state=toggle` • `.../lol-map-cover` |

---

## 📚 Documentation

- **[Changelog (CHANGELOG.md)](./CHANGELOG.md)** — Full version history and release notes.
- **[English User Guide (GUIDE.md)](./GUIDE.md)** — Complete setup walkthrough (Twitch OAuth token, YouTube, TikTok, OBS, Clip & Replay Studio, Stream-Manager, Custom Commands, Stream Deck).
- **[Deutsche Anleitung (ANLEITUNG.md)](./ANLEITUNG.md)** — Ausführliche Schritt-für-Schritt-Anleitung auf Deutsch.
- **[Deutsches README (README.de.md)](./README.de.md)** — Projektübersicht auf Deutsch.
