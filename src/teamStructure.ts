// Shared by the join form and the server-side application validation.
export const subteams = [
  { name: 'Electrical', projects: ['MVP Electrical', 'Advanced Electrical'] },
  { name: 'Mechanical', projects: ['Claw', 'Frame Construction', 'Strain Relief', 'General Hardware'] },
  { name: 'Software', projects: ['Website', 'Autonomy', 'Controller', 'Infrastructure', 'Computer Vision', 'Firmware'] },
  { name: 'Vertical Profiler', projects: ['Hardware', 'Software'] },
  { name: 'Business', projects: ['Marketing', 'Documentation', 'Finance', 'Outreach'] },
] as const

export const openToAnyProject = 'Not sure yet / open to anything'

export const uwaterlooEmailPattern = /^[^\s@<>]+@uwaterloo\.ca$/i
export const maxResumeMegabytes = 3
