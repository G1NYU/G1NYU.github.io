const root = document.documentElement
const mast = document.querySelector('.mast')
const menu = document.getElementById('menu')
const intro = document.getElementById('introduction')
const contact = document.getElementById('contact')
const jobs = [...document.querySelectorAll('.job')]
const links = [...document.querySelectorAll('#contents a')]
const sections = links.map(link => document.querySelector(link.hash))
const description = document.querySelector('meta[name=description]')
const french = { title: document.title, description: description.content }
const english = {
  title: 'William Gaugirard | Portfolio and CV',
  description: 'Explore TSUGI, digital product design and visual work by William Gaugirard, a graphic designer based in Liège. Read his CV and get in touch about your project.'
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const designer = () => root.dataset.view === 'designer'
const easing = getComputedStyle(root).getPropertyValue('--ease').trim()
const animations = new Map()
let trigger
let printPosition
let returnPosition
let lastRecord
let expanded = []

function closePanel(returnFocus = true) {
  if (!trigger) return
  const previous = trigger
  const panel = document.getElementById(previous.getAttribute('aria-controls'))
  trigger = null
  previous.setAttribute('aria-expanded', 'false')
  finish(panel)
  panel.hidden = true
  if (returnFocus) (previous.offsetWidth ? previous : menu).focus({ preventScroll: true })
}

for (const button of mast.querySelectorAll('[aria-controls]')) {
  button.addEventListener('click', () => {
    const wasOpen = trigger === button
    closePanel(false)
    if (wasOpen) return
    trigger = button
    const panel = document.getElementById(button.getAttribute('aria-controls'))
    button.setAttribute('aria-expanded', 'true')
    panel.hidden = false
    const tool = [...panel.querySelectorAll('.mobile-tools button')].find(item => item.offsetWidth)
    const item = tool || panel.querySelector('[aria-current], [aria-pressed=true]') || panel.querySelector('a')
    item.focus({ preventScroll: true })
    const scrollArea = panel.querySelector('.optic-copy') || panel
    scrollArea.scrollTop = 0
    if (item.getBoundingClientRect().bottom > panel.getBoundingClientRect().bottom) {
      item.scrollIntoView({ block: 'nearest' })
    }
    enter(panel, 'translateY(-8px)', 190, 0, .7)
  })
}

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closePanel()
})
document.addEventListener('pointerdown', event => {
  if (!mast.contains(event.target)) closePanel()
})
document.addEventListener('focusin', event => {
  if (!mast.contains(event.target)) closePanel(false)
})
document.addEventListener('click', event => {
  const link = event.target.closest('a')
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  closePanel(false)
  if (link.hash) document.getElementById(link.hash.slice(1))?.focus({ preventScroll: true })
})

function setLanguage(lang) {
  const copy = lang === 'fr' ? french : english
  root.lang = lang
  document.title = copy.title
  description.content = copy.description
  for (const element of document.querySelectorAll('[data-en]')) {
    const attribute = element.matches('img') ? 'alt' : 'aria-label'
    element.dataset.fr ??= element.getAttribute(attribute)
    element.setAttribute(attribute, element.dataset[lang])
  }
}

// ATS and print share the live résumé, including a single set of contact links.
function linearLayout(linear) {
  if (linear) {
    expanded = jobs.map(job => job.open)
    intro.after(contact)
  } else {
    document.querySelector('#education').after(contact)
  }
  jobs.forEach((job, i) => {
    job.open = linear || expanded[i]
    const summary = job.querySelector('summary')
    if (linear) {
      summary.setAttribute('aria-disabled', 'true')
      summary.tabIndex = -1
    } else {
      summary.removeAttribute('aria-disabled')
      summary.removeAttribute('tabindex')
    }
  })
}

function currentSection() {
  if (scrollY <= 1) return intro
  const line = Math.min(innerHeight * .35, 240)
  const anchorLine = parseFloat(getComputedStyle(root).scrollPaddingTop)
  const atEnd = scrollY + innerHeight >= root.scrollHeight - 2
  let current = intro
  let top = -Infinity
  for (const section of sections) {
    if (!section.offsetWidth) continue
    const y = section.getBoundingClientRect().top
    if (location.hash === '#' + section.id && (Math.abs(y - anchorLine) < 2 || (atEnd && y >= 0))) return section
    if (y <= line && y >= top) {
      current = section
      top = y
    }
  }
  if (atEnd) return designer() ? contact : document.getElementById('certifications')
  return current
}

