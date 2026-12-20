const marks = {
  gantt: '<rect width="24" height="24" rx="5" fill="#E4F5EB"/><rect x="9" y="3" width="12" height="18" rx="2" fill="#21A366"/><path fill="#107C41" d="M9 12h12v7a2 2 0 0 1-2 2H9z"/><rect x="2" y="6" width="12" height="12" rx="1" fill="#185C37"/><path d="m5 9 6 6m0-6-6 6" stroke="white" stroke-width="1.5"/><path d="M16 8h3m-3 4h3m-3 4h3" stroke="#A4DDB9"/>',
  orden_compra: '<rect width="24" height="24" rx="5" fill="#FCE8E8"/><path fill="#E5252A" d="M5 2h9l5 5v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z"/><path fill="#FFB6B9" d="M14 2v5h5z"/><path d="M8 17c2-1 5-6 4-8-1-1-1 3 0 4 1 1 4 1 4 2-1 1-7-1-8 2Z" fill="none" stroke="white" stroke-linejoin="round"/>',
  plano: '<rect width="24" height="24" rx="5" fill="#0F5CC0"/><path d="M4 8h16M4 12h16M4 16h16M8 4v16m4-16v16m4-16v16" stroke="#6EB5FF" stroke-width=".6"/><path d="m7 18 5-11 5 11M8 14h8" fill="none" stroke="white" stroke-width="1.5" stroke-linecap="round"/><circle cx="12" cy="7" r="1.6" fill="#FFB830"/>',
  video: '<rect width="24" height="24" rx="5" fill="#0F5CC0"/><rect x="4" y="7" width="11" height="10" rx="2" fill="white"/><path d="m15 11 5-3v8l-5-3z" fill="#BBDCFF"/><circle cx="19" cy="5" r="2" fill="#FFB830"/>',
  foto: '<rect width="24" height="24" rx="5" fill="#0284C7"/><path d="M4 8h4l2-3h4l2 3h4v11H4z" fill="white"/><circle cx="12" cy="13" r="3.5" fill="#036996"/><circle cx="12" cy="13" r="1.5" fill="#BAE6FD"/>',
  planificacion: '<rect width="24" height="24" rx="5" fill="#FEF3C7"/><rect x="4" y="5" width="16" height="15" rx="2" fill="#B45309"/><path d="M4 9h16M8 3v4m8-4v4m-8 7 3 3 5-5" fill="none" stroke="white" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
};

export function sourceMark(type, size = 24) {
  const asset = type === "whatsapp" ? "whatsapp" : "insite-icon";
  const dimensions = `class="source-mark" width="${size}" height="${size}"`;
  const svg = marks[type === "guia_despacho" ? "orden_compra" : type];
  return typeof svg === "string"
    ? `<svg ${dimensions} viewBox="0 0 24 24" aria-hidden="true">${svg}</svg>`
    : `<img ${dimensions} src="/assets/${asset}.svg" alt="">`;
}
