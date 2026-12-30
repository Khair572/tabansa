// ---- Grafik tabungan: Candle, Arus (setoran vs penarikan), Saldo ----
function initGrafik(el,pakaiAntre){
 el.innerHTML=`<div class="bar"><h2>Grafik tabungan</h2><div class="tabs" data-k="mode" role="group" aria-label="Jenis grafik"><button data-v="candle">Candle</button><button data-v="arus">Arus</button><button data-v="saldo">Saldo</button></div><select class="inp gt" aria-label="Tahun"><option value="">Terbaru</option></select><div class="tabs" data-k="per" role="group" aria-label="Rentang"><button data-v="hari">Harian</button><button data-v="minggu">Mingguan</button><button data-v="bulan">Bulanan</button></div></div><div class="gi" aria-live="polite"></div><div class="gw" tabindex="0" role="img" aria-label="Grafik tabungan. Gunakan panah kiri dan kanan untuk membaca tiap periode."></div><p class="gk mut"></p>`;
 const w=el.querySelector(".gw"),info=el.querySelector(".gi"),ket=el.querySelector(".gk"),th=el.querySelector(".gt");
 const st={mode:"candle",per:"hari",th:""};let rows=null,bars=[],pilih=-1,geo=null,urut=0,pesan="Memuat grafik...";

 // Ambil semua transaksi per 1000 baris (batas Supabase), disimpan ringkas: [tanggal, +/- jumlah]
 async function ambil(){const out=[];for(let i=0;;i+=1000){const{data,error}=await sb.from("transaksi").select("jenis,jumlah,tanggal").order("tanggal").order("created_at").order("id").range(i,i+999);
  if(error)return{data:null,error};out.push(...data.map(r=>[r.tanggal,(r.jenis==="masuk"?1:-1)*Number(r.jumlah)]));if(data.length<1000)return{data:out,error:null}}}

 const awal=s=>{const d=new Date(s+"T00:00:00");if(st.per==="minggu")d.setDate(d.getDate()-(d.getDay()+6)%7);if(st.per==="bulan")d.setDate(1);return d};
 const maju=d=>{const n=new Date(d);if(st.per==="bulan")n.setMonth(n.getMonth()+1);else n.setDate(n.getDate()+(st.per==="minggu"?7:1));return n};
 function susun(){bars=[];if(!rows||!rows.length)return;
  const th1=st.th+"-01-01",th2=st.th+"-12-31",terakhir=rows[rows.length-1][0],kini=terakhir>hariIni()?terakhir:hariIni();
  const map={};let saldo=0,isi=rows;
  // tahun dipilih: saldo dari tahun-tahun sebelumnya menjadi saldo pembuka
  if(st.th){rows.forEach(([t,v])=>{if(t<th1)saldo+=v});isi=rows.filter(([t])=>t>=th1&&t<=th2)}
  isi.forEach(([t,v])=>{(map[iso(awal(t))]||=[]).push(v)});
  const mulai=st.th&&rows[0][0]<th1?th1:rows[0][0],akhir=awal(st.th&&th2<kini?th2:kini);
  for(let d=awal(mulai);d<=akhir;d=maju(d)){const b={d,o:saldo,h:saldo,l:saldo,m:0,k:0,n:0};
   (map[iso(d)]||[]).forEach(v=>{saldo+=v;b.n++;v>0?b.m+=v:b.k-=v;b.h=Math.max(b.h,saldo);b.l=Math.min(b.l,saldo)});b.c=saldo;bars.push(b)}
  if(!st.th)bars=bars.slice(-{hari:30,minggu:16,bulan:12}[st.per])}
 function isiTahun(){const a=rows&&rows.length?+rows[0][0].slice(0,4):0,z=a?Math.max(new Date().getFullYear(),+rows[rows.length-1][0].slice(0,4)):-1;
  let h='<option value="">Terbaru</option>';for(let t=z;a&&t>=a;t--)h+=`<option>${t}</option>`;th.innerHTML=h;th.value=st.th;if(th.value!==st.th)st.th=th.value=""}

 const pendek=n=>{const a=Math.abs(n),f=(x,s)=>x.toLocaleString("id-ID",{maximumFractionDigits:2})+s;return a>=1e9?f(n/1e9,"M"):a>=1e6?f(n/1e6,"jt"):a>=1e3?f(n/1e3,"rb"):f(n,"")};
 const lbl=(d,panjang)=>st.per==="bulan"?d.toLocaleDateString("id-ID",{month:"short",year:panjang?"numeric":"2-digit"}):(panjang&&st.per==="minggu"?"Minggu ":"")+d.toLocaleDateString("id-ID",{day:"numeric",month:"short",...(panjang&&{year:"numeric"})});

 function baca(){const b=bars[pilih];if(!b){info.innerHTML="";return}
  const s=b.c-b.o,isi=st.mode==="arus"?[["Setoran",rp(b.m),"in"],["Penarikan",rp(b.k),"out"],["Transaksi",b.n]]:st.mode==="saldo"?[["Saldo akhir",rp(b.c)],["Perubahan",(s>0?"+":s<0?"-":"")+rp(Math.abs(s)),s>0?"in":s<0?"out":""]]:[["Buka",rp(b.o)],["Tertinggi",rp(b.h),"in"],["Terendah",rp(b.l),"out"],["Tutup",rp(b.c),s>0?"in":s<0?"out":""]];
  info.innerHTML=`<strong>${lbl(b.d,true)}</strong>`+isi.map(([l,v,c])=>`<span>${l} <b class="${c||""}">${v}</b></span>`).join("")}

 function gambar(){el.querySelectorAll(".tabs button").forEach(x=>x.setAttribute("aria-pressed",st[x.parentNode.dataset.k]===x.dataset.v));
  ket.textContent={candle:"Hijau: saldo naik. Merah: saldo turun. Garis tipis menunjukkan saldo tertinggi dan terendah.",arus:"Hijau: setoran. Merah: penarikan.",saldo:"Saldo seluruh santri di akhir tiap periode."}[st.mode];
  if(!bars.length){info.innerHTML="";ket.textContent="";w.innerHTML=`<p class="empty">${rows?"Belum ada transaksi. Grafik muncul setelah setoran pertama dicatat.":pesan}</p>`;return}
  const V=w.clientWidth;if(!V)return;
  const H=V<500?210:270,L=48,T=8,B=24,W=Math.max(V,L+4+bars.length*8),pw=W-L-4,ph=H-T-B,n=bars.length;
  // sisakan minimal 8 slot agar data yang masih sedikit tidak jadi balok raksasa
  const slot=pw/Math.max(n,8),x0=L+pw-slot*n,x=i=>x0+slot*(i+.5);
  const atas=Math.max(...bars.map(b=>st.mode==="arus"?Math.max(b.m,b.k):st.mode==="saldo"?b.c:b.h),1);
  const bawah=st.mode==="candle"?Math.min(...bars.map(b=>b.l)):0;
  const kasar=(atas-bawah||atas)/4,p=10**Math.floor(Math.log10(kasar)),step=Math.max(1,[1,2,2.5,5,10].find(k=>k*p>=kasar)*p);
  const lo=Math.floor(bawah/step)*step,hi=Math.max(Math.ceil(atas/step)*step,lo+step),y=v=>T+ph*(1-(v-lo)/(hi-lo));
  let s="",sumbu="";for(let v=lo;v<=hi+step/2;v+=step){s+=`<line class="gl" x1="${L}" x2="${W-4}" y1="${y(v)}" y2="${y(v)}"/>`;sumbu+=`<text x="${L-7}" y="${y(v)+4}" text-anchor="end">${pendek(v)}</text>`}
  const tiap=Math.ceil(56/slot);for(let i=n-1;i>=0;i-=tiap)s+=`<text x="${Math.min(x(i),W-22)}" y="${H-6}" text-anchor="middle">${lbl(bars[i].d)}</text>`;
  s+=`<rect class="gs" y="${T}" width="${slot}" height="${ph}" rx="4"/>`;
  const kotak=(c,cx,lebar,a,b)=>`<rect class="${c}" x="${cx-lebar/2}" y="${a}" width="${lebar}" height="${Math.max(b-a,1.5)}" rx="2"/>`;
  if(st.mode==="candle")bars.forEach((b,i)=>{const c=b.c>b.o?"naik":b.c<b.o?"turun":"datar";s+=`<line class="${c}" x1="${x(i)}" x2="${x(i)}" y1="${y(b.h)}" y2="${y(b.l)}"/>`+kotak(c,x(i),Math.min(slot*.64,22),y(Math.max(b.o,b.c)),y(Math.min(b.o,b.c)))});
  if(st.mode==="arus"){const l=Math.min(slot*.36,14);bars.forEach((b,i)=>{if(b.m)s+=kotak("naik",x(i)-l/2-.5,l,y(b.m),y(0));if(b.k)s+=kotak("turun",x(i)+l/2+.5,l,y(b.k),y(0))})}
  if(st.mode==="saldo"){const d=bars.map((b,i)=>(i?"L":"M")+x(i)+" "+y(b.c)).join("");s+=`<path class="area" d="${d}L${x(n-1)} ${y(0)}L${x(0)} ${y(0)}Z"/><path class="garis" d="${d}"/><circle class="titik" cx="${x(n-1)}" cy="${y(bars[n-1].c)}" r="4.5"/>`}
  s+=`<g class="gy"><rect width="${L-2}" height="${H}"/>${sumbu}</g>`;
  w.innerHTML=`<svg width="${W}" height="${H}" aria-hidden="true">${s}</svg>`;w.scrollLeft=W;tempel();geo={x0,slot};sorot(pilih<0||pilih>=n?n-1:pilih)}

 const tempel=()=>w.querySelector(".gy")?.setAttribute("transform",`translate(${w.scrollLeft} 0)`);
 w.addEventListener("scroll",tempel);
 function sorot(i){pilih=Math.max(0,Math.min(bars.length-1,i));const r=w.querySelector(".gs");if(r)r.setAttribute("x",geo.x0+geo.slot*pilih);baca()}
 const tunjuk=e=>{if(bars.length&&geo)sorot(Math.floor((e.clientX-w.getBoundingClientRect().left+w.scrollLeft-geo.x0)/geo.slot))};
 w.addEventListener("pointermove",tunjuk);w.addEventListener("pointerdown",tunjuk);
 w.addEventListener("keydown",e=>{const g={ArrowLeft:-1,ArrowRight:1}[e.key];if(g&&bars.length){e.preventDefault();sorot(pilih+g);const px=geo.x0+geo.slot*pilih;if(px<w.scrollLeft+48)w.scrollLeft=px-48;else if(px+geo.slot>w.scrollLeft+w.clientWidth)w.scrollLeft=px+geo.slot-w.clientWidth}});
 el.addEventListener("click",e=>{const b=e.target.closest(".tabs button");if(!b)return;const k=b.parentNode.dataset.k;st[k]=b.dataset.v;if(k==="per"){pilih=-1;susun()}gambar()});
 th.onchange=()=>{st.th=th.value;pilih=-1;susun();gambar()};
 let lebar=0;new ResizeObserver(()=>{if(w.clientWidth!==lebar){lebar=w.clientWidth;gambar()}}).observe(w);

 async function muat(){const no=++urut,{data,error}=await cq("grafik",ambil());if(no!==urut)return;
  if(error){rows=null;pesan=errJaringan(error)?"Data grafik belum tersimpan di perangkat. Buka saat online sekali.":"Grafik belum bisa dimuat: "+esc(error.message)}
  else{rows=data;
   if(pakaiAntre){const q=obGet().filter(t=>!t.err).map(t=>[t.tanggal,(t.jenis==="masuk"?1:-1)*Number(t.jumlah)]);if(q.length)rows=[...data,...q].sort((a,b)=>a[0].localeCompare(b[0]))}}
  isiTahun();pilih=-1;susun();gambar()}
 gambar();muat();return muat}