function updateNavigation() {
  const link = links[sections.indexOf(currentSection())]
  if (!link.hasAttribute('aria-current')) {
    mast.querySelector('[aria-current]')?.removeAttribute('aria-current')
    link.setAttribute('aria-current', 'location')
  }
  mast.classList.toggle('slim', intro.getBoundingClientRect().bottom <= 0)
}

// Keep the same record in view when preceding text wraps or job details expand.
function readingPosition() {
  const line = mast.getBoundingClientRect().bottom + 48
  let position
  for (const item of document.querySelectorAll('.comparison, .story p, .job, .skill, .records li')) {
    const { top, bottom } = item.getBoundingClientRect()
    if (top > line || bottom <= line) continue
    // Two columns can share a baseline in just one translation.
    if (!position || top > position.offset || (top === position.offset && item === lastRecord)) {
      position = { section: item.closest('section'), item, offset: top }
    }
  }
  if (position) return position
  const section = currentSection()
  return { section, item: section, offset: section.getBoundingClientRect().top }
}

function restorePosition({ item, offset }) {
  lastRecord = item
  const rect = item.getBoundingClientRect()
  if (offset + rect.height <= mast.offsetHeight) item.scrollIntoView()
  else scrollBy(0, rect.top - offset)
}

for (const button of mast.querySelectorAll('[aria-pressed]')) {
  button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') return
    // ATS can be too short to align the last qualifications or show a project.
    const samePlace = !designer() && Math.abs(scrollY - returnPosition.atsY) < 2
    const position = button.dataset.view && samePlace ? returnPosition : readingPosition()
    button.parentElement.querySelector('[aria-pressed=true]').setAttribute('aria-pressed', 'false')
    button.setAttribute('aria-pressed', 'true')
    if (button.dataset.view) {
      stopMotion()
      root.dataset.view = button.dataset.view
      linearLayout(!designer())
      closePanel(false)
      if (position.section === intro || !position.section.offsetWidth) {
        scrollTo(0, 0)
        const display = mast.querySelector('.utilities [aria-controls="settings"]')
        const control = display.offsetWidth ? display : menu
        control.focus({ preventScroll: true })
      } else {
        position.section.focus({ preventScroll: true })
        restorePosition(position)
      }
      if (!designer()) returnPosition = { ...position, atsY: scrollY }
    } else {
      setLanguage(button.dataset.lang)
      restorePosition(position)
      if (samePlace) returnPosition.atsY = scrollY
    }
    updateNavigation()
  })
}

