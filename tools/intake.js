/* ছবি আনার সুবিধা: ক্যামেরা, পেস্ট, ফোন থেকে QR দিয়ে পাঠানো।
   মূল স্ক্রিপ্টের পরে চলে; cards, MODE, MULTI, redraw, sync, msg, names, EN, nf, faceCrop সেখান থেকে আসে। */
(()=>{
const T=(bn,en)=>{EN[nf(bn)]=en;return bn};
const $=s=>document.querySelector(s);
const css=document.createElement('style');
css.textContent=`
#phModal,#sendView{position:fixed;inset:0;display:none;z-index:55}
#phModal{background:rgba(0,0,0,.6);align-items:center;justify-content:center;padding:12px;overflow:auto}
#phModal .mbox{text-align:center;max-width:340px}
#qrCv{width:auto;height:auto;max-width:100%;border:0;box-shadow:none;cursor:default;image-rendering:pixelated}
#sendView{z-index:70;background:var(--bg);padding:20px;overflow:auto}
#sendView h1{font-size:1.25rem}
#sendView .row{margin:12px 0}
label.btn.p{background:var(--ac);color:var(--ac-tx);border-color:var(--ac)}
#sCnt{font-weight:600}
`;
document.head.appendChild(css);

/* ---------- ছবি ঘরে বসানো ---------- */
function loadImg(blob){
  return new Promise((res,rej)=>{const u=URL.createObjectURL(blob),i=new Image();
    i.onload=()=>res(i);i.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('img'))};i.src=u});
}
async function place(blob){
  const im=await loadImg(blob);
  if(MODE==='fill'&&MULTI.length){
    const t={img:im,orig:im,r:0,fine:0,zoom:1,br:0,ct:0,bw:false,sh:0,sig:false,ox:0,oy:0,mw:cards[0].mw,mh:cards[0].mh};
    MULTI.push(t);await faceCrop(t,true);
    $('#mcnt').textContent=MULTI.length+' ছবি';redraw();
    msg.textContent=T('ছবি যোগ হয়েছে ✓','Photo added ✓');return;
  }
  const two=!(MODE==='fill'||MODE==='a4');
  let i=0;
  if(cards[0].img&&two&&!cards[1].img)i=1;
  const c=cards[i];
  c.img=im;c.orig=im;c.r=0;c.fine=0;c.zoom=1;c.ox=c.oy=0;
  sync();redraw();
  msg.textContent=names[i]+' — '+T('ছবি বসেছে ✓','photo placed ✓');
}
const fail=()=>{msg.textContent=T('ছবিটি খোলা যায়নি। অন্য ছবি দিন।','Could not open this photo. Try another.')};
const run=b=>place(b).catch(fail);

/* ---------- ছবি আনুন প্যানেল ---------- */
const hint=T('কম্পিউটারে Ctrl+V চেপেও ছবি পেস্ট করা যায়। ছবি প্রথম খালি ঘরে বসবে।','On a computer you can also press Ctrl+V. The photo goes into the first empty slot.');
const pn=document.createElement('div');pn.className='panel';pn.style.marginBottom='14px';
pn.innerHTML=`<h2>${T('ছবি আনুন','Bring a photo')}</h2>
<div class="row"><label class="btn">${T('📷 ক্যামেরা থেকে তুলুন','📷 Take with camera')}<input type="file" accept="image/*" capture="environment" id="camIn"></label>
<button id="pasteBtn">${T('📋 পেস্ট করুন','📋 Paste')}</button>
<button id="phoneBtn">${T('📱 ফোন থেকে ছবি আনুন','📱 Get photos from phone')}</button></div>
<p class="note" id="phSt">${hint}</p>`;
ctl.prepend(pn);

$('#camIn').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)run(f)};
document.addEventListener('paste',e=>{
  const it=[...(e.clipboardData?e.clipboardData.items:[])].find(x=>x.type.startsWith('image/'));
  if(!it)return;const f=it.getAsFile();if(f){e.preventDefault();run(f)}
});
$('#pasteBtn').onclick=async()=>{
  try{
    for(const it of await navigator.clipboard.read()){
      const ty=it.types.find(t=>t.startsWith('image/'));
      if(ty){await place(await it.getType(ty));return}
    }
    msg.textContent=T('ক্লিপবোর্ডে কোনো ছবি পাওয়া যায়নি।','No image found on the clipboard.');
  }catch(e){
    msg.textContent=T('পেস্ট করা যায়নি। কম্পিউটারে Ctrl+V চাপুন, অথবা ছবি বাছুন।','Could not paste. Press Ctrl+V on a computer, or choose a photo.');
  }
};

