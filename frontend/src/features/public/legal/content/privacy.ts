import { siteInfo } from '../../../../config/site'
import type { LegalSection } from '../types/legal.types'

const name = siteInfo.name
const operator = siteInfo.legalName ? `, operated by ${siteInfo.legalName},` : ''

export const privacySummary = [
  'We collect only what we need to handle quotations, orders, payments, delivery, installation and support.',
  'We do not sell your personal information.',
  'This website does not process online payments. We never ask for your banking passwords, PINs or verification codes.',
  'You can update your details in your profile, or contact us to ask about the information we hold.',
]

export const privacySections: LegalSection[] = [
  {
    id: 'scope',
    title: 'Who we are and what this covers',
    blocks: [
      `This Privacy Policy explains how ${name}${operator} collects, uses, stores and protects personal information when you visit our website, create an account, send us a message, request a quotation or place an order.`,
      'We are responsible for the personal information described here. It applies to customers and also to people who act for a business customer, such as the person who sends an enquiry on a company\u2019s behalf.',
    ],
  },
  {
    id: 'collect',
    title: 'Information we collect',
    blocks: [
      {
        definitions: [
          [
            'Account details',
            'Your name, email address, phone number, whether you are an individual or a company, your company name where relevant, and your sign-in credentials.',
          ],
          [
            'Messages and enquiries',
            'What you tell us when you send a message or an enquiry, including the machines, quantities and notes you provide.',
          ],
          [
            'Order records',
            'Quotations, orders, delivery and installation addresses, schedules and the history of each.',
          ],
          [
            'Payment records',
            'The amount, status, reference and transaction identifiers of each payment attempt, and when it happened. We do not collect your banking passwords, PINs or verification codes.',
          ],
          [
            'Technical information',
            'Sign-in session data and basic details your browser sends when it loads the website, such as browser type and device information.',
          ],
          ['Preferences', 'Your light or dark theme choice, which is stored in your browser.'],
        ],
      },
    ],
  },
  {
    id: 'use',
    title: 'How we use your information',
    blocks: [
      'We use your information to:',
      {
        list: [
          'create and manage your account',
          'answer your messages and enquiries, which may be forwarded to our team by email',
          'prepare quotations, process orders and verify payments',
          'arrange delivery and installation, including sharing your name, phone number and address with the people who carry them out',
          'send service messages about your enquiries, quotations, payments and orders',
          'keep the website secure, prevent misuse and fix technical problems',
          'keep business, tax and accounting records and meet our legal obligations',
        ],
      },
      'We use your contact details for service messages. If we ever want to send promotional messages, we will ask for your agreement first.',
    ],
  },
  {
    id: 'payments',
    title: 'Payments',
    blocks: [
      'This website does not offer online payment processing.',
      'Our system keeps payment references, transaction identifiers, amounts and statuses so that we can verify payments and manage your orders.',
      {
        note: 'Contact our team directly for payment arrangements. Never send passwords, PINs or verification codes to us, including through our contact form.',
      },
    ],
  },
  {
    id: 'cookies',
    title: 'Cookies and browser storage',
    blocks: [
      'We use an essential sign-in cookie to keep you signed in and to protect the customer and admin areas. The account areas cannot work without it.',
      'We also store your theme preference (light or dark) in your browser\u2019s local storage, so the site looks the way you left it.',
      'We do not use cookies for advertising. You can clear or block cookies in your browser settings, but then you will not be able to sign in.',
    ],
  },
  {
    id: 'sharing',
    title: 'Who we share information with',
    blocks: [
      'We do not sell your personal information. We share it only when it is needed, and only what is needed, with:',
      {
        list: [
          'payment providers where applicable to arrangements made separately',
          'hosting, infrastructure and email providers that help us run the website and send notifications',
          'our delivery and installation staff or contractors, who need your name, phone number and address to complete a visit',
          'professional advisers such as accountants and lawyers',
          'authorities, where the law requires it or where it is needed to protect our customers, website or legal rights',
        ],
      },
    ],
  },
  {
    id: 'retention',
    title: 'How long we keep information',
    blocks: [
      'We keep personal information for as long as it is needed for the purposes in this policy. That includes managing your account, orders, warranty and support, and meeting accounting, tax and other record-keeping duties.',
      'Quotation, order and payment records are kept longer than general messages, because we need them for accounting and warranty. When information is no longer needed, we aim to delete or anonymise it.',
    ],
  },
  {
    id: 'security',
    title: 'Security',
    blocks: [
      'We take reasonable technical and organisational steps to protect your information from unauthorised access, loss, misuse or change. These include protected sign-in sessions, access limited by role so staff see only what they need, and encrypted connections.',
      'No online service can be completely secure. Please keep your password private, and tell us straight away if you think someone has used your account without your permission.',
    ],
  },
  {
    id: 'rights',
    title: 'Your choices and rights',
    blocks: [
      'You can:',
      {
        list: [
          'review and update your details in your customer profile',
          'change your password at any time',
          'ask us what information we hold about you, ask us to correct it, or ask us to delete it where the law allows',
        ],
      },
      'We may need to confirm your identity before acting on a request, and we may keep some records where we are required or entitled to, for example for tax or legal reasons. We will reply as soon as we reasonably can.',
      'You may also have rights under privacy law that applies to you.',
    ],
  },
  {
    id: 'third-parties',
    title: 'Third-party services and links',
    blocks: [
      'Our website uses or links to third-party services, including external websites. They work under their own terms and privacy policies, and we are not responsible for their content or practices. We encourage you to read their policies before you use them.',
    ],
  },
  {
    id: 'children',
    title: 'Children',
    blocks: [
      'Our services are intended for businesses and adults, not for children. If you believe a child has given us personal information through the website, please contact us so we can deal with it.',
    ],
  },
  {
    id: 'changes',
    title: 'Changes to this policy',
    blocks: [
      'We may update this Privacy Policy when our services, data practices or legal requirements change. The current version is always on this page with the date it was last updated, and we will take reasonable steps to let account holders know about important changes.',
    ],
  },
  {
    id: 'contact',
    title: 'Contact us',
    blocks: [
      'To ask a question or make a request about your personal information, please contact us. You will find our details at the end of this page.',
    ],
  },
]