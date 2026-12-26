export type Lang = "en" | "es";
const en = {
  work: "Work", features: "Features", admin: "Admin", trust: "Trust", about: "About", menu: "Main menu", skip: "Skip to content", clock: "Demo clock", role: "Role",
  coordinator: "Coordinator", physician: "Physician", manager: "Operations manager",
  tabCase: "Case", tabRehearsal: "Rehearsal", tabReview: "Review", tabUpdate: "Patient update", caseMenu: "Case menu", back: "All cases",
  letterTitle: "Patient status letter", hello: "Hello,", synthetic: "Synthetic",
  request: "Your care team is asking your health plan to approve this service:",
  stReady: "The request is ready for a final check by our staff. It has not been sent yet.",
  stSent: "We sent the request to your health plan. We are waiting for their decision.",
  stDenied: "Your health plan denied the first request. Our team is preparing an appeal.",
  stWork: "We are still collecting records for the request.",
  stStop: "There is a question about coverage. Our staff will contact you before the visit.",
  due: "We expect an answer by", dueAppeal: "The appeal must be sent by",
  next: "You do not need to do anything now. If your symptoms change or get worse, call your care team.",
  bye: "Thank you,", team: "Your care team", note: "This letter gives a status update only. It is not medical advice.", unreviewed: "Spanish text has not been reviewed by a professional translator.",
  sources: "Source for each line", svcMri: "Lumbar spine MRI", svcKnee: "Total knee replacement", svcDrug: "Infliximab infusion",
  footer: "All cases are Synthetic. ClearPath PA makes no care or coverage decisions.",
};
export type Key = keyof typeof en;
const es: Record<Key, string> = {
  work: "Trabajo", features: "Funciones", admin: "Ajustes", trust: "Confianza", about: "Acerca de", menu: "Menú principal", skip: "Ir al contenido", clock: "Reloj de demostración", role: "Rol",
  coordinator: "Coordinación", physician: "Médico", manager: "Gerencia de operaciones",
  tabCase: "Caso", tabRehearsal: "Ensayo", tabReview: "Revisión", tabUpdate: "Aviso al paciente", caseMenu: "Menú del caso", back: "Todos los casos",
  letterTitle: "Carta de estado para el paciente", hello: "Hola:", synthetic: "Sintético",
  request: "Su equipo de atención está pidiendo a su plan de salud que apruebe este servicio:",
  stReady: "La solicitud está lista para una revisión final de nuestro personal. Todavía no se ha enviado.",
  stSent: "Enviamos la solicitud a su plan de salud. Estamos esperando su decisión.",
  stDenied: "Su plan de salud negó la primera solicitud. Nuestro equipo está preparando una apelación.",
  stWork: "Todavía estamos reuniendo los documentos para la solicitud.",
  stStop: "Hay una duda sobre su cobertura. Nuestro personal se comunicará con usted antes de la cita.",
  due: "Esperamos una respuesta a más tardar el", dueAppeal: "La apelación debe enviarse a más tardar el",
  next: "No tiene que hacer nada por ahora. Si sus síntomas cambian o empeoran, llame a su equipo de atención.",
  bye: "Gracias,", team: "Su equipo de atención", note: "Esta carta solo informa el estado de la solicitud. No es un consejo médico.", unreviewed: "Este texto en español no ha sido revisado por un traductor profesional.",
  sources: "Fuente de cada línea", svcMri: "Resonancia magnética de la columna lumbar", svcKnee: "Reemplazo total de rodilla", svcDrug: "Infusión de infliximab",
  footer: "Todos los casos son sintéticos. ClearPath PA no toma decisiones de atención ni de cobertura.",
};
export const tr = (lang: Lang, k: Key) => (lang === "es" ? es : en)[k];
const MES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function localDate(lang: Lang, label: string) {
  if (lang === "en") return label;
  const [d, m, y] = label.split(" ");
  return `${d} de ${MES[EN.indexOf(m)]} de ${y}`;
}
