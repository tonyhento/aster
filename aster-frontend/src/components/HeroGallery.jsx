import { memo, useEffect, useRef } from 'react';
import './HeroGallery.css';

import hero1 from '../assets/hero/hero-1.jpg';
import hero2 from '../assets/hero/hero-2.jpg';
import hero3 from '../assets/hero/hero-3.jpg';
import hero4 from '../assets/hero/hero-4.jpg';
import hero5 from '../assets/hero/hero-5.jpg';
import hero6 from '../assets/hero/hero-6.jpg';

// Composição fixa das 6 imagens: posições soltas (não-grade) + parâmetros de
// profundidade/deriva próprios de cada uma. Constante de módulo — não é
// recriada a cada render, então a mesma referência chega em cada <HeroTile>.
// depth: 0 (mais longe) .. 1 (mais perto) — dirige translateZ, escala, blur,
// opacidade, sombra e o quanto a imagem responde ao parallax do mouse.
const TILE_CONFIG = [
  {
    id: 1, src: hero1, top: '14%', left: '11%', size: 'sm', depthRank: 'far',
    depth: 0.28, z: -220, scale: 0.82, blur: 4, opacity: 0.62, shadowAlpha: 0.1,
    rotate: -6, driftRadius: 14, driftSpeed: 0.22, phase: 0.4,
  },
  {
    id: 2, src: hero2, top: '9%', left: '54%', size: 'lg', depthRank: 'near',
    depth: 0.9, z: 20, scale: 1.05, blur: 0, opacity: 1, shadowAlpha: 0.22,
    rotate: 4, driftRadius: 10, driftSpeed: 0.3, phase: 1.6,
  },
  {
    id: 3, src: hero3, top: '22%', left: '86%', size: 'md', depthRank: 'mid',
    depth: 0.5, z: -90, scale: 0.92, blur: 2, opacity: 0.8, shadowAlpha: 0.16,
    rotate: -3, driftRadius: 16, driftSpeed: 0.25, phase: 2.8,
  },
  {
    id: 4, src: hero4, top: '64%', left: '13%', size: 'md', depthRank: 'mid',
    depth: 0.62, z: -60, scale: 0.96, blur: 1.4, opacity: 0.86, shadowAlpha: 0.18,
    rotate: 5, driftRadius: 12, driftSpeed: 0.27, phase: 3.9,
  },
  {
    id: 5, src: hero5, top: '72%', left: '52%', size: 'lg', depthRank: 'near',
    depth: 1, z: 40, scale: 1.08, blur: 0, opacity: 1, shadowAlpha: 0.24,
    rotate: -4, driftRadius: 9, driftSpeed: 0.33, phase: 5.1,
  },
  {
    id: 6, src: hero6, top: '62%', left: '88%', size: 'sm', depthRank: 'far',
    depth: 0.32, z: -200, scale: 0.84, blur: 3.6, opacity: 0.65, shadowAlpha: 0.11,
    rotate: 6, driftRadius: 15, driftSpeed: 0.23, phase: 6.3,
  },
];

// Alcance máximo (em px/graus) do parallax e do tilt 3D — escalados por
// tile.depth, então imagens "próximas" reagem mais ao mouse que as "distantes".
const PARALLAX_RANGE_X = 70;
const PARALLAX_RANGE_Y = 45;
const TILT_RANGE = 5;

// Suavização do mouse: quanto menor, mais "pesado"/suave o seguimento.
const MOUSE_LERP_FACTOR = 0.06;

const lerp = (start, end, t) => start + (end - start) * t;

// Tile individual. Props são sempre a mesma referência de objeto (TILE_CONFIG
// é constante de módulo), então o memo garante que ele nunca re-renderiza —
// toda a animação acontece depois, via mutação direta do DOM pelo ref.
const HeroTile = memo(function HeroTile({ tile, tileRef }) {
  const boxShadow = `0 ${Math.round(18 * tile.depth + 6)}px ${Math.round(40 * tile.depth + 10)}px rgba(0, 0, 0, ${tile.shadowAlpha})`;

  return (
    <div
      ref={tileRef}
      className="hero-gallery__tile"
      data-size={tile.size}
      data-depth-rank={tile.depthRank}
      style={{
        top: tile.top,
        left: tile.left,
        opacity: tile.opacity,
        filter: tile.blur ? `blur(${tile.blur}px)` : 'none',
        boxShadow,
        zIndex: Math.round(tile.depth * 10),
      }}
    >
      <img src={tile.src} alt="" className="hero-gallery__tile-img" draggable="false" />
    </div>
  );
});

