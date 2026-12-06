import { useEffect, useState } from 'react'

// "Dive in" scroll cue: fades in if a visitor lingers at the top of the page, hides once they scroll.
function DiveInHint() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const container = document.querySelector<HTMLElement>('.page-scroll')
    if (!container) return
    let timer = 0

    function arm() {
      window.clearTimeout(timer)
      setVisible(false)
      if (container!.scrollTop < 40) timer = window.setTimeout(() => setVisible(true), 2500)
    }

    arm()
    container.addEventListener('scroll', arm, { passive: true })
    return () => {
      window.clearTimeout(timer)
      container.removeEventListener('scroll', arm)
    }
  }, [])

  return (
    <a
      className={`dive-in${visible ? ' dive-in--visible' : ''}`}
      href="#about-us"
      aria-hidden={!visible}
      tabIndex={visible ? undefined : -1}
    >
      Dive in
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
    </a>
  )
}

export default DiveInHint
