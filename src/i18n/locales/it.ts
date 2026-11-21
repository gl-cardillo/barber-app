const it = {
  app: {
    name: 'Barber App',
  },
  auth: {
    tagline: 'Prenota il tuo taglio in pochi secondi.',
    signInWithGoogle: 'Accedi con Google',
    redirecting: 'Reindirizzamento…',
    phoneNote: 'Dopo l’accesso ti chiederemo un numero di telefono, così il barbiere può contattarti.',
    signOut: 'Esci',
  },
  onboarding: {
    title: 'Completa il profilo',
    subtitle: 'Ci serve solo il tuo nome e un numero di telefono.',
    nameLabel: 'Nome e cognome',
    nameInvalid: 'Inserisci il tuo nome.',
    phoneLabel: 'Numero di telefono',
    phoneHint: 'Lo usiamo solo per contattarti riguardo alle prenotazioni.',
    phoneInvalid: 'Inserisci un numero di telefono valido.',
    submit: 'Continua',
    saving: 'Salvataggio…',
  },
  customer: {
    title: 'Area cliente',
    book: 'Prenota un appuntamento',
  },
  booking: {
    back: 'Indietro',
    step: 'Passo {{step}} di {{total}}',
    chooseService: 'Scegli il servizio',
    noServices: 'Al momento non ci sono servizi prenotabili.',
    minutes: '{{count}} min',
    payInShop: 'Il pagamento si effettua in negozio.',
    chooseSlot: 'Scegli giorno e ora',
    day: 'Giorno',
    morning: 'Mattina',
    afternoon: 'Pomeriggio',
    noSlotsThatDay: 'Nessun orario libero in questo giorno.',
    noSlotsInWindow_one: 'Nessun orario libero nel prossimo giorno.',
    noSlotsInWindow_other: 'Nessun orario libero nei prossimi {{count}} giorni.',
  },
  barber: {
    title: 'Area barbiere',
  },
  roles: {
    customer: 'Cliente',
    barber: 'Barbiere',
  },
  language: {
    label: 'Lingua',
    it: 'Italiano',
    en: 'English',
  },
  errors: {
    NOT_AUTHENTICATED: 'Devi accedere per continuare.',
    PHONE_REQUIRED: 'Aggiungi il tuo numero di telefono prima di prenotare.',
    SERVICE_UNAVAILABLE: 'Questo servizio non è più disponibile.',
    SLOT_UNAVAILABLE: 'Questo orario non è più disponibile. Scegline un altro.',
    TOO_MANY_BOOKINGS: 'Hai già il numero massimo di prenotazioni attive.',
    BOOKING_NOT_FOUND: 'Prenotazione non trovata.',
    BOOKING_NOT_ACTIVE: 'Questa prenotazione non è più attiva.',
    TOO_LATE_TO_CHANGE: 'È troppo tardi per modificare questa prenotazione.',
    NOT_AUTHORIZED: 'Non hai i permessi per questa operazione.',
    GUEST_NAME_REQUIRED: 'Inserisci il nome del cliente.',
    BOOKING_NOT_STARTED: 'Questo appuntamento non è ancora iniziato.',
    generic: 'Qualcosa è andato storto. Riprova.',
  },
}

export type Translations = typeof it
export default it