function HeroGallery({ onExploreClick, onCreatePostClick }) {
  const tileRefs = useRef([]);
  const mouseTarget = useRef({ x: 0, y: 0 });
  const mouseSmooth = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return undefined;

    const handlePointerMove = (event) => {
      // Normaliza para o intervalo -0.5..0.5 a partir do centro da tela.
      mouseTarget.current.x = event.clientX / window.innerWidth - 0.5;
      mouseTarget.current.y = event.clientY / window.innerHeight - 0.5;
    };

    // Ao sair da janela, o alvo volta ao centro e o lerp cuida do retorno suave.
    const handlePointerLeave = () => {
      mouseTarget.current.x = 0;
      mouseTarget.current.y = 0;
    };

    window.addEventListener('mousemove', handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave);

    const startTime = performance.now();
    let frameId;

    const tick = (now) => {
      const elapsed = (now - startTime) / 1000;

      mouseSmooth.current.x = lerp(mouseSmooth.current.x, mouseTarget.current.x, MOUSE_LERP_FACTOR);
      mouseSmooth.current.y = lerp(mouseSmooth.current.y, mouseTarget.current.y, MOUSE_LERP_FACTOR);

      TILE_CONFIG.forEach((tile, index) => {
        const el = tileRefs.current[index];
        if (!el) return;

        // Deriva orgânica própria: seno/cosseno com velocidade e fase próprias
        // de cada tile, para o movimento nunca parecer sincronizado/robótico.
        const driftX = Math.sin(elapsed * tile.driftSpeed + tile.phase) * tile.driftRadius;
        const driftY = Math.cos(elapsed * tile.driftSpeed * 0.8 + tile.phase) * tile.driftRadius * 0.6;
        const driftRotate = Math.sin(elapsed * tile.driftSpeed * 0.5 + tile.phase) * 3;

        // Parallax + tilt 3D: proporcional à profundidade (mais perto = mais reage).
        const parallaxX = mouseSmooth.current.x * PARALLAX_RANGE_X * tile.depth;
        const parallaxY = mouseSmooth.current.y * PARALLAX_RANGE_Y * tile.depth;
        const tiltX = -mouseSmooth.current.y * TILT_RANGE * tile.depth;
        const tiltY = mouseSmooth.current.x * TILT_RANGE * tile.depth;

        // Única propriedade escrita a cada frame — opacity/blur/shadow ficam
        // fixos no style do React, então o rAF só mexe no que realmente anima.
        el.style.transform =
          `translate3d(calc(-50% + ${(driftX + parallaxX).toFixed(2)}px), calc(-50% + ${(driftY + parallaxY).toFixed(2)}px), ${tile.z}px) ` +
          `rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) rotate(${(tile.rotate + driftRotate).toFixed(2)}deg) scale(${tile.scale})`;
      });

      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('mousemove', handlePointerMove);
      document.removeEventListener('mouseleave', handlePointerLeave);
    };
  }, []);

  return (
    <section className="hero-gallery">
      <div className="hero-gallery__stage" aria-hidden="true">
        {TILE_CONFIG.map((tile, index) => (
          <HeroTile
            key={tile.id}
            tile={tile}
            tileRef={(el) => { tileRefs.current[index] = el; }}
          />
        ))}
      </div>

      <div className="hero-gallery__content">
        <span className="hero-gallery__eyebrow">Bem-vindo(a) ao Aster</span>
        <h1 className="hero-gallery__title">
          Seu universo visual<br />começa aqui.
        </h1>
        <p className="hero-gallery__subtitle">
          Siga pessoas para preencher seu feed, ou compartilhe o primeiro fragmento.
        </p>
        <div className="hero-gallery__actions">
          <button type="button" className="hero-gallery__btn hero-gallery__btn--outline" onClick={onExploreClick}>
            Explorar pessoas
          </button>
          <button type="button" className="hero-gallery__btn hero-gallery__btn--solid" onClick={onCreatePostClick}>
            + Criar Post
          </button>
        </div>
      </div>
    </section>
  );
}

export default memo(HeroGallery);
