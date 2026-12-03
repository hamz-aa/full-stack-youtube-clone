# Kinora design handoff

Source of truth for the frontend rebuild. Product: **Kinora**, a video sharing platform (rebrand of the old YouTube clone). Look: **cinematic dark**, with an optional light theme. The appendix contains the approved design screens as HTML/CSS (written in a custom "Design Component" syntax: `{{holes}}`, `sc-for`, `sc-if` are templating, not real HTML; read them for layout, spacing, colors and copy, and rebuild them as React components).

## 1. Brand
- Name: Kinora (wordmark lowercase "kinora", Space Grotesk 700, letter-spacing about -0.04em).
- Logo mark: rounded square (radius about 27% of size) filled with a diagonal gradient `#FFB347` to `#FF4D6D`; inside, a vertical rounded bar (x14 y12 w5 h24, viewBox 48) plus a rounded play triangle (points 25,13.5 / 37,24 / 25,34.5, stroke-linejoin round, stroke 3), both `#12070A`. Mono variants: on `#1C1C27` bar `#FFB347` and triangle `#FF4D6D`; on `#F3F3F7` both `#0B0B10`. Build SVG logo, favicon (SVG + PNG sizes), apple-touch icon and a social/OG image from this.
- Tagline: "Stories, projected."

## 2. Tokens (CSS variables, dark default)
| Token | Dark | Light |
|---|---|---|
| --bg | #0B0B10 | #F7F7FA |
| --surface | #14141C | #FFFFFF |
| --raised | #1C1C27 | #EEEEF4 |
| --text | #F3F3F7 | #14141C |
| --muted | #A0A0B4 | #5B5B70 |
| --border | rgba(255,255,255,.08) | rgba(11,11,16,.10) |
| --accent | #FFB347 (text on it: #1A0D04) | same |
| --accent-2 | #FF4D6D | same |
| --focus | #FFB347 | #B25E00 |
- Type: Space Grotesk (500/700) for headlines and wordmark; Inter (400/500/600) for UI. Self-host or use Google Fonts with `display=swap`. Scale used: 12, 13, 14, 15, 18, 20, 24, 28, 40 px.
- Radius: chips and buttons 999px, cards and thumbnails 16px, hero and player 22-28px, panels 18px.
- Spacing grid: 4px base; page padding 32px desktop, 16px mobile; grid gap 28px/22px.
- Thumbnails: 16/9, radius 16, duration badge bottom-right (rgba(0,0,0,.78), 12px, 600).
- Shadows only on hover lift: `0 16px 32px rgba(0,0,0,.55)`.

## 3. Screens and components
- **App shell**: top bar (logo, centered pill search max 640px, Upload button in accent, notifications icon button, avatar), left nav (Home, Trending, Subscriptions, Library, History; divider; "Following" list with channel avatars), main content.
- **Home**: category chips (All is selected by default; selected chip is inverted text/bg; map chips to video tags and filter the feed), featured hero (most-viewed or newest trending video: big gradient/thumbnail area with play button, "Featured" pill, title, meta, "Watch now" and "Save for later"), "Recommended for you" grid (`repeat(auto-fill, minmax(280px, 1fr))`) of video cards (thumbnail, channel avatar initial circle, 2-line title, channel, views and relative time).
- **Watch**: player 16/9 radius 22 with custom controls (progress bar in accent, time, quality label, fullscreen), title (Space Grotesk 28), channel row (avatar, name, subscriber count, Subscribe toggle: filled light when not subscribed, outlined when subscribed), pills (Like with count toggles to accent fill, Share, Save), description panel, comments (count heading, add-comment input + Comment button, list with avatar, name, time, text, likes, Reply), right column "Up next" (168px thumb, title, channel, meta).
- **Mobile home**: top bar (logo, search icon, avatar), horizontally scrolling chips, one-column feed, fixed bottom tab bar (Home, Trending, Upload as accent pill, Subs, Library; active item has a raised pill with accent icon).
- Sign in / Sign up / Upload were NOT designed: restyle them with the same tokens (centered card on desktop, full-screen sheet on mobile; real labels, inline validation messages from the API).
- Placeholder content in the screens (titles, channels, view counts, comments) is sample copy; use real API data. Gradient thumbnails are placeholders for uploaded thumbnails.

## 4. Responsive rules (mobile-first)
- < 768px: no left nav; bottom tab bar; search collapses to an icon that opens a full-width search; single-column feed with 16px padding; watch page: player edge-to-edge, stacked order = player, title, channel row (actions scroll horizontally if needed), description, comments, up next below; hero stacks (media first).
- 768-1099px: icon-only nav rail (72px) with labels as tooltips; 2-column grid; watch page up-next goes below the comments.
- >= 1100px: full 240px sidebar; 3+ column grid; watch page two columns (main fluid, up-next 340-440px).
- No horizontal page scroll at any width from 320px up. Touch targets at least 44px. Test at 320, 390, 768, 1024, 1440.

## 5. Motion and feel
- Subtle only: card thumbnail lifts 3px with shadow on hover, buttons brighten and rise 1px, chips cross-fade, route transitions are a short fade (150-200ms). Skeleton shimmer for loading feeds, player and comments. Optimistic UI for like, subscribe and comment.
- Respect `prefers-reduced-motion` (disable transforms and shimmer).

## 6. Quality bar
- Accessibility: real buttons and links, labels on inputs, aria-pressed on toggles, aria-labels on icon buttons, visible focus ring (`--focus`), text contrast at least 4.5:1, semantic landmarks (header, nav, main, aside).
- Performance: route-level code splitting, images lazy-loaded with fixed aspect ratio (no layout shift), paginated or infinite-scroll feeds using the server's pagination, debounced search, memoized lists, remove unused heavy libraries (MUI) in favor of inline SVG icons. Target Lighthouse mobile at least 90 for Performance, 95 for Accessibility and Best Practices.
- Keep the existing API contract (Bearer access token, refresh cookie).

