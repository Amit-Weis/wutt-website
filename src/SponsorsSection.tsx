import FloatingTitle from './FloatingTitle'
import sectionDots from './sectionDots'
import sponsorshipPackage from './assets/sponsorshipPackage.pdf?url'
import uwaterlooLogo from './assets/sponsors/uwaterloo-sdc.svg'
import robohubLogo from './assets/sponsors/robohub.png'
import deepTrekkerLogo from './assets/sponsors/deep-trekker.svg'
import sharkMarineLogo from './assets/sponsors/shark-marine.png'
import impossibleMetalsLogo from './assets/sponsors/impossible-metals.png'
import voyisLogo from './assets/sponsors/voyis.png'

const sponsors = [
  { name: 'Waterloo RoboHub', logo: robohubLogo, url: 'https://uwaterloo.ca/robohub/' },
  { name: 'Impossible Metals', logo: impossibleMetalsLogo, url: 'https://impossiblemetals.com/' },
  { name: 'Sedra Student Design Centre', logo: uwaterlooLogo, url: 'https://uwaterloo.ca/sedra-student-design-centre/' },
  { name: 'Deep Trekker', logo: deepTrekkerLogo, url: 'https://www.deeptrekker.com/' },
  { name: 'Shark Marine', logo: sharkMarineLogo, url: 'https://www.sharkmarine.com/' },
  { name: 'Voyis', logo: voyisLogo, url: 'https://voyis.com/' },
]

function SponsorsSection() {
  return (
    <section className="sponsors-section" id="sponsors" aria-labelledby="our-sponsors-title">
      <div className="sponsors-container">
        <FloatingTitle id="our-sponsors-title" text="our sponsors" />
        <div className="about-panel sponsors-intro">
          <h3>Our supporters</h3>
          <p>
            WUTT is a brand-new team, and our sponsors are the reason we can get
            an ROV in the water and start building a community of talented
            engineers who specialize in underwater technology. We are super
            thankful for all the support these companies have given us, and we
            look forward to continuing to grow in the underwater technology
            space. Special thanks go to Waterloo RoboHub and Impossible Metals,
            who supported us right from the beginning.
          </p>
          <div className="sponsors-actions">
            <a className="sponsors-button" href={sponsorshipPackage} target="_blank" rel="noopener noreferrer">
              View our sponsorship package
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7m0 0H9m8 0v8" /></svg>
            </a>
            <a className="sponsors-link" href="#contact-us">Become a sponsor</a>
          </div>
        </div>
        <ul className="sponsors-grid">
          {sponsors.map(({ name, logo, url }) => (
            <li key={name}>
              <a className="sponsor-card" href={url} target="_blank" rel="noopener noreferrer">
                <span className="sponsor-card__logo">
                  <img src={logo} alt="" />
                </span>
                <span className="sponsor-card__name">{name}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <span className="section-dots" aria-hidden="true">
        {sectionDots.map(([left, top, size], index) => (
          <span
            className={`section-dot ${
              index < Math.ceil(sectionDots.length / 2)
                ? 'section-dot--left'
                : 'section-dot--right'
            }`}
            key={index}
            style={{
              left: `${left}%`,
              top: `${top}%`,
              width: size,
              height: size,
              animationDuration: `${120 + index * 12}s`,
            }}
          />
        ))}
      </span>
    </section>
  )
}

export default SponsorsSection
