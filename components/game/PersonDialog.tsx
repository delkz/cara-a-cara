import { Fragment } from 'react';
import { FICHAS } from '@/lib/people/fichas';
import type { Character } from '@/lib/people/themes';
import { Face } from '../face/Face';
import { Dialog } from '../ui/Dialog';

/** Quem é a pessoa da carta, para quem não conhece. */
export function PersonDialog({ person, onClose }: { person: Character; onClose: () => void }) {
  return (
    <Dialog title={person.name} onClose={onClose}>
      <PersonCard person={person} />
    </Dialog>
  );
}

export function PersonCard({ person }: { person: Character }) {
  return (
    <div className="person">
      <Face character={person} />
      <PersonAbout person={person} />
    </div>
  );
}

function PersonAbout({ person }: { person: Character }) {
  // "Chaves" é o apelido no jogo; o artigo traz o nome de verdade.
  const fullName = person.wiki?.replace(/ \(.*\)$/, '');
  const real = fullName && fullName !== person.name && <p className="person-full">{fullName}</p>;
  const facts = person.photo && FICHAS[person.photo];
  if (!facts) return real || null;

  const [sex, jobs, from, died, known] = facts;
  const man = sex === 'H';
  return (
    <div className="person-about">
      <div>
        <p className="person-tags">
          <span>{man ? 'Homem' : 'Mulher'}</span>
          <span className={died ? 'is-dead' : 'is-alive'}>{died ? (man ? 'Morto' : 'Morta') : (man ? 'Vivo' : 'Viva')}</span>
          <span>{person.group}</span>
        </p>
        {real}
      </div>
      <p className="person-facts">
        {person.name} {died ? 'foi' : 'é'} {man ? 'um' : 'uma'}{' '}
        {jobs.split(' e ').map((job, i) => <Fragment key={job}>{i > 0 && ' e '}<mark>{job}</mark></Fragment>)}{' '}
        <mark>{from}</mark>
        {died > 0 && <> que faleceu em <mark>{died}</mark></>}
      </p>
      <p><strong>{man ? 'Conhecido' : 'Conhecida'} por</strong> {known}</p>
    </div>
  );
}
