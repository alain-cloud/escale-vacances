// Compact scenery shared by the seasonal and destination banners.
export function landscape(scene){
  if(scene==='summerBanner')return '';
  const night=scene==='festive',snow=night||scene==='winter',urban=scene==='city';
  const [sky,horizon,far,near,ground]=night?['#172364','#a57ed6','#4c5dbe','#23458e','#bedbff']:
    snow?['#3c9cee','#ffdfb6','#719fdc','#306fb6','#ecfaff']:
    scene==='autumn'?['#629be0','#ffd28f','#df8460','#994b4b','#ffb748']:
    ['#56baff','#fef1bc','#69b9c9','#087e90','#92cf71'];
  const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const houses=seq(urban?18:8,i=>{
    const x=(urban?290:480)+i*49,y=urban?263-(i*47%95):244+(i*19%25);
    const color=['#f98857','#ffd168','#70ced0','#e27464','#fff2c2'][i%5];
    return `<g transform="translate(${x} ${y})"><rect width="48" height="155" fill="${color}"/>
      <path d="M-5 0L22 -${i%2?25:16}L53 0Z" fill="${snow?'white':'#ae4144'}"/>
      ${seq(8,j=>`<rect x="${8+j%2*22}" y="${10+Math.floor(j/2)*24}" width="9" height="14" rx="3" fill="${night?'#fff5a0':'#245186'}"/>`)}</g>`;
  });
  return `<svg class="scenery" viewBox="0 0 1000 360" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
    <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="${horizon}"/></linearGradient>
    <g id="fir"><path fill="${near}" d="M0 -80L-23 -37H-14L-32 0H32L14 -37H23Z"/><path fill="${snow?'#fff':ground}" d="M0 -81L-15 -54L0 -61L15 -54Z"/></g></defs>
    <path fill="url(#sky)" d="M0 0H1000V360H0z"/>
    <circle cx="777" cy="82" r="44" fill="${night?'#fff9df':'#ffdf67'}"/>
    ${night||snow?seq(65,i=>`<circle cx="${(i*131)%1000}" cy="${(i*113)%220}" r="${i%3+1}" fill="white" opacity=".8"/>`):'<path d="M488 82q13 -6 22 4q8 -13 21 -10M548 57q10 -5 19 3q7 -10 19 -8" fill="none" stroke="#fff" stroke-width="4"/>'}
    <path d="M0 320L290 98L441 202L610 45L795 231L922 94L1050 203V360H0Z" fill="${far}"/>
    <path d="M610 45L520 129L577 110L590 139L612 102L690 126Z M922 94L870 150L921 131L957 147Z" fill="#fff" opacity="${snow?1:.55}"/>
    <path d="M0 222Q200 100 495 258Q762 144 1020 230V360H0Z" fill="${near}"/>
    ${urban?'<path d="M747 242L771 44L796 242M720 241Q770 89 820 241M738 165H805" stroke="#243f75" fill="none" stroke-width="9"/>':''}
    ${night||urban?houses:seq(14,i=>`<use href="#fir" transform="translate(${440+i*44} ${284+i%3*12}) scale(${.55+(i%5)*.24})"/>`)}
    <path d="M0 294Q380 241 678 309Q865 335 1010 260V360H0Z" fill="${urban?'#219ad2':ground}"/>
    <path d="M390 360Q518 288 724 325T1010 296V360Z" fill="${snow?'#b4defb':urban?'#177bc9':'#439e77'}"/>
    ${snow?'<use href="#fir" transform="translate(937 322) scale(2.4)"/><use href="#fir" transform="translate(855 345) scale(1.3)"/>':urban?'<path d="M745 330h78l-18 15h-43zM782 321v-54l-28 54z" fill="#fff"/>':seq(47,i=>`<circle cx="${390+i*13}" cy="${292+(i*53)%65}" r="${i%5+3}" fill="${['#ffd652','#ff8792','#fff'][i%3]}"/>`)}
    ${night?seq(16,i=>`<circle cx="${933+Math.sin(i*2)*i*3}" cy="${160+i*9}" r="4" fill="#ffdc67"/>`):''}
  </svg>`;
}
