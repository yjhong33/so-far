// Tests that look at the swipe pages of the intro start after the first-launch intro film (tests/intro-film.cjs covers
// the film itself). Every browser context launched after this is required marks the film as seen.
const pw=require('playwright');const launch=pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch=async(...args)=>{const browser=await launch(...args),newContext=browser.newContext.bind(browser);browser.newContext=async(...o)=>{const ctx=await newContext(...o);await ctx.addInitScript(()=>{try{localStorage.setItem('sofar.introFilm.v1','done')}catch{}});return ctx};return browser};
