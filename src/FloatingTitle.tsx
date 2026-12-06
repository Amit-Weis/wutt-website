// Section heading with a gentle bob (see .about-title in App.css). No cursor interaction.
function FloatingTitle({ id, text }: { id: string; text: string }) {
  return (
    <h2 className="about-title" id={id}>{text}</h2>
  )
}

export default FloatingTitle
