import { defineNs } from "../tree";

/** Commissioni (markup per verticale e testo onboarding). */
export default defineNs({
  page: {
    title: ["Commissioni", "Fees", "Gebühren", "Commissions", "Комиссии"],
    sub: ["Markup reale per verticale (addebitato ad ogni prestazione) e testo informativo \"La commissione JOBBY\" mostrato in onboarding.", "Actual markup per vertical (charged on every service) and the \"The JOBBY fee\" information shown during onboarding.", "Tatsächlicher Aufschlag pro Bereich (bei jeder Leistung berechnet) und der Infotext „Die JOBBY-Gebühr“ im Onboarding.", "Marge réelle par verticale (prélevée à chaque prestation) et texte d’information « La commission JOBBY » affiché lors de l’onboarding.", "Фактическая наценка по направлениям (взимается с каждой услуги) и информационный текст «Комиссия JOBBY» при онбординге."],
  },
  vert: {
    title: ["Markup per attività (per verticale)", "Markup per activity (per vertical)", "Aufschlag pro Tätigkeit (pro Bereich)", "Marge par activité (par verticale)", "Наценка по видам деятельности (по направлениям)"],
    desc: ["Percentuale trattenuta da JOBBY su ogni prestazione erogata, addebitata al fornitore del servizio e trattenuta dall'importo liquidato.", "Percentage kept by JOBBY on every service delivered, charged to the provider and deducted from the payout.", "Prozentsatz, den JOBBY bei jeder erbrachten Leistung einbehält; er wird dem Anbieter berechnet und von der Auszahlung abgezogen.", "Pourcentage retenu par JOBBY sur chaque prestation, facturé au prestataire et déduit du montant versé.", "Процент, который JOBBY удерживает с каждой услуги: взимается с исполнителя и вычитается из выплаты."],
    pulizie: ["Pulizie", "Cleaning", "Reinigung", "Ménage", "Уборка"],
    pulizieDesc: ["Commissione JOBBY su ogni lavoro di pulizia.", "JOBBY fee on every cleaning job.", "JOBBY-Gebühr auf jeden Reinigungsauftrag.", "Commission JOBBY sur chaque ménage.", "Комиссия JOBBY с каждой уборки."],
    babysitting: ["Babysitting", "Babysitting", "Babysitting", "Babysitting", "Няня"],
    babysittingDesc: ["Commissione JOBBY su ogni servizio di babysitting.", "JOBBY fee on every babysitting service.", "JOBBY-Gebühr auf jeden Babysitting-Einsatz.", "Commission JOBBY sur chaque garde d’enfants.", "Комиссия JOBBY с каждой услуги няни."],
    driver: ["Driver", "Driver", "Fahrer", "Chauffeur", "Водитель"],
    driverDesc: ["Commissione JOBBY su ogni corsa/servizio driver.", "JOBBY fee on every ride/driver service.", "JOBBY-Gebühr auf jede Fahrt/Fahrerleistung.", "Commission JOBBY sur chaque course/service chauffeur.", "Комиссия JOBBY с каждой поездки/услуги водителя."],
    artigiani: ["Artigiani della casa", "Home craftsmen", "Handwerker", "Artisans de la maison", "Домашние мастера"],
    artigianiDesc: ["Commissione JOBBY su ogni intervento artigiani (tutti i mestieri).", "JOBBY fee on every craftsman job (all trades).", "JOBBY-Gebühr auf jeden Handwerkereinsatz (alle Gewerke).", "Commission JOBBY sur chaque intervention d’artisan (tous métiers).", "Комиссия JOBBY с каждого вызова мастера (все профессии)."],
  },
  seg: {
    provider: ["Provider individuali", "Individual providers", "Einzelanbieter", "Prestataires individuels", "Частные исполнители"],
    providerDesc: ["Persona fisica, P.IVA o Libretto Famiglia — profilo non di prossimità.", "Private individual, VAT-registered or Libretto Famiglia — not a local business.", "Privatperson, gewerblich oder Libretto Famiglia — kein lokales Geschäft.", "Particulier, indépendant ou Libretto Famiglia — pas un commerce de proximité.", "Физлицо, ИП или Libretto Famiglia — не местный бизнес."],
    business: ["Attività di prossimità", "Local businesses", "Lokale Geschäfte", "Commerces de proximité", "Местный бизнес"],
    businessDesc: ["Provider registrati come attività/impresa di prossimità.", "Providers registered as a local business.", "Als lokales Geschäft registrierte Anbieter.", "Prestataires inscrits comme commerce de proximité.", "Исполнители, зарегистрированные как местный бизнес."],
  },
  field: {
    visit_fixed_total: ["Totale fisso per visita (€)", "Fixed total per visit (€)", "Fester Betrag pro Besuch (€)", "Total fixe par visite (€)", "Фиксированная сумма за визит (€)"],
    provider_share: ["Quota provider (€)", "Provider share (€)", "Anteil Anbieter (€)", "Part prestataire (€)", "Доля исполнителя (€)"],
    client_share: ["Quota cliente (€)", "Client share (€)", "Anteil Kunde (€)", "Part client (€)", "Доля клиента (€)"],
    recurring_total: ["Totale per visite ricorrenti (€)", "Total for recurring visits (€)", "Betrag für wiederkehrende Besuche (€)", "Total pour visites récurrentes (€)", "Сумма за регулярные визиты (€)"],
    recurring_after_month: ["Ricorrenza applicata dopo N mesi", "Recurring rate applied after N months", "Wiederkehrend ab N Monaten", "Récurrence appliquée après N mois", "Регулярный тариф через N месяцев"],
  },
});
