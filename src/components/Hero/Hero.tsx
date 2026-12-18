import './HeroStyles.scss';
import type { ReactNode } from 'react';
import { beyondStills, sideCopy, sideUi } from '../../data/sides';
import { useLanguage } from '../../i18n/useLanguage';
import { otherSide, useSide, type Side } from '../../side/sideContext';
import type { Locale } from '../../types/project';
import { resolvePublicAsset } from '../../utils/resolvePublicAsset';
import { Button } from '../Button/Button';
import { HeroStills } from './HeroStills';
import { Pair } from '../Pair/Pair';
import { Ravenna } from '../Ravenna/Ravenna';

const BLOCKS = ['eyebrow', 'title', 'lead', 'tags', 'actions'] as const;

type Block = (typeof BLOCKS)[number];

interface BlockOptions {
  locale: Locale;
  /** A ghost only holds the place of the other side's text: it is never seen or read. */
  ghost: boolean;
  isPageTitle: boolean;
  onSwitch: () => void;
}

const renderBlock = (
  block: Block,
  id: Side,
  { locale, ghost, isPageTitle, onSwitch }: BlockOptions,
): ReactNode => {
  const copy = sideCopy[id];

  switch (block) {
    case 'eyebrow':
      return (
        <p className='hero__eyebrow'>
          <span>{copy.persona}</span>
          <span aria-hidden='true'>/</span>
          <span>{copy.name[locale]}</span>
        </p>
      );
    case 'title': {
      // One page title at a time: the side that is showing.
      const Title = isPageTitle && !ghost ? 'h1' : 'p';

      return (
        <Title className={`hero__title hero__title--${id}`}>
          {copy.title[locale]}
        </Title>
      );
    }
    case 'lead':
      return <p className='hero__lead'>{copy.lead[locale]}</p>;
    case 'tags':
      return (
        <ul className='hero__tags'>
          {copy.tags.map((tag) => (
            <li key={tag.en}>{tag[locale]}</li>
          ))}
        </ul>
      );
    case 'actions':
      return ghost ? (
        <div className='hero__actions'>
          <Button href='#projects' tabIndex={-1}>
            {copy.primaryCta[locale]}
          </Button>
          <span className='hero__switch'>{copy.switchCta[locale]}</span>
        </div>
      ) : (
        <div className='hero__actions'>
          <Button href='#projects'>{copy.primaryCta[locale]}</Button>
          <button className='hero__switch' type='button' onClick={onSwitch}>
            {copy.switchCta[locale]}
          </button>
        </div>
      );
  }
};

const HeroPanel = ({ id }: { id: Side }) => {
  const { locale } = useLanguage();
  const { side, layoutSide, dragging, settle } = useSide();
  const other = otherSide(id);
  const options = {
    locale,
    isPageTitle: id === side,
    onSwitch: () => settle(other),
  };

  return (
    <div className={`hero hero--${id}`}>
      <div className='hero__inner'>
        <div className='hero__text'>
          {/* Each block is as tall as the taller of the two sides, so the
              same block starts on the same line on both and the wipe lines up. */}
          {BLOCKS.map((block) => (
            <div className={`hero__slot hero__slot--${block}`} key={block}>
              {renderBlock(block, id, { ...options, ghost: false })}
              <div className='hero__ghost' aria-hidden='true'>
                {renderBlock(block, other, { ...options, ghost: true })}
              </div>
            </div>
          ))}
        </div>
        <div className='hero__visual'>
          {id === 'code' ? (
            <Ravenna
              label={sideUi.catAlt[locale]}
              typeHint={sideUi.catType[locale]}
              locale={locale}
              // At rest on the other side nobody sees her.
              away={!dragging && side === layoutSide && side !== 'code'}
            />
          ) : (
            <HeroStills
              pictures={beyondStills.map(resolvePublicAsset)}
              label={sideUi.stillsAlt[locale]}
            />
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
