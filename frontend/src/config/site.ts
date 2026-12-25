// Fill these in when the client sends their details.
// Empty values are hidden automatically.
export const siteInfo = {
  name: 'Grab24',
  legalName: '',          // the registered business name, if different. 
  registrationNumber: '', // company or PAN registration number. 
  legalUpdated: '7 December 2026', // change this whenever the legal text changes
  address: '',
  phone: import.meta.env.VITE_PUBLIC_CONTACT_PHONE?.trim() || '9803333504',
  email: import.meta.env.VITE_PUBLIC_CONTACT_EMAIL?.trim() || 'kathayatinternationl@gmail.com',
  hours: '',
}
