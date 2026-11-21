import type { Translations } from './it'

const en: Translations = {
  app: {
    name: 'Barber App',
  },
  auth: {
    tagline: 'Book your haircut in seconds.',
    signInWithGoogle: 'Sign in with Google',
    redirecting: 'Redirecting…',
    phoneNote: 'After signing in we’ll ask for a phone number so the barber can reach you.',
    signOut: 'Sign out',
  },
  onboarding: {
    title: 'Complete your profile',
    subtitle: 'We just need your name and a phone number.',
    nameLabel: 'Full name',
    nameInvalid: 'Please enter your name.',
    phoneLabel: 'Phone number',
    phoneHint: 'We only use it to contact you about your bookings.',
    phoneInvalid: 'Please enter a valid phone number.',
    submit: 'Continue',
    saving: 'Saving…',
  },
  customer: {
    title: 'Customer area',
    book: 'Book an appointment',
  },
  booking: {
    back: 'Back',
    step: 'Step {{step}} of {{total}}',
    chooseService: 'Choose a service',
    noServices: 'There are no bookable services right now.',
    minutes: '{{count}} min',
    payInShop: 'You pay in the shop.',
    chooseSlot: 'Choose a day and time',
    day: 'Day',
    morning: 'Morning',
    afternoon: 'Afternoon',
    noSlotsThatDay: 'No free times on this day.',
    noSlotsInWindow_one: 'No free times in the next day.',
    noSlotsInWindow_other: 'No free times in the next {{count}} days.',
  },
  barber: {
    title: 'Barber area',
  },
  roles: {
    customer: 'Customer',
    barber: 'Barber',
  },
  language: {
    label: 'Language',
    it: 'Italiano',
    en: 'English',
  },
  errors: {
    NOT_AUTHENTICATED: 'You need to sign in to continue.',
    PHONE_REQUIRED: 'Please add your phone number before booking.',
    SERVICE_UNAVAILABLE: 'This service is no longer available.',
    SLOT_UNAVAILABLE: 'This time is no longer available. Please pick another.',
    TOO_MANY_BOOKINGS: 'You already have the maximum number of upcoming bookings.',
    BOOKING_NOT_FOUND: 'Booking not found.',
    BOOKING_NOT_ACTIVE: 'This booking is no longer active.',
    TOO_LATE_TO_CHANGE: 'It is too late to change this booking.',
    NOT_AUTHORIZED: 'You are not allowed to do this.',
    GUEST_NAME_REQUIRED: 'Please enter the customer’s name.',
    BOOKING_NOT_STARTED: 'This appointment has not started yet.',
    generic: 'Something went wrong. Please try again.',
  },
}

export default en
