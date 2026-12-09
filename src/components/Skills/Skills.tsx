import './SkillsStyles.scss';
import { skillsCopy } from '../../data/about';
import { skillGroups } from '../../data/skills';
import { useLanguage } from '../../i18n/useLanguage';
import type { Side } from '../../side/sideContext';
import { Divider } from '../Divider/Divider';
import { Pair } from '../Pair/Pair';

const SkillsPanel = ({ side }: { side: Side }) => {
  const { locale } = useLanguage();

  return (
    <div className='skills'>
      <Divider />
      <div className='skills__inner'>
        <p className='section-eyebrow'>{skillsCopy.eyebrow[locale]}</p>
        <h2 className='section-title'>
          {side === 'code'
            ? skillsCopy.codeTitle[locale]
            : skillsCopy.beyondTitle[locale]}
        </h2>
        <dl className='skills__list'>
          {skillGroups[side].map((group) => (
            <div className='skills__row' key={group.id}>
              <dt>{group.label[locale]}</dt>
              <dd>
                <ul>
                  {group.items[locale].map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
};

export const Skills = () => (
  <Pair
    id='skills'
    code={<SkillsPanel side='code' />}
    beyond={<SkillsPanel side='beyond' />}
  />
);
