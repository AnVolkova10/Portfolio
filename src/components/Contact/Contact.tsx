import './ContactStyles.scss';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import emailjs from '@emailjs/browser';
import { contactCopy } from '../../data/contact';
import { email, socialLinks } from '../../data/site';
import { useLanguage } from '../../i18n/useLanguage';
import { track } from '../../utils/analytics';
import { Button } from '../Button/Button';

/** Where a submission is. `sent` goes back to `idle` after a moment. */
type Submission = 'idle' | 'sending' | 'sent' | 'failed';

/** How long the button keeps saying that the message was sent. */
const SENT_FOR = 3000;
/** How long the address keeps saying that it was copied. */
const COPIED_FOR = 2000;

/**
 * One contact section for both sides: the form exists once, so it is the same
 * whichever side is showing. `data-section` only marks it as a place the
 * reader can be when the side changes.
 *
 * On one side, the ways to reach her directly, a row each; on the other, a
 * short form: a name, an address to answer to and the message.
 */
export const Contact = () => {
  const { locale } = useLanguage();
  const [submission, setSubmission] = useState<Submission>('idle');
  const [copied, setCopied] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  // Whether a field of the form was reached in this visit.
  const started = useRef(false);

  useEffect(() => {
    if (submission !== 'sent') {
      return;
    }

    const timer = window.setTimeout(() => setSubmission('idle'), SENT_FOR);

    return () => window.clearTimeout(timer);
  }, [submission]);

  useEffect(() => {
    if (!copied) {
      return;
    }

    const timer = window.setTimeout(() => setCopied(false), COPIED_FOR);

    return () => window.clearTimeout(timer);
  }, [copied]);

  const copyEmail = () => {
    // Where the browser will not hand over the clipboard, the address is
    // still there to be selected.
    navigator.clipboard
      ?.writeText(email)
      .then(() => {
        setCopied(true);
        track('email_copy');
      })
      .catch(() => undefined);
  };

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
        track('contact_sent');
      })
      .catch(() => setSubmission('failed'));
  };

  const { fields, placeholders } = contactCopy;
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
          <ul className='contact__ways'>
            <li className='contact__way'>
              <span className='contact__kind'>
                {contactCopy.emailLabel[locale]}
              </span>
              <a className='contact__where' href={`mailto:${email}`}>
                {email}
              </a>
              <button
                className='contact__copy'
                type='button'
                onClick={copyEmail}
                aria-live='polite'
              >
                {(copied ? contactCopy.copied : contactCopy.copy)[locale]}
              </button>
            </li>
            {socialLinks.map((link) => (
              <li key={link.href}>
                <a
                  className='contact__way'
                  href={link.href}
                  target='_blank'
                  rel='noreferrer'
                >
                  <span className='contact__kind'>{link.label}</span>
                  <span className='contact__where'>{link.handle}</span>
                  <span className='contact__arrow' aria-hidden='true'>
                    ↗
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <form
          className='contact__form'
          ref={form}
          onSubmit={handleSubmit}
          onFocus={() => {
            if (!started.current) {
              started.current = true;
              track('contact_start');
            }
          }}
        >
          <p className='contact__form-title'>{contactCopy.formTitle[locale]}</p>
          <label className='contact__field'>
            <span>{fields.name[locale]}</span>
            <input
              type='text'
              name='firstName'
              autoComplete='name'
              placeholder={placeholders.name[locale]}
              required
            />
          </label>
          <label className='contact__field'>
            <span>{fields.email[locale]}</span>
            <input
              type='email'
              name='email'
              autoComplete='email'
              placeholder={placeholders.email[locale]}
              required
            />
          </label>
          <label className='contact__field contact__field--wide'>
            <span>{fields.message[locale]}</span>
            <textarea
              name='message'
              rows={5}
              placeholder={placeholders.message[locale]}
              required
            />
          </label>
          {/* The mail that carries the message still has a place for these
              two: they go empty, so it does not show their raw names. */}
          <input type='hidden' name='lastName' value='' />
          <input type='hidden' name='phone' value='' />
          <div className='contact__submit'>
            <Button
              className='contact__send'
              disabled={submission === 'sending'}
              type='submit'
            >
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