/* ---------- ফোন থেকে কম্পিউটারে (QR + WebRTC) ---------- */
const PUB='https://mahabubcomputers.github.io/mahabub-computers/tools/';
const BASE=()=>/^https?:$/.test(location.protocol)&&!/^(localhost|127\.|10\.|192\.168\.)/.test(location.hostname)?location.href.split('#')[0]:PUB;
const rid=()=>{const a=new Uint8Array(10),s='abcdefghjkmnpqrstuvwxyz23456789';crypto.getRandomValues(a);return 'mc'+[...a].map(x=>s[x%s.length]).join('')};
async function shrink(file,max=2400,q=.9){
  const im=await loadImg(file),s=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight));
  const c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*s);c.height=Math.round(im.naturalHeight*s);
  c.getContext('2d').drawImage(im,0,0,c.width,c.height);
  return new Promise(r=>c.toBlob(r,'image/jpeg',q));
}

const ph=document.createElement('div');ph.id='phModal';
ph.innerHTML=`<div class="mbox"><b>${T('ফোন থেকে ছবি আনুন','Get photos from phone')}</b>
<p class="note" id="phHelp"></p><canvas id="qrCv" width="240" height="240"></canvas>
<p class="note" id="phMsg"></p>
<p class="note" id="phUrl" style="word-break:break-all;user-select:all"></p>
<p class="note">${T('ছবি এনক্রিপ্টেড সংযোগে ফোন থেকে কম্পিউটারে যায়, কোথাও জমা থাকে না। যুক্ত করতে দুই ডিভাইসেই ইন্টারনেট লাগবে।','Photos travel from the phone to this computer over an encrypted connection and are not stored anywhere. Both devices need internet to connect.')}</p>
<div class="row" style="justify-content:center"><button id="phClose">${T('বন্ধ করুন','Close')}</button><button id="phStop">${T('বিচ্ছিন্ন করুন','Disconnect')}</button></div></div>`;
document.body.appendChild(ph);

let peer=null,conn=null;
const setSt=t=>{$('#phSt').textContent=t};
function stopPhone(){
  try{conn&&conn.close()}catch(e){}try{peer&&peer.destroy()}catch(e){}
  peer=conn=null;setSt(hint);ph.style.display='none';
}
function drawQR(text){
  const q=qrcode(0,'M');q.addData(text);q.make();
  const n=q.getModuleCount(),m=4,s=6,cv=$('#qrCv');
  cv.width=cv.height=(n+2*m)*s;
  const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);x.fillStyle='#000';
  for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))x.fillRect((c+m)*s,(r+m)*s,s,s);
}
function onData(d){
  const raw=d&&d.t==='img'?d.data:null;
  const u8=raw instanceof ArrayBuffer?new Uint8Array(raw):(ArrayBuffer.isView(raw)?new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength):null);
  if(!u8||u8.length>20e6)return;
  place(new Blob([u8],{type:'image/jpeg'}))
    .then(()=>conn&&conn.send({t:'ok'}),()=>{fail();conn&&conn.send({t:'bad'})});
}
function startPhone(){
  if(typeof Peer==='undefined'||typeof qrcode==='undefined'){msg.textContent=T('এই সুবিধা এখন চালু করা যাচ্ছে না। ইন্টারনেট দেখে পেজ রিফ্রেশ করুন।','This feature could not start. Check internet and refresh the page.');return}
  stopPhone();
  const id=rid();
  $('#phHelp').textContent=T('ফোনের ক্যামেরা দিয়ে এই QR স্ক্যান করুন, তারপর ফোনে ছবি তুলে পাঠান।','Scan this QR with your phone camera, then take photos on the phone and send.');
  $('#phMsg').textContent=T('সংযোগ তৈরি হচ্ছে…','Getting ready…');
  $('#qrCv').style.display='none';ph.style.display='flex';
  peer=new Peer(id);
  peer.on('open',()=>{
    const link=BASE()+'#send='+id;drawQR(link);$('#phUrl').textContent=link;
    $('#qrCv').style.display='';
    $('#phMsg').textContent=T('ফোনের অপেক্ষায়…','Waiting for the phone…');
  });
  peer.on('connection',c=>{
    if(conn&&conn.open){c.close();return}
    conn=c;
    c.on('open',()=>{
      $('#qrCv').style.display='none';
      $('#phHelp').textContent=T('ফোন যুক্ত হয়েছে। ফোনে ছবি তুলে পাঠান, ছবি এখানে নিজে বসে যাবে।','Phone connected. Take photos on the phone; they appear here.');
      $('#phMsg').textContent='';
      setSt(T('📱 ফোন যুক্ত আছে। ফোনে ছবি তুললেই এখানে বসবে।','📱 Phone connected. Photos you send appear here.'));
      setTimeout(()=>{if(conn&&conn.open)ph.style.display='none'},1500);
    });
    c.on('data',onData);
    c.on('close',()=>{conn=null;setSt(T('ফোনের সংযোগ বন্ধ হয়েছে।','Phone disconnected.'))});
  });
  peer.on('error',e=>{
    $('#phMsg').textContent=T('সংযোগ করা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।','Could not connect. Check internet and try again.');
    setSt(hint);
  });
}
$('#phoneBtn').onclick=()=>{if(peer&&conn&&conn.open){ph.style.display='flex'}else startPhone()};
$('#phClose').onclick=()=>{ph.style.display='none'};
$('#phStop').onclick=stopPhone;

