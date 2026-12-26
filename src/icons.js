// One 24px grid, rounded terminals and a consistent optical stroke throughout.
const paths={
 paste:'M9.5 3.5h5a1 1 0 0 1 1 1v1.5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1ZM8.5 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-1.5M12 11v6M9 14h6',
 zoom:'M10.5 3a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15ZM16 16l5 5M10.5 7v7M7 10.5h7',
 square:'M4 4h16v16H4Z',grid:'M5 4h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM15 4h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM5 14h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1ZM15 14h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1Z',flow:'M9 5h6a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 15 19H9a1.5 1.5 0 0 1-1.5-1.5v-11A1.5 1.5 0 0 1 9 5ZM4 8v8M20 8v8',circle:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z',
 home:'M4 10.5 12 4l8 6.5V20h-5v-6H9v6H4Z',
 plus:'M12 5v14M5 12h14',
 pen:'M4.5 19.5l3.8-.9L18.6 8.3a2 2 0 0 0-2.9-2.9L5.4 15.7l-.9 3.8ZM14.3 6.8l2.9 2.9M13 19.5h6.5',
 sticker:'M6 4h12a2 2 0 0 1 2 2v7.5L13.5 20H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM20 13.5h-4.5a2 2 0 0 0-2 2V20M9 9.5h.01M15 9.5h.01M8.8 13.2c1.6 1.4 3.6 1.4 5 .2',
 trash:'M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7',
 photo:'M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3ZM4 16l5-5 4 4 3-3 4 4M15.5 8h.01',
 album:'M8 3h10a3 3 0 0 1 3 3v10M6 7h9a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-8a3 3 0 0 1 3-3ZM3 17l5-5 4 4 2-2 4 4',
 shape:'M8 4h8a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4Z',
 stamp:'M5 4h2l1 1 1-1h2l1 1 1-1h2l1 1 1-1h2v2l-1 1 1 1v2l-1 1 1 1v2l-1 1 1 1v2h-2l-1-1-1 1h-2l-1-1-1 1H9l-1-1-1 1H5v-2l1-1-1-1v-2l1-1-1-1V9l1-1-1-1Z',
 print:'M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM7.5 5.5h9v9h-9z',
 cstamp:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 6v.1M16.2 7.8l-.1.1M18 12h-.1M16.2 16.2l-.1-.1M12 18v-.1M7.8 16.2l.1-.1M6 12h.1M7.8 7.8l.1.1',
 theme:'M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM5 8h14M9 12h2M13 12h2M9 16h2M13 16h2',
 bg:'M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3ZM4 17l5-6 4 5 3-3 4 4M15.5 8h.01',
 text:'M7 5h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3ZM8 3v4M16 3v4M4 10h16M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01',
 motion:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM10 8l6 4-6 4Z',
 format:'M8 4H4v4M16 4h4v4M20 16v4h-4M8 20H4v-4',
 check:'m5 12.5 4.5 4.5L19 7.5',
 heart:'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z',
 undo:'m8 5-4 4 4 4M4 9h10a5 5 0 0 1 0 10h-2',redo:'m16 5 4 4-4 4M20 9H10a5 5 0 0 0 0 10h2',
 download:'M12 4v11m-4-4 4 4 4-4M5 17v2a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2',
 restore:'M12 16V5m-4 4 4-4 4 4M5 17v2a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2',
 back:'m14 5-7 7 7 7',next:'m10 5 7 7-7 7',down:'m7 10 5 5 5-5',close:'m7 7 10 10M17 7 7 17',more:'M5 12h.01M12 12h.01M19 12h.01',
 lock:'M8 11V8a4 4 0 0 1 8 0v3M7 11h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2ZM12 15v2',
 globe:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3.5 9h17M3.5 15h17M12 3c-2.4 2.6-3.6 5.6-3.6 9s1.2 6.4 3.6 9c2.4-2.6 3.6-5.6 3.6-9S14.4 5.6 12 3Z',
 shield:'M12 3 5 6v5.5c0 4.4 3 8.2 7 9.5 4-1.3 7-5.1 7-9.5V6Zm-3 9 2 2 4-4',
 info:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 11v5M12 7.5h.01',
 help:'M9.5 9a2.5 2.5 0 1 1 4 2c-1 .6-1.5 1-1.5 2.5M12 17h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z',
 phone:'M9 3h6a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3ZM10 6h4M11 18h2',
 move:'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3',
 settings:'M9 4.3 10 2h4l1 2.3 2 .9 2.4-.3 2 3.4-1.4 2v2.4l1.4 2-2 3.5-2.4-.3-2 .9L14 22h-4l-1-2.2-2-.9-2.4.3-2-3.5 1.4-2v-2.4l-1.4-2 2-3.4 2.4.3ZM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z'
};
export function icon(name){
 if(name==='album-solid')return `<svg data-icon="album-solid" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2" width="15" height="15" rx="3.5" fill="currentColor" opacity=".4"/><path fill="currentColor" fill-rule="evenodd" d="M5.5 7h9a3.5 3.5 0 0 1 3.5 3.5v8a3.5 3.5 0 0 1-3.5 3.5h-9A3.5 3.5 0 0 1 2 18.5v-8A3.5 3.5 0 0 1 5.5 7ZM4.5 18.5h11L12 14l-3 3-2-2ZM14 11.5a1.25 1.25 0 1 0-2.5 0 1.25 1.25 0 0 0 2.5 0Z"/></svg>`;
 if(name==='photo-solid')return `<svg data-icon="photo-solid" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M6.5 4h11A3.5 3.5 0 0 1 21 7.5v9a3.5 3.5 0 0 1-3.5 3.5h-11A3.5 3.5 0 0 1 3 16.5v-9A3.5 3.5 0 0 1 6.5 4ZM6 17h12l-4-5-3 3-2-2ZM17 8.5a1.5 1.5 0 1 0-3 0 1.5 1.5 0 0 0 3 0Z"/></svg>`;
 return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]||paths.shape}"/></svg>`
}