## Appendix: approved screens

### Main.dc.html
```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Kinora brand board</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Space+Grotesk:wght@500;700&display=swap" rel="stylesheet">
<style>
body{margin:0;background:#0B0B10}
</style>
</helmet>
<div style="width:1280px;height:720px;box-sizing:border-box;padding:64px;background:#0B0B10;color:#F3F3F7;font-family:Inter,system-ui,sans-serif;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:64px;position:relative;overflow:hidden">
<div style="position:absolute;left:-120px;top:-160px;width:640px;height:640px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,120,80,0.22),rgba(255,120,80,0))"></div>
<div style="position:relative;display:flex;flex-direction:column;justify-content:space-between">
<div style="display:flex;flex-direction:column;gap:28px">
<svg width="144" height="144" viewBox="0 0 48 48" role="img" aria-label="Kinora logo mark"><defs><linearGradient id="gm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFB347"/><stop offset="1" stop-color="#FF4D6D"/></linearGradient></defs><rect width="48" height="48" rx="13" fill="url(#gm)"/><rect x="14" y="12" width="5" height="24" rx="2.5" fill="#12070A"/><path d="M25 13.5 L37 24 L25 34.5 Z" fill="#12070A" stroke="#12070A" stroke-width="3" stroke-linejoin="round"/></svg>
<div style="font-family:'Space Grotesk',Inter,sans-serif;font-weight:700;font-size:120px;line-height:0.9;letter-spacing:-5px">kinora</div>
<div style="font-size:22px;line-height:1.4;color:#A0A0B4;max-width:440px">Stories, projected. A home for video that deserves the dark room and the big screen.</div>
</div>
<div style="display:flex;align-items:flex-end;gap:24px">
<svg width="96" height="96" viewBox="0 0 48 48" role="img" aria-label="App icon, large"><defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFB347"/><stop offset="1" stop-color="#FF4D6D"/></linearGradient></defs><rect width="48" height="48" rx="13" fill="url(#g1)"/><rect x="14" y="12" width="5" height="24" rx="2.5" fill="#12070A"/><path d="M25 13.5 L37 24 L25 34.5 Z" fill="#12070A" stroke="#12070A" stroke-width="3" stroke-linejoin="round"/></svg>
<svg width="64" height="64" viewBox="0 0 48 48" role="img" aria-label="App icon, medium"><rect width="48" height="48" rx="13" fill="#1C1C27"/><rect x="14" y="12" width="5" height="24" rx="2.5" fill="#FFB347"/><path d="M25 13.5 L37 24 L25 34.5 Z" fill="#FF4D6D" stroke="#FF4D6D" stroke-width="3" stroke-linejoin="round"/></svg>
<svg width="40" height="40" viewBox="0 0 48 48" role="img" aria-label="App icon, small, light"><rect width="48" height="48" rx="13" fill="#F3F3F7"/><rect x="14" y="12" width="5" height="24" rx="2.5" fill="#0B0B10"/><path d="M25 13.5 L37 24 L25 34.5 Z" fill="#0B0B10" stroke="#0B0B10" stroke-width="3" stroke-linejoin="round"/></svg>
<div style="font-size:13px;color:#A0A0B4;line-height:1.4;padding-bottom:4px">Mark: a film-strip stem<br>and a play triangle, forming a K</div>
</div>
</div>
<div style="position:relative;display:flex;flex-direction:column;gap:36px">
<div style="display:flex;flex-direction:column;gap:14px">
<div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#A0A0B4;font-weight:600">Color</div>
<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px">
<sc-for list="{{swatches}}" as="s" hint-placeholder-count="7">
<div style="display:flex;flex-direction:column;gap:8px">
<div style="height:72px;border-radius:14px;border:1px solid rgba(255,255,255,0.1);background:{{s.hex}}"></div>
<div style="font-size:13px;font-weight:600">{{s.name}}</div>
<div style="font-size:12px;color:#A0A0B4;margin-top:-6px">{{s.hex}}</div>
</div>
</sc-for>
</div>
</div>
<div style="display:flex;flex-direction:column;gap:14px">
<div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#A0A0B4;font-weight:600">Type</div>
<div style="background:#14141C;border:1px solid rgba(255,255,255,0.08);border-radius:18px;padding:24px;display:flex;flex-direction:column;gap:6px">
<div style="font-family:'Space Grotesk',Inter,sans-serif;font-weight:700;font-size:44px;line-height:1.05;letter-spacing:-1px">Watch it properly.</div>
<div style="font-size:13px;color:#A0A0B4">Space Grotesk 700 for headlines and the wordmark</div>
</div>
<div style="background:#14141C;border:1px solid rgba(255,255,255,0.08);border-radius:18px;padding:24px;display:flex;flex-direction:column;gap:6px">
<div style="font-size:18px;line-height:1.5">Upload once, share anywhere, and keep every frame sharp on any screen.</div>
<div style="font-size:13px;color:#A0A0B4">Inter 400, 500 and 600 for interface and body text</div>
</div>
</div>
</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":1280,"height":720}}'>
class Component extends DCLogic {
  renderVals() {
    return {
      swatches: [
        { name: 'Ground', hex: '#0B0B10' },
        { name: 'Surface', hex: '#14141C' },
        { name: 'Raised', hex: '#1C1C27' },
        { name: 'Text', hex: '#F3F3F7' },
        { name: 'Muted', hex: '#A0A0B4' },
        { name: 'Amber', hex: '#FFB347' },
        { name: 'Rose', hex: '#FF4D6D' }
      ]
    };
  }
}
</script>
</body>
</html>
```