// Circular reveal adapted from Magic UI's Animated Theme Toggler (MIT).
let themeTransition
document.getElementById('theme').addEventListener('click', async event => {
  const apply = () => { root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark' }
  if (reduced.matches || !document.startViewTransition) return apply()
  themeTransition?.skipTransition()
  const { left, top, width, height } = event.currentTarget.getBoundingClientRect()
  const x = (left + width / 2) / innerWidth * 100
  const y = (top + height / 2) / innerHeight * 100
  root.style.setProperty('--theme-origin', x + '% ' + y + '%')
  const transition = document.startViewTransition(apply)
  themeTransition = transition
  try {
    await transition.ready
    await transition.finished
  } catch (error) {
    if (error.name !== 'AbortError') throw error
  } finally {
    if (themeTransition === transition) {
      root.style.removeProperty('--theme-origin')
      themeTransition = undefined
    }
  }
})
for (const button of mast.querySelectorAll('.print')) {
  button.addEventListener('click', () => {
    closePanel()
    window.print()
  })
}
window.addEventListener('beforeprint', () => {
  if (printPosition !== undefined) return
  printPosition = scrollY
  themeTransition?.skipTransition()
  closePanel()
  stopMotion()
  if (designer()) linearLayout(true)
})
window.addEventListener('afterprint', () => {
  if (printPosition === undefined) return
  if (designer()) linearLayout(false)
  scrollTo(0, printPosition)
  printPosition = undefined
  updateNavigation()
})

window.addEventListener('scroll', updateNavigation, { passive: true })
window.addEventListener('resize', updateNavigation)
window.addEventListener('pageshow', updateNavigation)
window.addEventListener('hashchange', updateNavigation)

function finish(element) {
  const animation = animations.get(element)
  if (!animation) return
  animation.onfinish = null
  animation.cancel()
  animations.delete(element)
}

function enter(element, transform, duration, delay = 0, opacity = .65) {
  if (reduced.matches || !element.animate || document.hidden || printPosition !== undefined) return
  finish(element)
  const animation = element.animate(
    [{ transform, opacity }, { transform: 'none', opacity: 1 }],
    { duration, delay, easing, fill: 'backwards' }
  )
  animations.set(element, animation)
  animation.onfinish = () => finish(element)
  return animation
}

function compose() {
  if (scrollY || location.hash || performance.getEntriesByType('navigation')[0]?.type !== 'navigate') return
  const painted = performance.getEntriesByType('paint').length > 0
  intro.querySelectorAll('h1, .intro-text, .intro-actions').forEach((element, index) => {
    enter(element, 'translateY(24px)', 700, index * 80, painted ? 1 : .35)
  })
}

// Frame and Align prepare individual groups only while they are below the viewport.
function installReferenceReveals(scope = document) {
  const elements = [...scope.querySelectorAll('[data-reveal]')]
  const mark = element => {
    element.dataset.revealPlayed = 'true'
    observer?.unobserve(element)
  }
  const observer = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver(entries => {
        const delays = new Map()
        for (const entry of entries) {
          const element = entry.target
          if (!entry.isIntersecting || element.dataset.revealPlayed) continue
          mark(element)
          const animation = animations.get(element)
          if (!animation || document.hidden || entry.boundingClientRect.top < 0 || reduced.matches) {
            finish(element)
            continue
          }
          const section = element.closest('section')
          const delay = delays.get(section) || 0
          const step = section.matches('#projects, #identities') ? 70 : element.dataset.reveal === 'media' ? 80 : 60
          animation.effect.updateTiming({ delay })
          animation.play()
          delays.set(section, Math.min(delay + step, 240))
        }
      }, { threshold: 0, rootMargin: '0px 0px 96px 0px' })
    : null

  for (const element of elements) {
    if (element.dataset.revealPlayed) continue
    const rect = element.getBoundingClientRect()
    if (!observer || !rect.width || rect.top < innerHeight || reduced.matches || document.hidden || !element.animate) {
      mark(element)
      continue
    }
    const media = element.dataset.reveal === 'media'
    const duration = media ? (element.closest('#digital_art') ? 700 : 650) : (element.matches('.skill') ? 480 : 500)
    const transform = media ? 'translateY(16px) scale(1.035)' : 'translateX(-18px)'
    enter(element, transform, duration)?.pause()
    observer.observe(element)
  }

  let previousY = scrollY
  function skipOnJump() {
    const jump = Math.abs(scrollY - previousY) > innerHeight * .75
    previousY = scrollY
    if (!jump) return
    for (const element of animations.keys()) {
      if (element.hasAttribute('data-reveal') && element.getBoundingClientRect().top < innerHeight + 96) {
        mark(element)
        finish(element)
      }
    }
  }
  window.addEventListener('scroll', skipOnJump, { passive: true })
  return () => {
    observer?.disconnect()
    window.removeEventListener('scroll', skipOnJump)
    elements.forEach(mark)
    for (const element of animations.keys()) finish(element)
  }
}

for (const job of jobs) {
  job.querySelector('summary').addEventListener('click', event => {
    if (!designer() || printPosition !== undefined) {
      event.preventDefault()
      return
    }
    finish(job)
    const list = job.querySelector('ul')
    if (job.open) finish(list)
    else enter(list, 'translateY(-4px)', 190)
  })
}

// The unenhanced links open the original files without scripting.
for (const figure of document.querySelectorAll('.comparison')) {
  const images = [...figure.querySelectorAll('img')]
  const choices = [...figure.querySelectorAll('.choices a')].map((link, index) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.append(...link.childNodes)
    button.setAttribute('aria-pressed', String(index === 0))
    link.replaceWith(button)
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') === 'true') return
      finish(figure.querySelector('[data-reveal]') || figure)
      images.forEach((image, i) => {
        finish(image)
        image.hidden = false
        image.setAttribute('aria-hidden', String(i !== index))
        choices[i].setAttribute('aria-pressed', String(i === index))
      })
      const previous = images[1 - index]
      const swap = enter(images[index], index ? 'translateX(10px)' : 'translateX(-10px)', 480, 0, 0)
      const settle = () => {
        if (previous.getAttribute('aria-hidden') === 'true') previous.hidden = true
      }
      if (swap) swap.finished.then(settle, settle)
      else settle()
    })
    return button
  })
}

root.classList.add('interactive')
updateNavigation()
compose()
const stopMotion = installReferenceReveals()
reduced.addEventListener('change', () => {
  if (reduced.matches) {
    themeTransition?.skipTransition()
    stopMotion()
  }
})
window.addEventListener('pagehide', stopMotion)
