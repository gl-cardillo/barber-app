import type { Enums } from '../shared/database.types'

export const homePath = (role: Enums<'user_role'>) => (role === 'barber' ? '/barber' : '/app')
