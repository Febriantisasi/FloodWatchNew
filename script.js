// FloodWatch - ThingSpeak Channel 3610695
// Konfigurasi field mengikuti sketch sensor: Field 1 = jarak sensor ke permukaan air (cm).
// Ubah FIELD_DISTANCE jika sketch ESP8266 mengirim jarak pada field lain.
const CONFIG = {
  channelId: "3610695",
  results: 100,
  refreshMs: 15000,
  fieldDistance: "field1",
  // Kedalaman acuan: jarak sensor ke dasar/titik nol air. Sesuaikan dengan instalasi nyata.
  referenceDepthCm: 60,
  // Kategori default berdasarkan tinggi air (bukan jarak mentah):
  // Aman <= 2 cm; Waspada >2 sampai 50 cm; Bahaya >50 cm.
  safeMaxCm: 2,
  warningMaxCm: 50
};

let chart;
let currentRows = [];
let lastNotifiedStatus = "safe";

function classify(level) {
  if (!Number.isFinite(level) || level < 0) return {key:"invalid", label:"Tidak valid", message:"Data sensor tidak valid atau belum tersedia.", symbol:"?", level:"DATA INVALID"};
  if (level <= CONFIG.safeMaxCm) return {key:"safe", label:"Aman", message:"Ketinggian air masih berada pada kategori aman.", symbol:"✓", level:"AMAN"};
  if (level <= CONFIG.warningMaxCm) return {key:"warning", label:"Waspada", message:"Ketinggian air meningkat. Pantau kondisi secara berkala.", symbol:"!", level:"WASPADA"};
  return {key:"danger", label:"Bahaya", message:"Ketinggian air melewati ambang bahaya. Segera lakukan tindakan keselamatan.", symbol:"⚠", level:"BAHAYA"};
}
function fmt(value, digits=1) { return Number.isFinite(value) ? value.toFixed(digits) : "—"; }
function parseFeed(feed) {
  const distance = Number(feed[CONFIG.fieldDistance]);
  const valid = feed[CONFIG.fieldDistance] !== null && feed[CONFIG.fieldDistance] !== "" && Number.isFinite(distance) && distance >= 0;
  // Tinggi air dihitung dari kedalaman acuan dikurangi jarak sensor ke permukaan.
  const level = valid ? Math.max(0, CONFIG.referenceDepthCm - distance) : NaN;
  return {time:new Date(feed.created_at), distance:valid?distance:NaN, level, raw:feed};
}
function rateBetween(a,b) {
  if (!a || !b || !Number.isFinite(a.level) || !Number.isFinite(b.level)) return NaN;
  const minutes = (b.time-a.time)/60000;
  return minutes > 0 ? (b.level-a.level)/minutes : NaN;
}
function setText(id, value) { document.getElementById(id).textContent = value; }
function showError(message) { const box=document.getElementById("errorBox"); box.hidden=false; box.textContent=message; }
function hideError() { document.getElementById("errorBox").hidden=true; }

