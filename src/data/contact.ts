import { t } from './localized';

export const contactCopy = {
  eyebrow: t('Contacto', 'Contact'),
  title: t('Hablemos', "Let's talk"),
  lead: t(
    'Escribime por acá o por donde te quede más cómodo.',
    'Write to me here or wherever suits you best.',
  ),
  /** The name of the row that holds the address. */
  emailLabel: t('Correo', 'Email'),
  /** What the button next to the address says, before and after. */
  copy: t('Copiar', 'Copy'),
  copied: t('¡Copiado!', 'Copied!'),
  formTitle: t('Mandame un mensaje', 'Send me a message'),
  fields: {
    name: t('Nombre', 'Name'),
    email: t('Correo electrónico', 'Email address'),
    message: t('Mensaje', 'Message'),
  },
  /** What each field shows while it is empty. */
  placeholders: {
    name: t('Tu nombre', 'Your name'),
    email: t('tu@correo.com', 'you@email.com'),
    message: t('Contame qué tenés en mente…', 'Tell me what you have in mind…'),
  },
  /** What the button says at each moment of a submission. */
  submit: {
    idle: t('Enviar mensaje', 'Send message'),
    sending: t('Enviando…', 'Sending…'),
    sent: t('¡Enviado!', 'Sent!'),
    failed: t('Enviar mensaje', 'Send message'),
  },
  success: t(
    '¡Listo! Tu mensaje se envió correctamente.',
    'Done! Your message was sent.',
  ),
  error: t(
    'Algo salió mal. Probá de nuevo o escribime directo al correo.',
    'Something went wrong. Try again, or email me directly.',
  ),
};
