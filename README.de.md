<div align="center">

# ⚡ OmniGrid Studio

**Plattformübergreifender Multistream-Chat-Aggregator für Twitch, YouTube Live & TikTok Live**  
*Für Windows & macOS — mit animierten 7TV/BTTV/FFZ-Emotes, OBS Custom Browser Dock, Event-Hervorhebung, Schnellmoderation & Elgato Stream Deck Integration.*

[![Plattform](https://img.shields.io/badge/Plattform-Windows%20%7C%20macOS-blue?style=flat-square)](#installation--schnellstart)
[![Datenschutz](https://img.shields.io/badge/Datenschutz-100%25%20Lokal%20%7C%20Zero%20Telemetry-10b981?style=flat-square)](./PRIVACY.md)
[![Electron](https://img.shields.io/badge/Electron-33.x-47848F?style=flat-square&logo=electron)](#standalone-apps-bauen)
[![OBS](https://img.shields.io/badge/OBS-Custom%20Dock%20%26%20Overlay-302E31?style=flat-square&logo=obsstudio)](#obs-integration)
[![Stream Deck](https://img.shields.io/badge/Elgato-Stream%20Deck%20API-000000?style=flat-square)](#stream-deck-integration)

🌐 **Sprache:** **Deutsch** | [English (README.md)](./README.md)  
📖 **Schritt-für-Schritt-Anleitungen:** [Deutsche Anleitung (ANLEITUNG.md)](./ANLEITUNG.md) | [English Guide (GUIDE.md)](./GUIDE.md) | [🔒 Datenschutz- & Zero-Telemetry-Nachweis (PRIVACY.md)](./PRIVACY.md)  
🎨 **Interaktive Web-Showcases:** [Startseite](https://lyyrrrriccs.github.io/OmniGrid-Studio/) | [🎬 Streamer-Sets (11 Suites)](https://lyyrrrriccs.github.io/OmniGrid-Studio/sets.html) | [🎨 Champion-Overlay-Packs (46 Packs + Live-Vorschau)](https://lyyrrrriccs.github.io/OmniGrid-Studio/packs.html)

</div>

---

## 💡 Warum OmniGrid Studio? (Abgrenzung & Gesamt-Suite)

Normalerweise müssen Multistreamer **4 bis 6 verschiedene Programme und kostenpflichtige Cloud-Dienste** kombinieren:
- **Restream / Streamlabs / StreamElements** für Chat & Alerts (Cloud-Zwang, Monatsabos, kein lokales 9:16-FFmpeg-Schnittstudio, keine WebHID-Zweittastatur-Steuerung, kein LAN-Tablet-Cockpit).
- **Streamer.bot / Mix It Up** für OBS-Automationen & Soundboards (nur Windows, komplexe Einrichtung, kein eigener Twitch+YouTube+TikTok-Chat mit 7TV/BTTV/FFZ-Emotes oder Videoschnitt).
- **Eklipse.gg / OpusClip / CapCut** für vertikale 9:16-Shorts (Cloud-Uploads, Wasserzeichen/Limits, komplett getrennt vom OBS Replay-Buffer & Live-Chat).
- **Pingcord / MEE6 / Buffer** für Go-Live-Posts & Sendepläne (separate Bots/Dienste, kein eingebauter 1080×1350-Grafik-Generator oder Multi-Plattform-Sync).

**OmniGrid Studio führt all das in einer 100 % lokalen Desktop-Suite zusammen (macOS & Windows, ohne Abo):**
- **Einheitliches Live-Cockpit (🇩🇪 DE / 🇬🇧 EN):** Twitch, YouTube Live & TikTok Live Chat + Moderation + 7TV/BTTV/FFZ-Emotes + **Live-Sprachumschaltung (`🇩🇪 DE` / `🇬🇧 EN`)** + **Chat-Hype-Detektor** (Keyword-Treffer & Chat-Spikes, automatischer Twitch-Clip inkl. Chat-Post, Marker & OBS-Replays).
- **Broadcast-, Overlay-Sets-, Champion-Packs-, Avatar- & Overlay-Zentrale:** OBS WebSocket v5 Steuerung + **40+ integrierte lokale OBS-Overlays** (inkl. **13 Chat- & Chat-Bubble-Designs**, **Reaktiver Mikrofon-Avatar (`/avatar`)**, **Stream-Labels & Event-List**, **Emote-Wall / Kappagen**, **Audio- & Alert-reaktiver Webcam-Rahmen**, **Subathon Auto-Timer**, **Hype-Train-Balken**, **Multistream Viewer-Counter**, **Social-Rotator**, **Shoutout Auto-Clip Overlay**, **Animierte Glas-Starting/BRB/Ending-Screens** & **Universelles Weihnachts-Overlay**) + **12 komplette Streamer- & Game-Sets** + **46 Overlay-Design-Packs** (45 LoL Champion-Packs + Universelles Weihnachts-Pack) + **60fps Szenen-Übergänge (`/scene-transition`)** + **Teleprompter & 16:9/9:16 Produktvideo-Studio** + **Erweiterbarer Auto-Scene-Switcher (Lobby ↔ Ingame)** + **Twitch EventSub WebSocket** (Echte Follows, Kanalpunkte & Hype Train) + **100 % lokale Stream-Deck-Mikrofon-Sprachbefehle** + **DMCA Musik-VOD-Schutz** + **Sponsor-QR-Overlays**.
- **Clips & Community-Wachstum:** Eingebautes **FFmpeg Clip- & 9:16-Shorts-Studio** mit **8 Pro-Tools** (Split-Cam, Waveform, Audio-Toolkit, Overlays, Speed, Montage, Thumbnails, Presets, Multi-Marker-Batch-Export + Direkt-Upload zu YouTube/TikTok) + **Discord Live-Announcer & Sendeplan-Studio** (live aktualisierte Discord-Embeds mit Stream-Ende-Zusammenfassung, X API v2, Instagram Graph API + PNG-Generator, Bluesky, Mastodon, Twitch Schedule, `.ics`-Kalender).

---

## ✨ Funktionen im Überblick

| Bereich | Highlights |
|---|---|
| **Lokales Multi-Plattform-Streaming Relay (`📡 Multi-Stream`)** | **OBS rendert & enkodiert nur 1×** lokal an `rtmp://127.0.0.1:1935/live/omnigrid` (inkl. 1-Klick **OBS Auto-Setup** per WebSocket v5 & automatischer Deaktivierung des Enhanced-Broadcasting-Konflikts) — OmniGrid Studio verteilt den Stream per **FFmpeg Tee-Muxer (`-c copy`, 0% zusätzliche GPU-/CPU-Enkodierlast)** gleichzeitig an **Twitch**, **YouTube Live** (inkl. vollautomatischem OAuth2 Auto-Broadcast), **TikTok Live** & **Kick / Custom RTMP** (mit `onfail=ignore` Ausfallschutz & Live-Bitrate/FPS-Anzeige). |
| **Multi-Plattform-Chat, EventSub & 13 Chat-Bubble-Designs** | Gleichzeitige Verbindung zu **Twitch** (IRC WebSocket + **100 % lokales EventSub WebSocket** für echte Follows, Kanalpunkte, Hype Train & Raids + Helix Clip/Marker/Mod), **YouTube Live** (Lesen ohne API-Key + optionales Google OAuth2 PKCE) und **TikTok Live** (Webcast). Inklusive **13 OBS Chat-Overlay-Designs** (6 eigene **Chat-Bubble**-Stile: Glassmorphism, Neon Cyber, Cozy Pastel, Comic/Pop, Minimal Clean & Winter Glow + Szenen-Override `?theme=`). |
| **Animierte Emotes** | **7TV** (Global & Kanal), **BTTV** und **FFZ** (Global & Kanal) sowie native **Twitch-**, **YouTube-** und **TikTok-Emotes** — animierte WebP/GIF-Wiedergabe, einzelne Anbieter-Toggles und kompakte Skalierung ohne Zeilenhöhen-Aufblähung. |
| **Cockpit, Stream-Manager & Hilfe** | Schlanke Live-Sidebar (Musik, Live-Poll, TTS, Twitch Clip & Marker, OBS WebSocket v5, **Stream-Manager** für gleichzeitiges Update von Twitch- & YouTube-Titel, Spiel/Kategorie & Tags) kombiniert mit einer getabbten **Zentralen Config (`⚙️ Config`)** und integriertem **Anleitungs-Fenster (`📖 Anleitung`)**. |
| **Clip- & Replay-Studio (`🎬 Clips` + 8 Pro-Tools)** | Eingebauter **FFmpeg**-Video-Workflow für **OBS Replay-Buffer** & Aufnahmen: visueller **Dual-Range- & Multi-Marker-Timeline-Scrubber**, verlustfreier **16:9-Zuschnitt**, vertikaler **9:16 Shorts/TikTok/Reels**-Export (Blur-Hintergrund, Center-Crop oder **Split-Cam Facecam-Layout**), **Audio-Waveform**, **Audio-Toolkit**, **Text-/Grafik-Overlays**, **Geschwindigkeit**, **Montage-Builder**, **Thumbnail-Generator**, **Export-Presets**, Umbenennen/Löschen, **direkter YouTube-Upload** (OAuth2) & **TikTok Quick-Upload**. |
| **Discord Live-Announcer, Social & Sendeplan-Studio (`📅 Schedule & Go-Live`)** | **Discord Live-Announcer** (postet 1× pro Stream bei OBS-Start **oder** Twitch-Live-Erkennung, **aktualisiert alle 5 Min.** Titel/Spiel/Zuschauer/Vorschaubild ohne erneuten Ping und stellt bei Stream-Ende automatisch auf *„Stream beendet“* inkl. Dauer & Zuschauer-Peak um), **X (Twitter) API v2**, **Instagram Graph API** + **1080×1350 PNG-Generator**, **Bluesky**, **Mastodon**, **Twitch Schedule Sync**, **OBS `/schedule`-Overlay**, **`.ics`-Kalender** & `!schedule`. |
| **Streamer-Sets & Game-Addons (`🎮 Overlay Sets`)** | Schreibgeschützte Vorlagen mit Auto-Switch & OBS-Overlay Ein/Aus-Schalter: **⚔️ League of Legends Komplett-Suite** (lokales **LCU**-Auslesen für Rank/LP/Riot-ID + Live `127.0.0.1:2999` Ingame-API, 5 Theme-Overlays `/game-stats`, `/lol-build`, `/lol-map`, `/lol-ability-bar`, `/lol-bg`, `!elo`/`!opgg`/`!build`/`!mh` & Auto-Pentakill-Hype-Clip), **💬 Just Chatting & Talk**, **💠 TRON Tech-Talk & GameDev**, **🛍️ Klassisch-Moderne Produkt-Präsentation**, **🎧 Audio-Reaktiver DJ-Stream**, **🎙️ Broadcast-Podcast & Multi-Guest Talkshow**, **🍳 Cooking & IRL/Travel**, **🔫 Valorant Esports** (`/val-bar`, `/val-map`), **🎯 CS2 GSI**, **💀 Soulsborne**, **⛏️ Minecraft** & **🏆 Universal**. |
| **45 Champion-Overlay-Packs & 60fps Szenen-Übergänge** | **45 eigenständige `.json` Champion-Overlay-Design-Packs** (strikt auf League-Sets begrenzt; inkl. **Pool Party Gangplank**, **Pandemonium Kindred** mit Wolf-UI-Elementen, **Coven Mel**, aktualisierter **K/DA Firestarter Ignition Akali** Hoverboard-Szene & animierter **Winterblessed Senna** Ultimate-Transition) + **Universelles Weihnachts-Pack (46 gesamt)** mit gelockten 60fps-Kanten-Effekten, thematischen **Ability-Bar-** & **Client-Rahmen**, musikgekoppelten Live-Equalizern, **gerenderten 60fps Szenen-Übergängen (`/scene-transition`)** mit Auto-Trigger bei OBS-Szenenwechsel & automatischem Ausblenden aller Overlays während der Transition, **synchronisiertem Pack-Selector im Szenen-Editor** sowie **Rate-Limit-freiem Auto-/Manuell-Pack-Updater**. |
| **Reaktiver Avatar Studio (`👻 Avatar`, `/avatar`)** | Sprachreaktive PNGTuber- & Hologramm-Avatare unter `http://127.0.0.1:4588/avatar` mit **6 hochwertigen Presets** (**Ghostface Dark-Comic**, **MCP Tron 1982 3D-Hologramm**, **K/DA Firestarter Ignition Akali**, **Chilling Adventures of Sabrina**, **Stranger Things Chief Jim Hopper**, **Perry Rhodan Sci-Fi-Commander**) sowie **4 eigenen PNG/GIF/WebP/SVG-Slots** (*Ruhig, Sprechen, Blinzeln, Shout*). Läuft dank **persistenter Hintergrund-Mikrofon-Engine** im Hauptfenster weiter, selbst wenn das Avatar-Studio-Fenster geschlossen wird — inkl. Noise Gate, Laut/Hype-Schwelle, Hüpf-Physik, Aura-Farbe, Leise-Abdunkeln & Spiegeln. |
| **Teleprompter & Produktvideo-Studio (`📜 Teleprompter`)** | Separates Always-on-Top Teleprompter-Fenster (`📌 Pin`) mit Skript-Slots, **`✍️ Bearbeiten` (`E`) Formatierungs-Toolbar**, Auto-Scroll (`Leertaste`, `R`, `↑`/`↓`, `+`/`-`), Deckkraft-Regler, horizontalem **`🪞 Spiegeln` (`M`)** für Glas-Teleprompter, **`🎯 Webcam`**-Positionierung, **`✨ Fokus` (`F`)** sowie integriertem **`🎬 Produktvideo`-Studio** (`🔴 3-2-1` synchron zum Scroll in **`🖥️ 16:9` oder `📱 9:16`**, Kamera-/Mikro-Auswahl, Live-Pegel, nicht mitaufgenommene Abdunklung & optionalem Auto-Stopp 2s nach Skript-Ende). |
| **Giveaway, Soundboard, Sponsoren & Hype-Detektor** | **Live-Giveaway (`🎁 Giveaway`)** per `!join`-Chat-Befehl, Sub/VIP-Multiplikator & animiertem OBS-Rad/Karten-Deck (`/giveaway`), **Soundboard (`🔊 Sounds`)** mit OBS-Routing (`/alerts` & `/soundboard`) + Stream Deck API, **Sponsor-QR- & Banner-Overlays (`/sponsors`)** sowie **Chat-Hype-Detektor (`🔥 Hype`)** mit Live-Hype-Meter, Keyword-Treffer-Auslösung, manuellem Auslöser, **automatischem Twitch-Clip + Chat-Link-Post**, Stream-Marker & OBS-Replay. |
| **OBS Szenen-Editor, Auto-Scene-Switcher, Transitions & Smart-Light** | Interaktiver **OBS Szenen- & Quellen-Editor (`🎛️ Szenen-Editor`, 1080p HD)** mit **1-Klick App-Overlays (40+) & allen 12 Komplett-Set-Buttons**, **nebeneinander platziertem Overlay-Set → Overlay-Design Filter** (LoL-Packs, DJ-Farbschemata, Cooking/IRL-Modi, Weihnachts-Pack), **Live Chat-Design-Auswahl**, **erweiterbarem Auto-Scene-Switcher (Lobby ↔ Ingame)** für LoL, CS2 GSI & Custom-Webhooks, **OBS-Transitions-Ansicht**, **Deckkraft pro Quelle**, **DMCA VOD-Schutz** und **100 % lokaler WLAN-Lichtsteuerung** (Elgato, Philips Hue, Nanoleaf & Govee). |
| **Zero-Config Musik-Player, Live-Audio-EQ & `!song` Bot** | Lokale Musik-Bridge ohne API-Key für **Spotify**, **Apple Music**, **Amazon Music** sowie Browser-Musikplayer (**YouTube Music**, **SoundCloud**, **Spotify Web**, **TIDAL**, **Deezer**) unter macOS & Windows — ignoriert dabei strikt Twitch-/Kick-Livestreams. Inklusive automatischem Album-Cover-Lookup, `!song` / `!music` Chat-Bot, transparentem **OBS Musik-Widget (`/spotify`)** und **Echtzeit-OBS-`InputVolumeMeters` Audio-Equalizern** in Overlays + Live-Audiometer im Studio-UI. |
| **Mehrsprachige JSON-UI (`🇩🇪 DE` / `🇬🇧 EN`), Auto-Updater & Backup** | Sofortige **Live-Sprachauswahl (`🇩🇪 DE` / `🇬🇧 EN`)** auf Basis erweiterbarer JSON-Dateien (`src/locales/*.json`), **Rate-Limit-freier GitHub Releases Auto-Updater** mit 1-Klick-Installation, **vollständiges JSON-Backup & Restore** (inkl. aller eigenen Assets & installierten Design-Packs) sowie **💬 Feedback**-Dialog für **GitHub Discussions** & Issues direkt aus der App. |
| **Custom Commands, Timer, Auto-Mod & TTS** | **Eigene Chat-Commands** (`!dc`, `!specs` usw. mit `{user}`/`{channel}`/`{uptime}`-Variablen & Cooldown), rotierender **Chat-Timer**, **Auto-Mod-Regeln** (Links blockieren, Caps-/Symbol-Spam, Wort-Blacklist mit Twitch-Timeout/Löschen) und **Text-to-Speech (TTS)** für Alerts & `!tts`. |
| **Event-Hervorhebung & Keyword-Alarme** | Eigene Farben, Stile (`Balken`, `Banner`, `Rahmen`) & Intensität für **Follows**, **Subs**, **Resubs**, **Gifted Subs**, **Bits/SuperChats/Gifts**, **Raids** und **Hervorgehobene Nachrichten** + eigene **Keyword-Alarme** mit Sound-Ping. |
| **Nutzer- & Nachrichten-Schnellmenü** | Linksklick oder Rechtsklick auf jede Nachricht: Nutzerübersicht (Avatar, Rollen, Twitch-Account-Alter), Text/Name kopieren, Antworten, Profil öffnen, Löschen, Timeout (`10s`, `1m`, `10m`, `1h`), 2-Stufen-Ban & Unban mit Berechtigungsprüfung. |
| **Stream Deck, Tablet Companion & Lokale Mikrofon-Befehle** | Eingebaute lokale REST-API (`http://127.0.0.1:4588/api/streamdeck/*`), **Tablet & iPad Companion** (`http://<LAN-IP>:4588/tablet` oder Tailscale VPN per QR-Code) sowie **100 % lokale Stream-Deck Push-to-Talk Mikrofon-Sprachbefehle** (`/api/streamdeck/voice-listen`, on-device macOS `SFSpeechRecognizer` / Windows `System.Speech`) mit **Smart Fuzzy-Username-Matching** (z. B. *„ban lyrrics“* → `Lyyrrrriccs`, optionaler 2-Stufen-Ban-Bestätigung, Timeout, Shoutout, Clip, Marker, OBS-Szenen & Custom-Commands). |
| **Peripherie & Globale Hotkeys** | Unterstützung für eine **separate Zweittastatur / ein Makro-Pad & eine Zweitmaus** per **WebHID** (Chat tippen/scrollen ohne aus dem Spiel zu tabben) + systemweite **Globale Hotkeys**. |
| **Chat-Suche, Export & Diagnose** | Live **Chat-Suche (`⌘/Ctrl+F`)** mit Plattform- & Autor-Filter, **Chat-Log-Export (`💾 Export`)** als `.txt` oder `.json`, 60fps `requestAnimationFrame` Batch-Rendering, DOM-/RAM-Limit, **Statistik- & Diagnose-Log**, Bot-Filter & Spam-Zusammenfassung (`×N`). |

---

## 🚀 Installation & Schnellstart

### Option 1: Fertige Desktop-App (ohne Terminal starten)
- **macOS:** Doppelklick auf `dist/OmniGridStudio.app` (oder in den Ordner `Programme` ziehen).
- **Windows:** Den Ordner `dist/OmniGridStudio-win32-x64` kopieren und direkt auf `OmniGridStudio.exe` doppelklicken.

### Option 2: Aus dem Quellcode starten
```bash
git clone <DEINE_REPO_URL>
cd omni-stream-chat
npm install
npm start       # Desktop-App starten
npm run demo    # Mit simuliertem Multistream-Demo-Chat starten
```

---

## 🛠️ Standalone-Apps bauen

```bash
npm run build:mac   # Erstellt dist/OmniGridStudio.app
npm run build:win   # Erstellt dist/OmniGridStudio-win32-x64/OmniGridStudio.exe
```

---

## 🎥 OBS- & Companion-Integration

| Ziel | URL | Zweck |
|---|---|---|
| **OBS Custom Browser Dock** | `http://127.0.0.1:4588/dock` | Interaktives, szenenunabhängiges Chat-Dock direkt in OBS (*Ansicht → Docks → Benutzerdefinierte Browser-Docks*) |
| **OBS Stream-Overlay (13 Chat- & Bubble-Designs)** | `http://127.0.0.1:4588` | Transparente Browser-Quelle mit **13 Designs (inkl. 6 Chat-Bubble-Stilen)**, live angepinnten Nachrichten & Szenen-Override `?theme=bubbles-glass` |
| **OBS Community- & Broadcast-Overlays** | `.../labels` • `.../emote-wall` • `.../webcam-frame` • `.../subathon` • `.../hype-train` • `.../viewers` • `.../socials` | Stream-Labels & Event-List (`?layout=list`), 7TV/BTTV/FFZ Emote-Wall / Kappagen, Audio-/Alert-reaktiver Webcam-Rahmen, Subathon Auto-Timer, EventSub Hype-Train-Balken, Multistream Viewer-Counter & Social-Rotator |
| **OBS Shoutout, Stream-Screens & Weihnachts-Overlay** | `.../shoutout` • `.../stream-screen` • `.../christmas-overlay` | `!so @user` & Raid Auto-Clip Shoutout, Starting Soon / BRB / Stream-Ende Screens (`?mode=starting\|brb\|ending`) & Universelles 60fps Schnee- & Lichterketten-Weihnachts-Overlay |
| **OBS Alert-Box Overlay** | `http://127.0.0.1:4588/alerts` | Transparente Alert-Queue (Follow, Sub, Resub, Sub-Gift, Bits/SuperChat, Raid) mit eigenen GIFs/Audio, Sound & Pack-Theming |
| **OBS Goal-Bar** | `http://127.0.0.1:4588/goals` | Transparenter Follower-/Sub-Zielbalken mit automatischem Hochzählen bei Live-Events |
| **OBS Multistream-Poll** | `http://127.0.0.1:4588/poll` | Plattformübergreifende Chat-Umfrage (`!vote 1..N`) mit Ein-/Ausblenden |
| **OBS Musik-Widget** | `http://127.0.0.1:4588/spotify` | Transparente Now-Playing-Karte (Spotify, Apple Music, Amazon Music, YouTube Music, SoundCloud, Spotify Web, TIDAL, Deezer) mit Album-Cover |
| **OBS Reaktiver Avatar** | `http://127.0.0.1:4588/avatar` | Transparenter `500×500` sprachreaktiver Avatar (Ghostface, MCP Tron, K/DA Akali, Sabrina, Hopper, Perry Rhodan & 4-Slot eigene PNGs/GIFs mit Hintergrund-Mikrofon) |
| **OBS Szenen-Übergang (Stinger)** | `http://127.0.0.1:4588/scene-transition` | Theme-gesteuerter 60fps Szenen-Übergang (löst automatisch bei OBS-Szenenwechsel aus, blendet Overlays währenddessen aus, unterstützt eigene Dateien) |
| **OBS Game-Stats / Talk-Agenda** | `http://127.0.0.1:4588/game-stats` | Dynamische Game-Stats-Karte (LoL HUD mit Rank- & LP-Box, Just-Chatting-Agenda, CS2, Valorant, Souls…) |
| **OBS LoL-Suite Overlays** | `.../lol-build` • `.../lol-map` • `.../lol-ability-bar` • `.../lol-bg` | Live 6-Item-Build & Elo-Bar, Anti-Ghosting Minimap-Cover (`280×280`), thematischer Ability-Bar-Rahmen (mit Live-Audio-EQ bei Musik-Packs) & `1920×1080` Animierter Client-Frame (`?layout=clean` ohne Rahmen) |
| **OBS Just Chatting & TRON Overlays** | `.../jc-lowerthird` • `.../jc-qna` • `.../tron-talk` | Broadcast-Bauchbinde (`920×145`), Viewer-Q&A-Spotlight (`!ask`) & TRON-Grid Tech-Talk / GameDev HUD |
| **OBS Studio Streamer-Sets** | `.../product-lowerthird` • `.../product-card` • `.../dj-stage` • `.../dj-nowplaying` • `.../podcast-desk` • `.../podcast-guest-bar` • `.../cooking-hud` • `.../cooking-card` | Eigene Broadcast-Overlays für **Produkt-Präsentationen**, **Multi-Color Audio-Reaktive DJ-Streams**, **Multi-Guest Podcasts** & **Cooking / IRL Travel** |
| **OBS Valorant Esports Overlays** | `.../val-bar` • `.../val-map` | Live Valorant Rank/RR-Bar & Anti-Snipe Minimap-Cover |
| **OBS Giveaway / Schedule / Soundboard / Sponsoren** | `.../giveaway` • `.../schedule` • `.../soundboard` • `.../sponsors` | Verlosungs-Rad (inkl. thematischem Karten-Deck), Stream-Sendeplan, OBS-Audio-Player & Sponsor-QR-Karussell *(alle im Szenen-Editor per 1-Klick ohne URL einfügbar!)* |
| **Tablet & iPad Companion** | `http://<LAN-IP>:4588/tablet` | Touch-optimiertes Chat-, Clip-, OBS- & Stream-Deck-Dashboard (WLAN + Tailscale QR-Umschalter) |

---

## 🎛️ Stream Deck Integration

In der **Elgato Stream Deck App** die Aktion **System → Website** auf eine Taste ziehen, eine URL einfügen (unter **⚙️ Config → 📱 Tablet & Stream Deck** per 1-Klick kopierbar) und **„Anfrage im Hintergrund senden“** aktivieren:

| Aktion | Endpunkt |
|---|---|
| Letzte Nachricht in OBS pinnen | `http://127.0.0.1:4588/api/streamdeck/pin-last` |
| Angepinnte Nachricht ausblenden | `http://127.0.0.1:4588/api/streamdeck/unpin` |
| Poll ein-/ausblenden | `http://127.0.0.1:4588/api/streamdeck/toggle-poll` |
| Twitch Clip / Marker / Kombi | `.../clip` • `.../marker?description=Highlight` • `.../clip-and-marker?description=Highlight` |
| OBS Replay / Mic Mute / Rec / Stream / Szene | `.../obs-replay` • `.../obs-mic` • `.../obs-record` • `.../obs-stream` • `.../obs-scene?name=Szene` |
| Chat-Verlauf leeren | `http://127.0.0.1:4588/api/streamdeck/clear-chat` |
| OBS Test-Alert auslösen | `http://127.0.0.1:4588/api/streamdeck/test-alert?type=sub` |
| Quick-Chat-Nachricht senden | `http://127.0.0.1:4588/api/streamdeck/send?text=GG!` |
| Kompakt / Sound / Always-on-Top | `.../toggle-compact` • `.../toggle-sound` • `.../toggle-always-on-top` |
| Alle Plattformen neu verbinden | `http://127.0.0.1:4588/api/streamdeck/reconnect?platform=all` |
| Spotify: Nächster / Vorheriger / Play-Pause / Posten | `.../spotify-next` • `.../spotify-prev` • `.../spotify-playpause` • `.../spotify-announce` |
| Sprachbefehl / Shoutout / Subathon / Emote-Burst | `.../voice-listen` • `.../shoutout?user=Name` • `.../subathon?action=add&seconds=120` • `.../emote-burst` |
| Game-Addons: Wechseln / Stat +1 / Overlay Ein-Aus / LoL-Map | `.../game-addon?id=lol` • `.../game-stat?key=deaths&delta=1` • `.../game-overlay?state=toggle` • `.../lol-map-cover` |

---

## 📚 Ausführliche Anleitungen

- **[Changelog (CHANGELOG.md)](./CHANGELOG.md)** — Versionshistorie und alle Neuerungen im Überblick.
- **[Deutsche Schritt-für-Schritt-Anleitung (ANLEITUNG.md)](./ANLEITUNG.md)** — Einrichtung von Twitch-Token, YouTube, TikTok, OBS-Docks, Clip- & Replay-Studio, Stream-Manager, Custom Commands & Stream Deck.
- **[English User Guide (GUIDE.md)](./GUIDE.md)** — Complete setup guide in English.
