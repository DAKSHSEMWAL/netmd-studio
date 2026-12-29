// Group the existing controls into views. Device actions stay in the original handlers.
(()=>{
const main=document.querySelector('main'), one=s=>document.querySelector(s);
const icons={
  brand:'M3 2h18v20H3z M6 5h12v4H6z M16 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M12 15v2',
  Collection:'M3 4h4v16H3z M11 4v16 M15 5l4-1 3 15-4 1z',
  Fetch:'M12 3v12 M7 10l5 5 5-5 M4 16v4h16v-4',
  Record:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  Walkman:'M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2 M8 6h8v4H8z M9 16h6 M12 13v6',
  Sessions:'M3 4v6h6 M3 10a9 9 0 1 1 2 8 M12 7v5l3 2',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6',
  plus:'M3 5h13 M3 10h13 M3 15h7 M17 13v9 M12.5 17.5h9',
  download:'M12 3v12 M7 10l5 5 5-5 M4 16v4h16v-4',
  refresh:'M20 4v6h-6 M20 10a8 8 0 1 0-1 7',
  play:'M7.5 4.5l12 7.5-12 7.5z', close:'M6 6l12 12 M18 6L6 18',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 7v5l3 2',
  save:'M5 3h14v18l-7-5-7 5z', list:'M4 6h1 M9 6h11 M4 12h1 M9 12h11 M4 18h1 M9 18h11',
  image:'M4 5h16v14H4z M8 10h.01 M4 16l5-5 4 4 3-3 4 4'
};
function ico(k){
  const el=node('span',undefined,'ico');el.setAttribute('aria-hidden','true');
  el.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>';return el
}
function button(label,key,fn,cls=''){
  const b=node('button',undefined,cls);b.append(ico(key));if(!cls.includes('square'))b.append(label);
  b.title=label;b.setAttribute('aria-label',label);b.onclick=fn;return b
}
// Original panoramic harbour illustration. Position each miniature independently.
function harbour(){
  let seed=3184;const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
  let art='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 300" preserveAspectRatio="xMidYMid slice"><defs>'+
  '<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#29245c"/><stop offset=".28" stop-color="#975b9b"/><stop offset=".52" stop-color="#fd8587"/><stop offset=".77" stop-color="#ffc087"/></linearGradient>'+
  '<linearGradient id="bay" x2="0" y2="1"><stop stop-color="#b56489"/><stop offset=".33" stop-color="#593e7d"/><stop offset="1" stop-color="#201f4b"/></linearGradient>'+
  '<linearGradient id="sun" x2="0" y2="1"><stop stop-color="#fff4ba"/><stop offset="1" stop-color="#ff987b"/></linearGradient>'+
  '<radialGradient id="glow"><stop stop-color="#ffa177" stop-opacity=".88"/><stop offset="1" stop-color="#ff836c" stop-opacity="0"/></radialGradient></defs>';
  function rect(x,y,w,h,c,o=1){art+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" opacity="'+o+'"/>'}
  function line(x,y,a,b,c,w=1){art+='<path d="M'+x+' '+y+'L'+a+' '+b+'" stroke="'+c+'" stroke-width="'+w+'"/>'}
  function circle(x,y,r,c,s='none',w=1){art+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>'}
  function path(d,c){art+='<path d="'+d+'" fill="'+c+'"/>'}
  rect(0,0,900,300,'url(#sky)');circle(567,148,214,'url(#glow)');
  for(let i=0;i<115;i++)circle(~~(rnd()*900),~~(rnd()*94),rnd()>.92?1:.48,'#ffe9d9');
  circle(567,144,70,'url(#sun)');
  for(let j=0;j<9;j++)rect(496,136+j*6,142,1+j*.24,'#fe8c83',.77);
  for(let i=0;i<37;i++){let x=~~(rnd()*900),y=~~(rnd()*106)+56;rect(x,y,~~(rnd()*107)+13,rnd()*1.6+.4,'#ffd6b8',.33)}
  for(let l=0;l<2;l++)for(let x=0;x<900;){
    let w=~~(rnd()*24)+6,h=~~(rnd()*49)+8+(l?0:14),y=227-h;
    rect(x,y,w,h,l?'#624070':'#ab597c');rect(x+w*.3,y-4,w*.5,5,l?'#624070':'#ab597c');
    if(rnd()>.5)line(x+3,y,x+3,y-10,'#884875');x+=w+1
  }
  // Bay bridge
  for(const x of [300,449,598]){
    path('M'+x+' 227l5 -98h4l5 98z','#352d59');
    for(let a=1;a<=9;a++)for(let d of [-1,1])line(x+7,129+a*3,x+7+8*a*d,202,'#42315f',.85);
    circle(x+7,129,1.6,'#ffdab0')
  }
  rect(205,201,484,5,'#2e2854');for(let x=242;x<656;x+=9)rect(x,200,2,1.4,'#ffcd9d');
  const tower=(x,y,w,c,style=0)=>{
    rect(x,y,w,229-y,c);rect(x+3,y-4,w*.55,5,c);
    if(style){rect(x+5,y-8,w-10,8,c);line(x+w/2,y,x+w/2,y-23,c,2);circle(x+w/2,y-23,1.3,'#ff7c8a')}
    rect(x+w-4,y,4,229-y,'#f87c95',.31);
    for(let yy=y+4;yy<224;yy+=6)for(let xx=x+3;xx<x+w-4;xx+=5)if(rnd()>.46)rect(xx,yy,3,1.7,['#ffce92','#f38094','#9084ce','#ffd4a9'][~~(rnd()*4)],.88);
  };
  for(let x=4;x<430;x+=26)tower(x,127+~~(rnd()*84),27,'#312b57',rnd()>.6);
  tower(754,116,41,'#382954',1);tower(801,73,38,'#25214c',1);tower(841,108,36,'#1e2148');tower(878,124,26,'#21224a',1);
  // Landmark Tower and stepped waterfront
  path('M702 223L711 70L716 68L716 55L744 55L744 68L749 70L757 223Z','#211e45');
  rect(723,60,14,156,'#463263');rect(716,55,28,2,'#f8a59a');
  for(let y=74;y<216;y+=5){rect(715,y,6,1.6,'#f6a58e',.8);rect(725,y,10,1.6,'#e28697',.6);if(rnd()>.28)rect(739,y,6,1.6,'#ffdb9e')}
  for(const x of [716,744]){line(x,55,x,45,'#281d4a',1.5);circle(x,45,1.5,'#ff8898')}
  for(let j=0;j<3;j++){let x=655+j*19,y=155-j*14;tower(x,y,20,'#31254f');rect(x,y,20,2,'#ffb399')}
  // Cosmo Clock wheel
  const cx=614,cy=165,r=49;
  for(let a=0;a<48;a++){
    const angle=a*Math.PI/24,x=cx+Math.cos(angle)*r,y=cy+Math.sin(angle)*r;
    line(cx,cy,x,y,a%3?'#80416c':'#f78a99',.95);
    circle(x,y,1.9,'#382350');circle(x,y-1,1.1,'#ffdfac')
  }
  for(let rr of [44,48,13])circle(cx,cy,rr,'none','#502754',1.6);
  circle(cx,cy,45.5,'none','#ffbe9b',1.2);circle(cx,cy,7,'#ffbf9e','#44234e',3);
  for(let d of [-1,1])line(cx,cy+3,cx+d*21,224,'#33234c',4);
  for(let x=380;x<900;x+=18)tower(x,207+~~(rnd()*18),20,'#201d43');
  rect(0,225,900,75,'url(#bay)');rect(0,224,900,5,'#171a37');
  for(let i=0;i<440;i++){
    const y=230+~~(rnd()*70),x=~~(rnd()*900),c=Math.abs(x-557)<(y-204)*.95?'#ffa18e':rnd()>.6?'#e07d9e':'#1d1c4a';
    rect(x,y,~~(rnd()*32)+2,rnd()*1.8+.4,c,rnd()*.65+.24)
  }
  for(let x of [422,468,528,562,587,613,674,727,806,851])for(let i=0;i<13;i++)rect(x+~~(rnd()*14),230+~~(rnd()*58),~~(rnd()*11)+2,1.6,'#ffc59a',.64);
  path('M900 259L852 265L830 270L789 270L776 276L739 277L727 285L679 286L653 300H900Z','#171732');
  for(let x of [815,865]){line(x,278,x,236,'#191731',2);line(x,236,x-9,236,'#191731',2);circle(x-9,238,2,'#ffcc95')}
  return art+'</svg>'
}
// Original panoramic illustrations — one bespoke scene per collection volume.
function neonBeginningsScene(){
  let s=1047;const rnd=()=>((s=s*16807%2147483647)/2147483647);
  let a='<defs>'+
    '<linearGradient id="nbSky" x2="0" y2="1"><stop stop-color="#14102b"/><stop offset=".35" stop-color="#3c1b5e"/><stop offset=".68" stop-color="#b6377a"/><stop offset="1" stop-color="#ff8a65"/></linearGradient>'+
    '<linearGradient id="nbSun" x2="0" y2="1"><stop stop-color="#fff099"/><stop offset=".48" stop-color="#ff7e5f"/><stop offset="1" stop-color="#d63384"/></linearGradient>'+
    '<linearGradient id="nbGround" x2="0" y2="1"><stop stop-color="#1d1138"/><stop offset="1" stop-color="#0d0a1c"/></linearGradient>'+
    '<radialGradient id="nbGlow"><stop stop-color="#ff6bb5" stop-opacity=".65"/><stop offset="1" stop-color="#ff6bb5" stop-opacity="0"/></radialGradient></defs>';
  a+='<rect width="900" height="300" fill="url(#nbSky)"/>';
  a+='<circle cx="585" cy="175" r="205" fill="url(#nbGlow)"/>';
  for(let i=0;i<90;i++)a+='<circle cx="'+~~(rnd()*900)+'" cy="'+~~(rnd()*120)+'" r="'+(rnd()>.9?1.3:.55)+'" fill="#ffe6fb" opacity="'+(0.4+rnd()*0.6).toFixed(2)+'"/>';
  // Striped retro-wave sun
  a+='<circle cx="585" cy="168" r="76" fill="url(#nbSun)"/>';
  for(let j=0;j<8;j++)a+='<rect x="502" y="'+(156+j*8.5)+'" width="166" height="'+(1.5+j*0.55)+'" fill="#6a245d" opacity=".88"/>';
  // Distant jagged synth mountains
  a+='<path d="M0 205 L75 154 L145 186 L230 132 L318 190 L405 148 L475 205 Z" fill="#2c1648"/>';
  a+='<path d="M685 205 L748 150 L822 178 L900 136 L900 205 Z" fill="#251340"/>';
  // Low skyline silhouette along the horizon
  for(let x=0;x<900;){
    const w=14+~~(rnd()*24),h=12+~~(rnd()*34),y=205-h;
    a+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="#1c1133"/>';
    if(rnd()>.55)a+='<rect x="'+(x+3)+'" y="'+(y+4)+'" width="3" height="2" fill="#46f0e8" opacity=".7"/>';
    if(rnd()>.6)a+='<rect x="'+(x+w-6)+'" y="'+(y+9)+'" width="3" height="2" fill="#ff74c6" opacity=".65"/>';
    x+=w+2;
  }
  // Perspective neon grid floor
  a+='<rect y="205" width="900" height="95" fill="url(#nbGround)"/>';
  a+='<line x1="0" y1="205" x2="900" y2="205" stroke="#53f6ff" stroke-width="1.8" opacity=".85"/>';
  for(let i=0;i<9;i++){const y=205+Math.pow(i/8,1.9)*95;a+='<line x1="0" y1="'+y.toFixed(1)+'" x2="900" y2="'+y.toFixed(1)+'" stroke="#df4cb8" stroke-width="'+(0.6+i*0.1).toFixed(2)+'" opacity="'+(0.28+i*0.06).toFixed(2)+'"/>'}
  for(let k=-10;k<=10;k++){a+='<line x1="'+(585+k*36)+'" y1="205" x2="'+(585+k*128)+'" y2="300" stroke="#7d4dff" stroke-width="0.9" opacity=".48"/>'}
  return a;
}
function tokyoAfterDarkScene(){
  let s=2089;const rnd=()=>((s=s*16807%2147483647)/2147483647);
  let a='<defs>'+
    '<linearGradient id="tdSky" x2="0" y2="1"><stop stop-color="#0b1024"/><stop offset=".48" stop-color="#1d1b3d"/><stop offset=".85" stop-color="#452344"/><stop offset="1" stop-color="#7a2c44"/></linearGradient>'+
    '<linearGradient id="tdStreet" x2="0" y2="1"><stop stop-color="#2c1730"/><stop offset=".35" stop-color="#141126"/><stop offset="1" stop-color="#090812"/></linearGradient>'+
    '<radialGradient id="tdHaze"><stop stop-color="#ff6b57" stop-opacity=".42"/><stop offset="1" stop-color="#ff6b57" stop-opacity="0"/></radialGradient></defs>';
  a+='<rect width="900" height="300" fill="url(#tdSky)"/>';
  a+='<ellipse cx="620" cy="222" rx="280" ry="120" fill="url(#tdHaze)"/>';
  // Tall misty back skyline
  for(let x=0;x<900;){
    const w=20+~~(rnd()*34),h=65+~~(rnd()*125),y=235-h;
    a+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="#171630"/>';
    for(let yy=y+8;yy<226;yy+=8)for(let xx=x+4;xx<x+w-5;xx+=7)if(rnd()>.62)a+='<rect x="'+xx+'" y="'+yy+'" width="3.2" height="2" fill="'+['#ffd180','#ff758f','#6ee7ff','#ffe6b3'][~~(rnd()*4)]+'" opacity="'+(0.35+rnd()*0.45).toFixed(2)+'"/>';
    x+=w+3;
  }
  // Iconic coral-red Tokyo Tower silhouette
  a+='<path d="M620 44 L624 44 L630 112 L646 186 L674 235 L650 235 L635 196 L609 196 L594 235 L570 235 L598 186 L614 112 Z" fill="#d9444c"/>';
  a+='<rect x="610" y="106" width="24" height="10" rx="1.5" fill="#fff0c9" opacity=".92"/>';
  a+='<rect x="598" y="168" width="48" height="9" rx="1.5" fill="#ffbe76" opacity=".88"/>';
  a+='<line x1="622" y1="44" x2="622" y2="20" stroke="#ff7a7a" stroke-width="2"/><circle cx="622" cy="19" r="2.2" fill="#ffe6e6"/>';
  for(let y=66;y<188;y+=24)a+='<rect x="'+(612-(y-66)*0.12).toFixed(1)+'" y="'+y+'" width="'+(20+(y-66)*0.24).toFixed(1)+'" height="2.6" fill="#ffdfc2" opacity=".78"/>';
  // Darker foreground towers + neon signs
  const fg=[[390,145,42],[442,118,38],[705,126,46],[762,102,44],[818,138,52]];
  for(const [x,y,w] of fg){
    a+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+(235-y)+'" fill="#0f0e21"/>';
    for(let yy=y+8;yy<226;yy+=7)for(let xx=x+5;xx<x+w-6;xx+=8)if(rnd()>.44)a+='<rect x="'+xx+'" y="'+yy+'" width="4" height="2.1" fill="'+['#ffca7a','#ff5e7e','#48d1ff','#fff1c2'][~~(rnd()*4)]+'" opacity=".85"/>';
  }
  a+='<rect x="448" y="156" width="5" height="44" rx="2" fill="#ff4d7d" opacity=".92"/>';
  a+='<rect x="748" y="142" width="5" height="54" rx="2" fill="#4de2ff" opacity=".9"/>';
  a+='<rect x="812" y="170" width="4" height="36" rx="2" fill="#ffbe55" opacity=".88"/>';
  // Rain-slicked street reflection
  a+='<rect y="235" width="900" height="65" fill="url(#tdStreet)"/>';
  for(let i=0;i<110;i++){
    const x=~~(rnd()*900),y=238+~~(rnd()*60),w=6+~~(rnd()*28);
    const c=Math.abs(x-622)<60?'#ff5c66':rnd()>.55?'#49d8ff':'#ffba6b';
    a+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="1.5" fill="'+c+'" opacity="'+(0.22+rnd()*0.48).toFixed(2)+'"/>';
  }
  // Diagonal rain streaks
  for(let i=0;i<72;i++){const x=~~(rnd()*920),y=~~(rnd()*245),l=12+~~(rnd()*24);a+='<line x1="'+x+'" y1="'+y+'" x2="'+(x-l*0.25).toFixed(1)+'" y2="'+(y+l)+'" stroke="#cfe6ff" stroke-width=".75" opacity="'+(0.12+rnd()*0.18).toFixed(2)+'"/>'}
  return a;
}
function pacificCoastScene(){
  let s=3071;const rnd=()=>((s=s*16807%2147483647)/2147483647);
  let a='<defs>'+
    '<linearGradient id="pcSky" x2="0" y2="1"><stop stop-color="#19668f"/><stop offset=".34" stop-color="#47a8bd"/><stop offset=".68" stop-color="#f7b267"/><stop offset="1" stop-color="#f4845f"/></linearGradient>'+
    '<linearGradient id="pcSea" x2="0" y2="1"><stop stop-color="#e8946e"/><stop offset=".26" stop-color="#28899f"/><stop offset=".7" stop-color="#144f6b"/><stop offset="1" stop-color="#0d2f42"/></linearGradient>'+
    '<linearGradient id="pcSun" x2="0" y2="1"><stop stop-color="#fff9cf"/><stop offset="1" stop-color="#ffaa64"/></linearGradient>'+
    '<radialGradient id="pcHalo"><stop stop-color="#ffe5a3" stop-opacity=".75"/><stop offset="1" stop-color="#ff9966" stop-opacity="0"/></radialGradient></defs>';
  a+='<rect width="900" height="300" fill="url(#pcSky)"/>';
  a+='<circle cx="595" cy="182" r="180" fill="url(#pcHalo)"/>';
  a+='<circle cx="595" cy="176" r="56" fill="url(#pcSun)"/>';
  // Soft coastal clouds
  for(let i=0;i<16;i++){const x=~~(rnd()*900),y=38+~~(rnd()*105),w=45+~~(rnd()*110);a+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+(3+rnd()*4).toFixed(1)+'" rx="3" fill="#ffe6c4" opacity="'+(0.22+rnd()*0.3).toFixed(2)+'"/>'}
  // Distant coastal headland
  a+='<path d="M0 198 Q120 156 260 176 Q360 190 438 198 Z" fill="#35586d" opacity=".72"/>';
  a+='<path d="M690 198 Q785 138 900 152 L900 198 Z" fill="#234254"/>';
  // Shimmering Pacific Ocean
  a+='<rect y="198" width="900" height="102" fill="url(#pcSea)"/>';
  for(let i=0;i<130;i++){
    const y=202+~~(rnd()*94),spread=(y-190)*1.35,x=595+(rnd()*2-1)*spread;
    a+='<rect x="'+(x-14).toFixed(1)+'" y="'+y+'" width="'+(12+rnd()*36).toFixed(1)+'" height="'+(1+rnd()*1.8).toFixed(1)+'" fill="#ffd599" opacity="'+(0.28+rnd()*0.52).toFixed(2)+'"/>';
  }
  // Sweeping highway cliff & curve on right
  a+='<path d="M510 300 Q650 250 770 232 Q840 222 900 218 L900 300 Z" fill="#162e3d"/>';
  a+='<path d="M555 300 Q680 256 790 237 Q850 228 900 225" fill="none" stroke="#ffd8a3" stroke-width="2" stroke-dasharray="10 9" opacity=".68"/>';
  // Iconic swaying palm tree silhouettes
  const palm=(px,py,h,lean)=>{
    const tx=px+lean,ty=py-h;
    a+='<path d="M'+px+' '+py+' Q'+(px+lean*0.35)+' '+(py-h*0.55)+' '+tx+' '+ty+'" fill="none" stroke="#102430" stroke-width="6.5" stroke-linecap="round"/>';
    for(const [dx,dy,cx,cy] of [[-54,-8,-24,-24],[-46,18,-22,-4],[-18,-36,-6,-24],[24,-34,12,-24],[52,-12,26,-26],[44,16,22,-4],[8,24,10,8]]){
      a+='<path d="M'+tx+' '+ty+' Q'+(tx+cx)+' '+(ty+cy)+' '+(tx+dx)+' '+(ty+dy)+'" fill="none" stroke="#102430" stroke-width="4.2" stroke-linecap="round"/>';
    }
  };
  palm(732,262,158,-34);palm(820,250,186,-42);palm(496,304,116,26);
  return a;
}
function neonJazzExpressScene(){
  let s=4099;const rnd=()=>((s=s*16807%2147483647)/2147483647);
  let a='<defs>'+
    '<linearGradient id="njSky" x2="0" y2="1"><stop stop-color="#0d1833"/><stop offset=".48" stop-color="#1d3560"/><stop offset=".82" stop-color="#39597e"/><stop offset="1" stop-color="#7c6e5c"/></linearGradient>'+
    '<linearGradient id="njRiver" x2="0" y2="1"><stop stop-color="#223659"/><stop offset=".5" stop-color="#132038"/><stop offset="1" stop-color="#0a1120"/></linearGradient>'+
    '<linearGradient id="njBeam" x1="0" x2="1"><stop stop-color="#ffe7a6" stop-opacity=".85"/><stop offset="1" stop-color="#ffe7a6" stop-opacity="0"/></linearGradient></defs>';
  a+='<rect width="900" height="300" fill="url(#njSky)"/>';
  for(let i=0;i<75;i++)a+='<circle cx="'+~~(rnd()*900)+'" cy="'+~~(rnd()*120)+'" r="'+(rnd()>.92?1.3:.55)+'" fill="#e8f1ff" opacity="'+(0.35+rnd()*0.55).toFixed(2)+'"/>';
  // Warm jazz-club moon
  a+='<circle cx="758" cy="76" r="24" fill="#fff0bd"/>';
  // Distant city silhouette
  for(let x=0;x<900;){const w=18+~~(rnd()*30),h=24+~~(rnd()*72),y=188-h;a+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="#182747"/>';for(let yy=y+6;yy<182;yy+=7)for(let xx=x+3;xx<x+w-4;xx+=6)if(rnd()>.66)a+='<rect x="'+xx+'" y="'+yy+'" width="2.8" height="1.6" fill="#ffcf75" opacity=".72"/>';x+=w+3}
  // River
  a+='<rect y="220" width="900" height="80" fill="url(#njRiver)"/>';
  // Elevated arched steel viaduct
  a+='<rect y="182" width="900" height="11" fill="#101a2e"/>';
  for(let ax=20;ax<900;ax+=116){
    a+='<path d="M'+ax+' 240 L'+ax+' 193 L'+(ax+116)+' 193 L'+(ax+116)+' 240 L'+(ax+98)+' 240 A40 36 0 0 0 '+(ax+18)+' 240 Z" fill="#142138" stroke="#2c456e" stroke-width="1"/>';
  }
  // Express train streaking across the viaduct with warm gold windows
  a+='<path d="M295 162 L690 162 Q710 162 716 178 L716 183 L295 183 Z" fill="#e6ecf5"/>';
  a+='<rect x="295" y="175" width="420" height="4.5" fill="#d99a2b"/>';
  for(let cx=308;cx<694;cx+=19){
    a+='<rect x="'+cx+'" y="166" width="13" height="6.8" rx="1.2" fill="#ffd97a"/>';
  }
  a+='<path d="M716 168 L885 152 L885 190 L716 180 Z" fill="url(#njBeam)"/>';
  a+='<line x1="120" y1="178" x2="294" y2="178" stroke="#ff5c66" stroke-width="2.6" opacity=".72"/>';
  a+='<line x1="60" y1="174" x2="294" y2="174" stroke="#ffd878" stroke-width="1.4" opacity=".5"/>';
  // Golden train reflections on the dark water
  for(let i=0;i<95;i++){
    const x=290+~~(rnd()*460),y=228+~~(rnd()*68),w=8+~~(rnd()*28);
    a+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="1.6" fill="'+(rnd()>.35?'#ffcf75':'#63a4ff')+'" opacity="'+(0.22+rnd()*0.5).toFixed(2)+'"/>';
  }
  return a;
}
function velvetSignalScene(){
  let s=6197;const rnd=()=>((s=s*16807%2147483647)/2147483647);
  let a='<defs>'+
    '<linearGradient id="vsSky" x2="0" y2="1"><stop stop-color="#0b0c1c"/><stop offset=".38" stop-color="#21183c"/><stop offset=".72" stop-color="#4e2b59"/><stop offset="1" stop-color="#23485c"/></linearGradient>'+
    '<linearGradient id="vsWater" x2="0" y2="1"><stop stop-color="#234154"/><stop offset=".45" stop-color="#14182e"/><stop offset="1" stop-color="#080914"/></linearGradient>'+
    '<radialGradient id="vsGlow"><stop stop-color="#6ae4e0" stop-opacity=".46"/><stop offset=".45" stop-color="#c274ff" stop-opacity=".22"/><stop offset="1" stop-color="#c274ff" stop-opacity="0"/></radialGradient></defs>';
  a+='<rect width="900" height="300" fill="url(#vsSky)"/>';
  for(let i=0;i<110;i++)a+='<circle cx="'+~~(rnd()*900)+'" cy="'+~~(rnd()*170)+'" r="'+(rnd()>.92?1.3:.5)+'" fill="#ede6ff" opacity="'+(0.3+rnd()*0.6).toFixed(2)+'"/>';
  // Crescent moon
  a+='<circle cx="385" cy="70" r="20" fill="#f7e8ff"/><circle cx="394" cy="64" r="18" fill="#1b1533"/>';
  // Glowing radio transmission rings centered on tower tip
  a+='<circle cx="618" cy="84" r="190" fill="url(#vsGlow)"/>';
  for(let r=24;r<=180;r+=26){
    a+='<circle cx="618" cy="84" r="'+r+'" fill="none" stroke="'+(r%52===0?'#c87cff':'#63ebe6')+'" stroke-width="'+(r<90?1.6:1.1)+'" opacity="'+(0.78-r/255).toFixed(2)+'"/>';
  }
  // Soft layered velvet hills
  a+='<path d="M0 218 Q160 176 340 202 Q510 226 675 182 Q790 152 900 186 L900 232 L0 232 Z" fill="#17142b"/>';
  a+='<path d="M0 226 Q240 198 480 220 Q690 236 900 208 L900 238 L0 238 Z" fill="#110f21"/>';
  // Tall late-night broadcast tower on the ridge
  a+='<path d="M618 84 L604 226 M618 84 L632 226" stroke="#d5c8f2" stroke-width="2" fill="none" opacity=".85"/>';
  for(let y=108;y<220;y+=18){const hw=(y-84)*0.095;a+='<line x1="'+(618-hw).toFixed(1)+'" y1="'+y+'" x2="'+(618+hw).toFixed(1)+'" y2="'+y+'" stroke="#8e82b8" stroke-width="1.2" opacity=".72"/>'}
  a+='<circle cx="618" cy="84" r="4" fill="#7ff7f2"/><circle cx="618" cy="84" r="2" fill="#ffffff"/>';
  // Small glowing studio cabin windows at tower base
  a+='<rect x="572" y="206" width="24" height="14" rx="2" fill="#1f1b38"/><rect x="576" y="210" width="6" height="4" fill="#ffbe76" opacity=".9"/><rect x="585" y="210" width="6" height="4" fill="#ffbe76" opacity=".78"/>';
  // Dark water with subtle analog waveform reflections
  a+='<rect y="232" width="900" height="68" fill="url(#vsWater)"/>';
  for(let i=0;i<140;i++){
    const x=~~(rnd()*900),y=236+~~(rnd()*60),w=6+~~(rnd()*34);
    const c=Math.abs(x-618)<130?(rnd()>.45?'#63ebe6':'#c87cff'):'#2a3254';
    a+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="1.5" fill="'+c+'" opacity="'+(0.2+rnd()*0.52).toFixed(2)+'"/>';
  }
  return a;
}
const artworkDefs=node('div');
artworkDefs.style.cssText='position:absolute;width:0;height:0;overflow:hidden';
const SCENES=[
  {id:'scene_neon',svg:neonBeginningsScene(),crop:'64%'},
  {id:'scene_tokyo',svg:tokyoAfterDarkScene(),crop:'69%'},
  {id:'scene_coast',svg:pacificCoastScene(),crop:'66%'},
  {id:'scene_jazz',svg:neonJazzExpressScene(),crop:'64%'},
  {id:'skyline',svg:harbour().replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,''),crop:'74%'},
  {id:'scene_velvet',svg:velvetSignalScene(),crop:'68%'}
];
artworkDefs.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 300">'+
  SCENES.map(sc=>'<g id="'+sc.id+'">'+sc.svg+'</g>').join('')+'</svg>';
document.body.append(artworkDefs);
function artwork(i,cls){
  const idx=Math.max(0,i);
  const sc=SCENES[idx%SCENES.length];
  const cycle=Math.floor(idx/SCENES.length);
  const el=node('div',undefined,cls);
  el.setAttribute('aria-hidden','true');
  el.innerHTML='<svg viewBox="0 0 900 300" preserveAspectRatio="none"><use href="#'+sc.id+'"/></svg>';
  el.style.setProperty('--shift',(cycle?((cycle*137.5)%360).toFixed(0):0)+'deg');
  el.style.setProperty('--crop',sc.crop);return el
}
const nav=node('nav'),header=one('header'),brand=node('h1','NetMD'),device=node('button',undefined,'device');
brand.prepend(ico('brand'));brand.append(node('span','Studio'));header.replaceChildren(brand,nav,device);
const views={},tabs={};
function openView(name){
  for(const key of Object.keys(views)){views[key].hidden=key!==name;tabs[key].setAttribute('aria-pressed',String(key===name))}
  document.body.dataset.view=name;updateStatus();window.scrollTo(0,0);if(name==='Collection')revealVolume();if(name==='Walkman'&&typeof window.__netmdRefreshLcd==='function')window.__netmdRefreshLcd()
}
for(const key of ['Collection','Fetch','Record','Walkman','Sessions']){
  const v=views[key]=node('div',undefined,'view');v.id=key.toLowerCase()+'View';
  tabs[key]=button(key,key,()=>openView(key));nav.append(tabs[key]);main.append(v);
  if(key!=='Collection'&&key!=='Fetch')v.append(node('div',undefined,'view-head'));
  if(key!=='Collection'&&key!=='Fetch')v.firstChild.append(node('h2',key));
}
const fetchDot=node('span',undefined,'nav-dot');fetchDot.hidden=true;tabs.Fetch.append(fetchDot);
window.__netmdUpdateDownloadBadge=active=>{fetchDot.hidden=!active};
window.__netmdViews=views;
window.__netmdOpenView=openView;
window.__netmdIcon=ico;
device.onclick=()=>openView('Walkman');device.title='Walkman controls';
const hero=one('.hero'),contents=one('.disc-list'),log=one('.logbox');
main.prepend($('notice'),$('status'));contents.open=log.open=true;
const recDiscBar=node('div',undefined,'rec-disc-bar'),recDiscInfo=node('div',undefined,'rec-disc-info');
const recLcd=node('div',undefined,'rec-lcd'),recLcdTop=node('div','NET MD · LP2','rec-lcd-top'),recLcdVp=node('div',undefined,'rec-lcd-vp'),recLcdTrack=node('div',undefined,'rec-lcd-track'),recLcdMain=node('span','NO DISC','rec-lcd-main'),recLcdCopy=node('span','','rec-lcd-main');
recLcdCopy.hidden=true;recLcdTrack.append(recLcdMain,recLcdCopy);recLcdVp.append(recLcdTrack);recLcd.append(recLcdTop,recLcdVp);
const recDiscDot=node('span',undefined,'rec-disc-dot'),recDiscText=node('span','No disc connected');
const recDiscActions=node('div',undefined,'row');recDiscActions.style.gap='8px';
const recConnectBtn=node('button','Connect / reload disc','primary');recConnectBtn.type='button';recConnectBtn.onclick=()=>act('inspect');
const recDisconnectBtn=node('button','Disconnect','ghost');recDisconnectBtn.type='button';recDisconnectBtn.onclick=()=>act('disconnect');
recDiscInfo.append(recLcd,recDiscDot,recDiscText);
recDiscActions.append(recConnectBtn,recDisconnectBtn);
recDiscBar.append(recDiscInfo,recDiscActions);
views.Record.append(recDiscBar,one('.workspace'),diffPanel,one('.bottom'));
let lastRecLcdKey='';
function updateRecLcd(){
  const mode=($('mode')?.value||'lp2').toUpperCase();
  const top=disc?(disc.disc.trackCount+' TRK · '+fmt(disc.disc.left/512)):'NET MD · '+mode;
  const main=disc?((disc.disc.title||'UNTITLED').trim().toUpperCase()):'NO DISC';
  recLcdTop.textContent=top;
  if(main===lastRecLcdKey)return;
  lastRecLcdKey=main;
  recLcdTrack.classList.remove('marquee');
  recLcdMain.textContent=main;
  recLcdCopy.textContent=main;
  recLcdCopy.hidden=true;
  requestAnimationFrame(()=>{
    const vpW=recLcdVp.clientWidth||220;
    const w=recLcdMain.getBoundingClientRect().width;
    if(w>vpW-4){
      const gap=32,shift=Math.ceil(w+gap);
      recLcdCopy.style.marginLeft=gap+'px';
      recLcdCopy.hidden=false;
      recLcdTrack.style.setProperty('--rec-shift','-'+shift+'px');
      recLcdTrack.style.setProperty('--rec-dur',Math.max(5.5,(shift/26)+1.6).toFixed(2)+'s');
      recLcdTrack.classList.add('marquee');
    }
  });
}
views.Walkman.append(hero,playback,contents,$('ex610Shelf'));views.Sessions.append(recoveryPanel,log);
$('title').placeholder='Enter disc title';$('inspect').classList.add('primary');
one('.hero p').textContent='Close other NetMD apps before connecting via USB.';
$('add').classList.add('primary');
const player=node('aside',undefined,'player');
player.append(previewLabel,audio,button('Close preview','close',()=>{audio.pause();audio.removeAttribute('src');audio.load();player.hidden=true},'square'));
player.hidden=true;audio.addEventListener('loadstart',()=>player.hidden=false);document.body.append(player);
const panel=views.Collection,head=node('div',undefined,'collection-head'),search=node('input'),searchWrap=node('div',undefined,'finder');
search.type='search';search.placeholder='Search collection';search.setAttribute('aria-label','Search collection');searchWrap.append(ico('search'),search);
const save=button('Save disc','save',saveDisc),refresh=button('Refresh catalog','refresh',loadCatalog,'square');
save.id='catalogSave';save.disabled=true;head.append(node('h2','Collection'),searchWrap,refresh,save);
const feedback=node('p','','muted'),feature=node('section',undefined,'feature'),artDrawer=node('section',undefined,'art-drawer'),split=node('div',undefined,'split'),vols=node('div',undefined,'volumes'),detail=node('section',undefined,'detail');
artDrawer.hidden=true;
feedback.setAttribute('role','status');split.append(vols,detail);panel.append(head,feedback,feature,artDrawer,split);
let rows=[],current=null,active=null,libraryRef=null,queueButton=null,artOpenFor=null,artVersion=Date.now();
function coverUrl(v){return v&&v.coverFile?'/api/artwork?token='+encodeURIComponent(token)+'&id='+encodeURIComponent(v.id)+'&v='+artVersion:''}
function renderArtDrawer(v,localFiles){
  artDrawer.replaceChildren();
  if(artOpenFor!==v.id){artDrawer.hidden=true;return}
  artDrawer.hidden=false;
  const top=node('div',undefined,'row');top.style.justifyContent='space-between';
  top.append(node('h3','Fetch album art & metadata'),button('Close','close',()=>{artOpenFor=null;artDrawer.hidden=true},'ghost'));
  const form=node('div',undefined,'row');form.style.gap='8px';
  const input=node('input');input.type='search';input.style.flex='1 1 240px';input.placeholder='Artist, album, or track name';
  const first=v.tracks[0];
  input.value=first?(first.artist&&first.song?first.artist+' '+first.song:first.title):clean(v.title);
  const searchBtn=node('button','Search','primary');searchBtn.type='button';
  const status=node('small','Searches iTunes first, then MusicBrainz / Cover Art Archive. Saved locally for offline use.','muted');
  const resultsBox=node('div',undefined,'art-grid');
  form.append(input,searchBtn);
  if(localFiles.length){
    const embedBtn=node('button','Use embedded track art','ghost');embedBtn.type='button';
    embedBtn.onclick=async()=>{
      embedBtn.disabled=true;status.textContent='Extracting cover from '+localFiles[0].name+'…';
      try{
        const res=await api('metadata/apply-local-cover',{volumeId:v.id,file:localFiles[0].file});
        rows=res.catalog;artVersion=Date.now();artOpenFor=null;render();
        feedback.textContent='Saved embedded cover art for '+v.title+'.';
      }catch(e){status.textContent=e.message;embedBtn.disabled=false}
    };
    form.append(embedBtn);
  }
  async function runSearch(){
    const q=input.value.trim();if(!q)return;
    searchBtn.disabled=true;status.textContent='Searching album metadata…';resultsBox.replaceChildren();
    try{
      const data=await api('metadata/search',{query:q});
      if(!data.results?.length){status.textContent='No matching covers found. Try a shorter artist or album name.';return}
      status.textContent=data.results.length+' match'+(data.results.length===1?'':'es')+' found.';
      for(const r of data.results){
        const card=node('div',undefined,'art-card');
        const img=node('img');img.src=r.artworkUrl;img.alt=r.album||r.title||'Album cover';img.loading='lazy';
        img.onerror=()=>{img.style.visibility='hidden'};
        const meta=[r.artist,r.year,r.source].filter(Boolean).join(' · ');
        const useBtn=node('button','Use cover');useBtn.type='button';
        useBtn.onclick=async()=>{
          useBtn.disabled=true;useBtn.textContent='Saving…';
          try{
            const res=await api('metadata/apply-cover',{volumeId:v.id,artworkUrl:r.artworkUrl,source:r.source,album:r.album,artist:r.artist,year:r.year});
            rows=res.catalog;artVersion=Date.now();artOpenFor=null;render();
            feedback.textContent='Saved album art for '+v.title+'.';
          }catch(e){status.textContent=e.message;useBtn.disabled=false;useBtn.textContent='Use cover'}
        };
        card.append(img,node('strong',r.album||r.title||'Untitled'),node('small',meta),useBtn);
        resultsBox.append(card);
      }
    }catch(e){status.textContent=e.message}finally{searchBtn.disabled=false}
  }
  searchBtn.onclick=runSearch;
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();runSearch()}};
  artDrawer.append(top,form,status,resultsBox);
}
const clean=s=>s.replace(/^\d+\s*[-–—]\s*/,'').trim();
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/\s*[-–—]\s*unknown artist$/,'').replace(/[^\p{L}\p{N}]/gu,'');
const total=v=>v.tracks.every(t=>Number.isFinite(t.duration))?v.tracks.reduce((s,t)=>s+t.duration,0):NaN;
const runtime=v=>{const t=Math.round(total(v)/60)*60;return !Number.isFinite(t)?'':(t>=3600?Math.floor(t/3600)+'h ':'')+Math.floor(t%3600/60)+'m'};
const count=(n,word='track')=>n+' '+word+(n===1?'':'s');
function findFile(t,volumeTitle,trackIdx){
  const parts=t.title.split(/\s+[-–—]\s+/),keys=[norm(t.title)];
  if(parts.length===2)keys.push(norm(parts[1]+' '+parts[0]));
  if(t.song)keys.push(norm(t.song));
  const exact=library.filter(l=>keys.includes(norm(l.name))||keys.includes(norm(clean(l.name))));
  if(exact.length===1)return exact[0];
  if(volumeTitle){
    const folderKey=norm(clean(volumeTitle));
    const inFolder=library.filter(l=>norm(clean(l.folder))===folderKey);
    const hit=inFolder.filter(l=>keys.includes(norm(l.name))||keys.includes(norm(clean(l.name))));
    if(hit.length===1)return hit[0];
    if(t.song){
      const songKey=norm(t.song);
      const songHit=inFolder.filter(l=>norm(clean(l.name)).includes(songKey));
      if(songHit.length===1)return songHit[0];
    }
    if(Number.isInteger(trackIdx)){
      const prefix=String(trackIdx+1).padStart(2,'0');
      const numHit=inFolder.filter(l=>new RegExp('^0*'+String(trackIdx+1)+'\\s*[-._\\s]').test(l.name)&&!inFolder.some(x=>x!==l&&x.name.startsWith(prefix+' ')));
      if(numHit.length===1)return numHit[0];
    }
  }
  return null;
}
function preview(t,f,playlist){
  if(Array.isArray(playlist)&&playlist.length)window.__netmdActivePlaylist=playlist;
  previewLabel.textContent=t.title;audio.src='/api/audio?token='+encodeURIComponent(token)+'&file='+encodeURIComponent(f.file);audio.play().catch(e=>{if(e.name!=='AbortError')notice(e.message)})
}
async function enqueue(files){
  if(busy||adding)return;
  const fresh=[...new Set(files.map(f=>f.file))].filter(f=>!queue.some(q=>q.file===f));
  if(!fresh.length){openView('Record');return}
  try{
    adding=true;stats();const probed=await api('probe',{files:fresh});
    if(busy)throw Error('A recording started. Add the tracks when it finishes.');
    queue.push(...probed.filter(t=>!queue.some(q=>q.file===t.file)));persist();openView('Record')
  }catch(e){notice(e.message)}finally{adding=false;stats()}
}
function download(v){
  const text=[v.title,v.kind==='disc'?'Captured disc':'Playlist · estimated times','',...v.tracks.map((t,i)=>String(i+1).padStart(2,'0')+'. '+t.title+'   '+fmt(Math.round(t.duration)))].join('\n');
  const url=URL.createObjectURL(new Blob([text+'\n'],{type:'text/plain;charset=utf-8'})),a=node('a');
  a.href=url;a.download=v.title.replace(/[<>:"/\\|?*]/g,'')+' - Tracklist.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
function revealVolume(){
  const selected=vols.querySelector('[aria-pressed=true]');
  if(selected&&vols.scrollWidth>vols.clientWidth)vols.scrollLeft=selected.offsetLeft-(vols.clientWidth-selected.offsetWidth)/2
}
vols.onscroll=()=>vols.style.setProperty('--scroll',vols.scrollLeft+'px');
const narrow=matchMedia('(max-width:740px)');
narrow.addEventListener('change',revealVolume);
function render(){
  const q=search.value.trim().toLowerCase(),match=s=>s.toLowerCase().includes(q);
  const filtered=rows.filter(v=>match(v.title)||v.tracks.some(t=>match(t.title)));
  active=filtered.find(v=>v.id===current)||filtered[0];queueButton=null;
  vols.replaceChildren();feature.replaceChildren();detail.replaceChildren();feature.hidden=split.hidden=!active;
  if(!active){feedback.textContent=q?'No matches. Try another artist, song or volume.':'Save a connected disc to start your collection.';return}
  feedback.textContent='';
  const vh=node('div',undefined,'sectionhead');vh.append(node('h3','Volumes'),node('span',String(filtered.length),'badge'));vols.append(vh);
  for(const v of filtered){
    const i=rows.indexOf(v),card=node('button',undefined,'volume'),label=node('span',undefined,'vlabel');
    label.append(node('strong',clean(v.title)),node('small',count(v.tracks.length)+' · '+runtime(v)));
    const thumb=coverUrl(v)?(()=>{const box=node('div',undefined,'cover'),img=node('img');img.src=coverUrl(v);img.alt='';box.append(img);return box})():artwork(i,'cover');
    card.append(thumb,label,node('span',String(i+1).padStart(2,'0'),'index'));
    card.setAttribute('aria-label','Open '+v.title);card.setAttribute('aria-pressed',String(active===v));
    card.onclick=()=>{current=v.id;if(artOpenFor&&artOpenFor!==v.id)artOpenFor=null;render()};vols.append(card)
  }
  revealVolume();
  const v=active,i=rows.indexOf(v),copy=node('div',undefined,'copy'),actions=node('div',undefined,'row');
  const tracks=v.tracks.map((t,idx)=>({t,i:idx,file:findFile(t,v.title,idx)})),local=tracks.filter(r=>r.file).map(r=>r.file);
  const localPlaylist=tracks.filter(r=>r.file).map(r=>({file:r.file.file,title:r.t.title}));
  const eyebrow=node('div','VOL. '+String(i+1).padStart(2,'0')+'  ·  '+(v.kind==='disc'?'Saved disc':'Playlist'),'eyebrow');
  copy.append(eyebrow,node('h2',clean(v.title)),node('div',[count(tracks.length),runtime(v),local.length+' on this PC'].filter(Boolean).join('   ·   '),'meta'));
  if(localPlaylist.length){
    const playAllBtn=button('Play','play',()=>preview({title:localPlaylist[0].title},{file:localPlaylist[0].file},localPlaylist),'primary');
    actions.append(playAllBtn);
  }
  queueButton=button('Queue '+local.length+' local '+(local.length===1?'track':'tracks'),'plus',()=>enqueue(local),localPlaylist.length?'glass':'primary');
  queueButton.disabled=busy||adding||!local.length;
  if(local.length)actions.append(queueButton);
  const importBtn=button('Import URLs','Fetch',()=>{
    if(typeof window.__netmdOpenFetchFolder==='function')window.__netmdOpenFetchFolder(v.title);
    else openView('Fetch');
  },v.kind==='playlist'&&!local.length?'primary':'glass');
  actions.append(importBtn);
  actions.append(button('Album art','image',()=>{artOpenFor=artOpenFor===v.id?null:v.id;renderArtDrawer(v,local)},'glass'));
  actions.append(button('Export list','download',()=>download(v),'glass'));copy.append(actions);
  feature.append(artwork(i,'panorama'),copy);
  if(coverUrl(v)){
    const hc=node('div',undefined,'hero-cover'),img=node('img');
    img.src=coverUrl(v);img.alt=clean(v.title)+' cover art';hc.append(img);feature.append(hc);
  }
  renderArtDrawer(v,local);
  const dh=node('div',undefined,'sectionhead'),legend=node('span','On this PC','legend');
  dh.append(node('h3','Tracklist'),legend);detail.append(dh);
  const table=node('div',undefined,'tracklist'),th=node('div',undefined,'columns');
  th.append(node('span','#'),node('span','Title'),node('span','Artist'),ico('clock'));table.append(th);
  for(const {t,i,file} of tracks){
    if(!match(v.title)&&!match(t.title))continue;
    const tr=node('div',undefined,'songline'),parts=t.title.replace(/ - Unknown Artist$/i,'').split(/\s+[-–—]\s+/);
    const reverse=file?norm(parts.at(-1)+parts[0])===norm(file.name):
      v.id==='01'&&!/^(Tears For Fears|Platinum Best)/.test(t.title)||v.id==='02'&&/^(SEXY ROBOT|First Light|Yume no Tsuzuki|Midnight Driver|Adventure|Tokai|Chinese Restaurant|I'm in Love)\b/i.test(t.title);
    const artist=t.artist||(parts.length>1?(reverse?parts.pop():parts.shift()):''),name=t.song||parts.join(' - ');
    const song=node('span',name,'songtitle');song.title=t.title;
    tr.append(node('span',String(i+1).padStart(2,'0'),'index'));
    if(file){tr.classList.add('local');song.append(button('Play '+t.title+' on PC','play',()=>preview(t,file,localPlaylist),'square listen'))}
    tr.append(song,node('span',artist||'—','artist'),node('span',fmt(Math.round(t.duration)),'time'));table.append(tr)
  }
  detail.append(table)
}
async function loadCatalog(){
  try{rows=await api('catalog');if(current===null)current=(rows.findLast(v=>v.kind==='playlist')||rows.at(-1))?.id;render()}
  catch(e){feedback.textContent='Catalog unavailable. '+e.message}
}
async function saveDisc(){
  if(busy||!disc)return;
  const d=disc.disc;let title=d.title?.trim();
  if(!title){openView('Walkman');notice('Name the connected disc before saving its list.');$('title').focus();return}
  if(rows.some(v=>v.kind==='playlist'&&norm(clean(v.title))===norm(clean(title))))title=title.slice(0,113)+' (disc)';
  save.disabled=true;
  try{
    rows=await api('catalog',{title,tracks:d.groups.flatMap(g=>g.tracks.map(t=>({title:t.title||'Untitled',duration:t.duration/512})))});
    search.value='';current=rows.find(v=>norm(clean(v.title))===norm(clean(title)))?.id;render();feedback.textContent='Saved '+title+' to this PC.'
  }catch(e){notice(e.message)}finally{save.disabled=busy||!disc}
}
search.oninput=render;
function updateStatus(){ $('status').hidden=!busy&&!$('status').classList.contains('error')&&(document.body.dataset.view==='Collection'||document.body.dataset.view==='Fetch') }
const oldStats=stats;stats=function(){
  oldStats();save.disabled=busy||!disc;
  device.classList.toggle('online',!!disc);device.textContent=disc?.device||'Connect Walkman';
  recDiscBar.classList.toggle('online',!!disc);
  recConnectBtn.disabled=busy;
  recConnectBtn.className=disc?'':'primary';
  recDisconnectBtn.hidden=!disc;
  recDisconnectBtn.disabled=busy||!disc;
  if(disc){
    const d=disc.disc;
    recDiscText.replaceChildren(node('strong',d.title||'Untitled MiniDisc'),document.createTextNode(' · '+d.trackCount+' track'+(d.trackCount===1?'':'s')+' · '+fmt(d.left/512)+' SP remaining'));
  }else{
    recDiscText.textContent='No disc connected';
  }
  updateRecLcd();
  if(library!==libraryRef){libraryRef=library;if(rows.length)render()}
  if(queueButton)queueButton.disabled=busy||adding;
  updateStatus();
};
openView('Collection');loadCatalog()
})();