async function enableNotifications() {
  if (!("Notification" in window)) { alert("Browser ini tidak mendukung notifikasi."); return; }
  const permission = await Notification.requestPermission();
  if (permission === "granted") {
    document.getElementById("notifyButton").textContent = "✓ Notifikasi aktif";
    new Notification("FloodWatch", {body:"Notifikasi peringatan banjir telah diaktifkan."});
  } else {
    alert("Izin notifikasi belum diberikan. Ubah izin notifikasi untuk situs ini melalui pengaturan browser.");
  }
}
function notifyRisk(status, level) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  if ((status.key === "warning" || status.key === "danger") && status.key !== lastNotifiedStatus) {
    new Notification(`Peringatan FloodWatch: ${status.label}`, {
      body: `Ketinggian air terukur ${fmt(level)} cm. ${status.message}`,
      tag: "floodwatch-risk"
    });
  }
  lastNotifiedStatus = status.key;
}
function render(rows) {
  currentRows = rows;
  const valid = rows.filter(r=>Number.isFinite(r.level));
  const latest = valid[valid.length-1];
  if (!latest) { setText("waterLevel","—"); setText("distance","—"); setText("riskStatus","Belum ada data valid"); showError("Data jarak belum ditemukan. Pastikan ESP8266 mengirim nilai jarak ke ThingSpeak Field 1 dan channel dapat dibaca secara publik."); return; }
  hideError();
  const status = classify(latest.level);\n  notifyRisk(status, latest.level);
  const previous = valid.length>1 ? valid[valid.length-2] : null;
  const rate = rateBetween(previous, latest);
  setText("waterLevel",fmt(latest.level)); setText("distance",fmt(latest.distance));
  setText("riseRate",fmt(rate,2)); setText("rateNote",Number.isFinite(rate)?(rate>0?"Air sedang naik":rate<0?"Air sedang turun":"Ketinggian relatif tetap"):"Belum cukup data");
  setText("levelNote",`Kategori ${status.label.toLowerCase()} · acuan ${CONFIG.referenceDepthCm} cm`);
  setText("riskStatus",status.label); setText("riskMessage",status.message); setText("riskLevel",status.level); setText("statusSymbol",status.symbol);
  const banner=document.getElementById("statusBanner"); banner.className=`status-banner ${status.key}`;
  const dot=document.getElementById("connectionDot").parentElement; dot.classList.add("online"); setText("connectionText","Terhubung ke ThingSpeak");
  setText("lastUpdate",latest.time.toLocaleString("id-ID",{dateStyle:"medium",timeStyle:"medium"}));
  setText("nextUpdate","Pembaruan otomatis setiap 15 detik");
  setText("dataCount",String(rows.length));
  const counts={safe:0,warning:0,danger:0};
  valid.forEach(r=>counts[classify(r.level).key]++);
  setText("safeCount",counts.safe); setText("warningCount",counts.warning); setText("dangerCount",counts.danger);
  renderChart(rows); renderTable(rows);
}
function renderChart(rows) {
  const chronological=rows.filter(r=>Number.isFinite(r.level));
  const labels=chronological.map(r=>r.time.toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit"}));
  const values=chronological.map(r=>Number(r.level.toFixed(2)));
  const ctx=document.getElementById("levelChart");
  if(chart) chart.destroy();
  chart=new Chart(ctx,{type:"line",data:{labels,datasets:[{label:"Ketinggian air (cm)",data:values,borderColor:"#2476e8",backgroundColor:"rgba(36,118,232,.10)",fill:true,tension:.32,pointRadius:2,pointHoverRadius:5,borderWidth:2}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>`${c.parsed.y} cm`}}},scales:{x:{grid:{display:false},ticks:{maxTicksLimit:7,color:"#94a0b2",font:{size:10}}},y:{beginAtZero:true,grid:{color:"#edf1f6"},ticks:{color:"#94a0b2",font:{size:10},callback:v=>v+" cm"}}}}});
}
function renderTable(rows) {
  const body=document.getElementById("historyBody");
  const latestFirst=[...rows].reverse().slice(0,15);
  body.innerHTML="";
  latestFirst.forEach((r,i)=>{
    const prev=[...rows].reverse()[i+1];
    const rate=prev?rateBetween(prev,r):NaN;
    const s=classify(r.level);
    const tr=document.createElement("tr");
    const cells=[r.time.toLocaleString("id-ID"),fmt(r.distance),fmt(r.level),fmt(rate,2)];
    cells.forEach(v=>{const td=document.createElement("td");td.textContent=v;tr.appendChild(td);});
    const td=document.createElement("td"); const tag=document.createElement("span");tag.className=`tag ${s.key}`;tag.textContent=s.label;td.appendChild(tag);tr.appendChild(td);body.appendChild(tr);
  });
}
async function loadData() {
  try {
    const url=`https://api.thingspeak.com/channels/${CONFIG.channelId}/feeds.json?results=${CONFIG.results}`;
    const response=await fetch(url,{cache:"no-store"});
    if(!response.ok) throw new Error(`ThingSpeak merespons HTTP ${response.status}`);
    const json=await response.json();
    if(!json.feeds || !json.feeds.length) throw new Error("Belum ada data pada channel ThingSpeak.");
    const rows=json.feeds.map(parseFeed).filter(r=>!Number.isNaN(r.time.getTime()));
    render(rows);
  } catch(err) {
    document.getElementById("connectionDot").parentElement.classList.remove("online");
    setText("connectionText","Koneksi bermasalah");
    showError(`Tidak dapat mengambil data ThingSpeak. ${err.message}. Pastikan channel bersifat Public atau tambahkan Read API Key melalui konfigurasi yang aman.`);
  }
}
document.getElementById("refreshButton").addEventListener("click",loadData);\ndocument.getElementById("notifyButton").addEventListener("click",enableNotifications);
loadData();
setInterval(loadData,CONFIG.refreshMs);