### Home.dc.html
```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Kinora home feed</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Space+Grotesk:wght@500;700&display=swap" rel="stylesheet">
<style>
body{margin:0;background:#0B0B10}
a{color:inherit}
.card .thumb{transition:transform .25s ease,box-shadow .25s ease}
.card:hover .thumb{transform:translateY(-3px);box-shadow:0 16px 32px rgba(0,0,0,.55)}
.card:focus-visible,.nav:focus-visible,.btn:focus-visible,.chip:focus-visible{outline:2px solid #FFB347;outline-offset:3px;border-radius:12px}
.nav:hover{background:#14141C}
.chip{transition:background .2s ease}
.btn{transition:transform .15s ease,filter .15s ease}
.btn:hover{filter:brightness(1.08);transform:translateY(-1px)}
@media (prefers-reduced-motion:reduce){.card .thumb,.btn,.chip{transition:none}}
</style>
</helmet>
<div style="box-sizing:border-box;min-height:1560px;background:#0B0B10;color:#F3F3F7;font-family:Inter,system-ui,sans-serif">
<header style="display:flex;flex-wrap:wrap;align-items:center;gap:16px 24px;padding:14px 28px;border-bottom:1px solid rgba(255,255,255,0.08)">
<a href="Home.dc.html" style="display:flex;align-items:center;gap:10px;text-decoration:none;flex:0 0 auto" aria-label="Kinora home">
<svg width="38" height="38" viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="hl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFB347"/><stop offset="1" stop-color="#FF4D6D"/></linearGradient></defs><rect width="48" height="48" rx="13" fill="url(#hl)"/><rect x="14" y="12" width="5" height="24" rx="2.5" fill="#12070A"/><path d="M25 13.5 L37 24 L25 34.5 Z" fill="#12070A" stroke="#12070A" stroke-width="3" stroke-linejoin="round"/></svg>
<span style="font-family:'Space Grotesk',Inter,sans-serif;font-weight:700;font-size:28px;letter-spacing:-1px">kinora</span>
</a>
<form style="flex:1 1 320px;max-width:640px;margin:0 auto;display:flex;align-items:center;gap:10px;height:46px;box-sizing:border-box;padding:0 18px;border-radius:999px;background:#14141C;border:1px solid rgba(255,255,255,0.1)" onsubmit="return false">
<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#A0A0B4" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
<input aria-label="Search videos, creators and topics" placeholder="Search videos, creators, topics" style="flex:1;min-width:0;background:transparent;border:0;outline:0;color:#F3F3F7;font:inherit;font-size:15px">
</form>
<div style="display:flex;align-items:center;gap:12px;flex:0 0 auto">
<a class="btn" href="Home.dc.html" style="display:flex;align-items:center;gap:8px;height:44px;box-sizing:border-box;padding:0 20px;border-radius:999px;background:#FFB347;color:#1A0D04;font-weight:600;font-size:15px;text-decoration:none"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1A0D04" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Upload</a>
<button aria-label="Notifications" style="width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,0.1);background:#14141C;display:grid;place-items:center;cursor:pointer"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#F3F3F7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20a2 2 0 0 0 4 0"/></svg></button>
<div role="img" aria-label="Your profile" style="width:44px;height:44px;border-radius:50%;background:linear-gradient(135deg,#FFB347,#FF4D6D);color:#1A0D04;font-weight:700;display:grid;place-items:center">A</div>
</div>
</header>
<div style="display:flex;flex-wrap:wrap;align-items:flex-start">
<nav aria-label="Primary" style="flex:0 0 240px;box-sizing:border-box;padding:20px 16px;display:flex;flex-direction:column;gap:4px">
<sc-for list="{{navItems}}" as="n" hint-placeholder-count="5">
<a class="nav" href="Home.dc.html" style="display:flex;align-items:center;gap:14px;height:46px;box-sizing:border-box;padding:0 14px;border-radius:12px;text-decoration:none;font-size:15px;font-weight:500;background:{{n.bg}};color:{{n.fg}}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="{{n.ic}}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{{n.d}}"/></svg>{{n.label}}</a>
</sc-for>
<div style="height:1px;background:rgba(255,255,255,0.08);margin:14px 0"></div>
<div style="font-size:12px;letter-spacing:1.6px;text-transform:uppercase;color:#A0A0B4;font-weight:600;padding:0 14px 8px">Following</div>
<sc-for list="{{channels}}" as="c" hint-placeholder-count="4">
<a class="nav" href="Home.dc.html" style="display:flex;align-items:center;gap:12px;height:44px;box-sizing:border-box;padding:0 14px;border-radius:12px;text-decoration:none;font-size:14px;color:#F3F3F7"><span style="width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font-size:13px;font-weight:700;color:#0B0B10;background:{{c.color}}">{{c.initial}}</span>{{c.name}}</a>
</sc-for>
</nav>
<main style="flex:999 1 560px;min-width:0;box-sizing:border-box;padding:20px 32px 48px 16px;display:flex;flex-direction:column;gap:28px">
<div style="display:flex;flex-wrap:wrap;gap:10px" role="group" aria-label="Categories">
<sc-for list="{{chips}}" as="ch" hint-placeholder-count="7">
<button class="chip" onClick="{{ch.pick}}" aria-pressed="{{ch.pressed}}" style="height:40px;padding:0 18px;border-radius:999px;border:1px solid rgba(255,255,255,0.1);font:inherit;font-size:14px;font-weight:500;cursor:pointer;background:{{ch.bg}};color:{{ch.fg}}">{{ch.label}}</button>
</sc-for>
</div>
<section aria-label="Featured" style="display:flex;flex-wrap:wrap;border-radius:28px;overflow:hidden;background:#14141C;border:1px solid rgba(255,255,255,0.08)">
<a href="Watch.dc.html" aria-label="Play featured video" style="flex:1 1 480px;min-height:340px;position:relative;display:grid;place-items:center;text-decoration:none;background:radial-gradient(60% 80% at 30% 20%,rgba(255,179,71,0.38),rgba(255,179,71,0)),radial-gradient(50% 70% at 80% 90%,rgba(255,77,109,0.3),rgba(255,77,109,0)),linear-gradient(135deg,#2A1B4D,#0B0B10)">
<span style="width:84px;height:84px;border-radius:50%;background:rgba(255,255,255,0.14);border:1px solid rgba(255,255,255,0.3);display:grid;place-items:center"><svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l12 7-12 7z" fill="#F3F3F7"/></svg></span>
<span style="position:absolute;right:16px;bottom:16px;padding:3px 8px;border-radius:8px;background:rgba(0,0,0,0.75);font-size:13px;font-weight:600">24:18</span>
</a>
<div style="flex:1 1 320px;box-sizing:border-box;padding:36px;display:flex;flex-direction:column;justify-content:center;gap:16px">
<div style="align-self:flex-start;padding:4px 12px;border-radius:999px;background:rgba(255,179,71,0.14);color:#FFB347;font-size:12px;font-weight:600;letter-spacing:1px;text-transform:uppercase">Featured</div>
<h1 style="margin:0;font-family:'Space Grotesk',Inter,sans-serif;font-weight:700;font-size:40px;line-height:1.08;letter-spacing:-1px">Shooting a short film in one night</h1>
<div style="font-size:15px;line-height:1.6;color:#A0A0B4">Four friends, one borrowed camera and a city that never fully sleeps. Watch how the whole thing came together, from the first frame to the final grade.</div>
<div style="font-size:14px;color:#A0A0B4">Grain &amp; Gold · 640K views · 3 days ago</div>
<div style="display:flex;gap:12px;margin-top:6px">
<a class="btn" href="Watch.dc.html" style="display:flex;align-items:center;height:48px;box-sizing:border-box;padding:0 26px;border-radius:999px;background:#FFB347;color:#1A0D04;font-weight:600;font-size:15px;text-decoration:none">Watch now</a>
<a class="btn" href="Home.dc.html" style="display:flex;align-items:center;height:48px;box-sizing:border-box;padding:0 22px;border-radius:999px;border:1px solid rgba(255,255,255,0.18);color:#F3F3F7;font-weight:600;font-size:15px;text-decoration:none">Save for later</a>
</div>
</div>
</section>
<section aria-label="Recommended videos" style="display:flex;flex-direction:column;gap:18px">
<h2 style="margin:0;font-family:'Space Grotesk',Inter,sans-serif;font-weight:700;font-size:24px;letter-spacing:-0.5px">Recommended for you</h2>
<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:28px 22px">
<sc-for list="{{videos}}" as="v" hint-placeholder-count="9">
<a class="card" href="Watch.dc.html" style="display:flex;flex-direction:column;gap:12px;text-decoration:none;color:inherit">
<div class="thumb" style="aspect-ratio:16/9;border-radius:16px;position:relative;background:{{v.bg}}"><span style="position:absolute;right:10px;bottom:10px;padding:2px 7px;border-radius:7px;background:rgba(0,0,0,0.78);font-size:12px;font-weight:600">{{v.len}}</span></div>
<div style="display:flex;gap:12px">
<span style="flex:0 0 36px;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;font-size:15px;font-weight:700;color:#0B0B10;background:{{v.color}}">{{v.initial}}</span>
<div style="display:flex;flex-direction:column;gap:4px;min-width:0">
<div style="font-size:15px;font-weight:600;line-height:1.35">{{v.title}}</div>
<div style="font-size:13px;color:#A0A0B4">{{v.channel}}</div>
<div style="font-size:13px;color:#A0A0B4">{{v.meta}}</div>
</div>
</div>
</a>
</sc-for>
</div>
</section>
</main>
</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":1440,"height":1560}}'>
class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.state = { chip: 'All' };
  }
  renderVals() {
    const nav = [
      { label: 'Home', d: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z', on: true },
      { label: 'Trending', d: 'M3 17l6-6 4 4 8-8M15 7h6v6' },
      { label: 'Subscriptions', d: 'M3 7h18v13H3zM7 3h10M10 11l5 3-5 3z' },
      { label: 'Library', d: 'M5 3h14v18l-7-4-7 4z' },
      { label: 'History', d: 'M12 7v5l3 2M21 12a9 9 0 1 1-3-6.7M21 4v5h-5' }
    ];
    const chips = ['All', 'Music', 'Design', 'Coding', 'Film', 'Food', 'Learning'];
    return {
      navItems: nav.map((n) => ({
        label: n.label,
        d: n.d,
        bg: n.on ? '#1C1C27' : 'transparent',
        fg: n.on ? '#F3F3F7' : '#C9C9D8',
        ic: n.on ? '#FFB347' : '#A0A0B4'
      })),
      channels: [
        { name: 'Devlane', initial: 'D', color: '#6EE7F9' },
        { name: 'Grain & Gold', initial: 'G', color: '#FFD166' },
        { name: 'Quietly', initial: 'Q', color: '#B06CFF' },
        { name: 'Roadframe', initial: 'R', color: '#FF8A5B' }
      ],
      chips: chips.map((label) => {
        const on = this.state.chip === label;
        return {
          label,
          pressed: on ? 'true' : 'false',
          bg: on ? '#F3F3F7' : '#1C1C27',
          fg: on ? '#0B0B10' : '#F3F3F7',
          pick: () => this.setState({ chip: label })
        };
      }),
      videos: [
        { title: 'Building a realtime chat app in 20 minutes', channel: 'Devlane', meta: '184K views · 2 days ago', len: '20:14', initial: 'D', color: '#6EE7F9', bg: 'linear-gradient(135deg,#36D1DC,#1B2A6B 60%,#0F1226)' },
        { title: 'Night drive through Lahore, unedited', channel: 'Roadframe', meta: '912K views · 5 days ago', len: '8:41', initial: 'R', color: '#FF8A5B', bg: 'linear-gradient(135deg,#FF8A5B,#8E2C5E 55%,#1A1030)' },
        { title: 'Color grading a short film from scratch', channel: 'Grain & Gold', meta: '421K views · 1 week ago', len: '32:07', initial: 'G', color: '#FFD166', bg: 'linear-gradient(135deg,#F7C873,#B5532A 50%,#1E1210)' },
        { title: 'Ambient focus: rain on a tin roof', channel: 'Quietly', meta: '2.3M views · 3 weeks ago', len: '1:02:00', initial: 'Q', color: '#B06CFF', bg: 'linear-gradient(135deg,#5B7C99,#23303F 60%,#0E1319)' },
        { title: 'Why every portfolio looks the same', channel: 'Pixelwise', meta: '76K views · 12 hours ago', len: '14:55', initial: 'P', color: '#4ADE80', bg: 'linear-gradient(135deg,#B06CFF,#4A2A8C 55%,#140D2B)' },
        { title: 'Street food stories: Karachi after midnight', channel: 'Plate & Path', meta: '530K views · 4 days ago', len: '18:20', initial: 'P', color: '#FF5E7E', bg: 'linear-gradient(135deg,#FF5E7E,#8A2A3C 55%,#1F0E14)' },
        { title: 'Mastering MongoDB indexes', channel: 'Devlane', meta: '98K views · 6 days ago', len: '27:39', initial: 'D', color: '#6EE7F9', bg: 'linear-gradient(135deg,#4ADE80,#14574A 55%,#08201C)' },
        { title: 'Handheld cinematography on a budget', channel: 'Grain & Gold', meta: '267K views · 2 weeks ago', len: '12:48', initial: 'G', color: '#FFD166', bg: 'linear-gradient(135deg,#FFD166,#7A4B1E 55%,#1D140B)' },
        { title: 'Lo-fi beats to ship code to', channel: 'Quietly', meta: '1.1M views · 1 month ago', len: '45:00', initial: 'Q', color: '#B06CFF', bg: 'linear-gradient(135deg,#6EE7F9,#6B3FA0 55%,#150F2E)' }
      ]
    };
  }
}
</script>
</body>
</html>
```

