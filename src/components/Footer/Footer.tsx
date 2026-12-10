import './FooterStyles.scss';
import { pageCopy } from '../../data/copy';
import { useLanguage } from '../../i18n/useLanguage';

export const Footer = () => {
  const { locale } = useLanguage();
  const year = new Date().getFullYear();

  return (
    <footer className='footer'>
      <div className='footer__inner'>
        <p>
          © {year} Ángela Curzi. {pageCopy.rights[locale]}
        </p>
        <p>{pageCopy.madeWith[locale]}</p>
      </div>
    </footer>
  );
};
