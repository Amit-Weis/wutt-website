import wuttLogo from './assets/wutt-logo.png'
import './App.css'
import NextSection from './NextSection'
import JoinSection from './JoinSection'
import FoundersSection from './FoundersSection'
import SponsorsSection from './SponsorsSection'
import ContactSection from './ContactSection'
import Footer from './Footer'
import Navbar from './Navbar'
import DiveInHint from './DiveInHint'

function App() {
  return (
    <>
    <Navbar />
    <main className="page-scroll">
      <section className="app-background hero-section" id="home">
        <div className="sky-glow" aria-hidden="true" />
        <div className="hero-content">
          <div className="wutt-logo">
            <img src={wuttLogo} alt="Wutt" />
          </div>
          <div className="hero-actions">
            <a className="sponsors-button" href="/join">
              Join us
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m0 0-6-6m6 6-6 6" /></svg>
            </a>
            <a className="socials-button" href="https://linktr.ee/wutt26" target="_blank" rel="noopener noreferrer">
              Follow our socials
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7m0 0H9m8 0v8" /></svg>
            </a>
          </div>
        </div>
        <DiveInHint />
        <svg className="waterline" viewBox="0 0 1440 160" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="water-surface-gradient" x1="0" y1="60" x2="0" y2="160" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="var(--water-surface)" />
              <stop offset="100%" stopColor="var(--deep-water)" />
            </linearGradient>
          </defs>
          <path className="wave wave-back" d="M0,80 C240,40 480,120 720,80 C960,40 1200,120 1440,80 C1680,40 1920,120 2160,80 C2400,40 2640,120 2880,80 L2880,160 L0,160 Z" />
          <path className="wave wave-front" d="M0,100 C240,60 480,140 720,100 C960,60 1200,140 1440,100 C1680,60 1920,140 2160,100 C2400,60 2640,140 2880,100 L2880,160 L0,160 Z" />
        </svg>
      </section>
      <div className="water-sections">
        <NextSection />
        <JoinSection />
        <FoundersSection />
        <SponsorsSection />
        <ContactSection />
        <Footer />
      </div>
    </main>
    </>
  )
}

export default App