### Watch.dc.html
```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Kinora watch page</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Space+Grotesk:wght@500;700&display=swap" rel="stylesheet">
<style>
body{margin:0;background:#0B0B10}
a{color:inherit}
.up .thumb{transition:transform .25s ease}
.up:hover .thumb{transform:scale(1.03)}
.up:focus-visible,.btn:focus-visible,.pill:focus-visible{outline:2px solid #FFB347;outline-offset:3px;border-radius:12px}
.btn,.pill{transition:transform .15s ease,filter .15s ease,background .2s ease}
.btn:hover,.pill:hover{filter:brightness(1.12)}
@media (prefers-reduced-motion:reduce){.up .thumb,.btn,.pill{transition:none}}
</style>
</helmet>
<div style="box-sizing:border-box;min-height:1480px;background:#0B0B10;color:#F3F3F7;font-family:Inter,system-ui,sans-serif">
<header style="display:flex;flex-wrap:wrap;align-items:center;gap:16px 24px;padding:14px 28px;border-bottom:1px solid rgba(255,255,255,0.08)">
<a href="Home.dc.html" style="display:flex;align-items:center;gap:10px;text-decoration:none;flex:0 0 auto" aria-label="Kinora home">
<svg width="38" height="38" viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="wl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFB347"/><stop offset="1" stop-color="#FF4D6D"/></linearGradient></defs><rect width="48" height="48" rx="13" fill="url(#wl)"/><rect x="14" y="12" width="5" height="24" rx="2.5" fill="#12070A"/><path d="M25 13.5 L37 24 L25 34.5 Z" fill="#12070A" stroke="#12070A" stroke-width="3" stroke-linejoin="round"/></svg>
<span style="font-family:'Space Grotesk',Inter,sans-serif;font-weight:700;font-size:28px;letter-spacing:-1px">kinora</span>
</a>
<form style="flex:1 1 320px;max-width:640px;margin:0 auto;display:flex;align-items:center;gap:10px;height:46px;box-sizing:border-box;padding:0 18px;border-radius:999px;background:#14141C;border:1px solid rgba(255,255,255,0.1)" onsubmit="return false">
<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#A0A0B4" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
<input aria-label="Search videos, creators and topics" placeholder="Search videos, creators, topics" style="flex:1;min-width:0;background:transparent;border:0;outline:0;color:#F3F3F7;font:inherit;font-size:15px">
</form>
<div style="display:flex;align-items:center;gap:12px;flex:0 0 auto">
<a class="btn" href="Home.dc.html" style="display:flex;align-items:center;gap:8px;height:44px;box-sizing:border-box;padding:0 20px;border-radius:999px;background:#FFB347;color:#1A0D04;font-weight:600;font-size:15px;text-decoration:none"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1A0D04" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Upload</a>
<div role="img" aria-label="Your profile" style="width:44px;height:44px;border-radius:50%;background:linear-gradient(135deg,#FFB347,#FF4D6D);color:#1A0D04;font-weight:700;display:grid;place-items:center">A</div>
</div>
</header>
<div style="display:flex;flex-wrap:wrap;gap:32px;box-sizing:border-box;padding:24px 32px 56px;align-items:flex-start">
<main style="flex:999 1 640px;min-width:0;display:flex;flex-direction:column;gap:20px">
<div style="aspect-ratio:16/9;border-radius:22px;overflow:hidden;position:relative;display:grid;place-items:center;background:radial-gradient(55% 70% at 25% 15%,rgba(255,138,91,0.45),rgba(255,138,91,0)),linear-gradient(135deg,#8E2C5E,#1A1030 60%,#0B0B10)">
<button aria-label="Play video" class="btn" style="width:92px;height:92px;border-radius:50%;background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.32);display:grid;place-items:center;cursor:pointer"><svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l12 7-12 7z" fill="#F3F3F7"/></svg></button>
<div style="position:absolute;left:0;right:0;bottom:0;padding:44px 22px 18px;background:linear-gradient(to top,rgba(0,0,0,0.72),rgba(0,0,0,0));display:flex;flex-direction:column;gap:12px">
<div style="height:5px;border-radius:3px;background:rgba(255,255,255,0.25);position:relative"><div style="width:38%;height:100%;border-radius:3px;background:#FFB347"></div><div style="position:absolute;left:38%;top:50%;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:#FFB347"></div></div>
<div style="display:flex;align-items:center;gap:18px;font-size:13px;font-weight:500">
<span>3:12 / 8:41</span>
<span style="flex:1"></span>
<span>1080p</span>
<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#F3F3F7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Fullscreen"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>
</div>
</div>
</div>
<h1 style="margin:0;font-family:'Space Grotesk',Inter,sans-serif;font-weight:700;font-size:28px;line-height:1.2;letter-spacing:-0.5px">Night drive through Lahore, unedited</h1>
<div style="display:flex;flex-wrap:wrap;align-items:center;gap:14px 16px">
<div style="display:flex;align-items:center;gap:12px;margin-right:8px">
<span style="width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font-size:18px;font-weight:700;color:#0B0B10;background:#FF8A5B">R</span>
<div style="display:flex;flex-direction:column;gap:2px"><div style="font-weight:600;font-size:16px">Roadframe</div><div style="font-size:13px;color:#A0A0B4">412K subscribers</div></div>
</div>
<button class="btn" onClick="{{toggleSub}}" aria-pressed="{{subPressed}}" style="height:44px;padding:0 24px;border-radius:999px;font:inherit;font-size:15px;font-weight:600;cursor:pointer;background:{{subBg}};color:{{subFg}};border:1px solid {{subBorder}}">{{subLabel}}</button>
<div style="flex:1"></div>
<div style="display:flex;flex-wrap:wrap;gap:10px">
<button class="pill" onClick="{{toggleLike}}" aria-pressed="{{likePressed}}" style="display:flex;align-items:center;gap:8px;height:44px;padding:0 18px;border-radius:999px;border:1px solid rgba(255,255,255,0.12);font:inherit;font-size:14px;font-weight:600;cursor:pointer;background:{{likeBg}};color:{{likeFg}}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="{{likeFg}}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 11v9H3v-9zM7 11l4-8a2 2 0 0 1 2 2v4h6a2 2 0 0 1 2 2l-1 7a2 2 0 0 1-2 2H7"/></svg>{{likeCount}}</button>
<button class="pill" style="display:flex;align-items:center;gap:8px;height:44px;padding:0 18px;border-radius:999px;border:1px solid rgba(255,255,255,0.12);font:inherit;font-size:14px;font-weight:600;cursor:pointer;background:#1C1C27;color:#F3F3F7"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#F3F3F7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.6l6.8-4M8.6 13.4l6.8 4"/></svg>Share</button>
<button class="pill" style="display:flex;align-items:center;gap:8px;height:44px;padding:0 18px;border-radius:999px;border:1px solid rgba(255,255,255,0.12);font:inherit;font-size:14px;font-weight:600;cursor:pointer;background:#1C1C27;color:#F3F3F7"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#F3F3F7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h14v18l-7-4-7 4z"/></svg>Save</button>
</div>
</div>
<div style="background:#14141C;border:1px solid rgba(255,255,255,0.08);border-radius:18px;padding:18px 20px;display:flex;flex-direction:column;gap:8px">
<div style="font-size:14px;font-weight:600">912K views · 5 days ago · #nightdrive #lahore</div>
<div style="font-size:15px;line-height:1.6;color:#C9C9D8">One camera mounted on the dashboard, no cuts and no color correction. Just the city after midnight, from the canal road to the old walled quarter.</div>
</div>
<section aria-label="Comments" style="display:flex;flex-direction:column;gap:20px;margin-top:6px">
<h2 style="margin:0;font-size:18px;font-weight:600">184 comments</h2>
<form style="display:flex;align-items:center;gap:14px" onsubmit="return false">
<div role="img" aria-label="Your profile" style="flex:0 0 40px;width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,#FFB347,#FF4D6D);color:#1A0D04;font-weight:700;display:grid;place-items:center">A</div>
<input aria-label="Add a comment" placeholder="Add a comment" style="flex:1;min-width:0;height:44px;box-sizing:border-box;padding:0 18px;border-radius:999px;background:#14141C;border:1px solid rgba(255,255,255,0.1);color:#F3F3F7;font:inherit;font-size:15px;outline:0">
<button class="btn" style="height:44px;padding:0 22px;border-radius:999px;border:0;background:#FFB347;color:#1A0D04;font:inherit;font-size:14px;font-weight:600;cursor:pointer">Comment</button>
</form>
<sc-for list="{{comments}}" as="c" hint-placeholder-count="3">
<div style="display:flex;gap:14px">
<span style="flex:0 0 40px;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font-size:15px;font-weight:700;color:#0B0B10;background:{{c.color}}">{{c.initial}}</span>
<div style="display:flex;flex-direction:column;gap:6px;min-width:0">
<div style="font-size:13px;color:#A0A0B4"><span style="font-weight:600;color:#F3F3F7">{{c.name}}</span> · {{c.time}}</div>
<div style="font-size:15px;line-height:1.55">{{c.text}}</div>
<div style="font-size:13px;color:#A0A0B4">{{c.likes}} likes · Reply</div>
</div>
</div>
</sc-for>
</section>
</main>
<aside aria-label="Up next" style="flex:1 1 340px;max-width:440px;min-width:0;display:flex;flex-direction:column;gap:16px">
<h2 style="margin:0;font-family:'Space Grotesk',Inter,sans-serif;font-weight:700;font-size:20px">Up next</h2>
<sc-for list="{{upNext}}" as="u" hint-placeholder-count="6">
<a class="up" href="Watch.dc.html" style="display:flex;gap:14px;text-decoration:none;color:inherit">
<div class="thumb" style="flex:0 0 168px;aspect-ratio:16/9;border-radius:12px;position:relative;background:{{u.bg}}"><span style="position:absolute;right:6px;bottom:6px;padding:1px 6px;border-radius:6px;background:rgba(0,0,0,0.78);font-size:11px;font-weight:600">{{u.len}}</span></div>
<div style="display:flex;flex-direction:column;gap:4px;min-width:0">
<div style="font-size:14px;font-weight:600;line-height:1.35">{{u.title}}</div>
<div style="font-size:12px;color:#A0A0B4">{{u.channel}}</div>
<div style="font-size:12px;color:#A0A0B4">{{u.meta}}</div>
</div>
</a>
</sc-for>
</aside>
</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":1440,"height":1480}}'>
class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.state = { subscribed: false, liked: false };
  }
  renderVals() {
    const s = this.state.subscribed;
    const l = this.state.liked;
    return {
      subLabel: s ? 'Subscribed' : 'Subscribe',
      subBg: s ? 'transparent' : '#F3F3F7',
      subFg: s ? '#F3F3F7' : '#0B0B10',
      subBorder: s ? 'rgba(255,255,255,0.3)' : '#F3F3F7',
      subPressed: s ? 'true' : 'false',
      toggleSub: () => this.setState({ subscribed: !s }),
      likeBg: l ? '#FFB347' : '#1C1C27',
      likeFg: l ? '#1A0D04' : '#F3F3F7',
      likeCount: l ? '12.4K' : '12.3K',
      likePressed: l ? 'true' : 'false',
      toggleLike: () => this.setState({ liked: !l }),
      comments: [
        { name: 'Sana M.', time: '2 days ago', text: 'The sound design alone makes this worth watching with headphones. Felt like I was in the passenger seat.', likes: 214, initial: 'S', color: '#6EE7F9' },
        { name: 'Bilal R.', time: '4 days ago', text: 'Please do the same drive in the rain. That would be unreal.', likes: 96, initial: 'B', color: '#FFD166' },
        { name: 'Hira K.', time: '5 days ago', text: 'Watched this twice already. Subscribed.', likes: 41, initial: 'H', color: '#B06CFF' }
      ],
      upNext: [
        { title: 'Handheld cinematography on a budget', channel: 'Grain & Gold', meta: '267K views · 2 weeks ago', len: '12:48', bg: 'linear-gradient(135deg,#FFD166,#7A4B1E 55%,#1D140B)' },
        { title: 'Street food stories: Karachi after midnight', channel: 'Plate & Path', meta: '530K views · 4 days ago', len: '18:20', bg: 'linear-gradient(135deg,#FF5E7E,#8A2A3C 55%,#1F0E14)' },
        { title: 'Ambient focus: rain on a tin roof', channel: 'Quietly', meta: '2.3M views · 3 weeks ago', len: '1:02:00', bg: 'linear-gradient(135deg,#5B7C99,#23303F 60%,#0E1319)' },
        { title: 'Color grading a short film from scratch', channel: 'Grain & Gold', meta: '421K views · 1 week ago', len: '32:07', bg: 'linear-gradient(135deg,#F7C873,#B5532A 50%,#1E1210)' },
        { title: 'Lo-fi beats to ship code to', channel: 'Quietly', meta: '1.1M views · 1 month ago', len: '45:00', bg: 'linear-gradient(135deg,#6EE7F9,#6B3FA0 55%,#150F2E)' },
        { title: 'Why every portfolio looks the same', channel: 'Pixelwise', meta: '76K views · 12 hours ago', len: '14:55', bg: 'linear-gradient(135deg,#B06CFF,#4A2A8C 55%,#140D2B)' }
      ]
    };
  }
}
</script>
</body>
</html>
```

