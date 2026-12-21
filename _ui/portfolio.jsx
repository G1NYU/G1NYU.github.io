import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { GlassButton, GlassLayer, GlassTabs } from '@/components/liquid-glass'

for (const host of document.querySelectorAll('[data-optic]')) {
  const contents = [...host.childNodes]
  const Copy = host.matches('div') ? 'div' : 'span'
  host.dataset.glassHost = ''
  createRoot(host).render(
    <>
      <GlassLayer material={host.dataset.optic} tint={host.matches('.panel') ? .89 : .68} blur={7} swell={host.matches('button, a')} />
      <Copy className="optic-copy" ref={el => { el?.append(...contents) }} />
    </>
  )
}

const gallery = document.getElementById('tsugi-gallery')
const screens = [...gallery.querySelectorAll('.screen-picker a')].map(link => ({
  src: link.getAttribute('href'),
  fr: { label: link.querySelector('.fr').textContent, alt: link.dataset.altFr },
  en: { label: link.querySelector('.en').textContent, alt: link.dataset.altEn }
}))

// Feather icons, distributed under the MIT license in cv.css.
const paths = {
  expand: <><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></>,
  previous: <polyline points="15 18 9 12 15 6"/>,
  next: <polyline points="9 18 15 12 9 6"/>,
  close: <><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></>
}

function Icon({ name }) {
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
}

function Gallery() {
  const [language, setLanguage] = useState(document.documentElement.lang)
  const [active, setActive] = useState(0)
  const [zoom, setZoom] = useState(false)
  const viewer = useRef(null)
  const imageArea = useRef(null)
  const start = useRef(null)
  const current = screens[active]
  const t = (fr, en) => language === 'fr' ? fr : en
  const title = t('Captures de TSUGI', 'TSUGI screenshots')
  const expand = t('Agrandir', 'Enlarge')

  useEffect(() => {
    const root = document.documentElement
    const observer = new MutationObserver(() => setLanguage(root.lang))
    observer.observe(root, { attributeFilter: ['lang'] })
    const close = () => viewer.current.close()
    window.addEventListener('beforeprint', close)
    window.addEventListener('hashchange', close)
    return () => {
      observer.disconnect()
      window.removeEventListener('beforeprint', close)
      window.removeEventListener('hashchange', close)
    }
  }, [])

  useEffect(() => {
    if (!zoom) return
    const area = imageArea.current
    area.scrollLeft = (area.scrollWidth - area.clientWidth) / 2
    area.focus({ preventScroll: true })
  }, [zoom])

  function step(delta) {
    setZoom(false)
    setActive(index => (index + delta + screens.length) % screens.length)
  }

  function arrow(event) {
    if (zoom || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return
    event.preventDefault()
    step(event.key === 'ArrowRight' ? 1 : -1)
  }

  function open() {
    viewer.current.showModal()
  }

  const swipe = {
    onTouchStart(event) {
      start.current = event.touches.length === 1 && !zoom ? event.touches[0] : null
    },
    onTouchEnd(event) {
      if (!start.current) return
      const finger = event.changedTouches[0]
      const dx = finger.clientX - start.current.clientX
      const dy = finger.clientY - start.current.clientY
      start.current = null
      if (Math.abs(dx) > Math.max(40, Math.abs(dy) * 1.5)) step(dx < 0 ? 1 : -1)
    }
  }

  return (
    <>
      <div className="screen-picker">
        <GlassTabs size="lg" aria-label={title} className="screen-tabs" highlightClassName="lens"
          options={screens.map(screen => ({ value: screen.src, label: screen[language].label }))}
          value={current.src} onValueChange={src => setActive(screens.findIndex(screen => screen.src === src))} />
        <GlassButton size="lg" material="tinted" className="enlarge" icon={<Icon name="expand" />}
          aria-label={expand} aria-haspopup="dialog" onClick={open}>
          <span className="enlarge-label">{expand}</span>
        </GlassButton>
      </div>
      <button type="button" className="app-screen" onClick={open} aria-haspopup="dialog"
        aria-label={expand + ' · ' + current[language].alt} onKeyDown={arrow} {...swipe}>
        {screens.map((screen, index) => (
          <img key={screen.src} src={screen.src} alt={screen[language].alt} aria-hidden={active !== index}
            data-depth={(index - active + screens.length) % screens.length}
            draggable="false" width="2560" height="1405" loading={index ? 'lazy' : 'eager'} />
        ))}
      </button>
      <dialog ref={viewer} aria-label={title} className="screen-viewer" onKeyDown={arrow}
        onClose={() => setZoom(false)} onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
        <div className="viewer-bar label">
          <span aria-live="polite" aria-atomic="true">{current[language].label} · {active + 1} / {screens.length}</span>
          <GlassButton size="lg" material="tinted" aria-label={t('Précédente', 'Previous')} onClick={() => step(-1)}><Icon name="previous" /></GlassButton>
          <GlassButton size="lg" material="tinted" aria-label={t('Suivante', 'Next')} onClick={() => step(1)}><Icon name="next" /></GlassButton>
          <GlassButton size="lg" material="tinted" aria-pressed={zoom} aria-label={t('1:1 · Taille réelle', '1:1 · Actual size')}
            onClick={() => setZoom(!zoom)}>1:1</GlassButton>
          <GlassButton size="lg" material="tinted" aria-label={t('Fermer', 'Close')} onClick={() => viewer.current.close()}><Icon name="close" /></GlassButton>
        </div>
        <div className="viewer-image" ref={imageArea} data-zoom={zoom} tabIndex={zoom ? 0 : -1}
          role="region" aria-label={current[language].label} {...swipe}>
          <img key={current.src} src={current.src} alt={current[language].alt} draggable="false" />
        </div>
      </dialog>
    </>
  )
}

createRoot(gallery).render(<Gallery />)
