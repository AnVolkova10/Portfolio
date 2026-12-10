import { t } from './localized';

export const contactCopy = {
  eyebrow: t('Contacto', 'Contact'),
  title: t('Hablemos', "Let's talk"),
  lead: t(
    'Escribime por acá o por donde te quede más cómodo.',
    'Write to me here or wherever suits you best.',
  ),
  directLabel: t('Directo', 'Direct'),
  fields: {
    firstName: t('Nombre', 'First name'),
    lastName: t('Apellido', 'Last name'),
    email: t('Correo electrónico', 'Email address'),
    phone: t('Teléfono', 'Phone'),
    message: t('Mensaje', 'Message'),
  },
  optional: t('opcional', 'optional'),
  /** What the button says at each moment of a submission. */
  submit: {
    idle: t('Enviar', 'Send'),
    sending: t('Enviando…', 'Sending…'),
    sent: t('¡Enviado!', 'Sent!'),
    failed: t('Enviar', 'Send'),
  },
  success: t(
    '¡Listo! Tu mensaje se envió correctamente.',
    'Done! Your message was sent.',
  ),
  error: t(
    'Algo salió mal. Por favor, intentá de nuevo.',
    'Something went wrong. Please try again.',
  ),
};
