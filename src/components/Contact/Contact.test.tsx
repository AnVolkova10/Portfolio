import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderOnPage } from '../../test/render';
import { Contact } from './Contact';

const sendForm = vi.hoisted(() => vi.fn());

vi.mock('@emailjs/browser', () => ({ default: { sendForm } }));

const fillAndSend = async () => {
  await userEvent.type(screen.getByLabelText('Name'), 'Ada');
  await userEvent.type(
    screen.getByLabelText('Email address'),
    'ada@example.com',
  );
  await userEvent.type(screen.getByLabelText('Message'), 'Hello');
  await userEvent.click(screen.getByRole('button', { name: 'Send message' }));
};

describe('Contact', () => {
  beforeEach(() => {
    sendForm.mockReset();
    vi.stubEnv('VITE_EMAILJS_SERVICE_ID', 'service');
    vi.stubEnv('VITE_EMAILJS_TEMPLATE_ID', 'template');
    vi.stubEnv('VITE_EMAILJS_PUBLIC_KEY', 'key');
  });

  it('sends the form and says so', async () => {
    sendForm.mockResolvedValue({ status: 200, text: 'OK' });
    renderOnPage(<Contact />);

    await fillAndSend();

    expect(sendForm).toHaveBeenCalledWith(
      'service',
      'template',
      expect.any(HTMLFormElement),
      { publicKey: 'key' },
    );
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Done! Your message was sent.',
    );
    expect(screen.getByLabelText('Message')).toHaveValue('');
  });

  it('keeps what was written and says it when sending fails', async () => {
    sendForm.mockRejectedValue(new Error('network'));
    renderOnPage(<Contact />);

    await fillAndSend();

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Something went wrong. Try again, or email me directly.',
    );
    expect(screen.getByLabelText('Message')).toHaveValue('Hello');
    expect(screen.getByRole('button', { name: 'Send message' })).toBeEnabled();
  });

  it('does not try to send without its keys', async () => {
    vi.stubEnv('VITE_EMAILJS_PUBLIC_KEY', '');
    renderOnPage(<Contact />);

    await fillAndSend();

    expect(sendForm).not.toHaveBeenCalled();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Something went wrong. Try again, or email me directly.',
    );
  });
});
