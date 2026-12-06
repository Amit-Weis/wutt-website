import FloatingTitle from './FloatingTitle'
import sectionDots from './sectionDots'
import rovPhoto from './assets/rov.webp'
import mateLogo from './assets/mate-rov-logo.webp'

function NextSection() {
  return (
    <section className="next-section" id="about-us" aria-labelledby="about-us-title">
      <div className="about-container">
        <FloatingTitle id="about-us-title" text="about us" />
        <div className="about-layout">
          <div className="about-copy">
            <div className="about-panel">
              <h3>Who we are</h3>
              <p>
                The Waterloo Underwater Technology Team is the University of
                Waterloo's first student design team focused on underwater
                robotics. This year we're designing, building and piloting a
                tethered ROV for MATE ROV, an international competition where
                student teams take on missions modelled on real ocean-industry
                work. We're heading to the Pioneer division in Seattle with an
                ROV that can map its surroundings and handle mission tasks on
                its own.
              </p>
              <a className="mate-logo" href="https://materovcompetition.org/" target="_blank" rel="noopener noreferrer">
                <img src={mateLogo} alt="MATE ROV Competition" width="900" height="432" loading="lazy" />
              </a>
            </div>
          </div>
          <figure className="rov-photo">
            <img src={rovPhoto} alt="WUTT's ROV: an aluminium frame with blue thrusters and a clear electronics enclosure, wired up on a shelf" width="1600" height="1200" loading="lazy" />
          </figure>
        </div>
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

export default NextSection