### MobileHome.dc.html
```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Kinora mobile home feed</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Space+Grotesk:wght@500;700&display=swap" rel="stylesheet">
<style>
body{margin:0;background:#0B0B10}
a{color:inherit}
.chips{scrollbar-width:none}
.chips::-webkit-scrollbar{display:none}
</style>
</helmet>
<div style="width:390px;height:844px;box-sizing:border-box;position:relative;overflow:hidden;background:#0B0B10;color:#F3F3F7;font-family:Inter,system-ui,sans-serif">
<header style="display:flex;align-items:center;gap:8px;height:64px;box-sizing:border-box;padding:0 8px 0 16px">
<svg width="32" height="32" viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="ml" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFB347"/><stop offset="1" stop-color="#FF4D6D"/></linearGradient></defs><rect width="48" height="48" rx="13" fill="url(#ml)"/><rect x="14" y="12" width="5" height="24" rx="2.5" fill="#12070A"/><path d="M25 13.5 L37 24 L25 34.5 Z" fill="#12070A" stroke="#12070A" stroke-width="3" stroke-linejoin="round"/></svg>
<span style="font-family:'Space Grotesk',Inter,sans-serif;font-weight:700;font-size:24px;letter-spacing:-1px;flex:1">kinora</span>
<button aria-label="Search" style="width:44px;height:44px;border:0;background:transparent;display:grid;place-items:center;cursor:pointer"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#F3F3F7" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg></button>
<button aria-label="Your profile" style="width:44px;height:44px;border:0;background:transparent;display:grid;place-items:center;cursor:pointer"><span style="width:32px;height:32px;border-radius:50%;background:linear-gradient(135deg,#FFB347,#FF4D6D);color:#1A0D04;font-weight:700;font-size:14px;display:grid;place-items:center">A</span></button>
</header>
<div class="chips" style="display:flex;gap:8px;overflow-x:auto;padding:4px 16px 12px">
<sc-for list="{{chips}}" as="c" hint-placeholder-count="6">
<button style="flex:0 0 auto;height:40px;padding:0 16px;border-radius:999px;border:1px solid rgba(255,255,255,0.1);font:inherit;font-size:14px;font-weight:500;cursor:pointer;background:{{c.bg}};color:{{c.fg}}">{{c.label}}</button>
</sc-for>
</div>
<div style="display:flex;flex-direction:column;gap:22px;padding:8px 16px 0">
<sc-for list="{{videos}}" as="v" hint-placeholder-count="3">
<a href="Watch.dc.html" style="display:flex;flex-direction:column;gap:12px;text-decoration:none;color:inherit">
<div style="aspect-ratio:16/9;border-radius:16px;position:relative;background:{{v.bg}}"><span style="position:absolute;right:10px;bottom:10px;padding:2px 7px;border-radius:7px;background:rgba(0,0,0,0.78);font-size:12px;font-weight:600">{{v.len}}</span></div>
<div style="display:flex;gap:12px">
<span style="flex:0 0 36px;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;font-size:15px;font-weight:700;color:#0B0B10;background:{{v.color}}">{{v.initial}}</span>
<div style="display:flex;flex-direction:column;gap:3px;min-width:0">
<div style="font-size:15px;font-weight:600;line-height:1.35">{{v.title}}</div>
<div style="font-size:13px;color:#A0A0B4">{{v.channel}} · {{v.meta}}</div>
</div>
</div>
</a>
</sc-for>
</div>
<nav aria-label="Primary" style="position:absolute;left:0;right:0;bottom:0;height:84px;box-sizing:border-box;padding:8px 8px 20px;display:flex;justify-content:space-around;background:rgba(11,11,16,0.94);border-top:1px solid rgba(255,255,255,0.08)">
<sc-for list="{{tabs}}" as="t" hint-placeholder-count="5">
<a href="Home.dc.html" style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;text-decoration:none;font-size:11px;font-weight:500;color:{{t.fg}}">
<span style="width:56px;height:32px;border-radius:16px;display:grid;place-items:center;background:{{t.bg}}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="{{t.ic}}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{{t.d}}"/></svg></span>{{t.label}}</a>
</sc-for>
</nav>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":390,"height":844}}'>
class Component extends DCLogic {
  renderVals() {
    const chips = ['All', 'Music', 'Design', 'Coding', 'Film', 'Food'];
    return {
      chips: chips.map((label, i) => ({
        label,
        bg: i === 0 ? '#F3F3F7' : '#1C1C27',
        fg: i === 0 ? '#0B0B10' : '#F3F3F7'
      })),
      videos: [
        { title: 'Building a realtime chat app in 20 minutes', channel: 'Devlane', meta: '184K views', len: '20:14', initial: 'D', color: '#6EE7F9', bg: 'linear-gradient(135deg,#36D1DC,#1B2A6B 60%,#0F1226)' },
        { title: 'Night drive through Lahore, unedited', channel: 'Roadframe', meta: '912K views', len: '8:41', initial: 'R', color: '#FF8A5B', bg: 'linear-gradient(135deg,#FF8A5B,#8E2C5E 55%,#1A1030)' },
        { title: 'Color grading a short film from scratch', channel: 'Grain & Gold', meta: '421K views', len: '32:07', initial: 'G', color: '#FFD166', bg: 'linear-gradient(135deg,#F7C873,#B5532A 50%,#1E1210)' }
      ],
      tabs: [
        { label: 'Home', d: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z', bg: '#1C1C27', ic: '#FFB347', fg: '#F3F3F7' },
        { label: 'Trending', d: 'M3 17l6-6 4 4 8-8M15 7h6v6', bg: 'transparent', ic: '#A0A0B4', fg: '#A0A0B4' },
        { label: 'Upload', d: 'M12 5v14M5 12h14', bg: '#FFB347', ic: '#1A0D04', fg: '#F3F3F7' },
        { label: 'Subs', d: 'M3 7h18v13H3zM7 3h10M10 11l5 3-5 3z', bg: 'transparent', ic: '#A0A0B4', fg: '#A0A0B4' },
        { label: 'Library', d: 'M5 3h14v18l-7-4-7 4z', bg: 'transparent', ic: '#A0A0B4', fg: '#A0A0B4' }
      ]
    };
  }
}
</script>
</body>
</html>
```
