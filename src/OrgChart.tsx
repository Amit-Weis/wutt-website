import { subteams } from './teamStructure'

function OrgChart() {
  return (
    <figure className="org-chart" aria-labelledby="org-chart-caption">
      <figcaption id="org-chart-caption" className="visually-hidden">
        WUTT sub-teams and the project areas within each.
      </figcaption>
      <ul className="org-subteams">
        {subteams.map(({ name, projects }) => (
          <li className="org-subteam" key={name}>
            <div className="org-node org-node--lead">
              <strong>{name}</strong>
            </div>
            <ul className="org-projects" aria-label={`${name} projects`}>
              {projects.map((project) => (
                <li className="org-node org-node--project" key={project}>{project}</li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </figure>
  )
}

export default OrgChart
