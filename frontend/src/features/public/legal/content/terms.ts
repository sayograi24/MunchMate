import { siteInfo } from '../../../../config/site'
import type { LegalSection } from '../types/legal.types'

const name = siteInfo.name
const operator = siteInfo.legalName ? `, operated by ${siteInfo.legalName}` : ''

export const termsSummary = [
  'An enquiry is not an order. The price, specification and availability that apply to you are in your quotation.',
  'You can accept a quotation online. Our team will contact you to arrange any purchase and stock reservation separately.',
  'The website does not process payments. Payment arrangements are agreed separately with our team.',
  'Delivery and installation are arranged separately with our team.',
]

export const termsSections: LegalSection[] = [
  {
    id: 'about',
    title: 'About these terms',
    blocks: [
      `These Terms and Conditions ("Terms") apply to your use of the ${name} website and to every enquiry, quotation, order and purchase of vending machines that you make through it. In these Terms, "we", "us" and "our" mean ${name}${operator}, and "you" means the person or business using the website.`,
      'By creating an account, sending an enquiry, accepting a quotation or placing an order, you agree to these Terms. If you do not agree, please do not use our services.',
      'Our services are intended mainly for businesses and organisations buying vending machines for commercial use. If you buy on behalf of a company, you confirm that you are authorised to do so.',
      {
        note: 'Your quotation may contain terms that are specific to your order. If they differ from these Terms, the quotation applies to that order.',
      },
    ],
  },
  {
    id: 'account',
    title: 'Your account',
    blocks: [
      'You need an account to request and respond to quotations. When you register and while you use the account, you agree to:',
      {
        list: [
          'give accurate and current contact, company and delivery information',
          'keep your password confidential and not share your account',
          'tell us promptly if you think someone has used your account without permission',
        ],
      },
      'You are responsible for what happens under your account. We may suspend or close an account if we reasonably believe it is being misused or that the information in it is false.',
    ],
  },
  {
    id: 'machine-information',
    title: 'Machine information',
    blocks: [
      'We make reasonable efforts to keep machine descriptions, images, specifications and prices accurate. Images are for illustration, and the machine you receive may differ in minor details such as colour or included accessories.',
      'Information and prices on the website are for general guidance and are not an offer to sell. The price, specification, accessories and availability that apply to you are the ones stated in your quotation.',
      'We may add, change or withdraw machine models without notice.',
    ],
  },
  {
    id: 'quotations',
    title: 'Enquiries and quotations',
    blocks: [
      'Sending an enquiry does not create an order and does not guarantee price or availability.',
      'We will reply with a quotation. It lists the machine models, quantities and prices, any discount or tax, how long the quotation is valid, and any special conditions.',
      {
        list: [
          'A quotation is valid only until the date stated in it. After that date we may withdraw or change it.',
          'You accept a quotation through your account. Accepting it lets us know you wish to proceed; our team will contact you to agree the next steps.',
          'If a quotation is revised, we issue it as a new version. The new version replaces the earlier one only when you accept it.',
        ],
      },
    ],
  },
  {
    id: 'orders',
    title: 'Orders',
    blocks: [
      'An order is created from an accepted quotation, using the quantities and prices agreed in that quotation. An order can cover all or part of the quantities in the quotation. Any remaining quantities can be ordered later, as agreed with us.',
      'Creating an order is not the same as paying for it. See the section on prices and payment.',
      'We may decline or cancel an order if there is an obvious pricing or listing error, or if the machines can no longer be supplied. If we do, we will tell you promptly and refund anything you have paid for that order.',
    ],
  },
  {
    id: 'payment',
    title: 'Prices and payment',
    blocks: [
      'Prices are in Nepalese rupees (NPR) unless the quotation says otherwise. Any tax, discount and delivery or installation charge is shown in your quotation or confirmed with you before you pay.',
      'Full payment is required before we reserve machines from stock for your order, unless we have agreed a different arrangement with you in writing.',
      'This website does not accept online payments. Contact our team to agree separate payment arrangements.',
      'Please contact our team with any payment questions and keep your payment reference and confirmation for your records.',
      {
        note: 'Please do not pay the same order twice. If you are not sure whether a payment went through, contact us with your payment reference first.',
      },
    ],
  },
  {
    id: 'stock',
    title: 'Stock and reservation',
    blocks: [
      'Machines are supplied from available stock. After your payment is confirmed, we reserve specific machines for your order, and each machine is identified by its serial number.',
      'If the machines you ordered are not in stock when your payment is confirmed, the order stays marked as awaiting stock until they become available. We will keep you informed about the expected timing and your options.',
    ],
  },
  {
    id: 'delivery',
    title: 'Delivery',
    blocks: [
      'We arrange delivery after your payment is confirmed and your machines have been reserved. We will confirm the delivery date, address and any delivery charge with you, and our team will keep you informed. A large order may be delivered in more than one shipment.',
      'Dates we give are estimates unless we confirm them in writing. We are not responsible for delays caused by circumstances outside our reasonable control, such as road closures, severe weather or strikes.',
      'You are responsible for giving a correct and accessible delivery address and for having someone available to receive the delivery.',
      'Please inspect each machine when it is delivered. Tell us about visible damage or missing parts as soon as possible, and within any period stated in your delivery documents, and keep the packaging until we have confirmed the next step.',
    ],
  },
  {
    id: 'installation',
    title: 'Installation and site readiness',
    blocks: [
      'Installation is scheduled with you separately from delivery. It is carried out by our team or by technicians we appoint, and we record it as completed when every machine assigned to the visit has been installed.',
      'To avoid delays, please make sure your site is ready before the visit:',
      {
        list: [
          'a suitable, level space with room for the machine, ventilation and opening the door fully',
          'a working power supply that matches the machine specification',
          'a clear route for moving the machine in, including doors, lifts and stairs',
          'any permission needed from the building owner or manager',
          'any network or other requirement listed in the machine specification',
        ],
      },
      'If the site is not ready when our team arrives, we may need to reschedule. An extra visit may be chargeable if your quotation says so.',
    ],
  },
  {
    id: 'warranty',
    title: 'Warranty and after-sales support',
    blocks: [
      'Warranty coverage, duration and conditions depend on the machine and are stated in your quotation or the product documentation. Please read them before you accept a quotation.',
      'A warranty typically does not cover damage from misuse, accidents, an unsuitable power supply, unauthorised repair or modification, or normal wear and consumable parts.',
      'To ask for support or make a warranty claim, contact us with your order number and the machine serial number.',
      'Nothing in this section limits any right you have under consumer or sale-of-goods law that applies to you.',
    ],
  },
  {
    id: 'cancellation',
    title: 'Changes, cancellations and refunds',
    blocks: [
      'Please contact us as soon as possible if you want to change or cancel an enquiry, quotation or order.',
      {
        list: [
          'You can withdraw an enquiry, or a quotation you have not accepted, at any time.',
          'An order that has not been paid can be cancelled.',
          'Once payment is confirmed, whether an order can be cancelled depends on how far it has progressed, because machines may already be reserved, dispatched or installed, and on the terms of your quotation.',
        ],
      },
      'A pending payment is not a completed payment. If a payment fails, expires or cannot be confirmed, the order stays unpaid and no machines are reserved.',
      'Where we agree to a refund, we will tell you how and when it will be made.',
      'Machines that have been delivered or installed are generally not returnable, unless they are faulty or not as described. In that case the warranty section and your legal rights apply.',
    ],
  },
  {
    id: 'operating',
    title: 'Operating your machine',
    blocks: [
      'After delivery, you are responsible for using the machine lawfully. This includes any business registration, licence, permit or approval needed to operate a vending machine at your location.',
      'You are also responsible for the products you sell through the machine, including food safety, hygiene, storage and labelling requirements that apply to them.',
      'We supply the machine. Unless we have agreed otherwise in writing, we do not supply, check or take responsibility for the products you sell.',
    ],
  },
  {
    id: 'website-use',
    title: 'Using the website',
    blocks: [
      'When you use the website, you agree not to:',
      {
        list: [
          'give false or misleading information',
          'try to gain unauthorised access to accounts, systems or data',
          'interfere with the website or its security',
          'use automated tools to copy the site or overload it',
        ],
      },
      'The content of the website, including text, images and branding, belongs to us or our licensors. You may not copy or reuse it commercially without our permission.',
      'We aim to keep the website available and accurate, but we cannot promise uninterrupted or error-free access. We may update, restrict or suspend parts of it for maintenance, security or operational reasons.',
    ],
  },
  {
    id: 'liability',
    title: 'Our liability',
    blocks: [
      'To the extent the law allows, we are not responsible for indirect or consequential losses, such as lost profit or lost sales while a machine is delayed or not working, or for losses caused by incorrect information you gave us, your misuse of a machine or the website, or events outside our reasonable control.',
      'To the extent the law allows, our total responsibility for any claim connected with an order is limited to the amount you paid for that order.',
      'Nothing in these Terms excludes or limits any liability or right that cannot be excluded or limited by law.',
    ],
  },
  {
    id: 'changes',
    title: 'Changes to these terms',
    blocks: [
      'We may update these Terms when our services, processes or legal requirements change. The current version is always on this page, with the date it was last updated.',
      'An update does not change an order you have already placed. That order stays under the Terms that applied when you accepted the quotation, unless the law requires otherwise.',
    ],
  },
  {
    id: 'governing-law',
    title: 'Governing law',
    blocks: [
      'These Terms are governed by the laws of Nepal. If a disagreement cannot be settled by talking to each other first, it may be brought before the competent courts of Nepal.',
      'We would always prefer to solve a problem directly, so please contact us first.',
    ],
  },
  {
    id: 'contact',
    title: 'Contact us',
    blocks: [
      'If you have questions about these Terms, a quotation, a payment, a delivery or an order, please contact us. You will find our details at the end of this page.',
    ],
  },
]