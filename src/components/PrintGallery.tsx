import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import ridge from '../art/ridge.webp';
import tide from '../art/tide.webp';
import grove from '../art/grove.webp';

const prints = [
  { name: 'Ridge', src: ridge },
  { name: 'Tide', src: tide },
  { name: 'Grove', src: grove }
];

export function PrintGallery() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  function step(by: number) {
    setIndex(i => (i + by + prints.length) % prints.length);
  }
  useEffect(() => {
    if (paused) return;
    const timer = setTimeout(() => step(1), 16000);
    return () => clearTimeout(timer);
  }, [index, paused]);
  return <aside className="print-gallery" aria-label="Landscape prints" data-paused={paused}>
    {prints.map(({ src, name }, i) =>
      <img key={name} src={src} alt="" fetchPriority={i === 0 ? 'high' : 'low'}
        className={i === index ? 'current' : ''} />
    )}
    <div className="print-controls">
      <span>0{index + 1} / 03 &nbsp; {prints[index].name}</span>
      <button aria-label="Previous landscape" onClick={() => step(-1)}><ArrowLeft/></button>
      <button aria-label={paused ? 'Play slideshow' : 'Pause slideshow'} onClick={() => setPaused(!paused)}>
        {paused ? <Play size={19} fill="currentColor"/> : <Pause size={19} fill="currentColor"/>}
      </button>
      <button aria-label="Next landscape" onClick={() => step(1)}><ArrowRight/></button>
    </div>
  </aside>;
}
