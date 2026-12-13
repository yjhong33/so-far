// Persist the chosen preset so existing calendars keep their original appearance.
export function monthlyBackground(month){return `month-${String(month).padStart(2,'0')}`}
export function defaultBackgroundURL(project){return /^month-(0[1-9]|1[0-2])$/.test(project.defaultBackground)?`/${project.defaultBackground}.webp`:'/default-coast.png'}

export function monthlyDim(month){return [.24,.30,.38,.42,.48,.32,.32,.34,.24,.38,.42,.22][month-1]??.3}
