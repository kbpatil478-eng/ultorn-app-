# ULTORN — AI Assistant App

Ek installable AI assistant web app (PWA), Ultron-inspired dark/red core design ke saath.
Ye starter version bina kisi API key ke chalta hai.

## Features (v1)
- Chat UI (Hindi / Hinglish / English basic commands)
- Voice input (Chrome mein `hi-IN`) + mic button
- Time, date, joke, calculator
- Notes save / dikhao (phone/browser mein hi save hote hain)
- Google search aur YouTube kholna
- Offline support (service worker)
- Phone par install ho sakta hai (PWA)

Try karo: `time kya hai`, `25 * 4`, `note save karo: kal kaam karna hai`, `mere notes dikhao`

## GitHub par daalna + installable link banana
1. GitHub par ek naya repository banao, naam rakho: `ultorn-app`
2. Is folder ki saari files repo mein upload / push karo.
3. Repo mein **Settings → Pages** kholo.
4. **Build and deployment → Source** mein **GitHub Actions** select karo
   (is repo mein `.github/workflows/pages.yml` already hai).
5. **Actions** tab mein workflow complete hone do.
6. Tumhara app link aisa hoga: `https://<tumhara-username>.github.io/ultorn-app/`

## Phone par install karna
- **Android (Chrome):** App link kholo → **Install app** button dabao,
  ya browser menu (⋮) → **Install app / Add to Home screen**.
- **iPhone (Safari):** App link kholo → Share button → **Add to Home Screen**.

Install ke baad ULTORN home screen par ek normal app ki tarah khulega.

## Locally chalana
```bash
python3 -m http.server 8000
# phir browser mein http://localhost:8000 kholo
```
Note: Install prompt aur voice ke liye HTTPS (GitHub Pages) ya localhost chahiye.

## Aage kya jod sakte hain
- Real AI brain (API) taaki har sawaal ka jawab de
- Android APK (GitHub Actions se build karke Releases mein)
- Wake word, reminders, weather, news
