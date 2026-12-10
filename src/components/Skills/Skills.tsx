import './SkillsStyles.scss';
import { skillGroups, skillsCopy } from '../../data/skills';
import { useLanguage } from '../../i18n/useLanguage';
import type { Side } from '../../side/sideContext';
import { Pair } from '../Pair/Pair';
import { Section } from '../Section/Section';

const SkillsPanel = ({ side }: { side: Side }) => {
  const { locale } = useLanguage();

  return (
    <Section
      className='skills'
      eyebrow={skillsCopy.eyebrow[locale]}
      title={skillsCopy.title[side][locale]}
    >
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
    </Section>
  );
};

export const Skills = () => (
  <Pair
    id='skills'
    code={<SkillsPanel side='code' />}
    beyond={<SkillsPanel side='beyond' />}
  />
);
