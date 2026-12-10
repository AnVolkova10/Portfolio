import './ButtonStyles.scss';
import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from 'react';

interface ButtonOwnProps {
  /** The label. It is drawn twice by the curtain, so it has to be plain text. */
  children: string;
  size?: 'regular' | 'small';
  className?: string;
}

type LinkProps = ButtonOwnProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof ButtonOwnProps> & {
    href: string;
    /** Leaves the site: opens in a new tab and takes the hover of its own. */
    external?: boolean;
  };

type ActionProps = ButtonOwnProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof ButtonOwnProps> & {
    href?: undefined;
  };

export type ButtonProps = LinkProps | ActionProps;

/**
 * The button of the site, as a link or as an action.
 *
 * Its hover is a curtain that crosses it the way the line crosses the page.
 * Links that leave the site are told apart: a frame draws itself around them.
 * Colours come from the custom properties of where the button stands
 * (`--fg`, `--bg`), and can be set for one place with `--curtain-fill`,
 * `--curtain-text` and `--curtain-edge`.
 */
export const Button = ({
  children,
  size = 'regular',
  className,
  ...rest
}: ButtonProps) => {
  const external = rest.href !== undefined && rest.external === true;
  const classes = [
    'button',
    `button--${size}`,
    external ? 'button--frame' : 'button--curtain',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  if (rest.href === undefined) {
    return (
      <button type='button' {...rest} className={classes} data-label={children}>
        {children}
      </button>
    );
  }

  const { external: leaves, ...anchor } = rest;

  if (!leaves) {
    return (
      <a {...anchor} className={classes} data-label={children}>
        {children}
      </a>
    );
  }

  return (
    <a {...anchor} className={classes} target='_blank' rel='noreferrer'>
      {children} <span aria-hidden='true'>↗</span>
      <svg className='button__frame' aria-hidden='true'>
        <rect pathLength='1' />
      </svg>
    </a>
  );
};
