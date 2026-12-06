import FloatingTitle from './FloatingTitle'

function JoinSection() {
  return (
    <section className="join-section" id="join" aria-labelledby="join-title">
      <div className="join-container">
        <FloatingTitle id="join-title" text="join us" />
        <div className="about-panel join-intro">
          <h3>Interested in joining?</h3>
          <p>
            We are always looking for talented Waterloo students who want to
            build underwater robots, and we don't require any previous
            experience in underwater robotics. You don't have to be in an
            engineering program; you just have to be willing to learn, have
            fun, and build sick robots. Please fill out the interest form, and
            we will be in touch with next steps!
          </p>
          <a className="sponsors-button join-button" href="/join">
            Fill out the interest form
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m0 0-6-6m6 6-6 6" /></svg>
          </a>
        </div>
      </div>
    </section>
  )
}

export default JoinSection
