# Server push — band app par bhi notification (2026-12-23)

## Kya banaya hai

- `push-worker.js` — Cloudflare Worker jo static LMS files bhi serve karta hai
  aur `POST /api/push-send` par server se Web Push bhejta hai. Yahi woh
  "server wala system" hai jis se app mukammal band ho tab bhi phone par
  notification card aayega, WhatsApp ki tarah.
- `wrangler.jsonc` — Worker ka naam, static assets binding, VAPID public key.
- `app.js` — bell mein Turn on karne par device push subscription banata hai
  aur Firestore `pushSubscriptions` mein apne role ke saath save karta hai.
  Turn off par subscription khatam ho jati hai.
- Notice publish, system notification (leave/fee/student waghera) aur device
  approval request par woh device jo event banata hai, worker ko kehta hai ke
  sahi audience ko push bhej de. Parent ka notice teacher ko nahi jayega;
  system/device-approval sirf admin devices ko jayega.
- Card par tap karne se app seedha usi jagah khulta hai (pehle wala system).

## Live karne se pehle aik step baqi hai: VAPID secret

Private key repo mein nahi hai. Woh alag file mein hai:
`~/workspace/lms-pkr-fix/vapid-private-key.txt` (repo se bahir).

Cloudflare dashboard mein:
1. Workers & Pages -> `quranic-skills-s-lms-project` -> Settings ->
   Variables and Secrets -> Add.
2. Type: **Secret**, naam: `VAPID_PRIVATE_KEY`, value: us file ki aik line.
3. Save / Deploy.

Us ke baad `https://quranic-skills-s-lms-project.majidyzaiii.workers.dev/api/push-health`
par `{"ok":true,"configured":true}` aana chahiye.

## Push karte waqt khayal

- Push list mein `push-worker.js` aur `wrangler.jsonc` lazmi shamil hon,
  warna server sender deploy nahi hoga aur band app par card nahi aayega
  (background wala card pehle ki tarah chalta rahega).
- Agar Cloudflare build `wrangler.jsonc` ko na uthaye to dashboard mein
  Worker ki build settings check karni hongi — deploy ke baad upar wala
  health link hi saboot hai.
- Har shakhs ko aik martaba bell khol kar **Turn on** karna hoga (jo pehle
  se On hai, us ka subscription app khulte hi khud ban jayega). iPhone par
  pehle app Home Screen par install karna zaroori hai, warna Apple push
  nahi deta.
