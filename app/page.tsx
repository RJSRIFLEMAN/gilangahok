"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import mqtt from "mqtt";
import { REGIONS, Region } from "../lib/regions";

const URL_ = process.env.NEXT_PUBLIC_MQTT_URL || "wss://broker.hivemq.com:8884/mqtt";
const TOPIC = process.env.NEXT_PUBLIC_TOPIC || "diorama-ganti-kode-unik-8x2k";
const clean = (s: string) => s.replace(/[^0-9a-f]/gi, "").toUpperCase();

export default function Page() {
  const [started, setStarted] = useState(false);
  const [broker, setBroker] = useState(false);
  const [esp, setEsp] = useState(false);
  const [uids, setUids] = useState<Record<string, string>>({});
  const [last, setLast] = useState("");
  const [active, setActive] = useState<Region | null>(null);
  const [wrong, setWrong] = useState(false);
  const [done, setDone] = useState<string[]>([]);
  const [panel, setPanel] = useState(false);
  const scanRef = useRef<(slot: string, uid: string) => void>(() => {});

  useEffect(() => {
    try { setUids(JSON.parse(localStorage.getItem("uids") || "{}")); } catch {}
    const c = mqtt.connect(URL_, { reconnectPeriod: 3000 });
    c.on("connect", () => { setBroker(true); c.subscribe([`${TOPIC}/scan`, `${TOPIC}/status`]); });
    c.on("close", () => { setBroker(false); setEsp(false); });
    c.on("message", (t, msg) => {
      if (t.endsWith("/status")) return setEsp(msg.toString() === "online");
      try {
        const d = JSON.parse(msg.toString());
        if (typeof d.slot === "string" && typeof d.uid === "string") scanRef.current(d.slot, d.uid);
      } catch {}
    });
    return () => { c.end(true); };
  }, []);

  scanRef.current = (slot, raw) => {
    const uid = clean(raw), region = REGIONS.find(x => x.id === slot);
    setLast(uid);
    if (!region || active || !started || panel) return; // panel terbuka = hanya mencatat UID
    if (uid && uids[slot] === uid) { setWrong(false); setActive(region); }
    else setWrong(true);
  };

  useEffect(() => {
    if (!wrong) return;
    const t = setTimeout(() => setWrong(false), 4000);
    return () => clearTimeout(t);
  }, [wrong]);

  const saveUid = (id: string, v: string) => setUids(old => {
    const n = { ...old, [id]: clean(v) };
    try { localStorage.setItem("uids", JSON.stringify(n)); } catch {}
    return n;
  });
  const finish = useCallback((id: string) => setDone(d => d.includes(id) ? d : [...d, id]), []);

  return (
    <main>
      <header>
        <h1>Rumah Adat Nusantara</h1>
        <p><span className={broker ? "on" : "off"}>Server {broker ? "tersambung" : "terputus"}</span>
          <span className={esp ? "on" : "off"}>ESP32 {esp ? "online" : "offline"}</span>
          <b>Bintang {done.length}/6</b>
          <button onClick={() => setPanel(!panel)}>Pengaturan</button></p>
      </header>

      <section className="grid">
        {REGIONS.map((x, i) => (
          <article key={x.id} style={{ background: x.color }}>
            <small>Slot {i + 1}</small><h2>{x.name}</h2><p>{x.house}</p>
            {done.includes(x.id) && <strong>★ Selesai</strong>}
          </article>
        ))}
      </section>
      <p className="hint">Tempelkan kartu pada gambar rumah adat yang sesuai.</p>

      {panel && (
        <aside>
          <h3>UID kartu dan simulasi</h3>
          <p>UID terakhir terbaca: <code>{last || "belum ada"}</code></p>
          {REGIONS.map(x => (
            <div className="row" key={x.id}>
              <label>{x.name}<input value={uids[x.id] || ""} placeholder="mis. A1B2C3D4" onChange={e => saveUid(x.id, e.target.value)} /></label>
              <button disabled={!last} onClick={() => saveUid(x.id, last)}>Pakai UID terakhir</button>
              <button onClick={() => { setActive(x); setWrong(false); setPanel(false); }}>Simulasi RFID Benar</button>
              <button onClick={() => { setPanel(false); setWrong(true); }}>Simulasi RFID Salah</button>
            </div>
          ))}
          <button onClick={() => setDone([])}>Reset bintang</button>
        </aside>
      )}

      {active && <Player key={active.id} region={active} onCorrect={finish} onClose={() => setActive(null)} />}
      {wrong && (
        <div className="wrong" role="alert">
          <div>✕</div><h2>SALAH, COBA LAGI YA</h2>
          <button onClick={() => setWrong(false)}>Coba lagi</button>
        </div>
      )}
      {!started && <div className="start"><button onClick={() => setStarted(true)}>Mulai belajar</button></div>}
    </main>
  );
}

function Player({ region, onCorrect, onClose }: { region: Region; onCorrect: (id: string) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const asked = useRef(false);
  const [quiz, setQuiz] = useState(false);
  const [pick, setPick] = useState<number | null>(null);
  const [missing, setMissing] = useState(false);
  const ask = () => { if (asked.current) return; asked.current = true; video.current?.pause(); setQuiz(true); };
  const right = pick === region.answer;
  const resume = () => { setQuiz(false); video.current?.play().catch(() => {}); };

  return (
    <div className="player">
      <h2>{region.name}: {region.house}</h2>
      {missing ? (
        <div className="empty"><p>Video belum ada di public{region.video}</p>
          <button onClick={ask}>Tes kuis</button></div>
      ) : (
        <video ref={video} src={region.video} autoPlay playsInline controls
          onTimeUpdate={e => { if (e.currentTarget.currentTime >= region.quizAt) ask(); }}
          onEnded={() => { if (asked.current) onClose(); else ask(); }}
          onError={() => setMissing(true)} />
      )}
      {quiz && (
        <div className="quiz">
          <h3>{region.q}</h3>
          {region.options.map((o, i) => (
            <button key={o} disabled={right} className={pick === i ? (right ? "good" : "bad") : ""}
              onClick={() => { setPick(i); if (i === region.answer) onCorrect(region.id); }}>{o}</button>
          ))}
          {pick !== null && <p role="status">{right ? "Benar! Kamu dapat bintang." : "Belum tepat, pilih jawaban lain."}</p>}
          {right && <button onClick={missing || video.current?.ended ? onClose : resume}>Lanjutkan</button>}
        </div>
      )}
      <button onClick={onClose}>Kembali ke peta</button>
    </div>
  );
}
