import './AboutStyles.scss';
import {
  aboutCopy,
  bio,
  clients,
  workFacts,
  workPoints,
} from '../../data/about';
import { useLanguage } from '../../i18n/useLanguage';
import { Pair } from '../Pair/Pair';
import { Section } from '../Section/Section';

const AboutCode = () => {
  const { locale } = useLanguage();

  return (
    <Section
      className='about'
      eyebrow={aboutCopy.eyebrow[locale]}
      title={aboutCopy.title.code[locale]}
      bleed={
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
      }
    >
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
    </Section>
  );
};

const AboutBeyond = () => {
  const { locale } = useLanguage();

  return (
    <Section
      className='about'
      eyebrow={aboutCopy.eyebrow[locale]}
      title={aboutCopy.title.beyond[locale]}
    >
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
    </Section>
  );
};

export const About = () => (
  <Pair id='about' code={<AboutCode />} beyond={<AboutBeyond />} />
);
