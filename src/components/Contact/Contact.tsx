import './ContactStyles.scss';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import emailjs from '@emailjs/browser';
import { contactCopy } from '../../data/contact';
import { email, socialLinks } from '../../data/site';
import { useLanguage } from '../../i18n/useLanguage';
import { Button } from '../Button/Button';

/** Where a submission is. `sent` goes back to `idle` after a moment. */
type Submission = 'idle' | 'sending' | 'sent' | 'failed';

/** How long the button keeps saying that the message was sent. */
const SENT_FOR = 3000;

/**
 * One contact section for both sides: the form exists once, so it is the same
 * whichever side is showing. `data-section` only marks it as a place the
 * reader can be when the side changes.
 */
export const Contact = () => {
  const { locale } = useLanguage();
  const [submission, setSubmission] = useState<Submission>('idle');
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (submission !== 'sent') {
      return;
    }

    const timer = window.setTimeout(() => setSubmission('idle'), SENT_FOR);

    return () => window.clearTimeout(timer);
  }, [submission]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    // The second set of names is the one the first version of the site was
    // deployed with: it stays until the deployment is renamed.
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
      setSubmission('failed');

      return;
    }

    setSubmission('sending');
    emailjs
      .sendForm(serviceId, templateId, form.current, { publicKey })
      .then(() => {
        setSubmission('sent');
        form.current?.reset();
      })
      .catch(() => setSubmission('failed'));
  };

  const fields = contactCopy.fields;
  const outcome =
    submission === 'sent'
      ? contactCopy.success[locale]
      : submission === 'failed'
        ? contactCopy.error[locale]
        : '';

  return (
    <section className='contact' id='connect' data-section>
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
                  {link.label} <span aria-hidden='true'>↗</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <form className='contact__form' ref={form} onSubmit={handleSubmit}>
          <label>
            <span>{fields.firstName[locale]}</span>
            <input
              type='text'
              name='firstName'
              autoComplete='given-name'
              required
            />
          </label>
          <label>
            <span>{fields.lastName[locale]}</span>
            <input type='text' name='lastName' autoComplete='family-name' />
          </label>
          <label>
            <span>{fields.email[locale]}</span>
            <input type='email' name='email' autoComplete='email' required />
          </label>
          <label>
            <span>
              {fields.phone[locale]}{' '}
              <small>({contactCopy.optional[locale]})</small>
            </span>
            <input type='tel' name='phone' autoComplete='tel' />
          </label>
          <label className='contact__message'>
            <span>{fields.message[locale]}</span>
            <textarea name='message' rows={5} required />
          </label>
          <div className='contact__submit'>
            <Button disabled={submission === 'sending'} type='submit'>
              {contactCopy.submit[submission][locale]}
            </Button>
            <p
              className={submission === 'failed' ? 'is-error' : undefined}
              role='status'
              aria-live='polite'
            >
              {outcome}
            </p>
          </div>
        </form>
      </div>
    </section>
  );
};
