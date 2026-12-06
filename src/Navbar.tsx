import { useEffect, useRef, useState } from 'react'
import stackedLogo from './assets/wutt-logo-stacked-white.svg'

const links: { id: string; label: string; href?: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'about-us', label: 'About Us' },
  { id: 'join', label: 'Join Us' },
  { id: 'founders', label: 'Founders' },
  { id: 'sponsors', label: 'Sponsors' },
  { id: 'contact-us', label: 'Contact Us' }
]

function Navbar() {
  const [activeSection, setActiveSection] = useState('home')
  const [hasScrolled, setHasScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const clickedSection = useRef<string | null>(null)

  useEffect(() => {
    const container = document.querySelector<HTMLElement>('.page-scroll')
    if (!container) return

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.intersectionRatio < 0.6) return
        // Keep the clicked destination highlighted while passing other sections.
        if (clickedSection.current && clickedSection.current !== entry.target.id) return
        clickedSection.current = null
        setActiveSection(entry.target.id)
      })
    }, { root: container, threshold: 0.6 })

    function handleScrollEnd() {
      clickedSection.current = null
      const midpoint = container!.getBoundingClientRect().top + container!.clientHeight / 2
      const link = links.findLast(({ id }) => {
        const section = document.getElementById(id)
        return section && section.getBoundingClientRect().top <= midpoint
      })
      if (link) setActiveSection(link.id)
    }

    function handleScroll() {
      setHasScrolled(container!.scrollTop > 0)
    }

    handleScroll()
    container.addEventListener('scroll', handleScroll, { passive: true })
    container.addEventListener('scrollend', handleScrollEnd)

    links.forEach(({ id }) => {
      const section = document.getElementById(id)
      if (section) observer.observe(section)
    })

    return () => {
      observer.disconnect()
      container.removeEventListener('scroll', handleScroll)
      container.removeEventListener('scrollend', handleScrollEnd)
    }
  }, [])

  return (
    <nav className={`navbar${hasScrolled ? ' navbar--scrolled' : ''}${menuOpen ? ' navbar--open' : ''}`} aria-label="Main navigation">
      <a className="navbar__logo" href="#home" aria-label="WUTT home" tabIndex={hasScrolled ? undefined : -1}>
        <img src={stackedLogo} alt="" />
      </a>
      <button
        className="navbar__toggle"
        type="button"
        aria-expanded={menuOpen}
        aria-controls="navbar-links"
        onClick={() => setMenuOpen((open) => !open)}
      >
        <span className="visually-hidden">{menuOpen ? 'Close menu' : 'Open menu'}</span>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          {menuOpen ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
      <ul className="navbar__links" id="navbar-links">
        {links.map(({ id, label, href }) => (
          <li key={id}>
            {href ? <a href={href}>{label}</a> : <a
              href={`#${id}`}
              aria-current={activeSection === id ? 'location' : undefined}
              onClick={(event) => {
                setMenuOpen(false)
                if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
                const container = document.querySelector<HTMLElement>('.page-scroll')
                const section = document.getElementById(id)
                if (!container || !section) return
                clickedSection.current = Math.abs(container.scrollTop - section.offsetTop) > 1
                  ? id
                  : null
                setActiveSection(id)
              }}
            >
              {label}
            </a>}
          </li>
        ))}
      </ul>
    </nav>
  )
}

export default Navbar
