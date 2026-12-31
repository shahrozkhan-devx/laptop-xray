import { useEffect, useRef, useState } from "react";
export const TESTS = ["Screen and dead pixels", "Keyboard", "Touchpad", "Webcam", "Microphone", "Speakers", "Ports"];
const COLORS = ["#f00", "#0f0", "#00f", "#fff", "#000"];

export default function ManualTests({ results, set }: { results: Record<string, boolean>; set: (n: string, ok: boolean) => void }) {
  const [color, setColor] = useState(-1);
  const [keys, setKeys] = useState<string[]>([]);
  const [pad, setPad] = useState("");
  const [msg, setMsg] = useState("");
  const [level, setLevel] = useState(0);
  const video = useRef<HTMLVideoElement>(null);
  const stop = useRef<() => void>(() => {});
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "Escape") setColor(-1);
      e.preventDefault();
      setKeys(k => (k.includes(e.code) ? k : [...k, e.code]));
    };
    window.addEventListener("keydown", down);
    return () => { window.removeEventListener("keydown", down); stop.current(); };
  }, []);
  async function media(kind: "video" | "audio") {
    stop.current(); setMsg("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ [kind]: true });
      let timer = 0, ctx: AudioContext | undefined;
      if (kind === "video") video.current!.srcObject = stream;
      else {
        ctx = new AudioContext();
        const an = ctx.createAnalyser(); ctx.createMediaStreamSource(stream).connect(an);
        const data = new Uint8Array(an.fftSize);
        timer = window.setInterval(() => { an.getByteTimeDomainData(data); setLevel(Math.max(...data) - 128); }, 100);
      }
      stop.current = () => { stream.getTracks().forEach(t => t.stop()); clearInterval(timer); ctx?.close(); };
    } catch (e) { setMsg(`Could not open ${kind}: ${e}`); }
  }
  function tone(pan: number) {
    const c = new AudioContext(), o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner();
    g.gain.value = 0.15; p.pan.value = pan;
    o.connect(g).connect(p).connect(c.destination); o.start(); o.stop(c.currentTime + 1); o.onended = () => c.close();
  }
  const tools: Record<string, JSX.Element> = {
    "Screen and dead pixels": <button onClick={() => { setColor(0); document.documentElement.requestFullscreen(); }}>Show colors (click to advance)</button>,
    Keyboard: <p>Press every key. {keys.length} detected: {keys.join(" ")} (Fn and some system keys cannot be detected)</p>,
    Touchpad: <div tabIndex={0} className="border h-28 p-2" onMouseMove={e => setPad(`move ${e.clientX},${e.clientY}`)} onClick={() => setPad("left click")} onContextMenu={e => { e.preventDefault(); setPad("right click"); }} onWheel={() => setPad("scroll")}>Move, click and scroll here. {pad}</div>,
    Webcam: <><button onClick={() => media("video")}>Start camera</button><video ref={video} autoPlay muted className="w-64" /></>,
    Microphone: <><button onClick={() => media("audio")}>Start microphone</button> <meter max={128} value={level} /></>,
    Speakers: <><button onClick={() => tone(-1)}>Play left</button> <button onClick={() => tone(1)}>Play right</button></>,
    Ports: <p>Plug your USB stick or a mouse into each port in turn. Do not remove the drive running this app. Check charging, HDMI and audio jack too.</p>,
  };
  return <div className="space-y-4">
    {msg && <p className="CRITICAL">{msg}</p>}
    {TESTS.map(n => <section key={n} className="border border-cyan-900 p-4 space-y-2">
      <h3 className="text-lg">{n} <span className="MANUAL">{n in results ? (results[n] ? "passed by you" : "failed by you") : "not tested"}</span></h3>
      {tools[n]}
      <div className="space-x-2"><button onClick={() => set(n, true)}>Works</button><button onClick={() => set(n, false)}>Problem</button></div>
    </section>)}
    {color >= 0 && <div className="fixed inset-0 z-50" style={{ background: COLORS[color] }}
      onClick={() => { if (color === COLORS.length - 1) { setColor(-1); document.exitFullscreen(); } else setColor(color + 1); }} />}
  </div>;
}
