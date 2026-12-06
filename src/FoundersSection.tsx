import sectionDots from './sectionDots'
import FloatingTitle from './FloatingTitle'
import foundersPhoto from './assets/founders.webp'

function FoundersSection() {
  return (
    <section className="founders-section" id="founders" aria-labelledby="founders-title">
      <div className="founders-container">
        <FloatingTitle id="founders-title" text="meet the founders" />
        <div className="founders-layout">
          <div className="founders-text">
            <div className="founders-heading">
              <p className="founders-names">Taara Gill &amp; Amit Weis</p>
              <p className="founders-role">Co-Founders &amp; Co-Leads</p>
            </div>
            <div className="founders-letter">
              <p>
                When we arrived at Waterloo, there was no shortage of robotics,
                but no one was focusing on underwater robotics. The Waterloo
                Underwater Technology Team plans to fill that void.
              </p>
              <p>
                We aren't building for a single season or competition. Our goal
                is a team that lasts, one that Waterloo engineers can join, learn
                from, and build on for years to come. WUTT is a place for students
                to explore their interests, get hands-on with real problems, and
                enjoy the process of building robots.
              </p>
              <p>
                This year, we're competing at MATE ROV, and we intend to win the
                Pioneer Division. So ride the wave with us as the mad scientists
                of WUTT.
              </p>
              <p>
                Thank you for joining us on this journey. Your support fuels the
                curiosity of students like us, and of those who come after us,
                while helping to grow the future of Canadian robotics. We can't
                wait to build with you!
              </p>
            </div>
          </div>
          <figure className="founders-photo">
            <img src={foundersPhoto} alt="WUTT co-founders Taara Gill and Amit Weis" width="1095" height="1500" loading="lazy" />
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

export default FoundersSection