/* ---------- ফোনের দিক: QR খুললে পাঠানোর পেজ ---------- */
const mm=location.hash.match(/^#send=([a-z0-9]{6,40})$/i);
if(mm){
  const id=mm[1],v=document.createElement('div');v.id='sendView';v.style.display='block';
  v.innerHTML=`<h1>${T('ফোন থেকে ছবি পাঠান','Send photos from this phone')}</h1>
<p class="note" id="sSt"></p>
<div class="row"><label class="btn p">${T('📷 ক্যামেরা','📷 Camera')}<input type="file" accept="image/*" capture="environment" id="sCam"></label>
<label class="btn">${T('🖼️ গ্যালারি','🖼️ Gallery')}<input type="file" accept="image/*" multiple id="sGal"></label></div>
<p id="sCnt"></p>
<div class="row"><button id="sRe">${T('আবার যুক্ত হন','Reconnect')}</button><button id="sUse">${T('এই ফোনেই টুল ব্যবহার করুন','Use the tool on this phone')}</button></div>`;
  document.body.appendChild(v);
  let sp=null,sc=null,sent=0,tot=0;
  const st=t=>{$('#sSt').textContent=t};
  const cnt=()=>{$('#sCnt').textContent=sent+' / '+tot+' '+T('ছবি পৌঁছেছে','photos delivered')};
  const connect=()=>{
    try{sp&&sp.destroy()}catch(e){}
    if(typeof Peer==='undefined'){st(T('এই সুবিধা চালু করা যাচ্ছে না।','This feature could not start.'));return}
    st(T('কম্পিউটারের সাথে যুক্ত হচ্ছে…','Connecting to the computer…'));
    sp=new Peer();
    sp.on('open',()=>{
      sc=sp.connect(id,{reliable:true});
      sc.on('open',()=>st(T('✓ কম্পিউটারের সাথে যুক্ত। ছবি তুলে পাঠান।','✓ Connected to the computer. Take and send photos.')));
      sc.on('data',d=>{if(d&&d.t==='ok'){sent++;cnt()}else if(d&&d.t==='bad')st(T('একটি ছবি কম্পিউটারে খোলা যায়নি।','One photo could not be opened on the computer.'))});
      sc.on('close',()=>{sc=null;st(T('সংযোগ বন্ধ হয়েছে। "আবার যুক্ত হন" চাপুন।','Connection closed. Press Reconnect.'))});
    });
    sp.on('error',e=>st(e&&e.type==='peer-unavailable'
      ?T('কম্পিউটারে এই QR আর চালু নেই। কম্পিউটারে আবার "ফোন থেকে ছবি আনুন" চেপে নতুন QR স্ক্যান করুন।','This QR is no longer active. On the computer press "Get photos from phone" again and scan the new QR.')
      :T('সংযোগ করা যায়নি। ইন্টারনেট দেখে "আবার যুক্ত হন" চাপুন।','Could not connect. Check internet and press Reconnect.')));
  };
  const send=async files=>{
    for(const f of files){
      if(!sc||!sc.open){st(T('কম্পিউটারের সাথে যুক্ত নেই। "আবার যুক্ত হন" চাপুন।','Not connected. Press Reconnect.'));return}
      tot++;cnt();
      try{const b=await shrink(f);sc.send({t:'img',data:await b.arrayBuffer()})}
      catch(e){tot--;cnt();st(T('ছবিটি পাঠানো যায়নি।','Could not send this photo.'))}
    }
  };
  $('#sCam').onchange=e=>{const f=[...e.target.files];e.target.value='';send(f)};
  $('#sGal').onchange=e=>{const f=[...e.target.files];e.target.value='';send(f)};
  $('#sRe').onclick=connect;
  $('#sUse').onclick=()=>{try{sp&&sp.destroy()}catch(e){}v.remove()};
  connect();
}

if(LANG==='en')walk(document.body);
})();
