// Static pages also work if scripts or the workspace bundle are unavailable.
const contact='<a href="https://www.instagram.com/asumit_30/" rel="noreferrer">Message A Sumit Ranjan</a> privately. Please leave out your listening files, credentials and sign-in links.'
const pages={
 privacy:['Privacy policy',`
 <p class="intro">You can explore your listening history without creating an account. Audexify processes the files you select in this browser.</p>
 <h2>What stays here</h2>
 <p>Audexify reads the ZIP and JSON files you choose for charts, searches, comparisons and designs. They can include playback times, artists, device types, countries and private listening flags. File inventories may include field names. Photos and comparison workspaces stay in this session. Local questions use rules, with no model API.</p>
 <p>Reloading normally clears the active session. Save snapshot keeps one unencrypted copy in this browser profile for this site address until you replace it, clear it or the browser removes it. It includes normalized history, library data, memories, preferences, favourites, draft playlists, named queues and game scores. Other people with this profile could restore it.</p>
 <h2>What goes online</h2>
 <p>Vercel serves the website and may process your IP address, browser information and requested URLs in service logs. A Spotify sign-in returns a short-lived code in the callback URL. Audexify removes the query from browser history on load. Hosting logs are controlled by the provider. See <a href="https://vercel.com/legal/privacy-policy" rel="noreferrer">Vercel’s privacy policy</a>.</p>
 <p>Audexify uses no advertising trackers. Its diagnostics keep timings and counts of errors in this tab only. Scheduled availability checks use public pages with no listener account. External links open services with their own policies.</p>
 <h2>If you connect Spotify</h2>
 <p>Spotify handles sign-in. According to your choices the player reads current playback, saved music or playlists, sends playback commands and track IDs, or creates private playlists. It sends catalogue searches and requested cover lookups to Spotify. Displaying covers contacts Spotify’s image service. Playback refreshes while the tab is visible, including when the controls are minimised.</p>
 <p>The access token stays in the player’s memory until expiry, disconnect or reload. Audexify does not save a refresh token. The developer is responsible for how Audexify uses data. Spotify processes its own requests under <a href="https://www.spotify.com/legal/privacy-policy/" rel="noreferrer">Spotify’s privacy policy</a>.</p>
 <h2>Delete your data</h2>
 <ol><li>In Audexify, choose <strong>Privacy → Clear workspace → Clear all</strong> or <strong>Settings → Clear all data → Clear all</strong>. This clears the current tab and saved snapshot for this site. Close other open tabs and repeat on any other device, browser or site address. Clear site data in browser settings if removal fails.</li>
 <li>To end only the Spotify session, open the player and select <strong>Disconnect and close</strong>. To withdraw the grant, remove Audexify in <a href="https://www.spotify.com/account/apps/" rel="noreferrer">Spotify account apps</a>. Manage created playlists and changes in Spotify separately.</li>
 <li>Remove downloaded files and backups yourself. Shared exports can reveal listening patterns even if names are hidden. There is no Audexify cloud account to delete.</li></ol>
 <h2>Privacy questions</h2><p>${contact}</p>`],
 terms:['Terms of use',`
 <p class="intro">Audexify is an independent tool by A Sumit Ranjan for exploring your music history and creating personal recaps. It is unaffiliated with Spotify.</p>
 <h2>Your files and creations</h2>
 <p>Use only data and images you have permission to process. Ask before comparing someone else’s history or publishing their information. Review exports before sharing. Your files remain yours. Using Audexify does not give you rights to music, artwork, names or other third-party material.</p>
 <h2>Spotify features</h2>
 <p>Connecting is optional. Access depends on Spotify permissions, account eligibility and availability. Follow <a href="https://www.spotify.com/legal/end-user-agreement/" rel="noreferrer">Spotify’s terms</a>. Spotify and its licensors retain their rights to Spotify content. Do not copy, redistribute, reverse engineer or misuse Spotify content or services. Spotify is a third-party beneficiary of these terms with respect to its platform and content.</p>
 <p>Review playback and playlist actions before confirming. They can change your Spotify account. Check Spotify before repeating an interrupted request. Disconnecting does not undo completed actions.</p>
 <h2>Availability and accuracy</h2>
 <p>Keep original archives and your own copies of important exports. Statistics depend on the history supplied and Audexify’s counting rules. They may differ from Spotify’s figures. Browser storage can be lost. Features can change or stop working.</p>
 <p>Use the app responsibly. Do not interfere with the service, access other people’s accounts or bypass service limits. Audexify is provided as available. Nothing in these terms limits rights you have under applicable law.</p>
 <h2>Contact</h2><p>${contact}</p>`],
 '404':['Page not found','<p class="intro">That link may be out of date. Open Audexify to import your history, restore a snapshot or explore the demo.</p>'],
 '500':['Audexify couldn’t load','<p class="intro">The service is temporarily unavailable. Try again in a few minutes. If you already have the offline edition, you can keep listening history on your device and open it there.</p>']
}
export function documents(){
 return Object.entries(pages).map(([path,[title,body]])=>{
  const error=/^\d+$/.test(path)
  const description={privacy:'Learn how Audexify handles your Spotify listening history, browser storage, and optional Spotify connection.',terms:'Read the terms for using Audexify, your listening data, and optional Spotify features.', '404':'This Audexify page could not be found.', '500':'Audexify is temporarily unavailable. Try again later.'}[path]
  return [path,`<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">
<meta name="description" content="${description}">
${error?'<meta name="robots" content="noindex">':'<link rel="canonical" href="https://www.audexify.in/'+path+'">'}
<link rel="icon" href="/brand/wave.svg"><title>${title} · Audexify</title>
<style>
*{box-sizing:border-box}body{margin:auto;max-width:48rem;background:#090909;color:#f5f5f5;padding:clamp(1.3rem,5vw,3rem);font:1.04rem/1.7 system-ui,sans-serif}
header,footer{display:flex;align-items:center;flex-wrap:wrap;gap:1rem;border-bottom:1px solid #333;padding-bottom:1.4rem}
header a{display:flex;align-items:center;gap:.7rem;font-size:1.15rem;font-weight:700;text-decoration:none}
small{color:#bbb}header small{margin-left:auto}a{color:#fff;text-underline-offset:.2em}a:focus-visible{outline:3px solid #badeff;outline-offset:4px}
main{padding:clamp(2rem,8vh,6rem) 0}h1,h2{letter-spacing:-.045em;line-height:1.12}h1{font-size:clamp(2.45rem,8vw,4.8rem);margin:0 0 1.3rem}h2{margin:2.2rem 0 .6rem;font-size:1.5rem}
p,li{color:#c4c4c4;margin:.7rem 0}ol{padding-left:1.25rem}.intro{font-size:1.25rem;line-height:1.5;color:#eee}
footer{border:0;border-top:1px solid #333;padding-top:1.4rem;font-size:.95rem}
.back{display:inline-block;padding:.7rem 1.2rem;border-radius:3rem;background:#fff;color:#111;text-decoration:none;margin-top:1.8rem;font-weight:650}
</style></head><body>
<header><a href="/"><img alt="" width="34" height="34" src="/brand/wave.svg">Audexify</a><small>${error?'Error '+path:'16 December 2026'}</small></header>
<main><h1>${title}</h1>${body}<a class="back" href="/">Open Audexify →</a></main>
<footer><a href="/privacy">Privacy policy</a><a href="/terms">Terms of use</a></footer>
</body></html>\n`]
 })
}
