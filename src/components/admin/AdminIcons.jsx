// Íconos inline en el mismo estilo que el resto del proyecto
// (stroke currentColor, viewBox 24x24) para no depender de una librería.

const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
}

export function IconGrid(props) {
  return (
    <svg {...base} width="18" height="18" {...props}>
      <rect x="3.5" y="3.5" width="7.2" height="7.2" rx="1.6" />
      <rect x="13.3" y="3.5" width="7.2" height="7.2" rx="1.6" />
      <rect x="3.5" y="13.3" width="7.2" height="7.2" rx="1.6" />
      <rect x="13.3" y="13.3" width="7.2" height="7.2" rx="1.6" />
    </svg>
  )
}

export function IconCalendar(props) {
  return (
    <svg {...base} width="18" height="18" {...props}>
      <rect x="3.2" y="4.6" width="17.6" height="16" rx="2.2" />
      <path d="M8 3v4M16 3v4M3.2 9.6h17.6" />
    </svg>
  )
}

export function IconCompass(props) {
  return (
    <svg {...base} width="18" height="18" {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M15.2 8.8 13 13l-4.2 2.2L11 11l4.2-2.2Z" />
    </svg>
  )
}

export function IconUsers(props) {
  return (
    <svg {...base} width="18" height="18" {...props}>
      <circle cx="9" cy="8.2" r="3.2" />
      <path d="M2.8 20c0-3.4 2.8-6 6.2-6s6.2 2.6 6.2 6" />
      <path d="M15.5 4.5c1.7.4 3 1.9 3 3.7s-1.3 3.3-3 3.7" />
      <path d="M17 14.3c2 .5 3.5 2.3 3.5 4.5" />
    </svg>
  )
}

export function IconBarChart(props) {
  return (
    <svg {...base} width="18" height="18" {...props}>
      <path d="M4 20V10M11 20V4M18 20v-6" />
      <path d="M2.5 20h19" />
    </svg>
  )
}

export function IconLogout(props) {
  return (
    <svg {...base} width="18" height="18" {...props}>
      <path d="M9 20H5.5a1.5 1.5 0 0 1-1.5-1.5v-13A1.5 1.5 0 0 1 5.5 4H9" />
      <path d="M15.5 16 20 12l-4.5-4" />
      <path d="M20 12H9" />
    </svg>
  )
}

export function IconSearch(props) {
  return (
    <svg {...base} width="17" height="17" {...props}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20.5 20.5-4.4-4.4" />
    </svg>
  )
}

export function IconBell(props) {
  return (
    <svg {...base} width="19" height="19" {...props}>
      <path d="M6 9.5a6 6 0 0 1 12 0c0 4 1.4 5.5 2 6.2H4c.6-.7 2-2.2 2-6.2Z" />
      <path d="M9.5 18.7a2.6 2.6 0 0 0 5 0" />
    </svg>
  )
}

export function IconHelp(props) {
  return (
    <svg {...base} width="19" height="19" {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.6 9.3a2.4 2.4 0 1 1 3.6 2.1c-.9.6-1.2 1-1.2 2" />
      <path d="M12 16.8v.1" />
    </svg>
  )
}

export function IconClipboard(props) {
  return (
    <svg {...base} width="18" height="18" {...props}>
      <rect x="5" y="4.2" width="14" height="17.6" rx="2" />
      <rect x="8.5" y="2.6" width="7" height="3.2" rx="1" />
      <path d="M8.5 12h7M8.5 16h4.5" />
    </svg>
  )
}

export function IconCheckCircle(props) {
  return (
    <svg {...base} width="18" height="18" {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M8.2 12.4 10.7 15l5-5.6" />
    </svg>
  )
}

export function IconFlag(props) {
  return (
    <svg {...base} width="18" height="18" {...props}>
      <path d="M5.5 3v18" />
      <path d="M5.5 4.2h11.3l-2.4 3.6 2.4 3.6H5.5" />
    </svg>
  )
}

export function IconDollar(props) {
  return (
    <svg {...base} width="20" height="20" {...props}>
      <circle cx="12" cy="12" r="9.3" />
      <path d="M12 6.5v11M15 9c0-1.4-1.3-2.3-3-2.3S9 7.6 9 9s1.1 2 3 2.3c1.9.3 3 1 3 2.4S13.7 16 12 16s-3-.7-3-2.1" />
    </svg>
  )
}

export function IconArrowLeft(props) {
  return (
    <svg {...base} width="16" height="16" {...props}>
      <path d="M19 12H5" />
      <path d="m11 6-6 6 6 6" />
    </svg>
  )
}

export function IconEye(props) {
  return (
    <svg {...base} width="16" height="16" {...props}>
      <path d="M2.5 12S5.8 5.5 12 5.5 21.5 12 21.5 12 18.2 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.8" />
    </svg>
  )
}

export function IconFilter(props) {
  return (
    <svg {...base} width="16" height="16" {...props}>
      <path d="M3.5 5h17L14 12.8V19l-4 2v-8.2Z" />
    </svg>
  )
}

export function IconPlus(props) {
  return (
    <svg {...base} width="16" height="16" {...props}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

export function IconClose(props) {
  return (
    <svg {...base} width="14" height="14" {...props}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  )
}

export function IconInfo(props) {
  return (
    <svg {...base} width="18" height="18" {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5" />
      <path d="M12 8v.1" />
    </svg>
  )
}

export function IconDocument(props) {
  return (
    <svg {...base} width="30" height="30" {...props}>
      <path d="M7 2.8h7l4 4V19a2.2 2.2 0 0 1-2.2 2.2H7A2.2 2.2 0 0 1 4.8 19V5A2.2 2.2 0 0 1 7 2.8Z" />
      <path d="M14 2.8V7h4.2" />
      <path d="M8.3 13h7.4M8.3 16.4h7.4" />
    </svg>
  )
}

export function IconExpand(props) {
  return (
    <svg {...base} width="14" height="14" {...props}>
      <path d="M9 3H3v6M15 21h6v-6M21 3h-6v6M3 15v6h6" />
    </svg>
  )
}

export function IconClock(props) {
  return (
    <svg {...base} width="16" height="16" {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5V12l3.2 2" />
    </svg>
  )
}

export function IconEdit(props) {
  return (
    <svg {...base} width="15" height="15" {...props}>
      <path d="M4 20h4.2L18.8 9.4a2.2 2.2 0 0 0 0-3.1l-1.1-1.1a2.2 2.2 0 0 0-3.1 0L4 15.8V20Z" />
      <path d="M13 6.2 17.8 11" />
    </svg>
  )
}

export function IconBan(props) {
  return (
    <svg {...base} width="15" height="15" {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="m6.3 6.3 11.4 11.4" />
    </svg>
  )
}

export function IconBoat(props) {
  return (
    <svg {...base} width="18" height="18" {...props}>
      <path d="M3 14.5h18l-2 4a2 2 0 0 1-1.8 1.1H6.8A2 2 0 0 1 5 18.5Z" />
      <path d="M6 14.5V6.8L12 4l6 2.8v7.7" />
      <path d="M12 4v10.5" />
    </svg>
  )
}

export function IconInfoSquare(props) {
  return (
    <svg {...base} width="17" height="17" {...props}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="3.5" />
      <path d="M12 11v5" />
      <path d="M12 8v.1" />
    </svg>
  )
}

export function IconCard(props) {
  return (
    <svg {...base} width="17" height="17" {...props}>
      <rect x="2.5" y="5.5" width="19" height="13" rx="2.2" />
      <path d="M2.5 10h19" />
    </svg>
  )
}

export function IconUser(props) {
  return (
    <svg {...base} width="17" height="17" {...props}>
      <circle cx="12" cy="8.2" r="3.6" />
      <path d="M4.5 20c0-3.9 3.4-6.8 7.5-6.8s7.5 2.9 7.5 6.8" />
    </svg>
  )
}

export function IconCamera(props) {
  return (
    <svg {...base} width="20" height="20" {...props}>
      <path d="M4 8.2A1.8 1.8 0 0 1 5.8 6.4H8l1-1.8h6l1 1.8h2.2A1.8 1.8 0 0 1 20 8.2v9A1.8 1.8 0 0 1 18.2 19H5.8A1.8 1.8 0 0 1 4 17.2Z" />
      <circle cx="12" cy="12.4" r="3.3" />
    </svg>
  )
}

export function IconTrash(props) {
  return (
    <svg {...base} width="15" height="15" {...props}>
      <path d="M4.5 7h15" />
      <path d="M9.5 7V4.8a1.3 1.3 0 0 1 1.3-1.3h2.4a1.3 1.3 0 0 1 1.3 1.3V7" />
      <path d="M6.3 7 7 19.2a1.8 1.8 0 0 0 1.8 1.7h6.4a1.8 1.8 0 0 0 1.8-1.7L17.7 7" />
      <path d="M10.3 11v6M13.7 11v6" />
    </svg>
  )
}

export function IconTag(props) {
  return (
    <svg {...base} width="16" height="16" {...props}>
      <path d="M12.7 3.5H5.8A2.3 2.3 0 0 0 3.5 5.8v6.9c0 .6.2 1.2.7 1.6l8 8c.9.9 2.4.9 3.3 0l6-6c.9-.9.9-2.4 0-3.3l-8-8c-.4-.5-1-.7-1.6-.7Z" />
      <path d="M8.3 8.3h.01" />
    </svg>
  )
}

export function IconMail(props) {
  return (
    <svg {...base} width="18" height="18" {...props}>
      <rect x="3" y="5" width="18" height="14" rx="2.2" />
      <path d="M4 6.5l8 6.5 8-6.5" />
    </svg>
  )
}
