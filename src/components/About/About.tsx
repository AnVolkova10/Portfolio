import './AboutStyles.scss';
import {
  aboutCopy,
  bio,
  clients,
  workFacts,
  workPoints,
} from '../../data/about';
import { useLanguage } from '../../i18n/useLanguage';
import { Divider } from '../Divider/Divider';
import { Pair } from '../Pair/Pair';

const AboutCode = () => {
  const { locale } = useLanguage();

  return (
    <div className='about'>
      <Divider />
      <div className='about__inner'>
        <p className='section-eyebrow'>{aboutCopy.eyebrow[locale]}</p>
        <h2 className='section-title'>{aboutCopy.codeTitle[locale]}</h2>
        <ol className='about__points'>
          {workPoints.map((point, index) => (
            <li key={point.id}>
              <span className='about__number' aria-hidden='true'>
                {String(index + 1).padStart(2, '0')}
              </span>
              <h3>{point.title[locale]}</h3>
              <p>{point.text[locale]}</p>
            </li>
          ))}
        </ol>
        <dl className='about__facts'>
          {workFacts.map((fact) => (
            <div key={fact.label.en}>
              <dt>{fact.label[locale]}</dt>
              <dd>{fact.value[locale]}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className='about__clients'>
        <p className='about__clients-label'>{aboutCopy.clients[locale]}</p>
        {/* The list runs twice so the strip can loop without a gap. */}
        <div className='about__marquee'>
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1}>
              {clients.map((client) => (
                <li key={client}>{client}</li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </div>
  );
};

const AboutBeyond = () => {
  const { locale } = useLanguage();

  return (
    <div className='about'>
      <Divider />
      <div className='about__inner'>
        <p className='section-eyebrow'>{aboutCopy.eyebrow[locale]}</p>
        <h2 className='section-title'>{aboutCopy.beyondTitle[locale]}</h2>
        <p className='about__bio'>
          {bio[locale].map((part, index) =>
            typeof part === 'string' ? (
              part
            ) : 'name' in part ? (
              <b key={index}>{part.name}</b>
            ) : (
              <em key={index}>{part.said}</em>
            ),
          )}
        </p>
      </div>
    </div>
  );
};

export const About = () => (
  <Pair id='about' code={<AboutCode />} beyond={<AboutBeyond />} />
);
