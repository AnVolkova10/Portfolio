import './ContactStyles.scss';
import { useRef, useState, type FormEvent } from 'react';
import emailjs from 'emailjs-com';
import { contactCopy } from '../../data/about';
import { email, socialLinks } from '../../data/site';
import { useLanguage } from '../../i18n/useLanguage';

type SubmissionState = 'idle' | 'sending' | 'sent';
type ContactStatus = 'success' | 'error' | null;

/**
 * One contact section for both sides: the form exists once, so it is the same
 * whichever side is showing. `data-pair` only marks it as a place the reader
 * can be when the side changes.
 */
export const Contact = () => {
  const { locale, messages } = useLanguage();
  const [submissionState, setSubmissionState] =
    useState<SubmissionState>('idle');
  const [status, setStatus] = useState<ContactStatus>(null);
  const form = useRef<HTMLFormElement>(null);
  const buttonText =
    submissionState === 'sending'
      ? messages.contact.sending
      : submissionState === 'sent'
        ? messages.contact.sent
        : messages.contact.send;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmissionState('sending');
    setStatus(null);

    const serviceId =
      import.meta.env.VITE_EMAILJS_SERVICE_ID ??
      import.meta.env.REACT_APP_EMAILJS_SERVICE_ID;
    const templateId =
      import.meta.env.VITE_EMAILJS_TEMPLATE_ID ??
      import.meta.env.REACT_APP_EMAILJS_TEMPLATE_ID;
    const publicKey =
      import.meta.env.VITE_EMAILJS_PUBLIC_KEY ??
      import.meta.env.REACT_APP_EMAILJS_PUBLIC_KEY;

    if (!form.current || !serviceId || !templateId || !publicKey) {
      setSubmissionState('idle');
      setStatus('error');

      return;
    }

    emailjs
      .sendForm(serviceId, templateId, form.current, publicKey)
      .then(() => {
        setSubmissionState('sent');
        setTimeout(() => setSubmissionState('idle'), 3000);
        setStatus('success');
        form.current?.reset();
      })
      .catch(() => {
        setSubmissionState('idle');
        setStatus('error');
      });
  };

  return (
    <section className='contact' id='connect' data-pair>
      <div className='contact__inner'>
        <div className='contact__intro'>
          <p className='contact__eyebrow'>{contactCopy.eyebrow[locale]}</p>
          <h2 className='contact__title'>{contactCopy.title[locale]}</h2>
          <p className='contact__lead'>{contactCopy.lead[locale]}</p>
          <p className='contact__label'>{contactCopy.directLabel[locale]}</p>
          <ul className='contact__links'>
            <li>
              <a href={`mailto:${email}`}>{email}</a>
            </li>
            {socialLinks.map((link) => (
              <li key={link.href}>
                <a href={link.href} target='_blank' rel='noreferrer'>
                  {link.label} ↗
                </a>
              </li>
            ))}
          </ul>
        </div>
        <form className='contact__form' ref={form} onSubmit={handleSubmit}>
          <label>
            <span>{messages.contact.firstName}</span>
            <input type='text' name='firstName' autoComplete='given-name' required />
          </label>
          <label>
            <span>{messages.contact.lastName}</span>
            <input type='text' name='lastName' autoComplete='family-name' />
          </label>
          <label>
            <span>{messages.contact.email}</span>
            <input type='email' name='email' autoComplete='email' required />
          </label>
          <label>
            <span>
              {messages.contact.phone}{' '}
              <small>({contactCopy.optional[locale]})</small>
            </span>
            <input type='tel' name='phone' autoComplete='tel' />
          </label>
          <label className='contact__message'>
            <span>{messages.contact.message}</span>
            <textarea name='message' rows={5} required />
          </label>
          <div className='contact__submit'>
            <button
              disabled={submissionState === 'sending'}
              type='submit'
              data-label={buttonText}
            >
              {buttonText}
            </button>
            <p
              className={status === 'error' ? 'is-error' : undefined}
              role='status'
              aria-live='polite'
            >
              {status ? messages.contact[status] : ''}
            </p>
          </div>
        </form>
      </div>
    </section>
  );
};
