import './HeroStyles.scss';
import catImg from '../../assets/img/header-img.png';
import { beyondStills, sideCopy, sideUi } from '../../data/sides';
import { useLanguage } from '../../i18n/useLanguage';
import { otherSide, useSide, type Side } from '../../side/sideContext';
import { resolvePublicAsset } from '../../utils/resolvePublicAsset';
import { Pair } from '../Pair/Pair';

const HeroPanel = ({ id }: { id: Side }) => {
  const { locale } = useLanguage();
  const { side, settle } = useSide();
  const copy = sideCopy[id];

  return (
    <div className={`hero hero--${id}`}>
      <div className='hero__inner'>
        <div className='hero__text'>
          <p className='hero__eyebrow'>
            <span>{copy.persona}</span>
            <span aria-hidden='true'>/</span>
            <span>{copy.name}</span>
          </p>
          {/* One page title at a time: the side that is showing. */}
          {id === side ? (
            <h1 className='hero__title'>{copy.title[locale]}</h1>
          ) : (
            <p className='hero__title'>{copy.title[locale]}</p>
          )}
          <p className='hero__lead'>{copy.lead[locale]}</p>
          <ul className='hero__tags'>
            {copy.tags.map((tag) => (
              <li key={tag.en}>{tag[locale]}</li>
            ))}
          </ul>
          <div className='hero__actions'>
            <a className='hero__cta' href='#projects'>
              {copy.primaryCta[locale]}
            </a>
            <button
              className='hero__switch'
              type='button'
              onClick={() => settle(otherSide(id))}
            >
              {copy.switchCta[locale]}
            </button>
          </div>
        </div>
        <div className='hero__visual'>
          {id === 'code' ? (
            <img
              className='hero__cat'
              src={catImg}
              alt={sideUi.catAlt[locale]}
            />
          ) : (
            <div
              className='hero__stills'
              role='img'
              aria-label={sideUi.stillsAlt[locale]}
            >
              {beyondStills.map((file) => (
                <img key={file} src={resolvePublicAsset(file)} alt='' />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const Hero = () => (
  <Pair
    id='home'
    code={<HeroPanel id='code' />}
    beyond={<HeroPanel id='beyond' />}
  />
);
