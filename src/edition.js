// Only the internal development branch enables experimental modes.
export const experimental = false
export const lobbyVersion = experimental ? '20-expedition' : '24-classic'
export const playableMode = mode => experimental && (mode === 1 || mode === 2) ? mode : 0
export const supportsMatch = match => experimental || (!match?.mode && !match?.players?.some(p => p?.kit))
export const supportsOnlineMatch = match => !match || (match.rulesVersion===lobbyVersion && supportsMatch(match))
