import './FooterStyles.scss';
import { contactCopy } from '../../data/about';
import { useLanguage } from '../../i18n/useLanguage';

export const Footer = () => {
  const { locale, messages } = useLanguage();
  const year = new Date().getFullYear();

  return (
    <footer className='footer'>
      <div className='footer__inner'>
        <p>
          © {year} Ángela Curzi. {messages.footer.rights}
        </p>
        <p>{contactCopy.madeWith[locale]}</p>
      </div>
    </footer>
  );
};
